// The line to the room server: one socket, its clock, and what travels over it. Loaded only once somebody is in a shared world and
// a room server is set (VITE_LIVE_ROOM_URL). The connection (live-client.ts) decides when to use it and carries on without it.
import {packMine,readFromRoom,readMoves,ROOM_PROTOCOL,type AskName,type Body,type FromGame,type FromRoom,type Moved,type Reach,ASKS} from '../shared/wire';
import {SharedStore} from '../shared/store';
import type {Json} from '../shared/contract';
import {alarm,silence} from './steady';
export type RoomDoor={url:string;/** The sign-in token, kept in memory only. `fresh`: the last one is no longer good. */token:(fresh:boolean)=>Promise<string|null>;/** Another kind of socket, for tests. */open?:(url:string)=>Socket};
export type Here={place:string;body:Body;look:string;dress:Json|null;reach:Reach;away:boolean;/** Whether anyone else is about: alone, once a second is enough. */company:boolean;leaps:number};
type Hear={up:(m:Extract<FromRoom,{type:'welcome'}>)=>void;down:()=>void;/** It is over for good, in the room's words. */ended:(why:string)=>void;message:(m:FromRoom)=>void;moves:(list:Moved[])=>void};
export type Socket={binaryType:string;readyState:number;bufferedAmount:number;send:(d:string|Uint8Array)=>void;close:()=>void;onopen:(()=>void)|null;onmessage:((e:{data:unknown})=>void)|null;onclose:(()=>void)|null;onerror:(()=>void)|null};
/** Only a page on this computer may use a line that is not encrypted. */
export function roomAddress(url:string,world:string,host:string):string|null{try{const u=new URL(url),near=(h:string)=>h==='localhost'||h==='127.0.0.1';if(u.protocol!=='wss:'&&!(u.protocol==='ws:'&&near(u.hostname)&&near(host)))return null;if(u.username||u.search||u.hash)return null;return u.origin+u.pathname.replace(/\/$/,'')+'/rooms/'+world}catch{return null}}
export const BEAT=100,ALONE=1000,HIDDEN=3000,LATE=9000;
export class RoomLine{
 up=false;store:SharedStore;/** What this player sees of the room's clock: their own time plus this. */ahead=0;trip=0;
 private s:Socket|null=null;private life=0;private tries=0;private timers=new Set<unknown>();private stage=0;private sent:Here|null=null;private sentAt=0;private heardAt=0;private pings:{trip:number;ahead:number}[]=[];private pingAt=0;private beatAt=0;private doubt=false;
 private n=0;private asks=new Map<number,{ok:(v:unknown)=>void;no:(e:Error)=>void}>();private shut=false;
 constructor(private o:{door:RoomDoor;world:string;conn:()=>string|null;here:()=>Here;hear:Hear;host:string;clock?:()=>number}){this.store=new SharedStore(m=>this.send(m),()=>this.up,()=>this.now());this.dial();this.every()}
 private clock(){return(this.o.clock??Date.now)()}
 /** The room's time. */
 now(){return this.clock()+this.ahead}
 private later(ms:number,f:()=>void){const t=alarm(()=>{this.timers.delete(t);if(!this.shut)f()},ms);this.timers.add(t)}
 private dial(){
  const url=roomAddress(this.o.door.url,this.o.world,this.o.host),life=++this.life;if(!url||this.shut)return;let s:Socket;
  try{s=this.s=this.o.door.open?this.o.door.open(url):new WebSocket(url) as unknown as Socket}catch{this.again(life);return}
  s.binaryType='arraybuffer';this.heardAt=this.clock();this.pings=[];
  s.onopen=()=>{void this.o.door.token(false).then(token=>{if(life!==this.life||s.readyState!==1)return;const conn=this.o.conn();if(!token||!conn){s.close();return}const h=this.o.here(),b=h.body;this.ping();
   s.send(JSON.stringify({type:'hello',v:ROOM_PROTOCOL,world:this.o.world,conn,token,place:h.place,x:r(b.x),y:r(b.y),z:r(b.z),yaw:r(b.yaw),look:h.look,body:h.dress,reach:h.reach} satisfies FromGame));this.sent=h},()=>s.close())};
  s.onmessage=e=>{if(life===this.life)this.take(e.data)};s.onclose=s.onerror=()=>{if(life===this.life)this.lost(life)};
 }
 private lost(life:number){const was=this.up;this.up=false;this.life++;const s=this.s;this.s=null;try{s?.close()}catch{/* closed already */}for(const a of this.asks.values())a.no(Error('fetch failed: the line broke'));this.asks.clear();if(was)this.o.hear.down();this.again(life+1)}
 private again(life:number){const ms=Math.min(15_000,300*2**Math.min(6,this.tries++))*(.7+Math.random()*.6);this.later(ms,()=>{if(life===this.life&&!this.up)this.dial()})}
 /** The network changed or the computer woke up. */
 wake(){if(this.shut)return;if(this.up){this.ping();return}if(this.s&&this.clock()-this.heardAt<3000)return;this.tries=0;this.life++;try{this.s?.close()}catch{/* gone */}this.dial()}
 close(){if(this.shut)return;if(this.up)this.send({type:'bye'});this.shut=true;this.up=false;this.life++;for(const t of this.timers)silence(t);this.timers.clear();for(const a of this.asks.values())a.no(Error('You left this world'));this.asks.clear();try{this.s?.close()}catch{/* gone */}this.s=null;this.store.clear()}
 send(m:FromGame):boolean{if(!this.s||this.s.readyState!==1)return false;this.s.send(JSON.stringify(m));return true}
 private ping(){this.pingAt=this.clock();if(this.s?.readyState===1)this.s.send(JSON.stringify({type:'ping',t:this.pingAt}))}
 refresh(token:string){this.send({type:'refresh',token})}
 takes(action:string):action is AskName{return this.up&&ASKS.includes(action as AskName)}
 ask(action:AskName,data:Record<string,unknown>):Promise<unknown>{const n=++this.n,d={...data};delete d.conn;return new Promise((ok,no)=>{this.asks.set(n,{ok,no});if(!this.send({type:'ask',n,action,data:d as {[k:string]:Json}})){this.asks.delete(n);no(Error('fetch failed: the line broke'));return}this.later(9000,()=>{if(this.asks.delete(n))no(Error('timed out'))})})}
 private take(d:unknown){
  this.heardAt=this.clock();if(d instanceof ArrayBuffer){const m=readMoves(new Uint8Array(d),this.now());if(m)this.o.hear.moves(m.list);return}
  const m=typeof d==='string'?readFromRoom(d):null;if(!m)return;
  switch(m.type){
   case'pong':{const trip=Math.max(0,this.clock()-m.t);this.trip=trip;this.pings=[...this.pings.slice(-11),{trip,ahead:m.now+trip/2-this.clock()}];this.ahead=this.pings.reduce((a,b)=>b.trip<a.trip?b:a).ahead;return}
   case'welcome':{if(!this.pings.length)this.ahead=m.now-this.clock();this.stage=m.stage;this.up=true;this.tries=0;this.store.fresh(m.me);this.o.hear.up(m);this.beat(true);return}
   case'answer':{const a=this.asks.get(m.n);this.asks.delete(m.n);if(m.ok)a?.ok(m.data);else a?.no(Error(typeof m.data==='string'?m.data:'That did not work'));return}
   case'thing':this.store.told(m.id,m.rev,m.state,m.wish);return;case'refused':this.store.refused(m.wish,m.reason);return;case'forget':this.store.forget(m.ids);return;
   case'token':void this.o.door.token(true).then(t=>{if(t)this.refresh(t)},()=>{/* the room ends it by itself */});return;
   case'pull':this.stage=m.stage;this.sent=null;this.o.hear.message(m);return;
   case'closed':if(m.why==='replaced'){return}if(!m.again&&!/broken messages|full/.test(m.why)){this.close();this.o.hear.ended(m.why)}return;
   default:this.o.hear.message(m);
  }
 }
 private every(){if(this.shut)return;this.beat(false);this.later(BEAT,()=>this.every())}
 /** Ten times a second while others are about, and only what has changed. */
 private beat(first:boolean){
  const t=this.clock(),s=this.s;/* This page itself stood still: what the room said meanwhile is still waiting to be read. */if(this.beatAt&&t-this.beatAt>1500)this.heardAt=Math.max(this.heardAt,t-LATE+4000);this.beatAt=t;if(s&&t-this.heardAt>LATE&&!this.doubt){/* Perhaps the words are here and this busy page has not got round to them: a plain timer waits in the same queue as they do. */const life=this.life;this.doubt=true;setTimeout(()=>{this.doubt=false;if(!this.shut&&life===this.life&&this.clock()-this.heardAt>LATE)this.lost(life)},250)}if(!this.up||!s)return;
  if(t-this.pingAt>(this.pings.length<4?700:4000))this.ping();
  const h=this.o.here(),was=this.sent,b=h.body;
  if(!was||was.look!==h.look||JSON.stringify(was.dress)!==JSON.stringify(h.dress))this.send({type:'look',look:h.look,body:h.dress});
  if(!was||was.away!==h.away)this.send({type:'away',away:h.away});if(!was||was.reach!==h.reach)this.send({type:'reach',reach:h.reach});
  if(first||!was||was.place!==h.place||was.leaps!==h.leaps){if(was||first){if(!first||!was||was.place!==h.place||was.leaps!==h.leaps){this.stage=(this.stage+1)&255;this.send({type:'place',stage:this.stage,place:h.place,x:r(b.x),y:r(b.y),z:r(b.z),yaw:r(b.yaw),travel:!was||was.leaps!==h.leaps})}}this.sent=h;this.sentAt=t;this.step(s,b);return}
  if(t-this.sentAt<(h.away?HIDDEN:h.company?0:ALONE)-20||s.bufferedAmount>20_000){return}
  const a=was.body;if(Math.abs(a.x-b.x)<.01&&Math.abs(a.y-b.y)<.01&&Math.abs(a.z-b.z)<.01&&Math.abs(a.yaw-b.yaw)<.01&&a.turns===b.turns&&Math.abs(a.speed-b.speed)<.1&&a.act===b.act&&a.ride===b.ride&&a.carry===b.carry&&a.move===b.move&&a.since===b.since)return;
  this.sent=h;this.sentAt=t;this.step(s,b);
 }
 private step(s:Socket,b:Body){s.send(packMine(b,this.now(),this.stage))}
}
const r=(n:number)=>Math.round(n*1000)/1000;
