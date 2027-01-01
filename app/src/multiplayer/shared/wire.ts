// What travels between the game and the room. Positions are small binary frames; everything rare is plain JSON.
// Both sides read strictly: what does not fit exactly is dropped, never repaired.
import {ACTS,isId,isPlace,type Act} from '../live/protocol';
import type {Json} from './contract';
export const ROOM_PROTOCOL=1;
/** The most a frame may weigh, in bytes: from a player, and the much rarer set-up of a voice connection. */
export const SMALL=4096,LARGE=20_000;
/** How somebody gets about. Each has its own fastest pace (rooms/src/pace.ts). */
export const WAYS_ABOUT=['feet','horse','wings','swim','climb','glide','hover','seat'] as const;export type Ride=typeof WAYS_ABOUT[number];
export type Body={x:number;y:number;z:number;yaw:number;/** Whole turns a place adds for its own purpose. */turns:number;speed:number;act:Act;ride:Ride;carry:boolean;/** A recorded move and when it began, by the room's clock. */move:number;since:number};
export type Moved=Body&{i:number;t:number};
const V=ROOM_PROTOCOL,MINE=1,THEIRS=2,BASE=15,SINCE=10;
const int24=(d:DataView,o:number,v:number)=>{const n=Math.max(-8388607,Math.min(8388607,Math.round(v)));d.setInt16(o,n>>8);d.setUint8(o+2,n&255)};
const read24=(d:DataView,o:number)=>d.getInt16(o)*256+d.getUint8(o+2);
const turnOf=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
const extra=(b:Body)=>b.move>0;
const sizeOf=(b:Body)=>BASE+(extra(b)?4:0);
function write(d:DataView,o:number,b:Body,t:number){
 int24(d,o,b.x*100);int24(d,o+3,b.y*100);int24(d,o+6,b.z*100);d.setInt16(o+9,Math.round(turnOf(b.yaw)*10000));d.setInt8(o+11,Math.max(-127,Math.min(127,b.turns)));
 d.setUint8(o+12,Math.max(0,Math.min(250,Math.round(b.speed*5))));d.setUint8(o+13,ACTS.indexOf(b.act)|WAYS_ABOUT.indexOf(b.ride)<<4);d.setUint8(o+14,(extra(b)?1:0)|(b.carry?2:0));
 if(extra(b)){d.setUint16(o+15,b.move);d.setUint16(o+17,Math.max(0,Math.min(65535,Math.round((t-b.since)/SINCE))))}
 return o+sizeOf(b);
}
function read(d:DataView,o:number,t:number):{b:Body;o:number}|null{
 if(o+BASE>d.byteLength)return null;const x=read24(d,o),y=read24(d,o+3),z=read24(d,o+6),yaw=d.getInt16(o+9),speed=d.getUint8(o+12),act=ACTS[d.getUint8(o+13)&15],way=WAYS_ABOUT[d.getUint8(o+13)>>4],f=d.getUint8(o+14);
 if(Math.abs(x)>800000||Math.abs(z)>800000||Math.abs(y)>150000||Math.abs(yaw)>31416||speed>250||!act||!way||f>3)return null;
 const b:Body={x:x/100,y:y/100,z:z/100,yaw:yaw/10000,turns:d.getInt8(o+11),speed:speed/5,act,ride:way,carry:(f&2)>0,move:0,since:0};
 if(!(f&1))return{b,o:o+BASE};if(o+BASE+4>d.byteLength)return null;b.move=d.getUint16(o+15);b.since=t-d.getUint16(o+17)*SINCE;return b.move?{b,o:o+BASE+4}:null;
}
/** The room's clock as it travels: its last 32 bits, put back next to a time that is known to be close. */
export const low=(t:number)=>Math.floor(t)%4294967296>>>0;
export const whole=(u:number,about:number)=>{const k=4294967296,base=Math.floor(about/k)*k+u;return base-about>k/2?base-k:about-base>k/2?base+k:base};
/** `stage` counts the places this player has been moved to, so that a late position never lands in the next place. */
export function packMine(b:Body,t:number,stage:number):Uint8Array{const a=new Uint8Array(7+sizeOf(b)),d=new DataView(a.buffer);d.setUint8(0,V);d.setUint8(1,MINE);d.setUint8(2,stage&255);d.setUint32(3,low(t));write(d,7,b,t);return a}
export function readMine(a:Uint8Array,about:number):{b:Body;t:number;stage:number}|null{
 const d=new DataView(a.buffer,a.byteOffset,a.byteLength);if(a.length<7+BASE||a[0]!==V||a[1]!==MINE)return null;const t=whole(d.getUint32(3),about),r=read(d,7,t);return r&&r.o===a.length?{b:r.b,t,stage:a[2]}:null;
}
/** One beat of the room for one player: everybody who moved, each with how old that position already is. */
export function packMoves(list:readonly Moved[],t:number):Uint8Array{
 const a=new Uint8Array(7+list.reduce((n,m)=>n+2+sizeOf(m),0)),d=new DataView(a.buffer);d.setUint8(0,V);d.setUint8(1,THEIRS);d.setUint32(2,low(t));d.setUint8(6,list.length);let o=7;
 for(const m of list){const old=Math.max(0,Math.min(255,Math.round((t-m.t)/8)));d.setUint8(o,m.i);d.setUint8(o+1,old);o=write(d,o+2,m,t)}return a;
}
export function readMoves(a:Uint8Array,about:number):{t:number;list:Moved[]}|null{
 const d=new DataView(a.buffer,a.byteOffset,a.byteLength);if(a.length<7||a[0]!==V||a[1]!==THEIRS)return null;const t=whole(d.getUint32(2),about),list:Moved[]=[];let o=7;
 for(let n=a[6];n>0;n--){if(o+2>a.length)return null;const i=a[o],old=a[o+1]*8,r=read(d,o+2,t);if(!r)return null;list.push({...r.b,i,t:t-old});o=r.o}return o===a.length?{t,list}:null;
}
// ---- From the game ----
/** What the room passes on to Playground with the player's own token. Anything else goes there directly. */
export const ASKS=['say','signal','voice','call','answer','hangup','block','remove','close','befriend','invite','report','guide','tend','step','place','take','leave'] as const;export type AskName=typeof ASKS[number];
export type FromGame=
 |{type:'hello';v:number;world:string;conn:string;token:string;place:string;x:number;y:number;z:number;yaw:number;look:string;body:Json|null;reach:Reach}
 |{type:'refresh';token:string}|{type:'ping';t:number}
 |{type:'place';stage:number;place:string;x:number;y:number;z:number;yaw:number;travel:boolean}
 |{type:'look';look:string;body:Json|null}|{type:'away';away:boolean}|{type:'reach';reach:Reach}
 |{type:'ask';n:number;action:AskName;data:{[k:string]:Json}}
 |{type:'wish';id:string;thing:string;wish:Json}
 |{type:'point';x:number;y:number;z:number}|{type:'bye'};
