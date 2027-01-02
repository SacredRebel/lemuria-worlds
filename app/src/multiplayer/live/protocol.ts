// Lemuria Live, protocol 1: everything the server (Playground's lemuria_live_v1) sends is read here once, strictly.
// Anything outside these shapes is dropped, never repaired. The contract is docs/schemas/lemuria-live.v1.md in playground-app.
import type {Ride} from '../shared/wire';import {shownName,shownTitle} from './words';
export const LIVE_PROTOCOL=1;
export const ACTS=['idle','walk','run','air','crouch','sit','wave','heart','dance'] as const;export type Act=typeof ACTS[number];
export const LOOKS=['default','feminine','masculine','aarav','ananya'] as const;export type Look=typeof LOOKS[number];
export type VoiceMode='off'|'near'|'party'|'call';export type Presence='online'|'away'|'reconnecting';export type Scope='near'|'world'|'direct';export type Kind='invited'|'friends'|'public';
/** `place` is 'earth', 'house:<id>' for the inside of one building, or 'menu' when no world is open. */
export type Pose={place:string;/** What this traveller is busy with there, for places that use it: the tail of 'skysea:bell:3'. */run?:string;/** Whole turns added to the heading on the way out: a small number a place may use for its own purpose. It changes no angle. */turns?:number;x:number;y:number;z:number;yaw:number;speed:number;act:Act;/** How they get about, a recorded move and since when, and whether the hands are full: only the room passes these on. */ride?:Ride;move?:number;since?:number;carry?:boolean};
export type Peer=Pose&{id:string;name:string;host:boolean;look:Look;voice:VoiceMode;muted:boolean;state:Presence;at:number;friend:boolean};
export type ChatLine={n:number;id:string|null;from:string;name:string;mine:boolean;at:number;text:string;scope:Scope;to:string|null};
export type SignalType='offer'|'answer'|'ice'|'again';export type Signal={n:number;from:string;type:SignalType;data:Record<string,unknown>};
export type Call={id:string;state:'ringing'|'active'|'ended';reason:string|null;outgoing:boolean;with:string;name:string};
export type Waypoint={place:string;x:number;z:number;label:string;by:string};
export type Bed={bed:number;crop:string;care:number};export type Piece={id:string;piece:string;x:number;z:number;turn:0|1|2|3;mine:boolean};
export type Shared={rev:number;title:string;kind:Kind;guided:boolean;host:boolean;code:string|null;waypoint:Waypoint|null;note:string|null;beds:Bed[];pieces:Piece[];steps:string[];done:string[];keepsakes:string[]};
export type Ice={stun:string[];turn:string[];username?:string;credential?:string};
export type Entered={conn:string;world:string;id:string;name:string;ice:Ice;shared:Shared};
export type Synced={now:number;id:string;at:{place:string;x:number;z:number};full:boolean;peers:Peer[];chat:ChatLine[];signals:Signal[];cursor:number;call:Call|null;shared:Shared|null};
export type Friend={contact:string;name:string;state:'pending'|'accepted';outgoing:boolean;online:boolean;place:string|null;title:string|null;joinable:boolean;world:string|null};
export type Home={me:{name:string;showOnline:boolean;allowJoin:boolean;allowInvites:boolean;/** Who may call, write privately and talk nearby. An older Playground does not say. */reach?:'friends'|'everyone'|'quiet'};/** Whom this player blocked, each with an id that is good for taking it back and nothing else. Missing where that cannot be done yet. */blocked?:{person:string;name:string}[];friends:Friend[];invites:{id:string;from:string;title:string;at:number}[];worlds:{id:string;title:string;kind:Kind;guided:boolean;host:boolean;used:number;here:number}[]};

