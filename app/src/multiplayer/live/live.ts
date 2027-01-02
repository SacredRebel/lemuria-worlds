// One player's whole live session: the connection, the voice and what they have chosen. It lives above the routes, so
// walking from the open land into a house keeps the world, the conversation and the call.
import {askInGame} from '../../game/new-menu/side';
import {BLANK,LiveClient,MENU,type Ask,type EnterBy,type Snapshot} from './live-client';
import {readPose,type Act,type Call,type Home,type Peer,type Pose,type Scope,type VoiceMode} from './protocol';
import {placeRoute} from './places';import {mild,shownName} from './words';import {every} from './steady';
import {HEAR,mixFor,partners} from './voice-rules';
import {Voice,type TalkMode} from './voice';import {ARRIVED_MS,aside,patience} from './apart';
import {isGesture,readBody,type Body} from './people-link';import {moveNumber} from '../shared/moves';import {REACH,type Reach} from '../shared/wire';import type {Together} from '../shared/together';
export type Choices={talk:TalkMode;echo:boolean;noise:boolean;gain:boolean;radius:number;stereo:boolean;device:string;output:string;large:boolean;names:boolean;sounds:boolean;/** Who may call, write privately or ask for something (wire.ts). */reach:Reach;/** Plain words instead of rude ones, in what others write. */mild:boolean;/** Has been told once that a direct call can show an internet address. */told:boolean};
export const CHOICES:Choices={talk:'open',echo:true,noise:true,gain:true,radius:HEAR,stereo:true,device:'',output:'',large:false,names:true,sounds:true,reach:'friends',mild:true,told:false};
/** The voice a call interrupted, to return to afterwards. */
type Before={mode:VoiceMode;listening:boolean};
const offline=(e:unknown)=>/fetch|network|load failed|timed? ?out|abort/i.test(e instanceof Error?e.message:'');
/** So long the line may be silent before it is mentioned. */
const ADRIFT_MS=8000;
const KEY='lemuria:live-choices:v1',RESUME='lemuria-account-live',RESUME_MS=15*60_000,LOOK_MS=2500;
export function readChoices(raw:string|null):Choices{try{const v=JSON.parse(raw??'{}');const b=(k:keyof Choices)=>typeof v[k]==='boolean'?v[k]:CHOICES[k];return{...CHOICES,talk:['open','push','auto'].includes(v.talk)?v.talk:'open',echo:b('echo'),noise:b('noise'),gain:b('gain'),stereo:b('stereo'),large:b('large'),names:b('names'),sounds:b('sounds'),mild:b('mild'),told:b('told'),reach:REACH.includes(v.reach)?v.reach:'friends',radius:Number.isFinite(v.radius)?Math.max(6,Math.min(24,v.radius)):HEAR,device:typeof v.device==='string'?v.device.slice(0,200):'',output:typeof v.output==='string'?v.output.slice(0,200):''}as Choices}catch{return CHOICES}}
export type Arrival={place:string;/** Which part of it, where a world has several. */run?:string;x:number;y?:number;z:number;label:string;/** The person they are going to. */who?:string;/** This very spot, not one beside it: nobody else stands there. */exact?:boolean};
const REACHED='lemuria-live-reach';const keepReach=(r:Reach)=>{try{localStorage.setItem(REACHED,r)}catch{/* told again next time */}},sentReach=()=>{try{return localStorage.getItem(REACHED)}catch{return null}};
export type Note={id:number;text:string};
/** What an open world tells us about itself. */
/** Strict, because it was stored: a place, and three numbers of this land. */
export const spot=(v:unknown):Arrival|null=>{if(!Array.isArray(v)||v.length!==4||typeof v[0]!=='string')return null;const[place,x,y,z]=v as [string,number,number,number];return[x,y,z].every(n=>typeof n==='number'&&Math.abs(n)<5000)?{place,x,y,z,label:'where you stood',exact:true}:null};
export type Scene={pose:()=>Pose;yaw:()=>number;room?:(q:{x:number;y:number;z:number})=>string|null;pull?:(at:{x:number;z:number})=>void;/** A few steps to the side, without a word about it. */stand?:(at:{x:number;z:number})=>void;/** The player's own body does a recorded move, turned or set to a spot where that is part of it. Null: nothing any more. */perform?:(move:string|null,how:Perform)=>void};
export type Perform={yaw?:number;x?:number;z?:number;/** From the hips up: the legs walk on. */upper?:boolean};
export type Tab='people'|'chat'|'voice'|'do'|'world';
export class Live{
 client:LiveClient;voice:Voice;mode:VoiceMode='off';listening=false;home:Home|null=null;choices:Choices;notes:Note[]=[];arrival:Arrival|null=null;arriveBy:string|null=null;private lookUntil=0;volumes=new Map<string,number>();
 open=false;tab:Tab='people';typing=false;read=0;busy='';version=0;go:(route:string)=>void=()=>{};way:(route:string)=>boolean=()=>false;
 private listeners=new Set<()=>void>();private scene:Scene|null=null;private held=new Set<string>();private timers:number[]=[];private before:Before|null=null;private owed=false;private callWas:Call|null=null;private noteId=0;private known=new Map<string,string>();private lastPose=0;private seenChat=0;private waypointWas='';private doneWas:string|null=null;private readonly undo:(()=>void)[]=[];
 constructor(ask:Ask){
  try{this.choices=readChoices(localStorage.getItem(KEY))}catch{this.choices=CHOICES}
  this.client=new LiveClient(ask);
  this.voice=new Voice({send:(to,t,d)=>this.client.signal(to,t,d),changed:()=>this.changed(),ice:()=>this.client.ice,lost:why=>{this.say(why);this.tellVoice()},pose:(from,raw)=>{const b=readBody(raw);if(b){this.looks.set(from,b);return}const p=readPose(raw);if(p)this.client.direct(from,p)}});
  this.client.reach=this.choices.reach;this.voice.talk=this.choices.talk;this.voice.outputId=this.choices.output;
  this.client.source=()=>this.scene?.pose()??MENU;this.client.onSignal=s=>void this.voice.receive(s);this.client.onPulled=at=>this.scene?.pull?.(at);
  this.client.onEntered=again=>{if(again&&this.mode!=='off')this.tellVoice()};
  // The fast way to the others is gone for longer than a blink: one calm line, and one when it is back.
  let rest=0,said=false;this.client.onWay=way=>{if(way==='room')void this.meet();window.clearTimeout(rest);if(way==='base')rest=window.setTimeout(()=>{/* a world that was loading wakes late: give it a moment to answer */rest=window.setTimeout(()=>{if(this.inside){said=true;this.say('The fast connection is resting. Play on; it returns by itself.')}},1500)},2000);else if(said){said=false;this.say('The fast connection is back.')}};this.undo.push(()=>window.clearTimeout(rest));
  this.undo.push(this.client.subscribe(()=>this.took()));
  this.undo.push(every(()=>this.beat(),66));
  const wake=()=>{this.client.wake()},gone=()=>this.keep(),show=()=>{if(!document.hidden){this.forget();wake()}else{this.keep();this.client.nudge()}},shown=()=>{if(this.inside)this.forget();wake()};window.addEventListener('pagehide',gone);window.addEventListener('online',wake);document.addEventListener('visibilitychange',show);window.addEventListener('pageshow',shown);
  this.undo.push(()=>{window.removeEventListener('online',wake);document.removeEventListener('visibilitychange',show);window.removeEventListener('pageshow',shown);window.removeEventListener('pagehide',gone)});
 }
 subscribe=(f:()=>void)=>{this.listeners.add(f);return()=>{this.listeners.delete(f)}};stamp=()=>this.version;
 changed(){this.version++;for(const f of this.listeners)f()}
 get snap():Snapshot{return this.client.snap}get inside(){return this.snap.phase==='live'||this.snap.phase==='reconnecting'}
 me():Pose{return this.client.pose()}
 /** The other people in a place, where they are drawn on this screen. Doors open for them there. */
 bodies(place:string):{x:number;y:number;z:number}[]{return this.inside?this.snap.peers.flatMap(p=>{const at=p.place===place?this.client.tracks.get(p.id)?.seen:null;return at&&at.place===place?[at]:[]}):[]}
 enterScene(s:Scene){this.scene=s;this.arrivedAt=Date.now();this.onSpot.clear();this.client.leapt();return()=>{if(this.scene===s){this.rests=s.pose().place;this.scene=null;this.client.leapt()}}}
 leapt(){this.arrivedAt=Date.now();this.client.leapt()}
 private arrivedAt=0;private onSpot=new Map<string,number>();
 /** Two people sent to the same door stand on the same spot: soon after arriving, one of them takes a step to the side. */
 private makeRoom(){
  const s=this.scene,go=s?.stand??s?.pull,now=Date.now(),mine=this.snap.me;if(!s||!go||!mine||this.snap.phase!=='live'||now-this.arrivedAt>ARRIVED_MS)return;const me=s.pose();if(me.speed>.2||me.act!=='idle')return;
  const here=this.snap.peers.filter(p=>p.place===me.place&&!this.holds(p.id)).map(p=>{const t=this.client.tracks.get(p.id)?.at(now);return{id:p.id,x:t?.x??p.x,z:t?.z??p.z}});
  for(const id of this.onSpot.keys())if(!here.some(p=>p.id===id&&aside(me,[p],0)))this.onSpot.delete(id);
  for(const p of here)if(aside(me,[p],0)&&!this.onSpot.has(p.id))this.onSpot.set(p.id,now);
  if(![...this.onSpot].some(([id,t])=>now-t>=patience(mine,id)))return;const to=aside(me,here,mine.charCodeAt(0)%8);this.onSpot.clear();if(to){go(to);this.client.leapt()}
 }
 /** What people do together (shared/together.ts): fetched once the room server is there. */together:Together|null=null;
 private async meet(){if(this.together)return;try{const m=await import('../shared/together');if(!this.together&&!this.gone){this.together=new m.Together(this);this.changed()}}catch{/* playing on without it */}}private gone=false;
 perform(move:string|null,how:Perform={}){this.scene?.perform?.(move,how);this.showGesture(move)}
 /** Both hands hold something, for everybody to see. */
 /** Somebody who carries with another one turns to what is between them as soon as both stand. */
 turn(yaw:number){this.scene?.perform?.('act-carry-box',{upper:true,yaw});this.client.nudge()}
 carry(on:boolean){this.client.holding=on;this.scene?.perform?.(on?'act-carry-box':null,{upper:true});this.client.nudge()}
 /** The number of a winged animal (beasts.ts has the same order). */wing=(id:string)=>['dragon','pegasus','unicorn','eagle'].indexOf(id)+1;
 /** Whether this player and that one are in a move for two, so close together on purpose. */holds:(id:string)=>boolean=()=>false;
 say(text:string){if(this.notes.at(-1)?.text===text)return;const id=++this.noteId;this.notes=[...this.notes.slice(-2),{id,text}];this.changed();window.setTimeout(()=>{this.notes=this.notes.filter(n=>n.id!==id);this.changed()},7000)}
 choose(p:Partial<Choices>){this.choices={...this.choices,...p};try{localStorage.setItem(KEY,JSON.stringify(this.choices))}catch{/* kept for this visit */}if(p.talk)this.voice.setTalk(p.talk);if(p.reach){this.client.reach=p.reach;void this.tellReach();this.follow()}if(p.output!==undefined)void this.voice.output(p.output);this.changed()}
 /** Its page stands in the menu (game/new-menu); the menu says how to bring it up. */ present:(on?:boolean)=>void=()=>{};
 /** Out of the menu and into the world: the one behind the menu, or the open land when there is none. */
 /** The place this player stands in, also while it rests under the menu. */
 get at():string|null{if(this.scene)return this.scene.pose().place;const r=this.rests&&placeRoute(this.rests);return r&&r===location.pathname+(r.includes('?')?location.search:'')?this.rests:null}private rests:string|null=null;
 private intoWorld(){if(this.at)this.present(false);else this.go('/worlds/living-earth')}
 /** Opened from the land: the keyboard starts on the page, not at the top of the menu. */jump=false;
 show(tab?:Tab){this.jump=true;if(tab)this.tab=tab;if(this.tab==='chat')this.read=this.lastChat();this.changed();void this.refresh();this.present()}
 /** The page is on the screen, or it is not. */ seen(on:boolean){this.open=on;if(on&&this.tab==='chat')this.read=this.lastChat();this.changed();if(on)void this.refresh()}
 lastChat(){const c=this.snap.chat;return c.length?c[c.length-1].n:0}
 get unread(){return this.snap.chat.filter(c=>c.n>this.read&&!c.mine).length}
 markRead(){const n=this.lastChat();if(n!==this.read){this.read=n;this.changed()}}
 /** Runs one request and says plainly what went wrong. */
 async run<T>(what:string,f:()=>Promise<T>):Promise<T|undefined>{if(this.busy===what)return;this.busy=what;this.changed();try{return await f()}catch(e){const m=e instanceof Error?e.message:'';this.say(offline(e)?'No connection. Try again in a moment.':/lemuria_live_v1|schema cache/.test(m)?'Playing together is not installed on this Playground yet.':m==='Slow down'?'One moment, then try again.':m==='This world is full'?'This world is full right now. Try again when somebody has left.':m==='That world is not available'?'That world does not open. Check the code, or ask a friend to invite you.':m?m+(/[.!?]$/.test(m)?'':'.'):'That did not work. Try again.');return undefined}finally{this.busy='';this.changed()}}
 // Ignore stale home reads that began before a profile write, including the periodic refresh.
 private homeRead=0;private homeWrites=0;
 async refresh(){if(this.homeWrites)return;const read=++this.homeRead;try{const home=await this.client.home();if(read===this.homeRead&&!this.homeWrites){this.home=home;this.changed();void this.agreeReach(home)}}catch{/* shown when they act */}}
 /** Playground keeps the same choice and holds to it, also where no room server is. A choice made here is sent until it has arrived;
  *  after that the account leads, so that what was chosen on the phone also counts on the computer. */
 private async tellReach(){const reach=this.choices.reach;try{const h=await this.savePrefs({reach});if(h.me.reach===reach)keepReach(reach)}catch{/* again with the next look at home */}}
 private agreed=false;
 private async agreeReach(home:Home){const now=this.choices.reach,there=home.me.reach;if(!there){if(!this.agreed){this.agreed=true;await this.tellReach()}return}this.agreed=true;if(there===now){keepReach(now);return}if(sentReach()===now)this.choose_({reach:there});else await this.tellReach()}
 private choose_(p:{reach:Reach}){this.choices={...this.choices,...p};try{localStorage.setItem(KEY,JSON.stringify(this.choices))}catch{/* kept for this visit */}keepReach(p.reach);this.client.reach=p.reach;this.follow();this.changed()}
 async unblock(person:string){this.homeWrites++;++this.homeRead;try{this.home=await this.client.unblock(person);this.changed()}finally{this.homeWrites--}}
 async savePrefs(p:Parameters<LiveClient['prefs']>[0]){this.homeWrites++;++this.homeRead;try{const home=await this.client.prefs(p);this.home=home;this.changed();return home}finally{this.homeWrites--;if(!this.homeWrites)void this.refresh()}}
 // ---- Entering and leaving ----
 async join(by:EnterBy,near:string|null,takeover=false){
  await this.hush();try{await this.client.enter(by,takeover)}catch(e){if(e instanceof Error&&/another device/.test(e.message)&&!takeover){if(await askInGame({name:'Play together',text:'You are already in a shared world in another tab or on another device. Move here instead?',yes:'Move here',no:'Leave it there',icon:'people'}))return this.join(by,near,true);return}throw e}
  this.arriveBy=near??'';this.lookUntil=Date.now()+LOOK_MS;window.setTimeout(()=>{if(!this.gone&&this.arriveBy!==null)this.took()},LOOK_MS+20);this.open=false;this.changed();
 }
/** Asks which public square to enter. Null while the squares are closed. */ square:(()=>Promise<string>)|null=null;
 /** To the square: friends land together, otherwise where most people are. It may fill up on the way, so it asks twice. */
 async toSquare(){for(let i=0;;i++){const world=await this.square!();try{await this.join({world},null);break}catch(e){if(i||!(e instanceof Error&&/full/.test(e.message)))throw e}}if(this.inside)this.travel({place:'sanctuary',x:0,z:62,label:'the Sanctuary square'})}
 async start(o:{title:string;kind:'invited'|'friends';guided:boolean},takeover=false):Promise<void>{
  await this.hush();try{await this.client.create(o,takeover)}catch(e){if(e instanceof Error&&/another device/.test(e.message)&&!takeover){if(await askInGame({name:'Play together',text:'You are already in a shared world in another tab or on another device. Move here instead?',yes:'Move here',no:'Leave it there',icon:'people'}))return this.start(o,true);return}throw e}
  this.fresh=true;this.changed();void this.refresh();this.intoWorld();
 }
 /** The code of a world this player just started, to give to a friend: until somebody comes, or it is put away. */get codeToGive():string|null{return this.fresh&&this.inside&&!this.snap.peers.length?this.snap.shared?.code??null:null}fresh=false;
 async leave(){this.fresh=false;this.quiet();this.forget();await this.client.leave();void this.refresh()}
 /** Written only as the page goes away. While it is open nothing is stored, so a duplicated tab has nothing to resume. */
 private keep(){try{if(this.inside&&this.snap.world)sessionStorage.setItem(RESUME,JSON.stringify({world:this.snap.world,conn:this.client.conn,at:Date.now(),stood:this.stood()}))}catch{/* no resume after a reload */}}
 /** Where somebody stood when the page went away, in the places that can set them down on that very spot again. */
 private stood(){const p=this.me();return p.place==='earth'||p.place==='sanctuary'?[p.place,p.x,p.y,p.z]:null}
 private forget(){try{sessionStorage.removeItem(RESUME)}catch{/* fine */}}
 /** After a reload: back into the same world, with voice off until the player turns it on again. */
 async resume(){let w='',conn:string|null=null,stood:unknown=null;try{const v=JSON.parse(sessionStorage.getItem(RESUME)??'null');if(v&&Date.now()-v.at<RESUME_MS&&typeof v.world==='string'){w=v.world;conn=typeof v.conn==='string'?v.conn:null;stood=v.stood}}catch{/* nothing to resume */}this.forget();if(!w||this.snap.phase!=='off')return;this.client.conn=conn;
  for(let n=0;n<3;n++)try{await this.client.enter({world:w});const s=spot(stood);if(s&&!this.arrival&&placeRoute(s.place)===location.pathname){this.arrival=s;this.changed()}this.say('You are back in '+(this.snap.shared?.title??'the shared world')+'. Voice is off until you turn it on.');return}catch(e){if(/another device/.test(e instanceof Error?e.message:'')){this.say('You are playing in another tab or on another device. Join from Play together to move here.');break}if(!offline(e))break;await new Promise(r=>setTimeout(r,900))}}
 dispose(){this.gone=true;this.together?.dispose();this.voice.stop();void this.client.leave();this.timers.forEach(t=>window.clearInterval(t));this.undo.forEach(f=>f());this.listeners.clear()}
 /** Travel the player asked for: straight there, a few steps from the person or place. */
 travel(a:Arrival){const r=placeRoute(a.place);if(!r){this.say(a.label+' is in the menus right now.');return}this.arrival=a;this.open=false;this.changed();if(this.at!==a.place)this.go(r);else this.present(false)}
 travelTo(p:Peer){this.travel({place:p.place,run:p.run,x:p.x,y:p.y,z:p.z,label:p.name,who:p.id})}
 takeArrival(place:string):Arrival|null{const a=this.arrival;if(!a||a.place!==place)return null;this.arrival=null;return a}
 gesture(act:Act){this.client.gesture(act,act==='sit'?3_600_000:act==='dance'?9000:4000);this.changed()}
 stand(){this.client.doing=null;this.client.gesture('idle',0);this.changed()}
 get sitting(){return this.inside&&this.me().act==='sit'}
 // ---- Voice ----
 private mic(){return{device:this.choices.device||undefined,echo:this.choices.echo,noise:this.choices.noise,gain:this.choices.gain}}
 private quiet(){this.mode='off';this.before=null;this.listening=false;this.held.clear();this.voice.stop();this.client.setup=false}
 /** Voice was agreed to among the people of one world. Going to another closes the microphone and forgets what to go back to. */
 private async hush(){
  if(!this.inside||(this.mode==='off'&&!this.before&&!this.voice.hasMic))return;const c=this.snap.call;this.quiet();this.changed();
  if(c&&c.state!=='ended')await this.client.hangup(c.id);this.quiet();await this.client.voice('off',false).catch(()=>{/* leaving says the same */});
 }
 async talk(mode:'off'|'near'|'party',listenOnly=false){
  if(mode==='off'){const was=this.mode;if(this.snap.call&&this.snap.call.state!=='ended')void this.client.hangup(this.snap.call.id);this.quiet();this.changed();if(was!=='off')this.tellVoice();return}
  if(this.snap.call&&this.snap.call.state!=='ended')throw Error('End your call first');
  await this.voice.start(listenOnly?null:this.mic());this.listening=listenOnly;this.voice.only=null;this.before=null;
  try{await this.client.voice(mode,this.voice.muted||listenOnly)}catch(e){this.quiet();throw e}this.mode=mode;this.client.nudge();this.changed();
 }
 /** Opens the microphone for a call with one person. Someone who only listens to a group is heard by that person alone. */
 private async ready(who:string,listenOnly:boolean):Promise<boolean>{
  const before:Before=this.before=this.mode==='near'||this.mode==='party'?{mode:this.mode,listening:this.listening}:{mode:'off',listening:false};
  this.voice.only=this.before.mode!=='off'&&this.before.listening?who:null;await this.voice.start(listenOnly?null:this.mic());if(this.before!==before)return false;this.listening=listenOnly;return true;
 }
 /** Back to the voice from before the call, with the microphone exactly as it was then. */
 private restore(){const b=this.before??{mode:'off' as const,listening:false};if(b.mode==='off')this.quiet();else{if(b.listening)void this.voice.start(null);this.voice.only=null;this.mode=b.mode;this.listening=b.listening;this.before=null}this.tellVoice();this.changed()}
 /** Others see this traveller's voice badge. If the message is lost it is sent again once the connection is back. */
 private tellVoice(){this.owed=false;if(!this.inside)return;void this.client.voice(this.mode,this.mode!=='off'&&(this.voice.muted||!this.voice.hasMic)).then(()=>this.client.nudge(),e=>{if(offline(e))this.owed=true})}
 async call(p:Peer){
  if(this.snap.call&&this.snap.call.state!=='ended')throw Error('End your call first');
  try{if(!await this.ready(p.id,false)||!this.inside)throw Error('The call did not start');if(!this.choices.told)this.choose({told:true});await this.client.call(p.id)}catch(e){if(this.before)this.restore();throw e}
 }
 async answer(yes:boolean,listenOnly=false){
  const c=this.snap.call;if(!c||c.state!=='ringing'||c.outgoing)return;if(!yes){await this.client.answer(c.id,false);return}
  // The browser may ask about the microphone for a long time. If the call has gone by then, the microphone closes again.
  const over=()=>{const n=this.snap.call;return!n||n.id!==c.id||n.state==='ended'};
  try{if(!await this.ready(c.with,listenOnly))return;if(over()){this.restore();return}if(!this.choices.told)this.choose({told:true});await this.client.answer(c.id,true)}catch(e){if(this.before)this.restore();throw e}
  if(over()&&this.before)this.restore();
 }
 async hangup(){const c=this.snap.call;if(c&&c.state!=='ended')await this.client.hangup(c.id)}
 mute(m=!this.voice.muted){this.voice.setMuted(m);if(this.mode!=='off')this.tellVoice()}
 async device(id:string){this.choose({device:id});if(this.voice.hasMic)await this.voice.start(this.mic())}
 async remic(p:Partial<Choices>){this.choose(p);if(this.voice.hasMic)await this.voice.start(this.mic())}
 volume(id:string,v:number){this.volumes.set(id,v);this.changed()}
 async say_(text:string,scope:Scope,to?:string){const sent=await this.client.say(text,scope,to);if(!sent)this.say(scope==='near'?'Nobody is close enough to hear that.':scope==='direct'?(this.snap.peers.some(p=>p.id===to&&!p.friend)?'They only take private messages from friends.':'That traveller is not here now.'):'You are the only one here.');return sent}
 /** What somebody wrote, with rude words covered unless the player wants them. Their own words stay theirs. */
 read_(m:{text:string;mine:boolean}){return m.mine||!this.choices.mild?m.text:mild(m.text)}
 private chime(){if(!this.choices.sounds)return;try{const c=new AudioContext(),t=c.currentTime;for(const[i,f]of[523,659].entries()){const o=c.createOscillator(),g=c.createGain();o.frequency.value=f;g.gain.setValueAtTime(0,t+i*.16);g.gain.linearRampToValueAtTime(.06,t+i*.16+.02);g.gain.exponentialRampToValueAtTime(.0001,t+i*.16+.5);o.connect(g).connect(c.destination);o.start(t+i*.16);o.stop(t+i*.16+.55)}window.setTimeout(()=>void c.close(),1200)}catch{/* silent is fine */}}
 // ---- Following the server ----
 private adrift=0;private adriftSaid=false;
 private took(){
  const s=this.snap,c=s.call,was=this.callWas;this.callWas=c;
  if(s.phase==='off'){if(this.mode!=='off'||this.voice.hasMic||this.voice.links.size)this.quiet();if(s.ended){this.say(s.ended);this.forget()}this.known.clear();this.seenChat=0;this.waypointWas='';this.doneWas=null}
  if(s.phase==='live'&&this.owed)this.tellVoice();
  // A long silence of the line: one calm sentence, and one when it is over.
  if(s.phase==='reconnecting'){this.adrift||=Date.now();if(!this.adriftSaid&&Date.now()-this.adrift>ADRIFT_MS){this.adriftSaid=true;this.say('There is no connection right now. Play on: you return to your friends by itself as soon as it is back.')}}
  else{if(this.adriftSaid&&s.phase==='live')this.say('The connection is back. You are where you were.');this.adrift=0;this.adriftSaid=false}
  if(c?.state==='active'&&this.mode!=='call'){this.mode='call';this.tellVoice()}
  if(c?.state==='ringing'&&(was?.id!==c.id)&&!c.outgoing)this.chime();
  if(c?.state==='ended'&&was&&was.id===c.id&&was.state!=='ended')this.finished(c,was);
  else if(!c&&was&&was.state!=='ended'&&s.phase==='live')this.finished({...was,state:'ended',reason:'ended'},was);
  if(s.phase==='live'){
   const now=new Map(s.peers.map(p=>[p.id,p.name]));if(s.synced){if(this.known.size||s.me===this.metAs)for(const[id,n]of now)if(!this.known.has(id))this.say(n+' joined.');for(const[id,n]of this.known)if(!now.has(id))this.say(n+' left.');this.known=now;this.metAs=s.me}
   const last=this.lastChat();if(last>this.seenChat){if(this.seenChat===0&&s.synced)this.read=Math.max(this.read,s.chat.filter(x=>x.at<Date.now()-20000).reduce((a,x)=>Math.max(a,x.n),0));this.seenChat=last;if(this.open&&this.tab==='chat')this.read=last}
   const w=s.shared?.waypoint,key=w?w.label+w.place+w.x+w.z:'';if(key!==this.waypointWas){if(w&&w.by!==shownName(s.name??''))this.say(w.by+' set a meeting point: '+w.label+'.');this.waypointWas=key}
   const d=s.shared?.done.join()??'';if(this.doneWas!==null&&d.length>this.doneWas.length)this.say('Finished together! A practice keepsake is in your journal under Play together.');this.doneWas=d;
   if(this.arriveBy!==null&&s.synced){const by=this.arriveBy,p=s.peers.find(q=>q.name===by||(by&&q.name.replace(/ \d+$/,'')===by))??(by&&Date.now()<this.lookUntil?undefined:s.peers.find(q=>q.host)??s.peers[0]);
    // The list of people comes a moment after the door has opened: nobody is set down alone before it is there.
    if(p||Date.now()>=this.lookUntil){this.arriveBy=null;if(p&&placeRoute(p.place))this.travelTo(p);else this.intoWorld()}}
  }
  this.follow();this.changed();
 }
 private metAs:string|null=null;
 private finished(c:Call,was:Call){
  const n=c.name,why=c.reason==='declined'?(was.outgoing?n+' cannot talk right now.':''):c.reason==='missed'?(was.outgoing?n+' did not answer.':'You missed a call from '+n+'.'):c.reason==='cancelled'?(was.outgoing?'':n+' stopped calling.'):c.reason==='lost'||c.reason==='left'?n+' left the call.':'Call ended.';if(why)this.say(why);
  if(was.state==='ringing'&&!was.outgoing&&this.mode!=='call'&&!this.before)return;// never answered: their own nearby or party voice never stopped
  this.restore();
 }
 private follow(){const s=this.snap;if(s.phase!=='live'||!s.me)return;const ids=partners(this.mode,this.me(),s.peers,s.call,this.held,this.choices.reach==='everyone');this.held=new Set(ids);this.voice.partners(s.me,ids);this.client.setup=this.voice.settingUp}
 private beats=0;
 /** What each connected traveller really looks like and the gesture they are making, told from one browser to the other (people-link.ts). */
 readonly looks=new Map<string,Body>();body:Body|null=null;private bodySaid='';private bodyKey(){return JSON.stringify(this.body)}
 /** Makes the next gesture visible to everyone connected by voice. */
 readonly moveNumber=moveNumber;
 showGesture(move:string|null){const n=moveNumber(move);this.client.doing=n?{move:n,since:this.client.roomNow()}:null;this.client.nudge();if(this.body)this.body={...this.body,move:move&&isGesture(move)?move:null,n:this.body.n%1e6+1}}
 private beat(){
  if(this.inside&&this.beats%4===0&&Date.now()-this.arrivedAt<ARRIVED_MS)this.makeRoom();if(this.mode==='off')this.beats++;
  if(this.mode==='off'||!this.inside)return;const me=this.me(),now=Date.now();if(++this.beats%4===0)this.follow();
  if(this.voice.links.size){if(now-this.lastPose>60&&me.place!=='menu'){this.lastPose=now;const r=(n:number)=>Math.round(n*100)/100;if(this.body&&this.beats%(this.bodySaid===this.bodyKey()?45:3)===0){this.bodySaid=this.bodyKey();this.voice.pose(this.body)}this.voice.pose({place:me.place,x:r(me.x),y:r(me.y),z:r(me.z),yaw:r(Math.atan2(Math.sin(me.yaw),Math.cos(me.yaw))),speed:r(Math.min(20,me.speed)),act:me.act})}
   const yaw=this.scene?.yaw()??0;for(const id of this.voice.links.keys()){const p=this.snap.peers.find(q=>q.id===id);if(p)this.voice.mix(id,mixFor(this.mode,me,yaw,p,this.client.tracks.get(id)?.at(now)??null,{radius:this.choices.radius,stereo:this.choices.stereo,volume:this.client.hushed.has(id)?0:this.volumes.get(id)??1,room:this.scene?.room}))}}
 }
}
export {BLANK};
