// Cooperative contract for Living Earth. Rules first, transport second: the same strict messages work over any
// transport, and the only transport connected today is this browser (two tabs). Online rooms stay behind the shared
// acceptance gate (multiplayer/online-gate.ts); nothing here can switch them on.
import {createLimiter} from '../../multiplayer/netcode';
import {BEDS,isSpecies,type SpeciesId} from './garden';
import {SEATS} from './tale/arrival';
import {dayOn,freshPatches,openPatch,packPatch,PLACES,spotOf,workPatch,type Act,type Patch,type Suit} from './nature/plots';

export const COOP='lemuria.living-earth.coop.v1';
export type Pose={x:number;y:number;z:number;yaw:number;speed:number};
export type SharedBed={rev:number;by:string;crop:SpeciesId|null;care:number};
/** One patch of the shared plots as it stood on a shared day (nature/shared-sky.ts). Everyone grows it on from there by the same rules. */
export type SharedPatch={k:number;rev:number;by:string;day:number;p:number[]};
export type Message=
 |{v:typeof COOP;kind:'pose';id:string;seq:number;pose:Pose}
 |{v:typeof COOP;kind:'wave';id:string;seq:number}
 |{v:typeof COOP;kind:'beds';id:string;seq:number;beds:SharedBed[]}
 |{v:typeof COOP;kind:'raise';id:string;seq:number;/** Who set each part of the shared frame, in order. */parts:string[]}
 |{v:typeof COOP;kind:'farm';id:string;seq:number;/** Only the patches that changed, or all of them for a newcomer. */list:SharedPatch[]}
 |{v:typeof COOP;kind:'sit';id:string;seq:number;/** The quiet place this traveller sits in (tale/arrival.ts), or null once they get up. */seat:string|null}
 |{v:typeof COOP;kind:'leave';id:string;seq:number};
