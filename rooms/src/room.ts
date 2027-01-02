// The heart of one shared world: who is here, who sees whom, what is shared. Plain TypeScript: no server, no clock of its own.
// Playground stays the door: this room believes nothing about a person that Playground has not said about that person's token.
import {LOOKS,isId,plainPlace,readEntered,readSync,splitPlace,type Look,type Synced,type VoiceMode} from '../../app/src/multiplayer/live/protocol';
import {LARGE,packMoves,readFromGame,readMine,ROOM_PROTOCOL,SMALL,type AskName,type Body,type Face,type FromGame,type FromRoom,type Moved,type Reach} from '../../app/src/multiplayer/shared/wire';
import {mentions,Things,unnamed,type Change} from '../../app/src/multiplayer/shared/things';
import {KINDS} from '../../app/src/multiplayer/shared/kinds/index';
import type {AnyThing,Json,Where} from '../../app/src/multiplayer/shared/contract';
import {Bucket,paceFor,SAVED,SLACK,TRAVEL_MS} from './pace';
import type {Line,Passport,Store} from './ports';

export const SEAT_MS=60_000,SYNC_MS=5000,SYNC_MIXED=1000,BEAT_MS=100,HELLO_MS=6000,MOST=64,SILENT=8,UNSURE_MS=30_000,/** Longer than Playground keeps a line. */SAID_MS=660_000,ASLEEP_DAYS=180;
const NEAR=40,MIDDLE=100,FAR=250,CROWD=14,QUIET_MS=16_000,QUIET_AWAY_MS=80_000;
type Person={
 i:number;alias:string;name:string;host:boolean;token:string;conn:string;line:Line|null;talk:Talk|null;
 /** Reached through Playground's database instead of this room: seen here, but not served. */outside:boolean;
 place:string;spot:string;body:Body;t:number;n:number;stage:number;look:string;dress:Json|null;reach:Reach;voice:VoiceMode;muted:boolean;voiceAt:number;away:boolean;
 face:number;coarse:number;coarseAt:string;heard:number;lost:number;
 go:Bucket;up:Bucket;journeys:Bucket;wait:{m:Extract<FromGame,{type:'place'}>}|null;
 syncAt:number;syncing:Promise<void>|null;good:number;/** Playground's own time of this person's last position. */heardBy:number;cursor:number;rev:number;known:Where|null;shy:boolean;call:string;
 /** What this person has been told: of faces, positions, things. */faces:Map<number,string>;sent:Int32Array;things:Map<string,number>;thingsAt:number;
};
type Talk={line:Line;from:string;who:Person|null;born:number;frames:Bucket;asks:Bucket;wishes:Bucket;points:Bucket;begs:Bucket;bad:number;busy:boolean;shut:boolean};
export type Stats={people:number;lines:number;things:number;in:number;out:number;frames:number;beats:number;beatMs:number;worstMs:number;asks:number;wishes:number;dropped:number};
const fresh=():Stats=>({people:0,lines:0,things:0,in:0,out:0,frames:0,beats:0,beatMs:0,worstMs:0,asks:0,wishes:0,dropped:0});
const pair=(a:string,b:string)=>a<b?a+b:b+a;
const words=(e:unknown)=>e instanceof Error?e.message:'';
const ENDS=/another device|not available|Sign in required|has ended|not open yet/;
const STAND:Body={x:0,y:0,z:0,yaw:0,turns:0,speed:0,act:'idle',ride:'feet',carry:false,move:0,since:0};

export class Room{
 readonly people=new Map<string,Person>();readonly things:Things;stats=fresh();
 private talks=new Set<Talk>();private seats:(Person|null)[]=Array(256).fill(null);private known=new Map<string,string>();
 /** Pairs that Playground has shown to each other, and pairs that have blocked since. */
 private met=new Set<string>();private friends=new Set<string>();/** When the question was asked whose answer about two people counts: a slower, older answer does not undo it. */private friendsAt=new Map<string,number>();private apart=new Map<string,number>();
 private dirty=new Set<string>();private beats=0;private ready:Promise<void>|null=null;private doors=new Map<string,Bucket>();private shut=false;private watched=0;
 /** The ids of the lines that were passed on, for each sender: a line goes out once, whatever is sent under its id later. */private said=new Map<string,Map<string,number>>();
 constructor(readonly world:string,private o:{store:Store;passport:Passport;now:()=>number;chance?:()=>number;kinds?:readonly AnyThing[];clock?:()=>number;rest?:(ms:number)=>Promise<void>}){
  this.things=new Things(o.kinds??KINDS,{at:a=>this.where(a),meets:(a,b)=>this.meets(a,b),reach:(from,to)=>this.asks(from,to)},o.chance??Math.random);
 }
 /** Reads what this world remembers. Each thing has the copy before it, in case the last one is broken. */
 open():Promise<void>{return this.ready??=(async()=>{const all=await this.o.store.load();for(const[k,v]of all){if(k.startsWith('who:')&&typeof v==='string')this.known.set(k.slice(4),v);else if(k.startsWith('thing:')){const id=k.slice(6);if(this.things.restore(id,v)||this.things.restore(id,all.get('was:'+id)))this.written.set(id,this.things.stored(id))}else if(k.startsWith('was:')&&!all.has('thing:'+k.slice(4)))this.things.restore(k.slice(4),v)}})()}
 private rest(ms:number){return this.o.rest?this.o.rest(ms):new Promise<void>(r=>setTimeout(r,ms))}
 /** Nobody here and nobody at the door: the host may let the room sleep. */
 get asleep(){return this.talks.size===0&&![...this.people.values()].some(p=>!p.outside)}