/** Who may call, write privately or ask for something: friends (at first), everyone, or nobody but friends and quietly. */
export const REACH=['friends','everyone','quiet'] as const;export type Reach=typeof REACH[number];
type R=Record<string,unknown>;
const obj=(v:unknown):v is R=>Boolean(v)&&typeof v==='object'&&!Array.isArray(v),num=(v:unknown,m:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=m;
const only=(o:R,names:string)=>{const all=names.split(',');return Object.keys(o).every(k=>all.includes(k))};
const spot=(m:R)=>isPlace(m.place)&&num(m.x,8000)&&num(m.y,1500)&&num(m.z,8000)&&num(m.yaw,1e5);
const token=(v:unknown):v is string=>typeof v==='string'&&v.length>20&&v.length<4000&&/^[\w.~+/=-]+$/.test(v);
const look=(v:unknown):v is string=>typeof v==='string'&&/^[a-z]{1,16}$/.test(v),body=(v:unknown)=>v===null||(obj(v)&&JSON.stringify(v).length<=400);
export const WISH_ID=/^[0-9a-z-]{8,40}$/;
export function readFromGame(raw:string):FromGame|null{
 let m:unknown;try{m=JSON.parse(raw)}catch{return null}if(!obj(m))return null;
 switch(m.type){
  // An older or newer game may greet in another way. It is only told to reload.
  case'hello':if(Number.isSafeInteger(m.v)&&m.v!==ROOM_PROTOCOL)return{type:'hello',v:m.v} as FromGame;return only(m,'type,v,world,conn,token,place,x,y,z,yaw,look,body,reach')&&Number.isSafeInteger(m.v)&&isId(m.world)&&isId(m.conn)&&token(m.token)&&spot(m)&&look(m.look)&&body(m.body)&&REACH.includes(m.reach as Reach)?m as FromGame:null;
  case'refresh':return only(m,'type,token')&&token(m.token)?m as FromGame:null;
  case'ping':return only(m,'type,t')&&num(m.t,1e14)?m as FromGame:null;
  case'place':return only(m,'type,stage,place,x,y,z,yaw,travel')&&Number.isInteger(m.stage)&&num(m.stage,255)&&(m.stage as number)>=0&&spot(m)&&typeof m.travel==='boolean'?m as FromGame:null;
  case'look':return only(m,'type,look,body')&&look(m.look)&&body(m.body)?m as FromGame:null;
  case'away':return only(m,'type,away')&&typeof m.away==='boolean'?m as FromGame:null;
  case'reach':return only(m,'type,reach')&&REACH.includes(m.reach as Reach)?m as FromGame:null;
  case'ask':return only(m,'type,n,action,data')&&Number.isSafeInteger(m.n)&&ASKS.includes(m.action as AskName)&&obj(m.data)?m as FromGame:null;
  case'wish':return only(m,'type,id,thing,wish')&&typeof m.id==='string'&&WISH_ID.test(m.id)&&typeof m.thing==='string'&&m.thing.length<=120&&m.wish!==undefined?m as FromGame:null;
  case'point':return only(m,'type,x,y,z')&&num(m.x,8000)&&num(m.y,1500)&&num(m.z,8000)?m as FromGame:null;
  case'bye':return only(m,'type')?m as FromGame:null;
 }return null;
}
// ---- From the room ----
/** Somebody in the world, without where exactly they stand: that travels as binary beside it. */
export type Face={i:number;id:string;name:string;host:boolean;friend:boolean;place:string;look:string;body:Json|null;voice:string;muted:boolean;state:string;x:number;y:number;z:number;yaw:number;at:number};
export type FromRoom=
 |{type:'welcome';v:number;now:number;me:string;stage:number;resumed:boolean;at:{place:string;x:number;y:number;z:number}}
 |{type:'pong';t:number;now:number}
 |{type:'faces';all:boolean;list:Face[];gone:number[]}
 |{type:'synced';/** Playground's own answer, without the people: read by live/protocol.ts as ever. */sync:Json}
 |{type:'heard';from:string;name:string;kind:'chat'|'signal';at:number;id:string|null;body:Json}
 |{type:'answer';n:number;ok:boolean;data:Json}
 |{type:'thing';id:string;rev:number;state:Json;/** The wish of this player that it answers. */wish?:string}
 |{type:'refused';wish:string;thing:string;reason:string}
 |{type:'forget';ids:string[]}
 |{type:'point';from:string;x:number;y:number;z:number}
 |{type:'pull';stage:number;place:string;x:number;y:number;z:number}
 |{type:'token'}|{type:'closed';why:string;again:boolean};
/** The room is ours, but the line to it is not: its messages are checked for their shape as well. */
export function readFromRoom(raw:string):FromRoom|null{
 if(raw.length>400_000)return null;let m:unknown;try{m=JSON.parse(raw)}catch{return null}if(!obj(m))return null;const at=(v:unknown)=>obj(v)&&isPlace(v.place)&&num(v.x,8000)&&num(v.y,1500)&&num(v.z,8000);
 switch(m.type){
  case'welcome':return num(m.now,1e14)&&isId(m.me)&&num(m.stage,255)&&at(m.at)?m as FromRoom:null;case'pong':return num(m.t,1e14)&&num(m.now,1e14)?m as FromRoom:null;
  case'faces':return Array.isArray(m.list)&&Array.isArray(m.gone)&&m.list.every(f=>obj(f)&&num(f.i,255)&&isId(f.id)&&typeof f.name==='string'&&at(f)&&num(f.yaw,1e5)&&num(f.at,1e14))&&m.gone.every(i=>num(i,255))?m as FromRoom:null;
  case'synced':return obj(m.sync)?m as FromRoom:null;case'heard':return isId(m.from)&&typeof m.name==='string'&&(m.kind==='chat'||m.kind==='signal')&&num(m.at,1e14)&&obj(m.body)?m as FromRoom:null;
  case'answer':return Number.isSafeInteger(m.n)&&typeof m.ok==='boolean'?m as FromRoom:null;case'thing':return typeof m.id==='string'&&Number.isSafeInteger(m.rev)&&m.state!==undefined?m as FromRoom:null;
  case'refused':return typeof m.wish==='string'&&typeof m.thing==='string'&&typeof m.reason==='string'&&m.reason.length<200?m as FromRoom:null;case'forget':return Array.isArray(m.ids)&&m.ids.every(s=>typeof s==='string')?m as FromRoom:null;
  case'point':return isId(m.from)&&num(m.x,8000)&&num(m.y,1500)&&num(m.z,8000)?m as FromRoom:null;case'pull':return num(m.stage,255)&&at(m)?m as FromRoom:null;
  case'token':return m as FromRoom;case'closed':return typeof m.why==='string'&&typeof m.again==='boolean'?m as FromRoom:null;
 }return null;
}
