// The world a player stands in stays where it is while a menu, or Home, is open over it: mounted, asleep, same spot,
// same heading. This decides which world is held and when it has to start again.
import {createContext} from 'react';
import type {Location} from 'react-router-dom';

/** True inside a held world while something is open over it: stop drawing, stop listening. */
export const WorldRest=createContext(false);

export const HELD_WORLDS=['sanctuary','living-earth','skysea','lyra','celestial','star-calendar'] as const;
export type HeldWorld=typeof HELD_WORLDS[number];
export const isHeldWorld=(id:string|undefined):id is HeldWorld=>HELD_WORLDS.includes(id as HeldWorld);
/** The home stands behind the start screen before the first step, awake: Begin and Continue then walk on in that same place. */
export const START='start';
export const atStart=(pathname:string,search:string):Held|null=>(pathname==='/'||pathname==='/portal')&&!/[?&]depth=/.test(search)?{id:'sanctuary',location:{pathname:'/sanctuary',search:'',hash:'',state:null,key:START},visit:START,here:false}:null;
/** `visit` changes when the world must start again; `here` is whether the player is in it now. */
export type Held={id:HeldWorld;location:Location;visit:string;here:boolean};

export function holdWorld(was:Held|null,id:string|undefined,location:Location):Held|null{
 if(!isHeldWorld(id))return was&&was.here?{...was,here:false}:was;
 if(was?.id!==id)return{id,location,visit:location.key,here:true};
 if(was.location===location&&was.here)return was;
 // Back from a menu, the plain address (or the browser's own Back) means "where I was". One that asks for a place, a
 // tide call or a friend arrives there instead.
 const asks=Boolean(location.search||(location.state as {tide?:unknown;through?:unknown}|null)?.tide||(location.state as {lyra?:unknown}|null)?.lyra||(location.state as {through?:unknown;gate?:unknown}|null)?.through||(location.state as {gate?:unknown}|null)?.gate);
 const again=!was.here&&asks&&location.key!==was.location.key;
 return{id,location,visit:again?location.key:was.visit,here:true};
}