 /** Somebody was let in here once: there is something to remember. */
 get used(){return this.known.size>0}

 // ---- Lines ----
 join(line:Line,from=''):{frame:(data:string|Uint8Array)=>void;gone:()=>void}{
  const now=this.o.now(),t:Talk={line,from,who:null,born:now,frames:new Bucket(150,60,now),asks:new Bucket(40,12,now),wishes:new Bucket(20,8,now),points:new Bucket(3,.7,now),begs:new Bucket(4,.2,now),bad:0,busy:false,shut:false};
  let waiting=0;for(const x of this.talks)if(!x.who&&!x.busy&&x.from===from)waiting++;// Fifty friends may come from one house at once, and each greets as soon as the line is open; silent ones are not friends.
  if(this.shut||waiting>=SILENT||this.talks.size>=MOST*3){line.close(4003,'full');return{frame:()=>{},gone:()=>{}}}this.talks.add(t);
  return{frame:d=>{try{this.frame(t,d)}catch{this.bad(t)}},gone:()=>this.hungUp(t)};
 }
 private bad(t:Talk){this.stats.dropped++;if(++t.bad>200)this.end(t,'Too many broken messages.',false)}
 private tell(t:Talk|null,m:FromRoom){if(t&&!t.shut)this.push(t,JSON.stringify(m))}
 private push(t:Talk,d:string|Uint8Array){this.stats.out+=d.length;this.stats.frames++;try{t.line.send(d)}catch{/* its end is told separately */}}
 private end(t:Talk,why:string,again:boolean){if(t.shut)return;this.tell(t,{type:'closed',why,again});t.shut=true;this.talks.delete(t);try{t.line.close(again?4001:4002,'')}catch{/* already closed */}}
 private hungUp(t:Talk){this.talks.delete(t);t.shut=true;const p=t.who;if(!p||p.talk!==t)return;this.lose(p)}
 private lose(p:Person){const now=this.o.now();p.line=null;p.talk=null;p.lost=now;p.wait=null;p.body={...p.body,speed:0};p.n++;p.face++;this.save(this.things.gone(p.alias,'lost',now))}
 private frame(t:Talk,d:string|Uint8Array){
  const now=this.o.now();if(t.shut)return;this.stats.in+=d.length;if(d.length>LARGE){this.bad(t);return}if(!t.frames.take(1,now)){this.bad(t);return}const p=t.who;
  if(typeof d!=='string'){if(!p){this.bad(t);return}const m=readMine(d,now);if(!m){this.bad(t);return}p.heard=now;if(m.stage===p.stage)this.walk(p,m.b,Math.max(p.t+1,Math.min(now,Math.max(now-1500,m.t))),now);return}
  const m=readFromGame(d);if(!m||(d.length>SMALL&&!(m.type==='ask'&&m.action==='signal')&&m.type!=='hello')){this.bad(t);return}
  if(m.type==='hello'){if(p||t.busy){this.bad(t);return}t.busy=true;void this.hello(t,m).finally(()=>{t.busy=false});return}
  if(m.type==='ping'){this.tell(t,{type:'pong',t:m.t,now});if(p)p.heard=now;return}if(!p){this.bad(t);return}p.heard=now;
  switch(m.type){
   case'refresh':p.token=m.token;p.shy=false;p.syncAt=Math.min(p.syncAt,now-SYNC_MS+400);return;
   case'place':p.wait={m};this.journey(p,now);return;
   case'look':if(p.look!==m.look||JSON.stringify(p.dress)!==JSON.stringify(m.body)){p.look=m.look;p.dress=m.body;p.face++}return;
   case'away':if(p.away!==m.away){p.away=m.away;p.face++}return;
   case'reach':p.reach=m.reach;return;
   case'point':if(t.points.take(1,now))for(const v of this.viewers(p))if(v.spot===p.spot&&Math.hypot(v.body.x-p.body.x,v.body.z-p.body.z)<150)this.tell(v.talk,{type:'point',from:p.alias,x:m.x,y:m.y,z:m.z});return;
   case'wish':this.wish(p,t,m,now);return;
   case'ask':void this.ask(p,t,m);return;
   case'bye':this.leave(p);return;
  }
 }

