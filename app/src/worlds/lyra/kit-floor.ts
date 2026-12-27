// The Lyran floors as the movement kit asks for them. A floor is looked for near the one stood on (me.y), also from the top of a
// jump, so nobody leaps through a gallery, and what stands in the way is walked round as before.
import type {Place} from '../../movement/index.mjs';
import {walk,type Ground} from './plan';
export function floorFor(ground:()=>Ground,me:{y:number}){
 const under:Place={ground:(x,z)=>ground().floor(x,z,me.y)??-Infinity,move:(from,by)=>{const q=walk(ground(),{x:from.x,y:me.y,z:from.z},by.x,by.z);me.y=q.y;return{x:q.x-from.x,z:q.z-from.z}}};
 return{under,/** The same floor for the soles, never missing. */feet:(x:number,z:number)=>ground().floor(x,z,me.y)??me.y};
}
