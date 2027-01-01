// The way of moving this player chose, kept for every world and the map (menu/shared.mjs). The ways themselves are part of the kit: movement/ways.mjs.
import {readShared,writeShared} from '../menu/shared.mjs';
import {WAYS,wearWay,type Way} from '../movement/index.mjs';

export {WAYS,wearWay,type Way};
/** On top of the ways of the kit: the walking a world was made with, where it has one of its own (old-walker.ts). Elsewhere it is the usual one. */
export const MADE='made';
const OLD='lemuria-way-v1',listeners=new Set<()=>void>();let current:string|undefined;
export const isWay=(v:unknown):v is string=>typeof v==='string'&&(v===MADE||WAYS.some(w=>w.id===v));
/** The way this player chose, for whichever character they wear. */
export function readWay():string{if(current===undefined){let v:unknown=readShared().way;try{v??=localStorage.getItem(OLD)}catch{/* none kept */}current=isWay(v)?v:WAYS[0].id}return current}
export function saveWay(id:string){if(!isWay(id))return;current=id;writeShared({way:id});listeners.forEach(f=>f())}
export const watchWay=(f:()=>void)=>{listeners.add(f);return()=>{listeners.delete(f)}};