 // ---- Coming in ----
 private async hello(t:Talk,m:Extract<FromGame,{type:'hello'}>){
  const now=this.o.now();if(m.v!==ROOM_PROTOCOL){this.end(t,'reload',false);return}if(m.world!==this.world){this.end(t,'That world is not available',false);return}
  let door=this.doors.get(t.from);if(!door)this.doors.set(t.from,door=new Bucket(60,3,now));if(!door.take(1,now)){this.end(t,'Slow down',true);return}
  await this.open();
  const ask=(action:string,data:Record<string,unknown>)=>this.o.passport(m.token,action,{...data,conn:m.conn});
  const pose={place:plainPlace(m.place),x:m.x,y:m.y,z:m.z,yaw:m.yaw,speed:0,act:'idle',look:lookFor(m.look),away:false,travel:true};
  let s:Synced|null,raw:unknown,began=now;
  try{
   // The first answer says who this is. It does not say in which world, so an account that was never seen here proves that once.
   raw=await this.again(()=>ask('sync',{...pose,since:0,full:true,rev:0}));s=readSync(raw);if(!s)throw Error('Unexpected answer');
   if(!this.known.has(s.id)){const e=readEntered(await ask('enter',{world:this.world,rejoin:true}));if(!e||e.world!==this.world||e.id!==s.id||e.conn!==m.conn)throw Error('That world is not available');this.know(s.id,e.name);began=this.o.now();raw=await this.again(()=>ask('sync',{...pose,since:0,full:true,rev:0}));s=readSync(raw);if(!s)throw Error('Unexpected answer')}
  }catch(e){this.end(t,words(e)||'No answer',!ENDS.test(words(e)));return}
  if(t.shut||this.shut)return;const alias=s.id,at=this.o.now();let p=this.people.get(alias);const held=Boolean(p&&!p.outside);
  if(p?.talk){const old=p.talk;old.who=null;this.end(old,p.conn===m.conn?'replaced':'Moved to another device',false)}
  if(!p){const i=this.seats.findIndex((x,k)=>k>0&&!x);if(this.people.size>=MOST||i<0){this.end(t,'This world is full',false);return}p=this.person(i,alias,at);this.people.set(alias,p);this.seats[i]=p}
  Object.assign(p,{token:m.token,conn:m.conn,line:t.line,talk:t,outside:false,name:this.known.get(alias)??p.name,look:m.look,dress:m.body,reach:m.reach,away:false,heard:at,lost:0,wait:null,stage:(p.stage+1)&255,cursor:0,rev:0,shy:false,call:'',syncAt:at,good:at,heardBy:s.now,known:{place:plainPlace(m.place),x:s.at.x,y:m.y,z:s.at.z},faces:new Map(),sent:new Int32Array(256).fill(-1),things:new Map(),thingsAt:0});
  this.put(p,m.place,{...STAND,x:m.x,y:m.y,z:m.z,yaw:turn(m.yaw)},at);p.go.full();p.up.full();t.who=p;
  this.tell(t,{type:'welcome',v:ROOM_PROTOCOL,now:at,me:alias,stage:p.stage,resumed:held,at:{place:p.place,x:p.body.x,y:p.body.y,z:p.body.z}});this.save(this.things.back(alias,at));
  this.seen(p,s,began,at);this.pass(p,raw,s);this.forward(p,at);this.catchUp(p,at);
  // Somebody who was here already asks at once, so that both learn of each other now and not in five seconds.
  for(const q of this.people.values())if(q!==p&&q.talk&&!this.met.has(pair(p.alias,q.alias))){q.syncAt=Math.min(q.syncAt,at-SYNC_MS+250);break}
 }
 private async again<T>(f:()=>Promise<T>):Promise<T>{for(let n=0;;n++)try{return await f()}catch(e){if(n>3||!/Slow down/.test(words(e)))throw e;await this.rest(120+n*200)}}
 private know(alias:string,name:string){if(this.known.get(alias)===name)return;this.known.set(alias,name);this.o.store.write({['who:'+alias]:name},[])}
 private person(i:number,alias:string,now:number):Person{return{i,alias,name:this.known.get(alias)??'',host:false,token:'',conn:'',line:null,talk:null,outside:true,place:'menu',spot:'menu',body:STAND,t:now,n:1,stage:0,look:'default',dress:null,reach:'friends',voice:'off',muted:false,voiceAt:0,away:false,face:1,coarse:1,coarseAt:'',heard:now,lost:0,go:new Bucket(20,10,now),up:new Bucket(40,24,now),journeys:new Bucket(2,1000/TRAVEL_MS,now),wait:null,syncAt:now,syncing:null,good:now,heardBy:0,cursor:0,rev:0,known:null,shy:false,call:'',faces:new Map(),sent:new Int32Array(256).fill(-1),things:new Map(),thingsAt:0}}
 private leave(p:Person){
  const now=this.o.now();if(p.talk){const t=p.talk;t.who=null;t.shut=true;this.talks.delete(t);try{t.line.close(1000,'')}catch{/* closed */}}
  this.save(this.things.gone(p.alias,'left',now));this.people.delete(p.alias);this.seats[p.i]=null;for(const q of this.people.values())q.sent[p.i]=-1;for(const k of this.met)if(k.includes(p.alias))this.met.delete(k);
 }

