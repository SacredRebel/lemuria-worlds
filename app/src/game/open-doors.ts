// The opened doors in this game: the rule and the record are menu/doors.mjs, the same file the Black Mountain map reads. Here are the
// pages and the city that want to hear of a change, and what was opened while the storage says no.
import {addDoors,openDoors,readDoors,visitedBefore as before} from '../menu/doors.mjs';
import type {DoorsRecord} from '../menu/doors.mjs';
import {DOORS} from '../menu/worlds.mjs';
export {cleanDoors,DOORS_KEY,isOpenDoor,joinDoors,nextDoor,readDoors} from '../menu/doors.mjs';
export type {DoorsRecord} from '../menu/doors.mjs';
type Store=Pick<Storage,'getItem'|'setItem'>&Partial<Pick<Storage,'key'|'length'>>;
const device=():Store|null=>{try{return window.localStorage}catch{return null}};
const listeners=new Set<()=>void>();
export const watchDoors=(f:()=>void)=>{listeners.add(f);return()=>{listeners.delete(f)}};
/** Opened while the storage says no: open for this visit. */
const visit=new Set<string>();
function add(more:DoorsRecord,store:Store|null){addDoors(more,store);for(const id in more.open)visit.add(id);listeners.forEach(f=>f())}
/** True when it was closed until now. */
export function openWorld(id:string,store=device(),now=new Date()):boolean{if(!DOORS.includes(id)||readDoors(store).open[id])return false;const was=visit.has(id);add({v:1,open:{[id]:now.toISOString()},part:{}},store);return !was}
export const keepPart=(id:string,bits:number,store=device())=>{add({v:1,open:{},part:{[id]:bits}},store)};
/** The worlds whose own saves show that this player was there before there were doors. */
export const visitedBefore=(scope:string,store=device()):string[]=>before(scope,store);
/** Every open world now: opened by a keeper, or visited before. */
export const openWorlds=(scope:string,store=device()):Set<string>=>new Set([...openDoors(scope,store),...visit]);
