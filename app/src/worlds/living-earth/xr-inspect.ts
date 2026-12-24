// Pointing at a building in the headset: which one the ray meets first, and what its card says.
import type {BoardWords} from '../../shared/spatial/xr-board';
import {facts,heightOf} from '../tabletop/building-facts';
import {toLocal,type Placed} from './terrain';
import type {P3} from './xr-walk';

/** Further away than this a building is scenery, not something being looked at. */
export const REACH=150;
type Box=Pick<Placed,'x'|'z'|'yaw'|'w'|'d'|'pad'>;
/** Metres along a unit ray to an upright box, or null when it misses. From inside the box it is 0. */
export function rayBox(from:P3,dir:P3,b:Box,height:number):number|null{
 const o=toLocal(from,b),v=toLocal(dir,{x:0,z:0,yaw:b.yaw});let near=0,far=Infinity;
 for(const[p,d,lo,hi]of[[o.x,v.x,-b.w/2,b.w/2],[from.y,dir.y,b.pad,b.pad+height],[o.z,v.z,-b.d/2,b.d/2]]){
  if(Math.abs(d)<1e-9){if(p<lo||p>hi)return null;continue}
  const a=(lo-p)/d,c=(hi-p)/d;near=Math.max(near,Math.min(a,c));far=Math.min(far,Math.max(a,c));if(near>far)return null;
 }
 return near;
}
export function pointedAt<B extends Placed>(all:readonly B[],from:P3,dir:P3,skip:string|null=null):{at:B;distance:number}|null{
 const n=Math.hypot(dir.x,dir.y,dir.z);if(!(n>1e-6)||![from.x,from.y,from.z].every(Number.isFinite))return null;const way={x:dir.x/n,y:dir.y/n,z:dir.z/n};
 let best:{at:B;distance:number}|null=null;
 for(const b of all){if(b.id===skip||Math.hypot(b.x-from.x,b.z-from.z)>REACH+b.w+b.d)continue;const t=rayBox(from,way,b,heightOf(b));if(t!==null&&t<=REACH&&(!best||t<best.distance))best={at:b,distance:t}}
 return best;
}
export function factsOf(b:Placed,distance:number):BoardWords{
 const f=facts(b),away=distance<10?Math.round(distance):Math.round(distance/5)*5;
 return{title:f.name,lines:[f.district+' · '+f.size,f.position],foot:'Concept, not built · '+away+' m away'};
}