 // ---- Who sees whom ----
 private where(alias:string):Where|null{const p=this.people.get(alias);return p?{place:p.spot,x:p.body.x,y:p.body.y,z:p.body.z}:null}
 private meets(a:string,b:string){return a===b||this.met.has(pair(a,b))}
 private may(from:string,to:string){const q=this.people.get(to);return Boolean(q&&this.meets(from,to)&&(q.reach==='everyone'||this.friends.has(pair(from,to))))}
 /** To join in with something here: everybody in this world may ask, and a no costs one press. In quiet mode only friends. */
 private asks(from:string,to:string){return this.may(from,to)||Boolean(this.meets(from,to)&&this.people.get(to)?.reach==='friends')}
 /** Nearby voice opens a direct line that shows both internet addresses, so both must want to be reached by the other. */
 private openTo(a:string,b:string){return this.may(a,b)&&this.may(b,a)}
 private viewers(p:Person){return[...this.people.values()].filter(v=>v!==p&&v.talk&&this.meets(v.alias,p.alias))}
 /** What one person's own answer from Playground says about everybody else. Whoever is missing from it is not shown to them, nor they to that person. */
 private seen(p:Person,s:Synced,began:number,now:number){
  const list=new Map(s.peers.map(q=>[q.id,q]));
  for(const q of s.peers){
   const key=pair(p.alias,q.id);if((this.apart.get(key)??-1)>=began)continue;let o=this.people.get(q.id);
   if(!o){if(this.people.size>=MOST)continue;const i=this.seats.findIndex((x,k)=>k>0&&!x);if(i<0)continue;o=this.person(i,q.id,now);this.people.set(q.id,o);this.seats[i]=o}
   if(o.name!==q.name||o.host!==q.host){o.name=q.name;o.host=q.host;o.face++;this.know(q.id,q.name)}
   if(o.voiceAt<began&&(o.voice!==q.voice||o.muted!==q.muted)){o.voice=q.voice;o.muted=q.muted;o.face++}
   // Somebody who plays by way of the database: shown where Playground last saw them.
   if(!o.talk&&(o.outside?q.at>o.t:q.state==='online'&&q.at>o.heardBy+150)){if(!o.outside){o.outside=true;o.lost=0;o.face++}o.t=q.at;o.heard=now;if(o.look!==q.look){o.look=q.look;o.face++}const place=q.run?q.place+':'+q.run:q.place;this.put(o,place,{...STAND,x:q.x,y:q.y,z:q.z,yaw:turn(q.yaw),turns:Math.round(q.yaw/Math.PI/2),speed:q.speed,act:q.act},q.at);if(o.away!==(q.state==='away')){o.away=!o.away;o.face++}}
   else if(o.outside)o.heard=Math.max(o.heard,q.state==='reconnecting'?o.heard:now);
   this.met.add(key);if(began>=(this.friendsAt.get(key)??0)){this.friendsAt.set(key,began);if(q.friend)this.friends.add(key);else this.friends.delete(key)}
  }
  for(const o of this.people.values())if(o!==p&&!list.has(o.alias)&&(o.outside||(o.talk&&o.good<began&&o.good>0))){const key=pair(p.alias,o.alias);if(this.met.delete(key))this.part(p.alias,o.alias,now)}
 }
 private part(a:string,b:string,now:number){this.friends.delete(pair(a,b));this.save(this.things.gone(a,'blocked',now,b));
  // What still names the other is told again, without the name.
  for(const[v,o]of[[a,b],[b,a]]){const p=this.people.get(v);if(p)for(const id of p.things.keys())if(mentions(this.things.all.get(id)?.state,o)){p.things.set(id,-1);this.dirty.add(id)}}}
 /** Playground's own news for one person: chat, calls, the shared world. What the room has delivered already is left out. */
 private pass(p:Person,raw:unknown,s:Synced){
  const r=raw as Record<string,unknown>,events=(Array.isArray(r.events)?r.events as {kind?:string;from?:string}[]:[]).filter(e=>!(e.kind==='signal'&&e.from&&this.people.get(e.from)?.talk));
  const call=JSON.stringify(r.call??null);if(!events.length&&call===p.call&&!s.shared)return;p.call=call;p.cursor=s.cursor;if(s.shared)p.rev=s.shared.rev;this.tell(p.talk,{type:'synced',sync:{...r,peers:[],events} as unknown as Json});
 }
 private sync(p:Person):Promise<void>{return p.syncing??=(async()=>{
  const began=this.o.now(),b=p.body,w=p.known,place=plainPlace(p.place),travel=!w||w.place!==place||Math.hypot(w.x-b.x,w.z-b.z)>9*Math.max(0,began-p.syncAt)/1000+2,line=p.talk;p.syncAt=began;
  try{
   const raw=await this.again(()=>this.o.passport(p.token,'sync',{conn:p.conn,place,x:cm(b.x),y:cm(b.y),z:cm(b.z),yaw:cm(b.yaw+b.turns*Math.PI*2),speed:Math.min(20,b.speed),act:b.act,look:lookFor(p.look),away:p.away,travel,since:p.cursor,full:true,rev:p.rev})),s=readSync(raw),now=this.o.now();
   if(!s)throw Error('Unexpected answer');if(!p.talk||p.talk!==line)return;/* They came back on another line while this was asked: it has asked for itself. */// In each world an account has another name: a different one means they are not in this world now.
   if(s.id!==p.alias)throw Error('That world is not available');p.good=now;p.heardBy=s.now;p.known={place,x:s.at.x,y:b.y,z:s.at.z};p.cursor=Math.max(p.cursor,s.cursor);this.seen(p,s,began,now);this.pass(p,raw,s);
   // What Playground has of their own lines already is not said again under the same id.
   for(const c of s.chat)if(c.mine&&c.id&&!this.heardOf(p.alias).get(c.id.toLowerCase()))this.heardOf(p.alias).set(c.id.toLowerCase(),now);
  }catch(e){
   const why=words(e),t=p.talk;if(!t||t!==line)return;if(/JWT|jwt|401/.test(why)){if(!p.shy){p.shy=true;this.tell(t,{type:'token'})}}
   else if(ENDS.test(why)||/Join a world first/.test(why)){const again=!ENDS.test(why);t.who=null;this.end(t,why,again);p.talk=null;p.line=null;if(again)this.lose(p);else this.leave(p);return}
   if(this.o.now()-p.good>UNSURE_MS){t.who=null;this.end(t,'Playground does not answer',true);p.talk=null;this.lose(p)}
  }finally{p.syncing=null}
 })()}

