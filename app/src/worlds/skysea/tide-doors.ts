// Tide doors stand around Lemuria's village. Each one asks for one call in Skysea, and brings the traveller back to
// the same spot. Pure: positions, words, and what is carried through a door.
import {Day} from './days';
import {CALLS,callOf,isOpen,type Call} from './calls';
import {readSave,SAVE_KEY,type CallId} from './plan';
export type Door={id:CallId;x:number;z:number;yaw:number;near:string};
/** Metres in the Living Earth land frame, on open ground in and around the village. */
export const DOORS:readonly Door[]=[
 {id:'lamps',x:-4,z:-24,yaw:1.4,near:'beside the arrival path'},
 {id:'bell',x:2,z:53,yaw:3.14,near:'behind the Visitor Centre'},
 {id:'meadow',x:46,z:-53,yaw:-.9,near:'at the garden’s edge'},
 {id:'gallop',x:-101,z:-6,yaw:1.5,near:'on the open ground west of the village'},
 {id:'herd',x:86,z:-6,yaw:-1.5,near:'on the way to the creek'},
 {id:'gate',x:-2,z:-112,yaw:0,near:'past your sanctuary'},
 {id:'shell',x:-64,z:46,yaw:2.2,near:'in the quiet south-west of the village'},
 {id:'dawn',x:68,z:54,yaw:-2.4,near:'on the rise south-east of the village'},
];
export const REACH=4,CALLING=16;
export const doorFor=(id:unknown)=>DOORS.find(d=>d.id===id)??null;
export function doorNear(at:{x:number;z:number},r=REACH):Door|null{return DOORS.map(d=>({d,m:Math.hypot(d.x-at.x,d.z-at.z)})).filter(q=>q.m<r).sort((a,b)=>a.m-b.m)[0]?.d??null}
/** Far enough that the door does not stand between a traveller and the camera behind them. */
const OUT=7.5;
/** Where someone who comes out of a door stands, and the way they face. */
export const outOf=(d:Door)=>({x:d.x+Math.sin(d.yaw)*OUT,z:d.z+Math.cos(d.yaw)*OUT,to:{x:d.x+Math.sin(d.yaw)*20,z:d.z+Math.cos(d.yaw)*20}});
export type DoorState='open'|'waiting'|'answered';
export const doorState=(d:Door,done:readonly CallId[]):DoorState=>done.includes(d.id)?'answered':isOpen(callOf(d.id)!,done)?'open':'waiting';
export const callAt=(d:Door):Call=>callOf(d.id)!;
export function answeredCalls(store:Pick<Storage,'getItem'>|null):CallId[]{try{return readSave(store?.getItem(SAVE_KEY)??null).calls}catch{return[]}}
/** Today's small tasks in Skysea, as this device last saw them. */
export function todayInSkysea(store:Pick<Storage,'getItem'>|null){let log=null;try{log=readSave(store?.getItem(SAVE_KEY)??null).day}catch{/* a fresh day */}return new Day(log).list(false)}
export const nextDoor=(done:readonly CallId[])=>DOORS.find(d=>doorState(d,done)==='open')??null;
export type Through={door:CallId;tabs:boolean};export type Back={door:CallId;answered:CallId|null;tabs:boolean};
const part=(s:unknown,k:string)=>{const v=s&&typeof s==='object'?(s as Record<string,unknown>)[k]:null;return v&&typeof v==='object'?v as Record<string,unknown>:null};
/** Carried in the browser's own history, never in the address, and checked on the way in. */
export function fromDoor(state:unknown):Through|null{const v=part(state,'through'),d=doorFor(v?.door);return d?{door:d.id,tabs:v!.tabs===true}:null}
export function backFrom(state:unknown):Back|null{const v=part(state,'tide'),d=doorFor(v?.door);return d?{door:d.id,answered:callOf(v!.answered)?.id??null,tabs:v!.tabs===true}:null}
export const ALL=CALLS.length;
