// The connection to one shared world. One update is in flight at a time; the pace follows what is happening. The server
// decides who is here, what was said and what the world looks like; this file only keeps the latest answer.
import {readEntered,readHome,readShared,readSync,wirePlace,type Act,type Call,type ChatLine,type Home,type Ice,type Look,type Peer,type Pose,type Scope,type Shared,type Signal,type SignalType,type Synced,type VoiceMode,type Waypoint} from './protocol';
import {Track} from './smoothing';
export type Ask=(action:string,data:Record<string,unknown>)=>Promise<unknown>;
export type Phase='off'|'entering'|'live'|'reconnecting';
export type Snapshot={phase:Phase;world:string|null;me:string|null;name:string|null;shared:Shared|null;peers:Peer[];chat:ChatLine[];call:Call|null;ended:string|null;roundTrip:number|null;synced:number};
export type EnterBy={world:string}|{code:string}|{invite:string};
export const BLANK:Snapshot={phase:'off',world:null,me:null,name:null,shared:null,peers:[],chat:[],call:null,ended:null,roundTrip:null,synced:0};
export const MENU:Pose={place:'menu',x:0,y:0,z:0,yaw:0,speed:0,act:'idle'};
const near=(a:Pose,b:Pose,r:number)=>a.place===b.place&&Math.hypot(a.x-b.x,a.z-b.z)<r;
/** Milliseconds until the next update. Quick beside others or while a call is being set up, slow when alone. */
export function pace(o:{hidden:boolean;setup:boolean;me:Pose;peers:readonly Peer[]}){if(o.setup)return 160;if(o.hidden)return 3000;if(o.peers.some(p=>near(p,o.me,90)))return 200;return o.peers.length?500:1000}
/** The pace counts from when the last update was sent, so a slow connection does not also wait. One at a time still holds. */
export const rest=(pace:number,took:number)=>Math.max(30,pace-Math.max(0,took));
/** What went wrong, sorted by what to do about it. */
export function verdict(message:string):'wait'|'rejoin'|'end'|'network'{
 if(/Slow down/.test(message))return'wait';if(/Join a world first/.test(message))return'rejoin';
 return /another device|not available|Sign in required|has ended|not open yet/.test(message)?'end':'network';
}
type Timer={set:(f:()=>void,ms:number)=>unknown;clear:(t:unknown)=>void};
export class LiveClient{
 snap:Snapshot=BLANK;ice:Ice={stun:[],turn:[]};tracks=new Map<string,Track>();setup=false;look:Look='default';
 /** Names this tab to the server: a copied tab or another device cannot act for it. */
 conn:string|null=null;
 /** Where this traveller is now. The open world replaces it; without one, the traveller is in the menus. */
 source:()=>Pose=()=>MENU;onSignal:(s:Signal)=>void=()=>{};onEntered:(again:boolean)=>void=()=>{};onPulled:(at:Synced['at'])=>void=()=>{};
 private listeners=new Set<()=>void>();private cursor=0;private timer:unknown=null;private busy=false;private again=false;private failures=0;private life=0;private fullAt=0;private leaps=0;private leapt_=0;private turn=0;private beganAt=0;private calls=0;private dead:string|null=null;private signalled=0;private draft={key:'',id:''};private lastPlace='';private offset:number|null=null;private act:{act:Act;until:number}|null=null;
 private ask:Ask;
 constructor(ask:Ask,private clock:()=>number=()=>Date.now(),private timers:Timer={set:(f,ms)=>setTimeout(f,ms),clear:t=>clearTimeout(t as number)},private hidden:()=>boolean=()=>typeof document!=='undefined'&&document.hidden){this.ask=(a,d)=>ask(a,this.conn?{...d,conn:this.conn}:d)}
 subscribe=(f:()=>void)=>{this.listeners.add(f);return()=>{this.listeners.delete(f)}};
 get=()=>this.snap;
 private put(p:Partial<Snapshot>){this.snap={...this.snap,...p};for(const f of this.listeners)f()}
 private run(ms:number){this.timers.clear(this.timer);const life=this.life;this.timer=this.timers.set(()=>{if(life===this.life)void this.tick()},ms)}
 /** Something changed that others should see soon. */
 nudge(){if(this.snap.phase!=='live')return;if(this.busy)this.again=true;else this.run(90)}
 leapt(){this.leaps++;this.act=null;this.nudge()}
 gesture(act:Act,ms:number){this.act={act,until:this.clock()+ms};this.nudge()}
 home=async():Promise<Home>=>{const h=readHome(await this.ask('home',{}));if(!h)throw Error('Unexpected answer');return h};
 async prefs(p:{name?:string;showOnline?:boolean;allowJoin?:boolean;allowInvites?:boolean}):Promise<Home>{const h=readHome(await this.ask('prefs',p));if(!h)throw Error('Unexpected answer');return h}
 async decline(invite:string):Promise<Home>{const h=readHome(await this.ask('decline',{invite}));if(!h)throw Error('Unexpected answer');return h}
 create=(o:{title:string;kind:'invited'|'friends';guided:boolean},takeover=false)=>this.open('create',{...o,takeover});
 enter=(by:EnterBy,takeover=false)=>this.open('enter',{...by,takeover});
 private async open(action:string,data:Record<string,unknown>){
  const life=++this.life,before=this.snap;this.timers.clear(this.timer);this.put({phase:'entering',ended:null});
  try{const e=readEntered(await this.ask(action,data));if(!e)throw Error('Unexpected answer');if(life!==this.life)return;this.began(e,false)}
  catch(err){if(life===this.life){if(before.phase==='live'){this.put({phase:'live'});this.run(0)}else this.put({...BLANK})}throw err}
 }
 private began(e:NonNullable<ReturnType<typeof readEntered>>,again:boolean){
  this.conn=e.conn;this.ice=e.ice;this.failures=0;this.fullAt=0;this.leaps++;if(!again||e.world!==this.snap.world){this.cursor=0;this.signalled=0;this.tracks.clear();this.snap={...BLANK}}
  this.put({phase:'live',world:e.world,me:e.id,name:e.name,shared:e.shared,ended:null});this.onEntered(again);this.run(90);
 }
 /** What is sent: the open world's own pose, with a gesture over it while standing still. */
 pose():Pose{const p=this.source(),now=this.clock();if(this.act&&(this.act.until<now||p.speed>.4))this.act=null;return this.act?{...p,act:this.act.act}:p}
 private async tick():Promise<void>{
  if(this.busy||this.snap.phase==='off'||this.snap.phase==='entering')return;this.busy=true;this.again=false;const life=this.life,turn=++this.turn,leap=this.leaps,calls=this.calls,stale=()=>life!==this.life||turn!==this.turn,p=this.pose(),began=this.clock(),full=began-this.fullAt>1900,travel=leap!==this.leapt_||p.place!==this.lastPlace;this.beganAt=began;
  try{
   const r=(n:number,k:number)=>Math.round(n*k)/k,s=readSync(await this.ask('sync',{place:wirePlace(p),x:r(p.x,100),y:r(p.y,100),z:r(p.z,100),yaw:r(Math.atan2(Math.sin(p.yaw),Math.cos(p.yaw)),1000),speed:r(Math.min(20,p.speed),10),act:p.act,look:this.look,away:this.hidden(),travel,since:this.cursor,full,rev:this.snap.shared?.rev??0}));
   if(stale())return;if(!s)throw Error('Unexpected answer');
   this.leapt_=leap;this.lastPlace=p.place;if(full)this.fullAt=began;this.failures=0;this.took(s,this.clock()-began,p,travel,calls===this.calls);
  }catch(e){
   if(stale())return;const m=e instanceof Error?e.message:'',v=verdict(m);
   if(v==='wait'){this.busy=false;this.run(200);return}
   if(v==='end'){this.over(/another device/.test(m)?'You are now playing on another device.':/not open yet/.test(m)?'Playing together is closed right now.':/Sign in/.test(m)?'You were signed out, so you left the shared world.':'This world was closed, or you no longer have access to it.');return}
   this.failures++;if(this.snap.phase!=='reconnecting')this.put({phase:'reconnecting'});
   if(v==='rejoin'&&this.snap.world&&this.failures<6)try{const r=readEntered(await this.ask('enter',{world:this.snap.world,rejoin:true}));if(stale())return;if(r){this.busy=false;this.began(r,true);return}}catch(x){if(!stale()&&verdict(x instanceof Error?x.message:'')==='end'){this.over('This world was closed, or you are playing on another device.');return}}
  }finally{if(turn===this.turn)this.busy=false}
  if(!stale())this.run(this.failures?Math.min(4000,400*2**Math.min(4,this.failures)):this.again?90:rest(pace({hidden:this.hidden(),setup:this.setup||this.snap.call?.state==='ringing',me:p,peers:this.snap.peers}),this.clock()-began));
 }
 private took(s:Synced,trip:number,sent:Pose,travel:boolean,callNews=true){
  this.cursor=Math.max(this.cursor,s.cursor);const local=this.clock(),o=local-trip/2-s.now;this.offset=this.offset===null||Math.abs(o-this.offset)>2000?o:this.offset+(o-this.offset)*.1;
  const seen=new Set(s.peers.map(p=>p.id)),peers=s.full?s.peers:[...s.peers,...this.snap.peers.filter(p=>!seen.has(p.id))];
  for(const p of s.peers){let t=this.tracks.get(p.id);if(!t)this.tracks.set(p.id,t=new Track());t.add(p,p.at+this.offset,false,local)}
  if(s.full)for(const id of this.tracks.keys())if(!seen.has(id))this.tracks.delete(id);
  // A call this traveller ended stays ended here, whatever an older answer says; the server is told again until it agrees.
  let call=callNews?s.call:this.snap.call;if(call&&call.id===this.dead&&call.state!=='ended'){call=null;void this.quick('hangup',{call:this.dead}).catch(()=>{/* asked again with the next update */})}
  const have=new Set(this.snap.chat.map(c=>c.n)),fresh=s.chat.filter(c=>!have.has(c.n));
  if(!travel&&sent.place===s.at.place&&Math.hypot(sent.x-s.at.x,sent.z-s.at.z)>6)this.onPulled(s.at);
  this.put({phase:'live',peers:peers.sort((a,b)=>a.name.localeCompare(b.name)),call,roundTrip:trip,synced:local,...(fresh.length?{chat:[...this.snap.chat,...fresh].sort((a,b)=>a.n-b.n).slice(-200)}:{}),...(s.shared?{shared:s.shared}:{})});
  for(const g of s.signals)if(g.n>this.signalled){this.signalled=g.n;this.onSignal(g)}
 }
 /** Straight from a traveller we are talking to: smoother, but only believed while it agrees with the server. */
 direct(from:string,p:Pose){const q=this.snap.peers.find(x=>x.id===from);if(!q||q.place!==p.place||Math.hypot(q.x-p.x,q.z-p.z)>25)return;let t=this.tracks.get(from);if(!t)this.tracks.set(from,t=new Track());t.add(p,this.clock(),true)}
 private over(why:string){this.life++;this.busy=false;this.timers.clear(this.timer);this.tracks.clear();this.put({...BLANK,ended:why})}
 async leave(){const was=this.snap.phase;this.life++;this.busy=false;this.timers.clear(this.timer);this.tracks.clear();this.put({...BLANK});if(was==='live'||was==='reconnecting')await this.ask('leave',{}).catch(()=>{/* silence removes us within seconds */})}
 async close(){await this.ask('close',{});this.over('You closed this world.')}
 /** Back from sleep or a network change: a request that has hung for a while is given up, not waited for. */
 wake(){if(this.snap.phase!=='reconnecting'&&this.snap.phase!=='live')return;if(this.busy&&this.clock()-this.beganAt>2500){this.turn++;this.busy=false}if(!this.busy)this.run(0)}
 private async quick(action:string,data:Record<string,unknown>){
  const life=this.life,began=this.clock();this.calls++;try{const s=readSync(await this.ask(action,{...data,since:this.cursor}));if(life!==this.life)return;if(s)this.took(s,this.clock()-began,this.pose(),true)}finally{this.calls++}this.nudge()}
 /** Sending the same words again after a lost answer keeps the same id, so nobody reads them twice. */
 async say(text:string,scope:Scope,to?:string):Promise<boolean>{const key=[scope,to??'',text].join('\n');if(this.draft.key!==key)this.draft={key,id:crypto.randomUUID()};const r=await this.ask('say',{id:this.draft.id,text,scope,...(to?{to}:{})}) as {sent?:boolean};this.draft={key:'',id:''};this.nudge();return r?.sent===true}
 signal=(to:string,type:SignalType,data:Record<string,unknown>)=>this.ask('signal',{to,type,data});
 voice=(mode:VoiceMode,muted:boolean)=>this.ask('voice',{mode,muted});
 call=(to:string)=>this.quick('call',{to});answer=(call:string,accept:boolean)=>this.quick('answer',{call,accept});
 /** Ends here first, then on the server: no connection is needed to stop talking. */
 async hangup(call:string){this.dead=call;const c=this.snap.call;if(c?.id===call&&c.state!=='ended')this.put({call:{...c,state:'ended',reason:c.state==='active'?'ended':'cancelled'}});await this.quick('hangup',{call}).catch(()=>{/* said again with the next update */})}
 befriend=(to:string)=>this.ask('befriend',{to});invite=(contact:string)=>this.ask('invite',{contact});
 async block(to:string){await this.ask('block',{to});this.tracks.delete(to);this.put({peers:this.snap.peers.filter(p=>p.id!==to),chat:this.snap.chat.filter(c=>c.from!==to)});this.fullAt=0;this.nudge()}
 report=(to:string,reason:string)=>this.ask('report',{to,reason});async remove(to:string){await this.ask('remove',{to});this.fullAt=0;this.nudge()}
 private async world(action:string,data:Record<string,unknown>){const life=this.life,s=readShared(await this.ask(action,data));if(s&&life===this.life&&s.rev>=(this.snap.shared?.rev??0))this.put({shared:s})}
 tend=(bed:number,crop:string)=>this.world('tend',{bed,crop});step=(activity:string,step:string)=>this.world('step',{activity,step});
 place=(p:{piece:string;x:number;z:number;turn:number})=>this.world('place',p);take=(id:string)=>this.world('take',{id});
 guide=(g:{waypoint?:Omit<Waypoint,'by'>|null;note?:string})=>this.world('guide',g);
}