 // ---- Moving ----
 private put(p:Person,place:string,b:Body,t:number){if(p.place!==place){p.place=place;p.spot=splitPlace(place).place;p.face++;p.thingsAt=0}p.body=b;p.t=t;p.n++}
 private walk(p:Person,b:Body,t:number,now:number){
  const w=p.body,[fast,high]=paceFor(b.ride,p.place);p.go.set(fast*SAVED+SLACK,fast*1.15);p.up.set(high*SAVED+SLACK,high);const d=Math.hypot(b.x-w.x,b.z-w.z),h=Math.abs(b.y-w.y);
  if(d<.001&&h<.001&&b.act===w.act&&b.ride===w.ride&&b.move===w.move&&b.carry===w.carry&&b.turns===w.turns&&Math.abs(b.yaw-w.yaw)<.001&&b.speed===w.speed)return;
  if(p.go.take(d,now)&&p.up.take(h,now)){p.body=b;p.t=t;p.n++;return}
  // Nobody gets there that fast. They are put back where they last truly were, and go on from there.
  this.pull(p);
 }
 private pull(p:Person){const w=p.body;p.stage=(p.stage+1)&255;p.n++;p.body={...w,speed:0};this.stats.dropped++;this.tell(p.talk,{type:'pull',stage:p.stage,place:p.place,x:w.x,y:w.y,z:w.z})}
 private journey(p:Person,now:number){
  const w=p.wait;if(!w)return;const m=w.m,far=splitPlace(m.place).place!==p.spot||m.travel||(m.place!==p.place&&Math.hypot(m.x-p.body.x,m.z-p.body.z)>6);if(far&&!p.journeys.take(1,now))return;
  if(!far&&!this.onFoot(p,m,now)){p.wait=null;p.stage=m.stage;this.pull(p);return}
  p.wait=null;p.stage=m.stage;this.put(p,m.place,{...p.body,x:m.x,y:m.y,z:m.z,yaw:turn(m.yaw),...(far?{speed:0}:{})},now);if(far){p.go.full();p.up.full()}
 }