export const validId=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9-]{8,64}$/.test(v);
const near=(v:unknown,m:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=m;
const keys=(o:object,n:string)=>Object.keys(o).sort().join()===n;
export const CARE=9;
function bed(v:unknown):SharedBed|null{const b=v as SharedBed;return b&&typeof b==='object'&&keys(b,'by,care,crop,rev')&&Number.isInteger(b.rev)&&b.rev>=0&&b.rev<1e6&&(b.by===''||validId(b.by))&&(b.crop===null||isSpecies(b.crop))&&Number.isInteger(b.care)&&b.care>=0&&b.care<=CARE?{rev:b.rev,by:b.by,crop:b.crop,care:b.care}:null}
/** The commons frame: eight parts, and nobody sets two in a row, so it takes at least two people. */
export const PARTS=8;
export const validParts=(v:unknown):v is string[]=>Array.isArray(v)&&v.length<=PARTS&&v.every((id,i)=>validId(id)&&id!==v[i-1]);
export const canRaise=(parts:readonly string[],by:string)=>parts.length<PARTS&&parts[parts.length-1]!==by;
/** Order-independent: the frame with more parts wins; equal ones settle on the same side everywhere. */
export const mergeParts=(a:readonly string[],b:readonly string[])=>[...(a.length!==b.length?(a.length>b.length?a:b):a.join()>=b.join()?a:b)];
function shared(v:unknown):SharedPatch|null{const q=v as SharedPatch;return q&&typeof q==='object'&&keys(q,'by,day,k,p,rev')&&Number.isInteger(q.k)&&q.k>=0&&q.k<PLACES&&Number.isInteger(q.rev)&&q.rev>=1&&q.rev<1e6&&validId(q.by)&&Number.isInteger(q.day)&&q.day>=1&&q.day<1e5&&openPatch(q.p,q.k)?{k:q.k,rev:q.rev,by:q.by,day:q.day,p:[...q.p]}:null}
const settle=(q:SharedPatch)=>q.day+'|'+q.by+'|'+q.p.join();
/** Order-independent and repeat-safe, patch by patch: the higher revision wins, and ties settle the same way everywhere. */
export function mergeFarm(a:ReadonlyMap<number,SharedPatch>,list:readonly SharedPatch[]):Map<number,SharedPatch>{const out=new Map(a);for(const q of list){const p=out.get(q.k);if(!p||q.rev>p.rev||(q.rev===p.rev&&settle(q)>settle(p)))out.set(q.k,q)}return out}
/** The shared plots on a given day. Untouched patches wait as they were found. */
export function farmOn(a:ReadonlyMap<number,SharedPatch>,day:number,suit?:Suit):Patch[]{return freshPatches().map((fresh,k)=>{const q=a.get(k);if(!q)return fresh;const{plot,i}=spotOf(k);let p=openPatch(q.p,k)??fresh;for(let d=Math.max(q.day,day-120);d<day;d++)p=dayOn(p,plot,i,d,suit);return p})}
/** Accepts only exact, bounded messages. Anything else is dropped, never repaired. */
export function parse(raw:unknown):Message|null{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;const m=raw as Record<string,unknown>;
 if(m.v!==COOP||!validId(m.id)||typeof m.seq!=='number'||!Number.isSafeInteger(m.seq)||m.seq<1)return null;
 const base={v:COOP,id:m.id,seq:m.seq} as const;
 if(m.kind==='pose'){const p=m.pose as Pose;if(!keys(m,'id,kind,pose,seq,v')||!p||typeof p!=='object'||!keys(p,'speed,x,y,yaw,z')||!near(p.x,8000)||!near(p.z,8000)||!near(p.y,1500)||!near(p.yaw,1e4)||!near(p.speed,20)||p.speed<0)return null;return{...base,kind:'pose',pose:{x:p.x,y:p.y,z:p.z,yaw:p.yaw,speed:p.speed}}}
 if(m.kind==='beds'){if(!keys(m,'beds,id,kind,seq,v')||!Array.isArray(m.beds)||m.beds.length!==BEDS)return null;const beds=m.beds.map(bed);return beds.every(Boolean)?{...base,kind:'beds',beds:beds as SharedBed[]}:null}
 if(m.kind==='raise')return keys(m,'id,kind,parts,seq,v')&&validParts(m.parts)?{...base,kind:'raise',parts:[...m.parts]}:null;
 if(m.kind==='farm'){if(!keys(m,'id,kind,list,seq,v')||!Array.isArray(m.list)||!m.list.length||m.list.length>PLACES)return null;const list=m.list.map(shared);return list.every(Boolean)&&new Set(list.map(q=>q!.k)).size===list.length?{...base,kind:'farm',list:list as SharedPatch[]}:null}
 if(m.kind==='sit')return keys(m,'id,kind,seat,seq,v')&&(m.seat===null||SEATS.some(s=>s.id===m.seat))?{...base,kind:'sit',seat:m.seat as string|null}:null;
 if((m.kind==='wave'||m.kind==='leave')&&keys(m,'id,kind,seq,v'))return{...base,kind:m.kind};
 return null;
}
export const freshBeds=():SharedBed[]=>Array.from({length:BEDS},()=>({rev:0,by:'',crop:null,care:0}));
/** Tend a shared bed: the first act plants it, later acts care for it. Everyone converges on the same beds. */
export function tend(beds:readonly SharedBed[],i:number,by:string,seed:SpeciesId):SharedBed[]{return beds.map((b,k)=>k!==i?b:b.crop?{rev:b.rev+1,by,crop:b.crop,care:Math.min(CARE,b.care+1)}:{rev:b.rev+1,by,crop:seed,care:0})}
/** Order-independent and repeat-safe: the higher revision wins, ties go to the larger care, then id. */
export function merge(a:readonly SharedBed[],b:readonly SharedBed[]):SharedBed[]{return a.map((p,i)=>{const q=b[i];if(q.rev!==p.rev)return q.rev>p.rev?q:p;if(q.care!==p.care)return q.care>p.care?q:p;return q.by+(q.crop??'')>p.by+(p.crop??'')?q:p})}

export type Transport={post:(m:Message)=>void;listen:(fn:(raw:unknown)=>void)=>()=>void;close:()=>void};
export type Peer={id:string;pose:Pose;seen:number;waved:number;seat:string|null};
export const MAX_PEERS=7,GONE=6000;
/** One player's side of a shared session: sequence guard, flood limit, peer cap and time-out. */
export class Session{
 beds=freshBeds();parts:string[]=[];farm:ReadonlyMap<number,SharedPatch>=new Map();peers=new Map<string,Peer>();seat:string|null=null;private seq=0;private last=new Map<string,number>();private allow=createLimiter(40,25);private stop:()=>void;
 constructor(readonly id:string,private wire:Transport,private changed:()=>void,private clock:()=>number=Date.now){this.stop=wire.listen(raw=>this.receive(raw))}
 private post(m:{kind:'pose';pose:Pose}|{kind:'wave'}|{kind:'beds';beds:SharedBed[]}|{kind:'raise';parts:string[]}|{kind:'farm';list:SharedPatch[]}|{kind:'sit';seat:string|null}|{kind:'leave'}){this.wire.post({v:COOP,id:this.id,seq:++this.seq,...m} as Message)}
 receive(raw:unknown){
  const m=parse(raw),now=this.clock();if(!m||m.id===this.id||!this.allow(m.id,now)||m.seq<=(this.last.get(m.id)??0))return;
  if(m.kind==='leave'){this.last.set(m.id,m.seq);if(this.peers.delete(m.id))this.changed();return}
  const known=this.peers.get(m.id);if(!known&&this.peers.size>=MAX_PEERS)return;this.last.set(m.id,m.seq);if(this.last.size>256)this.last.delete(this.last.keys().next().value!);
  if(m.kind==='pose'){this.peers.set(m.id,{id:m.id,pose:m.pose,seen:now,waved:known?.waved??0,seat:known?.seat??null});if(!known){if(this.seat)this.post({kind:'sit',seat:this.seat});this.post({kind:'beds',beds:this.beds});if(this.parts.length)this.post({kind:'raise',parts:this.parts});if(this.farm.size)this.post({kind:'farm',list:[...this.farm.values()]});this.changed()}}
  else if(m.kind==='wave'){if(known){this.peers.set(m.id,{...known,waved:now,seen:now});this.changed()}}
  else if(m.kind==='sit'){if(known){this.peers.set(m.id,{...known,seat:m.seat,seen:now});this.changed()}}
  else if(m.kind==='raise'){this.parts=mergeParts(this.parts,m.parts);this.changed()}
  else if(m.kind==='farm'){this.farm=mergeFarm(this.farm,m.list);this.changed()}
  else{this.beds=merge(this.beds,m.beds);this.changed()}
 }
 move(pose:Pose){this.post({kind:'pose',pose})}
 wave(){this.post({kind:'wave'})}
 /** Sits down in a quiet place, or gets up again. Only the place is said: the breathing itself follows everybody's own clock. */
 sit(seat:string|null){if(seat===this.seat)return;this.seat=seat;this.post({kind:'sit',seat})}
 beside(seat:string|null){return seat?[...this.peers.values()].filter(p=>p.seat===seat).length:0}
 tend(i:number,seed:SpeciesId){this.beds=tend(this.beds,i,this.id,seed);this.post({kind:'beds',beds:this.beds});this.changed()}
 /** Works one shared patch on a shared day, by the same rules as a farm of your own. */
 work(k:number,act:Act,pick:string|null,day:number,suit?:Suit){
  if(!Number.isInteger(k)||k<0||k>=PLACES)return{ok:false,text:'Nothing here.',baskets:0};const r=workPatch(farmOn(this.farm,day,suit)[k],spotOf(k).plot,act,pick);if(!r.ok)return r;
  const q:SharedPatch={k,rev:(this.farm.get(k)?.rev??0)+1,by:this.id,day,p:packPatch(r.patch)};this.farm=mergeFarm(this.farm,[q]);this.post({kind:'farm',list:[q]});this.changed();return r;
 }
 /** Sets the next part, if someone else set the last one. */
 raise(){if(!this.peers.size||!canRaise(this.parts,this.id))return false;this.parts=[...this.parts,this.id];this.post({kind:'raise',parts:this.parts});this.changed();return true}
 prune(){const now=this.clock();let gone=false;for(const p of this.peers.values())if(now-p.seen>GONE){this.peers.delete(p.id);gone=true}if(gone)this.changed()}
 close(){this.post({kind:'leave'});this.stop();this.wire.close();this.peers.clear()}
}
/** Two tabs of the same browser. Nothing leaves the device. */
export function browserTransport(room='same-browser'):Transport{
 const c=new BroadcastChannel('lemuria-living-earth:'+room);
 return{post:m=>c.postMessage(m),listen:fn=>{const on=(e:MessageEvent)=>fn(e.data);c.addEventListener('message',on);return()=>c.removeEventListener('message',on)},close:()=>c.close()};
}
