// Ways of moving: a walk, a way of running and a way of standing that belong together, and that any person can take on.
// The moves come from real people: 100STYLE by Ian Mason (CC BY 4.0) and Mixamo, made by scripts/movement/styles.mjs.
// A way changes how somebody goes, never what they can do: jumps, climbing and the full sprint stay the same for everyone.
import {readShared,writeShared} from '../menu/shared.mjs';
import {TABLE,type Mover,type Person} from '../movement/index.mjs';
// @ts-ignore the kit's own files have no types of their own
import {Track} from '../movement/track.mjs';
// @ts-ignore
import {unpack} from '../movement/move-file.mjs';
import {WAYS,type Way} from './ways-list';

export {WAYS,type Way};
const HOME='/assets/moves/ways/',KEY='lemuria-way-v1',listeners=new Set<()=>void>();let current:string|undefined;
export const isWay=(v:unknown):v is string=>typeof v==='string'&&WAYS.some(w=>w.id===v);
/** The way this player chose, for whichever character they wear. */
export function readWay():string{if(current===undefined){let v:unknown=readShared().way;try{v??=localStorage.getItem(KEY)}catch{/* none kept */}current=isWay(v)?v:WAYS[0].id}return current}
export function saveWay(id:string){if(!isWay(id))return;current=id;writeShared({way:id});/* kept for every world and the map */listeners.forEach(f=>f())}
export const watchWay=(f:()=>void)=>{listeners.add(f);return()=>{listeners.delete(f)}};

const files=new Map<string,Promise<unknown>>();
const file=(n:string)=>{let p=files.get(n);if(!p){p=fetch(HOME+n+'.move').then(r=>{if(!r.ok)throw Error('Move not found: '+n);return r.arrayBuffer()}).then(b=>unpack(b));p.catch(()=>files.delete(n));files.set(n,p)}return p};
type Pace={walk:number;run:number;full:boolean;t:number;table:typeof TABLE};
const paces=new WeakMap<Person,Pace>(),asked=new WeakMap<Person,string>();
/** Dresses a person in a way of moving. True once it is worn; what they do at that moment flows on. */
export async function wearWay(p:Person,id:string):Promise<boolean>{
 const w=WAYS.find(x=>x.id===id)??WAYS[0];if(asked.get(p)===w.id)return false;asked.set(p,w.id);let got:unknown[];
 try{got=await Promise.all([w.walk,w.run,w.idle,WAYS[0].run,WAYS[0].sprint].map(n=>n?file(n):null))}catch(e){if(asked.get(p)===w.id)asked.delete(p);console.warn((e as Error).message);return false}
 if(asked.get(p)!==w.id)return false;const b=p.body,[walk,run,idle,jog,sprint]=got.map(m=>m?new Track(m,p.rig):null);
 // Each stands in for the kit's own move and goes by its name, so everything that asks for a walk gets this one.
 const set=(name:string,t:object|null)=>{if(!t){b.own.delete(name);return}b.own.set(name,Object.create(t,{name:{value:name}}))};
 set('walk',walk);set('stroll',walk);set('jog',run??jog);set('run',sprint);set('idle',idle);
 paces.set(p,{walk:Math.min(2.2,Math.max(.7,walk.pace*b.rig.size)),run:run?Math.min(4.5,Math.max(2.8,run.pace*b.rig.size)):TABLE.run,full:!run,t:0,table:{...TABLE}});
 if(b.act){const n=b.act.t.name;if(n==='walk'||n==='jog')p.play(n,{hold:false})}
 else if(b.now&&['idle','settle','stop','start','turn','go'].includes(b.state)){const v=b.speedNow??0;b.now=null;b.idleAt=undefined;if(v>.4){b.enterGait(v,.2);b.state='go'}else{b.state='';b.enterIdle(.25)}}
 return true;
}
/** Every frame, before or after the step: the mover goes as fast as this way does. Somebody who keeps running gets into the full sprint. */
export function keepPace(p:Person,m:Mover,dt:number){
 const w=paces.get(p);if(!w){m.table=undefined;return}w.t=m.speed>2.3?w.t+dt:0;b(p).speedNow=m.speed;
 const t=w.table;t.walk=w.walk;t.run=w.run;t.sprint=w.full||w.t>1.6?TABLE.sprint:w.run;m.table=t;
}
const b=(p:Person)=>p.body as {speedNow?:number};