 /** A short step to the side is paid for like walking, so that many of them are no faster than walking. */
 private onFoot(p:Person,m:{x:number;y:number;z:number},now:number){const[fast,high]=paceFor(p.body.ride,p.place);p.go.set(fast*SAVED+SLACK,fast*1.15);p.up.set(high*SAVED+SLACK,high);return p.go.take(Math.hypot(m.x-p.body.x,m.z-p.body.z),now)&&p.up.take(Math.abs(m.y-p.body.y),now)}

 // ---- Things ----
 private wish(p:Person,t:Talk,m:Extract<FromGame,{type:'wish'}>,now:number){
  this.stats.wishes++;if(!t.wishes.take(1,now)){this.tell(t,{type:'refused',wish:m.id,thing:m.thing,reason:'One moment, then try again.'});return}
  if((m.wish as {do?:unknown}|null)?.do==='ask'&&!t.begs.take(1,now)){this.tell(t,{type:'refused',wish:m.id,thing:m.thing,reason:'Give them a moment before you ask again.'});return}
  const r=this.things.wish(m.thing,p.alias,m.wish,m.id,now);if(r.ok===false){this.tell(t,{type:'refused',wish:m.id,thing:m.thing,reason:r.reason});return}
  if(!r.again)this.save(r.changed);const k=this.things.all.get(m.thing)!;p.things.set(m.thing,k.rev);this.tell(t,{type:'thing',id:m.thing,rev:k.rev,state:this.shown(p,k.state),wish:m.id});
 }
 private shown(p:Person,s:Json){return unnamed(s,a=>this.meets(p.alias,a))}
 /** Written first, told afterwards. The copy before stays beside it. */
 private save(list:readonly Change[]){if(!list.length)return;const put:Record<string,unknown>={};for(const[id]of list){this.dirty.add(id);const k=this.things.stored(id);if(k){const was=this.written.get(id);if(was)put['was:'+id]=was;put['thing:'+id]=k;this.written.set(id,k)}}if(Object.keys(put).length)this.o.store.write(put,[])}
 private written=new Map<string,unknown>();
 private show(p:Person,id:string,now:number,forget:string[]){const k=this.things.all.get(id);if(!k)return;const had=p.things.get(id),sees=this.things.visible(id,p.alias,now);if(sees){if(had!==k.rev){p.things.set(id,k.rev);this.tell(p.talk,{type:'thing',id,rev:k.rev,state:this.shown(p,k.state)})}}else if(had!==undefined){p.things.delete(id);forget.push(id)}}
 private catchUp(p:Person,now:number){p.thingsAt=now;const forget:string[]=[];for(const id of this.things.all.keys())this.show(p,id,now,forget);if(forget.length)this.tell(p.talk,{type:'forget',ids:forget})}