type R=Record<string,unknown>;
const obj=(v:unknown):v is R=>Boolean(v)&&typeof v==='object'&&!Array.isArray(v),list=(v:unknown):unknown[]=>Array.isArray(v)?v:[];
const num=(v:unknown,m:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=m,int=(v:unknown):v is number=>Number.isSafeInteger(v)&&(v as number)>=0;
export const isId=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
export const isPlace=(v:unknown):v is string=>typeof v==='string'&&/^[a-z0-9:-]{1,64}$/.test(v);
/** Worlds that say more in the tail of their place name. The last two are newer than Playground's list of them, so their tail goes only through the room (`plainPlace`). */
const TAILED=['skysea','lyra','infinite-dream','celestial-kingdom','star-calendar'];
/** What Playground is told: it compares whole place names to know who is near, and knows the tails of the first three worlds only. */
export const plainPlace=(place:string)=>/^(celestial-kingdom|star-calendar):/.test(place)?place.slice(0,place.indexOf(':')):place;
/** Skysea says which call a player is answering in the tail of its place name, and Lyra which of its worlds they are in. Everyone in one of them is still in one place. */
export function splitPlace(place:string):{place:string;run?:string}{for(const world of TAILED)if(place.startsWith(world+':'))return{place:world,run:place.slice(world.length+1)};return{place}}
/** A heading within one turn, plus the whole turns a place adds to it. Kept a hair inside the half turn, so that rounding never moves the count. */
export const wireYaw=(yaw:number,turns=0)=>Math.round((Math.max(-3.13,Math.min(3.13,Math.atan2(Math.sin(yaw),Math.cos(yaw))))+(turns?turns*Math.PI*2:0))*1000)/1000;
export const turnsOf=(yaw:number)=>Math.round(yaw/Math.PI/2)||0;
export const wirePlace=(p:Pick<Pose,'place'|'run'>)=>p.run?p.place+':'+p.run:p.place;
const text=(v:unknown,m:number):v is string=>typeof v==='string'&&v.length>0&&(v.length<=m||[...v].length<=m),one=<T extends string>(v:unknown,all:readonly T[]):v is T=>all.includes(v as T);
const keep=<T>(v:unknown,f:(x:unknown)=>T|null):T[]=>list(v).map(f).filter((x):x is Awaited<T>&T=>x!==null);
export function readPose(v:unknown):Pose|null{return obj(v)&&isPlace(v.place)&&num(v.x,8000)&&num(v.z,8000)&&num(v.y,1500)&&num(v.yaw,1e5)&&num(v.speed,20)&&(v.speed as number)>=0&&one(v.act,ACTS)?{...splitPlace(v.place),x:v.x,y:v.y,z:v.z,yaw:v.yaw,speed:v.speed,act:v.act}:null}
export function readPeer(v:unknown):Peer|null{
 const p=readPose(v);if(!p)return null;const r=v as R;
 return isId(r.id)&&text(r.name,24)&&one(r.voice,['off','near','party','call'] as const)&&one(r.state,['online','away','reconnecting'] as const)&&num(r.at,1e14)?{...p,id:r.id,name:shownName(r.name),host:r.host===true,look:one(r.look,LOOKS)?r.look:'default',voice:r.voice,muted:r.muted===true,state:r.state,at:r.at,friend:r.friend===true}:null;
}
const readWaypoint=(v:unknown):Waypoint|null=>obj(v)&&isPlace(v.place)&&num(v.x,8000)&&num(v.z,8000)&&text(v.label,24)?{place:v.place,x:v.x,z:v.z,label:shownTitle(v.label),by:text(v.by,24)?shownName(v.by):''}:null;
export function readShared(v:unknown):Shared|null{
 if(!obj(v)||!int(v.rev)||!text(v.title,40)||!one(v.kind,['invited','friends','public'] as const))return null;const words=(x:unknown)=>list(x).filter((s):s is string=>text(s,64));
 return{rev:v.rev,title:shownTitle(v.title),kind:v.kind,guided:v.guided===true,host:v.host===true,code:typeof v.code==='string'&&/^[A-Z2-9]{10}$/.test(v.code)?v.code:null,waypoint:readWaypoint(v.waypoint),note:text(v.note,280)?v.note:null,
  beds:keep(v.beds,b=>obj(b)&&int(b.bed)&&b.bed<8&&text(b.crop,12)&&int(b.care)?{bed:b.bed,crop:b.crop,care:Math.min(9,b.care)}:null),
  pieces:keep(v.pieces,b=>obj(b)&&isId(b.id)&&text(b.piece,12)&&int(b.x)&&b.x<14&&int(b.z)&&b.z<14&&int(b.turn)&&b.turn<4?{id:b.id,piece:b.piece,x:b.x,z:b.z,turn:b.turn as 0|1|2|3,mine:b.mine===true}:null),
  steps:words(v.steps),done:words(v.done),keepsakes:words(v.keepsakes)};
}
export function readEntered(v:unknown):Entered|null{
 if(!obj(v)||!isId(v.conn)||!isId(v.world)||!isId(v.id)||!text(v.name,24))return null;const shared=readShared(v.shared),i=obj(v.ice)?v.ice:{};if(!shared)return null;
 const urls=(x:unknown,s:RegExp)=>list(x).filter((u):u is string=>text(u,200)&&s.test(u)).slice(0,6);
 return{conn:v.conn,world:v.world,id:v.id,name:v.name,shared,ice:{stun:urls(i.stun,/^stuns?:/),turn:urls(i.turn,/^turns?:/),...(text(i.username,200)&&text(i.credential,200)?{username:i.username,credential:i.credential}:{})}};
}
const readCall=(v:unknown):Call|null=>obj(v)&&isId(v.id)&&one(v.state,['ringing','active','ended'] as const)&&isId(v.with)&&text(v.name,24)?{id:v.id,state:v.state,reason:text(v.reason,20)?v.reason:null,outgoing:v.outgoing===true,with:v.with,name:shownName(v.name)}:null;
export function readSync(v:unknown):Synced|null{
 if(!obj(v)||!num(v.now,1e14)||!isId(v.id)||!obj(v.at)||!isPlace(v.at.place)||!num(v.at.x,8000)||!num(v.at.z,8000)||!int(v.cursor))return null;
 const chat:ChatLine[]=[],signals:Signal[]=[];
 for(const e of list(v.events)){if(!obj(e)||!int(e.n)||!isId(e.from)||!text(e.name,24)||!obj(e.body))continue;const b=e.body;
  if(e.kind==='chat'&&text(b.text,280)&&one(b.scope,['near','world','direct'] as const)&&num(e.at,1e14))chat.push({n:e.n,id:isId(e.id)?e.id:null,from:e.from,name:e.mine===true?e.name:shownName(e.name),mine:e.mine===true,at:e.at,text:b.text,scope:b.scope,to:isId(b.to)?b.to:null});
  else if(e.kind==='signal'&&one(b.type,['offer','answer','ice','again'] as const)&&obj(b.data))signals.push({n:e.n,from:e.from,type:b.type,data:b.data})}
 return{now:v.now,id:v.id,at:{place:splitPlace(v.at.place).place,x:v.at.x,z:v.at.z},full:v.full===true,peers:keep(v.peers,readPeer),chat,signals,cursor:v.cursor,call:readCall(v.call),shared:v.shared===undefined?null:readShared(v.shared)};
}
export function readHome(v:unknown):Home|null{
 if(!obj(v)||!obj(v.me)||!text(v.me.name,24))return null;const m=v.me;
 return{me:{name:m.name as string,showOnline:m.showOnline===true,allowJoin:m.allowJoin===true,allowInvites:m.allowInvites===true,...(one(m.reach,['friends','everyone','quiet'] as const)?{reach:m.reach}:{})},...(Array.isArray(v.blocked)?{blocked:keep(v.blocked,b=>obj(b)&&isId(b.person)&&text(b.name,24)?{person:b.person,name:shownName(b.name)}:null)}:{}),
  friends:keep(v.friends,f=>obj(f)&&isId(f.contact)&&text(f.name,24)&&one(f.state,['pending','accepted'] as const)?{contact:f.contact,name:shownName(f.name),state:f.state,outgoing:f.outgoing===true,online:f.online===true,place:isPlace(f.place)?splitPlace(f.place).place:null,title:text(f.title,40)?shownTitle(f.title):null,joinable:f.joinable===true,world:isId(f.world)?f.world:null}:null),
  invites:keep(v.invites,i=>obj(i)&&isId(i.id)&&text(i.from,24)&&text(i.title,40)&&num(i.at,1e14)?{id:i.id,from:shownName(i.from),title:shownTitle(i.title),at:i.at}:null),
  worlds:keep(v.worlds,w=>obj(w)&&isId(w.id)&&text(w.title,40)&&one(w.kind,['invited','friends','public'] as const)?{id:w.id,title:shownTitle(w.title),kind:w.kind,guided:w.guided===true,host:w.host===true,used:num(w.used,1e14)?w.used:0,here:int(w.here)?w.here:0}:null)};
}
/** ABCDE-FGH23 is easier to read aloud. */
export const showCode=(c:string)=>c.slice(0,5)+'-'+c.slice(5);
export const cleanCode=(raw:string)=>{const c=raw.toUpperCase().replace(/[^A-Z0-9]/g,'');return /^[A-HJ-NP-Z2-9]{10}$/.test(c)?c:null};
