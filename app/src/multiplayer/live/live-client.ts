// The connection to one shared world. One update is in flight at a time; the pace follows what is happening. The server
// decides who is here, what was said and what the world looks like; this file only keeps the latest answer.
import {plainPlace,readEntered,readHome,readPeer,readShared,readSync,wirePlace,wireYaw,type Act,type Call,type ChatLine,type Home,type Ice,type Look,type Peer,type Pose,type Scope,type Shared,type Signal,type SignalType,type Synced,type VoiceMode,type Waypoint} from './protocol';
import {Track} from './smoothing';import {alarm,silence} from './steady';
import type {RoomDoor,RoomLine} from './room-line';import type {Body,Face,FromRoom,Moved,Reach} from '../shared/wire';import type {Json} from '../shared/contract';
export type Ask=(action:string,data:Record<string,unknown>)=>Promise<unknown>;
export type Phase='off'|'entering'|'live'|'reconnecting';
export type Snapshot={phase:Phase;world:string|null;me:string|null;name:string|null;shared:Shared|null;peers:Peer[];chat:ChatLine[];call:Call|null;ended:string|null;roundTrip:number|null;synced:number;/** Which way is in use: the room server, or Playground's database as ever. */way:'room'|'base'};
export type EnterBy={world:string}|{code:string}|{invite:string};
export const BLANK:Snapshot={phase:'off',world:null,me:null,name:null,shared:null,peers:[],chat:[],call:null,ended:null,roundTrip:null,synced:0,way:'base'};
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
const ending=(m:string)=>/another device/.test(m)?'You are now playing on another device.':/not open yet/.test(m)?'Playing together is closed right now.':/Sign in/.test(m)?'You were signed out, so you left the shared world.':'This world was closed, or you no longer have access to it.';
/** Somebody as the room describes them, read as strictly as Playground's own list. */
function faceOf(f:Face,m?:Moved):Peer|null{return readPeer({...f,speed:Math.min(20,m?.speed??0),act:m?.act??'idle',look:f.look})}
type Timer={set:(f:()=>void,ms:number)=>unknown;clear:(t:unknown)=>void};
const SPACED=new Set(['prefs','create','invite','befriend']);
export class LiveClient{
 snap:Snapshot=BLANK;ice:Ice={stun:[],turn:[]};tracks=new Map<string,Track>();setup=false;look:Look='default';
 /** Names this tab to the server: a copied tab or another device cannot act for it. */
 conn:string|null=null;
 /** Where this traveller is now. The open world replaces it; without one, the traveller is in the menus. */
 source:()=>Pose=()=>MENU;onSignal:(s:Signal)=>void=()=>{};onEntered:(again:boolean)=>void=()=>{};onPulled:(at:Synced['at'])=>void=()=>{};
 private listeners=new Set<()=>void>();private cursor=0;private timer:unknown=null;private busy=false;private again=false;private failures=0;/** Tries to take the seat again, apart from the minutes without any line. */private rejoins=0;private life=0;private fullAt=0;private leaps=0;/** Whoever goes faster than Playground follows on foot says so, as often as it allows. */private travelled=0;private leapt_=0;private turn=0;private beganAt=0;private calls=0;private dead:string|null=null;private signalled=0;private draft={key:'',id:''};private lastPlace='';private offset:number|null=null;private act:{act:Act;until:number}|null=null;
 /** The room server, when one is set (room-line.ts). Everything works without it. */
 door:RoomDoor|null=null;line:RoomLine|null=null;dress:Json|null=null;reach:Reach='friends';onPoint:(from:string,at:{x:number;y:number;z:number})=>void=()=>{};onWay:(way:'room'|'base')=>void=()=>{};
 /** How everybody near moves, as the room last said: read while drawing, without waking the menu. */
 readonly moving=new Map<string,Moved>();/** What everybody wears, as the room passed it on. */readonly dresses=new Map<string,Json>();private faces=new Map<number,string>();private spread=0;
 private ask:Ask;
 constructor(ask:Ask,private clock:()=>number=()=>Date.now(),private timers:Timer={set:alarm,clear:silence},private hidden:()=>boolean=()=>typeof document!=='undefined'&&document.hidden){this.ask=async(a,d)=>{for(let n=0;;n++)try{return await(this.line?.takes(a)?this.line.ask(a,d):ask(a,this.conn?{...d,conn:this.conn}:d))}
  // Playground takes one change of this kind in half a second, and the game sends some by itself (who may reach me). Refused means nothing was written, so a person's press is simply sent once more.
  catch(e){if(n>1||!SPACED.has(a)||!/Slow down/.test(e instanceof Error?e.message:''))throw e;await new Promise(r=>setTimeout(r,600))}}}
 subscribe=(f:()=>void)=>{this.listeners.add(f);return()=>{this.listeners.delete(f)}};
 get=()=>this.snap;
 private put(p:Partial<Snapshot>){this.snap={...this.snap,...p};for(const f of this.listeners)f()}
 private run(ms:number){this.timers.clear(this.timer);const life=this.life;this.timer=this.timers.set(()=>{if(life===this.life)void this.tick()},ms)}
 /** Something changed that others should see soon. */
 nudge(){if(this.snap.phase!=='live'||this.line?.up)return;if(this.busy)this.again=true;else this.run(90)}
 leapt(){this.leaps++;this.act=null;this.nudge()}
 gesture(act:Act,ms:number){this.act={act,until:this.clock()+ms};this.nudge()}
 home=async():Promise<Home>=>{const h=readHome(await this.ask('home',{}));if(!h)throw Error('Unexpected answer');return h};
 async prefs(p:{name?:string;showOnline?:boolean;allowJoin?:boolean;allowInvites?:boolean;reach?:Reach}):Promise<Home>{const h=readHome(await this.ask('prefs',p));if(!h)throw Error('Unexpected answer');return h}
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
  this.put({phase:'live',world:e.world,me:e.id,name:e.name,shared:e.shared,ended:null});this.onEntered(again);this.run(90);if(!again||!this.line)void this.reachOut(e.world);
 }
 // ---- The room server ----
 private async reachOut(world:string){
  this.hangUp();const door=this.door,life=this.life;if(!door)return;let m:typeof import('./room-line');try{m=await import('./room-line')}catch{return}if(life!==this.life||this.line)return;
  const mine=()=>this.line===line,line:RoomLine=new m.RoomLine({door,world,host:typeof location==='undefined'?'localhost':location.hostname,clock:this.clock,conn:()=>this.conn,here:()=>{const p=this.pose();return{place:wirePlace(p),body:this.bodyOf(p),look:this.look,dress:this.dress,reach:this.reach,away:this.hidden(),company:this.snap.peers.length>0,leaps:this.leaps}},
   hear:{up:w=>{if(!mine())return;this.turn++;this.busy=false;this.timers.clear(this.timer);this.moving.clear();this.faces.clear();this.failures=0;this.put({phase:'live',way:'room',synced:this.clock()});this.onWay('room');if(!w.resumed)this.onEntered(true)},
    down:()=>{if(!mine())return;this.moving.clear();this.fullAt=0;this.leapt_=-1;this.put({way:'base'});this.onWay('base');this.run(1200)},
    ended:why=>{if(mine())this.over(why==='reload'?'Lemuria has been renewed. Please reload the page to play together.':ending(why))},message:x=>{if(mine())this.heard(x)},moves:l=>{if(mine())this.stepped(l)}}});
  this.line=line;line.store.at=a=>{if(a===this.snap.me){const p=this.pose();return{place:p.place,x:p.x,y:p.y,z:p.z}}const q=this.moving.get(a),p=this.snap.peers.find(x=>x.id===a);return p?{place:p.place,x:q?.x??p.x,y:q?.y??p.y,z:q?.z??p.z}:null};
 }
 private hangUp(){const l=this.line;this.line=null;l?.close();this.moving.clear();this.faces.clear();this.dresses.clear()}
 private bodyOf(p:Pose):Body{return{x:p.x,y:p.y,z:p.z,yaw:Math.atan2(Math.sin(p.yaw),Math.cos(p.yaw)),turns:p.turns??0,speed:p.speed,act:p.act,ride:p.ride??'feet',carry:p.carry??false,move:p.move??0,since:p.since??0}}
 private track(id:string,p:Pose,t:number){let k=this.tracks.get(id);if(!k)this.tracks.set(id,k=new Track());k.rested(t-100);k.add(p,t,false,this.clock())}
 private stepped(list:Moved[]){
  const line=this.line!,now=this.clock();for(const m of list){const id=this.faces.get(m.i),p=id&&this.snap.peers.find(x=>x.id===id);if(!id||!p)continue;this.moving.set(id,m);this.track(id,{...m,place:p.place},m.t-line.ahead)}
  // The menu's distances follow once a second; the bodies follow every picture by themselves.
  if(now-this.spread>1000){this.spread=now;let any=false;const peers=this.snap.peers.map(p=>{const m=this.moving.get(p.id);if(!m||(Math.hypot(m.x-p.x,m.z-p.z)<.5&&m.act===p.act))return p;any=true;return{...p,x:m.x,y:m.y,z:m.z,yaw:m.yaw,turns:m.turns,speed:m.speed,act:m.act,at:m.t}});if(any)this.put({peers,roundTrip:line.trip,synced:now})}
 }
 private heard(m:FromRoom){
  const line=this.line!,now=this.clock();
  if(m.type==='faces'){
   const gone=new Set(m.gone.map(i=>this.faces.get(i)));for(const i of m.gone)this.faces.delete(i);const next=new Map(this.snap.peers.filter(p=>!gone.has(p.id)&&(p.id&&[...this.faces.values()].includes(p.id))).map(p=>[p.id,p]));
   for(const f of m.list){const p=faceOf(f,this.moving.get(f.id));if(!p)continue;this.faces.set(f.i,f.id);next.set(f.id,p);if(f.body)this.dresses.set(f.id,f.body);else this.dresses.delete(f.id);if(!this.moving.has(f.id)||next.get(f.id)?.place!==p.place)this.track(f.id,p,f.at-line.ahead)}
   for(const id of[...this.tracks.keys()])if(!next.has(id)){this.tracks.delete(id);this.moving.delete(id);this.dresses.delete(id)}this.put({peers:[...next.values()].sort((a,b)=>a.name.localeCompare(b.name)),synced:now,roundTrip:line.trip});
  }else if(m.type==='synced'){const s=readSync({...(m.sync as object),peers:[]});if(s)this.news(s,true)}
  else if(m.type==='heard'){const s=readSync({now:m.at,id:this.snap.me,at:{place:'menu',x:0,z:0},cursor:this.cursor,peers:[],events:[{n:1,kind:m.kind,from:m.from,name:m.name,at:m.at,id:m.id,body:m.body}]});if(s){for(const c of s.chat)this.line_(c);for(const g of s.signals)this.onSignal(g)}}
  else if(m.type==='point')this.onPoint(m.from,m);
  else if(m.type==='pull')this.onPulled({place:m.place,x:m.x,z:m.z});
 }
 /** A message that came straight from the room, before Playground has numbered it: it goes to the end until then. */
 /** People this player does not want to hear for now. Nobody is told, and it can be taken back. */readonly hushed=new Set<string>();
 hush(id:string,on:boolean){if(on){this.hushed.add(id);this.put({chat:this.snap.chat.filter(c=>c.from!==id)})}else{this.hushed.delete(id);this.put({})}}
 private line_(c:ChatLine){if(this.hushed.has(c.from)||c.id&&this.snap.chat.some(x=>x.id===c.id))return;const last=this.snap.chat.at(-1)?.n??this.cursor;this.put({chat:[...this.snap.chat,{...c,n:last+.001}].slice(-200)})}
 /** Chat, calls and the shared world, whichever way they came. */
 private news(s:Synced,callNews:boolean){
  this.cursor=Math.max(this.cursor,s.cursor);
  // A call this traveller ended stays ended here, whatever an older answer says; the server is told again until it agrees.
  let call=callNews?s.call:this.snap.call;if(call&&call.id===this.dead&&call.state!=='ended'){call=null;void this.quick('hangup',{call:this.dead}).catch(()=>{/* asked again with the next update */})}
  const have=new Set(this.snap.chat.map(c=>c.n)),fresh=s.chat.filter(c=>!have.has(c.n)&&!this.hushed.has(c.from)),ids=new Set(fresh.map(c=>c.id).filter(Boolean)),said=this.snap.chat.filter(c=>Number.isInteger(c.n)||!ids.has(c.id));
  this.put({phase:'live',call,...(fresh.length?{chat:[...said,...fresh].sort((a,b)=>a.n-b.n).slice(-200)}:{}),...(s.shared?{shared:s.shared}:{})});
  for(const g of s.signals)if(g.n>this.signalled){this.signalled=g.n;this.onSignal(g)}
 }
 /** Both hands are full. */holding=false;
 /** A recorded move this player makes, by its number, until they walk on. */doing:{move:number;since:number}|null=null;
 /** The room's time as far as it is known here. */roomNow(){return this.clock()+(this.line?.ahead??0)}
 /** What is sent: the open world's own pose, with a gesture over it while standing still. */
 pose():Pose{let p=this.source();const now=this.clock();if(this.doing&&p.speed>.4)this.doing=null;if(this.doing&&!p.move&&!p.ride)p={...p,...this.doing};if(this.act&&(this.act.until<now||p.speed>.4))this.act=null;if(this.holding)p={...p,carry:true};return this.act?{...p,act:this.act.act}:p}
 private async tick():Promise<void>{
  if(this.busy||this.line?.up||this.snap.phase==='off'||this.snap.phase==='entering')return;this.busy=true;this.again=false;const life=this.life,turn=++this.turn,leap=this.leaps,calls=this.calls,stale=()=>life!==this.life||turn!==this.turn,p=this.pose(),began=this.clock(),full=began-this.fullAt>1900,fast=p.speed>9.4&&began-this.travelled>740,travel=leap!==this.leapt_||p.place!==this.lastPlace||fast;this.beganAt=began;if(travel)this.travelled=began;
  try{
   const r=(n:number,k:number)=>Math.round(n*k)/k,s=readSync(await this.ask('sync',{place:plainPlace(wirePlace(p)),x:r(p.x,100),y:r(p.y,100),z:r(p.z,100),yaw:wireYaw(p.yaw,p.turns),speed:r(Math.min(20,p.speed),10),act:p.act,look:this.look,away:this.hidden(),travel,since:this.cursor,full,rev:this.snap.shared?.rev??0}));
   if(stale())return;if(!s)throw Error('Unexpected answer');
   this.leapt_=leap;this.lastPlace=p.place;if(full)this.fullAt=began;this.failures=0;this.rejoins=0;this.took(s,this.clock()-began,p,travel,calls===this.calls);
  }catch(e){
   if(stale())return;const m=e instanceof Error?e.message:'',v=verdict(m);
   if(v==='wait'){this.busy=false;this.run(200);return}
   if(v==='end'){this.over(ending(m));return}
   this.failures++;if(this.snap.phase!=='reconnecting')this.put({phase:'reconnecting'});
   if(v==='rejoin'&&this.snap.world&&this.rejoins++<6)try{const r=readEntered(await this.ask('enter',{world:this.snap.world,rejoin:true}));if(stale())return;if(r){this.busy=false;this.began(r,true);return}}catch(x){if(!stale()&&verdict(x instanceof Error?x.message:'')==='end'){this.over('This world was closed, or you are playing on another device.');return}}
  }finally{if(turn===this.turn)this.busy=false}
  if(!stale())this.run(this.failures?Math.min(4000,400*2**Math.min(4,this.failures)):this.again?90:rest(pace({hidden:this.hidden(),setup:this.setup||this.snap.call?.state==='ringing',me:p,peers:this.snap.peers}),this.clock()-began));
 }
 private took(s:Synced,trip:number,sent:Pose,travel:boolean,callNews=true){
  if(this.line?.up){this.news(s,callNews);return}
  this.cursor=Math.max(this.cursor,s.cursor);const local=this.clock(),o=local-trip/2-s.now;this.offset=this.offset===null||Math.abs(o-this.offset)>2000?o:this.offset+(o-this.offset)*.1;
  const seen=new Set(s.peers.map(p=>p.id)),peers=s.full?s.peers:[...s.peers,...this.snap.peers.filter(p=>!seen.has(p.id))];
  for(const p of s.peers){let t=this.tracks.get(p.id);if(!t)this.tracks.set(p.id,t=new Track());t.add(p,p.at+this.offset,false,local)}
  if(s.full)for(const id of this.tracks.keys())if(!seen.has(id))this.tracks.delete(id);
  // A call this traveller ended stays ended here, whatever an older answer says; the server is told again until it agrees.
  let call=callNews?s.call:this.snap.call;if(call&&call.id===this.dead&&call.state!=='ended'){call=null;void this.quick('hangup',{call:this.dead}).catch(()=>{/* asked again with the next update */})}
  const have=new Set(this.snap.chat.map(c=>c.n)),fresh=s.chat.filter(c=>!have.has(c.n)&&!this.hushed.has(c.from)),ids=new Set(fresh.map(c=>c.id).filter(Boolean)),said=this.snap.chat.filter(c=>Number.isInteger(c.n)||!ids.has(c.id));
  if(!travel&&sent.place===s.at.place&&Math.hypot(sent.x-s.at.x,sent.z-s.at.z)>6)this.onPulled(s.at);
  this.put({phase:'live',peers:peers.sort((a,b)=>a.name.localeCompare(b.name)),call,roundTrip:trip,synced:local,...(fresh.length?{chat:[...said,...fresh].sort((a,b)=>a.n-b.n).slice(-200)}:{}),...(s.shared?{shared:s.shared}:{})});
  for(const g of s.signals)if(g.n>this.signalled){this.signalled=g.n;this.onSignal(g)}
 }
 /** Straight from a traveller we are talking to: smoother, but only believed while it agrees with the server. */
 direct(from:string,p:Pose){const q=this.snap.peers.find(x=>x.id===from);if(!q||q.place!==p.place||Math.hypot(q.x-p.x,q.z-p.z)>25)return;let t=this.tracks.get(from);if(!t)this.tracks.set(from,t=new Track());t.add(p,this.clock(),true)}
 private over(why:string){this.hangUp();this.life++;this.busy=false;this.timers.clear(this.timer);this.tracks.clear();this.put({...BLANK,ended:why})}
 async leave(){const was=this.snap.phase;this.holding=false;this.hangUp();this.life++;this.busy=false;this.timers.clear(this.timer);this.tracks.clear();this.put({...BLANK});if(was==='live'||was==='reconnecting')await this.ask('leave',{}).catch(()=>{/* silence removes us within seconds */})}
 async close(){await this.ask('close',{});this.over('You closed this world.')}
 /** Back from sleep or a network change: a request that has hung for a while is given up, not waited for. */
 wake(){if(this.snap.phase!=='reconnecting'&&this.snap.phase!=='live')return;this.line?.wake();if(this.line?.up)return;if(this.busy&&this.clock()-this.beganAt>2500){this.turn++;this.busy=false}if(!this.busy)this.run(0)}
 private async quick(action:string,data:Record<string,unknown>){
  const life=this.life,began=this.clock();this.calls++;try{const s=readSync(await this.ask(action,{...data,since:this.cursor}));if(life!==this.life)return;if(s)this.took(s,this.clock()-began,this.pose(),true)}finally{this.calls++}this.nudge()}
 /** Sending the same words again after a lost answer keeps the same id, so nobody reads them twice. */
 /** A word that meets a break in the line is sent again for a while. It keeps its id, so it is never said twice. */
 async say(text:string,scope:Scope,to?:string):Promise<boolean>{
  const key=[scope,to??'',text].join('\n'),life=this.life;if(this.draft.key!==key)this.draft={key,id:crypto.randomUUID()};const id=this.draft.id;let r:{sent?:boolean}|null=null;
  for(let n=0;;n++)try{r=await this.ask('say',{id,text,scope,...(to?{to}:{})}) as {sent?:boolean};break}
   catch(e){if(n>=8||life!==this.life||!/fetch|network|load failed|timed? ?out|abort|Join a world first/i.test(e instanceof Error?e.message:''))throw e;await new Promise<void>(ok=>{this.timers.set(ok,Math.min(3000,400*2**n))})}
  if(r?.sent&&this.line?.up&&this.snap.me)this.line_({n:0,id,from:this.snap.me,name:this.snap.name??'',mine:true,at:Math.round(this.line.now()),text:text.trim(),scope,to:to??null});if(this.draft.id===id)this.draft={key:'',id:''};this.nudge();return r?.sent===true}
 signal=(to:string,type:SignalType,data:Record<string,unknown>)=>this.ask('signal',{to,type,data});
 voice=(mode:VoiceMode,muted:boolean)=>this.ask('voice',{mode,muted});
 call=(to:string)=>this.quick('call',{to});answer=(call:string,accept:boolean)=>this.quick('answer',{call,accept});
 /** Ends here first, then on the server: no connection is needed to stop talking. */
 async hangup(call:string){this.dead=call;const c=this.snap.call;if(c?.id===call&&c.state!=='ended')this.put({call:{...c,state:'ended',reason:c.state==='active'?'ended':'cancelled'}});await this.quick('hangup',{call}).catch(()=>{/* said again with the next update */})}
 /** Takes a block back. The id comes from the list at home. */async unblock(person:string):Promise<Home>{const h=readHome(await this.ask('unblock',{person}));if(!h)throw Error('Unexpected answer');this.fullAt=0;this.nudge();return h}
 befriend=(to:string)=>this.ask('befriend',{to});invite=(contact:string)=>this.ask('invite',{contact});
 async block(to:string){await this.ask('block',{to});this.tracks.delete(to);this.put({peers:this.snap.peers.filter(p=>p.id!==to),chat:this.snap.chat.filter(c=>c.from!==to)});this.fullAt=0;this.nudge()}
 report=(to:string,reason:string)=>this.ask('report',{to,reason});async remove(to:string){await this.ask('remove',{to});this.fullAt=0;this.nudge()}
 private async world(action:string,data:Record<string,unknown>){const life=this.life,s=readShared(await this.ask(action,data));if(s&&life===this.life&&s.rev>=(this.snap.shared?.rev??0))this.put({shared:s})}
 tend=(bed:number,crop:string)=>this.world('tend',{bed,crop});step=(activity:string,step:string)=>this.world('step',{activity,step});
 place=(p:{piece:string;x:number;z:number;turn:number})=>this.world('place',p);take=(id:string)=>this.world('take',{id});
 guide=(g:{waypoint?:Omit<Waypoint,'by'>|null;note?:string})=>this.world('guide',g);
}