 // ---- Asking Playground for a player ----
 private async ask(p:Person,t:Talk,m:Extract<FromGame,{type:'ask'}>){
  const now=this.o.now(),say=(ok:boolean,data:unknown)=>this.tell(t,{type:'answer',n:m.n,ok,data:data as Json});this.stats.asks++;if(!t.asks.take(1,now)){say(false,'Slow down');return}
  const a:AskName=m.action,d=m.data,to=typeof d.to==='string'?this.people.get(d.to):undefined;
  if((a==='call'||(a==='say'&&d.scope==='direct'))&&to&&!this.may(p.alias,to.alias)){say(false,this.meets(p.alias,to.alias)?to.name+' takes calls and private messages from friends only':'Traveller unavailable');return}
  if(a==='signal'&&to&&p.voice==='near'&&to.voice==='near'&&!this.openTo(p.alias,to.alias)){say(false,'Voice is not open between you');return}
  const said=this.heardOf(p.alias),line=a==='say'&&isId(d.id)?d.id.toLowerCase():'';if(said.get(line)===0){say(false,'The network is slow. One moment');return}
  if(line&&!said.has(line))said.set(line,0);
  try{
   // Some of these are judged by where the two people are, and Playground may have heard that a few seconds ago.
   if(a==='signal'||a==='step'||a==='tend'||a==='place'||a==='take'||(a==='say'&&d.scope==='near'))await Promise.all([p,...(a==='signal'&&to?.talk?[to]:[])].filter(q=>this.drift(q)>(a==='signal'?8:1)).map(q=>this.fresh(q)));
   const before=this.o.now(),out=await this.o.passport(p.token,a,{...d,conn:p.conn});this.after(p,a,d,out,to,before);say(true,out??null);if(said.get(line)===0)said.delete(line);
  }catch(e){if(said.get(line)===0)said.delete(line);say(false,words(e)||'No answer')}
 }
 private heardOf(alias:string){let m=this.said.get(alias);if(!m)this.said.set(alias,m=new Map());return m}
 private drift(p:Person){const k=p.known;return!k||k.place!==plainPlace(p.place)?1e9:Math.hypot(k.x-p.body.x,k.z-p.body.z)}
 private async fresh(p:Person){if(p.syncing)await p.syncing;const rest=85-(this.o.now()-p.syncAt);if(rest>0)await this.rest(rest);await this.sync(p)}
 private after(p:Person,a:AskName,d:Record<string,Json>,out:unknown,to:Person|undefined,began:number){
  const now=this.o.now(),soon=(q:Person|undefined,ms=90)=>{if(q?.talk)q.syncAt=Math.min(q.syncAt,now-SYNC_MS+ms)};
  if(a==='say'&&(out as {sent?:boolean})?.sent){const id=isId(d.id)?d.id.toLowerCase():'',said=this.heardOf(p.alias);if(!id||(said.get(id)??0)>0)return;said.set(id,now);const s=d.scope,line:FromRoom={type:'heard',from:p.alias,name:p.name||this.known.get(p.alias)||'',kind:'chat',at:now,id:isId(d.id)?d.id:null,body:{text:String(d.text).trim(),scope:s as Json,...(s==='direct'?{to:d.to}:{})}};
   for(const v of this.viewers(p))if(s==='world'||(s==='direct'&&v===to)||(s==='near'&&v.spot===p.spot&&Math.hypot(v.body.x-p.body.x,v.body.y-p.body.y,v.body.z-p.body.z)<=30))this.tell(v.talk,line);return}
  if(a==='signal'){if(to?.talk&&this.meets(p.alias,to.alias))this.tell(to.talk,{type:'heard',from:p.alias,name:p.name,kind:'signal',at:now,id:null,body:{type:d.type,data:d.data}});return}
  if(a==='voice'){p.voice=d.mode as VoiceMode;p.muted=d.muted===true;p.voiceAt=now;p.face++;return}
  if(a==='call'||a==='answer'||a==='hangup'){const s=readSync(out);if(s?.call)soon(this.people.get(s.call.with));for(const q of this.viewers(p))if(q.call.includes(p.alias))soon(q);return}
  if(a==='block'&&to){const key=pair(p.alias,to.alias);this.met.delete(key);this.apart.set(key,now);this.part(p.alias,to.alias,now);soon(p);soon(to);return}
  if(a==='remove'&&to){if(to.talk){const t=to.talk;t.who=null;this.end(t,'That world is not available',false);to.talk=null}this.leave(to);return}
  if(a==='leave'){this.leave(p);return}
  if(a==='close'){this.shut=true;for(const t of[...this.talks])if(t!==p.talk)this.end(t,'That world is not available',false);this.o.store.wipe();this.things.all.clear();return}
  if(a==='befriend'){soon(p);soon(to);return}
  if(a==='guide'||a==='tend'||a==='step'||a==='place'||a==='take'){p.rev=0;let n=0;for(const q of this.people.values())if(q.talk&&q!==p)soon(q,90+n++*30)}
  void began;
 }

 // ---- The beat: ten times a second while anybody is here ----
 beat(){
  const now=this.o.now(),clock=this.o.clock??(()=>performance.now()),from=clock();this.beats++;
  for(const t of[...this.talks])if(!t.who&&now-t.born>HELLO_MS)this.end(t,'No greeting',true);
  for(const p of[...this.people.values()]){
   if(p.outside){if(now-p.heard>12_000)this.leave(p);continue}if(p.talk){if(now-p.heard>(p.away?QUIET_AWAY_MS:QUIET_MS)){const t=p.talk;t.who=null;this.end(t,'Nothing heard',true);this.lose(p)}else this.journey(p,now)}else if(now-p.lost>SEAT_MS){this.leave(p);continue}
   const c=Math.round(p.body.x/20)+','+Math.round(p.body.z/20);if(c!==p.coarseAt&&this.beats%20===p.i%20){p.coarseAt=c;p.coarse++}
  }
  this.save(this.things.late(now));if(now-this.watched>=500){this.watched=now;this.save(this.things.watch(now))}
  const mixed=[...this.people.values()].some(p=>p.outside);let asking=0;for(const p of this.people.values())if(p.syncing)asking++;
  for(const p of this.people.values())if(p.talk&&!p.syncing&&!p.shy&&now-p.syncAt>=(mixed?SYNC_MIXED:SYNC_MS)&&asking<24){asking++;void this.sync(p)}else if(p.talk&&p.shy&&now-p.good>UNSURE_MS){const t=p.talk;t.who=null;this.end(t,'Sign in again',true);this.lose(p)}
  const list=[...this.dirty];this.dirty.clear();
  for(const p of this.people.values())if(p.talk){const forget:string[]=[];for(const id of list)this.show(p,id,now,forget);if(forget.length)this.tell(p.talk,{type:'forget',ids:forget});if(now-p.thingsAt>2000)this.catchUp(p,now);this.forward(p,now)}
  if(this.beats%600===0){for(const m of[this.apart,this.friendsAt])for(const[k,at]of m)if(now-at>60_000)m.delete(k);this.doors.clear();for(const[a,m]of this.said){for(const[id,at]of m)if(at&&now-at>SAID_MS)m.delete(id);if(!m.size)this.said.delete(a)}}
  const ms=clock()-from;this.stats.beats++;this.stats.beatMs+=ms;this.stats.worstMs=Math.max(this.stats.worstMs,ms);this.stats.people=this.people.size;this.stats.lines=this.talks.size;this.stats.things=this.things.all.size;
 }
 private state(p:Person,now:number){return p.outside?p.away?'away':now-p.heard>6000?'reconnecting':'online':!p.talk?'reconnecting':p.away?'away':'online'}
 /** Everything one person should know by now: new faces first, then who moved. Near ones often, far ones rarely. */
 private forward(v:Person,now:number){
  const t=v.talk!;if((t.line.waiting?.()??0)>120_000){this.stats.dropped++;return}
  const list:Face[]=[],gone:number[]=[],here=new Set<number>(),near:{p:Person;d:number}[]=[];
  for(const p of this.people.values()){if(p===v||!p.name||!this.meets(v.alias,p.alias))continue;here.add(p.i);const d=p.spot===v.spot?Math.hypot(p.body.x-v.body.x,p.body.z-v.body.z):Infinity,state=this.state(p,now),voice=p.voice==='near'&&!this.openTo(v.alias,p.alias)?'off':p.voice,friend=this.friends.has(pair(v.alias,p.alias)),mark=p.face+'/'+state+voice+(friend?'/friend':'')+(d>FAR?'/'+p.coarse:'');
   if(v.faces.get(p.i)!==p.alias+mark){v.faces.set(p.i,p.alias+mark);const b=p.body;list.push({i:p.i,id:p.alias,name:p.name,host:p.host,friend,place:p.place,look:p.look,body:p.dress,voice,muted:p.muted,state,x:cm(b.x),y:cm(b.y),z:cm(b.z),yaw:cm(b.yaw+b.turns*Math.PI*2),at:p.t})}
   if(d<Infinity&&v.sent[p.i]!==p.n)near.push({p,d})}
  for(const i of[...v.faces.keys()])if(!here.has(i)){v.faces.delete(i);v.sent[i]=-1;gone.push(i)}
  if(list.length||gone.length)this.tell(t,{type:'faces',all:false,list,gone});
  if(!near.length)return;if(near.length>CROWD)near.sort((a,b)=>a.d-b.d);const b=this.beats+v.i,every=v.away?30:1,out:Moved[]=[];
  near.forEach(({p,d},k)=>{const n=every*(d>FAR?20:d>MIDDLE?5:d>NEAR||k>=CROWD?2:1);if((b+(n>1?p.i:0))%n)return;v.sent[p.i]=p.n;out.push({...p.body,i:p.i,t:p.t})});
  if(out.length)this.push(t,packMoves(out,now));
 }
 /** For a check that wants to know that two people are kept apart. */
 sees(a:string,b:string){return this.meets(a,b)}
}
const cm=(n:number)=>Math.round(n*100)/100,turn=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a)),lookFor=(l:string):Look=>LOOKS.includes(l as Look)?l as Look:'default';
