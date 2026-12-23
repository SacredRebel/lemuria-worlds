// Walking the open land in a headset: where the tracked floor stands in the world, steps taken in the real room, and the
// arc that says where a teleport lands. Pure functions on the same ground, walls, doors, stairs and water as every other
// way of playing (world-walk.ts, residence-walk.ts, water.ts), so nothing opens in VR that is shut on a screen.
import {clearLine} from '../sanctuary/sanctuary-locomotion';
import {walk} from '../sanctuary/sanctuary';
import {heightAt,inRect,restingWalk,stairLevel} from '../residences/residence-walk';
import {CLIMB,pushOut,standing,type Body,type Land} from './movement';
import {toLocal,toWorld} from './terrain';
import {enter,outdoors,shutAt,type House,type Walker} from './world-walk';

export type P3={x:number;y:number;z:number};
/** Where the headset's floor origin stands in the world, and how far it is turned (three.js rotation.y). */
export type Rig={x:number;y:number;z:number;yaw:number};

export const fromRig=(r:Rig,p:P3):P3=>{const q=toWorld(p,r);return{x:q.x,y:r.y+p.y,z:q.z}};
/** A direction turned with the rig. */
export const turned=(yaw:number,d:P3):P3=>{const q=toWorld(d,{x:0,z:0,yaw});return{x:q.x,y:d.y,z:q.z}};
/** The rig that puts a head tracked at `head` (floor space) over the body's feet. `lift` raises a seated player. */
export function rigOver(b:{x:number;y:number;z:number},head:{x:number;z:number},yaw:number,lift=0):Rig{const o=toWorld(head,{x:0,z:0,yaw});return{x:b.x-o.x,y:b.y+lift,z:b.z-o.z,yaw}}
/** The offset for XRReferenceSpace.getOffsetReferenceSpace that makes tracked poses come out in world coordinates: the rig, undone. */
export function rigOffset(r:Rig){const p=toWorld({x:-r.x,z:-r.z},{x:0,z:0,yaw:-r.yaw});return{position:{x:p.x,y:-r.y,z:p.z},orientation:{x:0,y:Math.sin(-r.yaw/2),z:0,w:Math.cos(r.yaw/2)}}}
/** The heading a viewer orientation looks along, as a rotation about y (0 looks to −z). Looking straight up or down falls back to the top of the head. */
export function headingOf(q:{x:number;y:number;z:number;w:number}){
 const fx=-2*(q.x*q.z+q.w*q.y),fz=-(1-2*(q.x*q.x+q.y*q.y));if(Math.hypot(fx,fz)>.12)return Math.atan2(-fx,-fz);
 const fy=-2*(q.y*q.z-q.w*q.x),s=fy>0?-1:1,ux=2*(q.x*q.y-q.w*q.z)*s,uz=2*(q.y*q.z+q.w*q.x)*s;return Math.atan2(-ux,-uz);
}

/** A tracking jump is not a step: further than this in one frame the world is laid out again around the head instead. */
export const LEAP=1.5;
const SLICE=.12;
/** A step in the real room, as far as the land, the walls and the furniture allow. */
export function roomStep(land:Land,houses:readonly House[],w:Walker,dx:number,dz:number):Walker{
 const len=Math.hypot(dx,dz);if(!Number.isFinite(len)||len<1e-6||len>LEAP)return w;
 const n=Math.ceil(len/SLICE);let s=w;for(let i=0;i<n;i++)s=slice(land,houses,s,dx/n,dz/n);return s;
}
function slice(land:Land,houses:readonly House[],w:Walker,dx:number,dz:number):Walker{
 const b=w.body,i=w.inside;
 if(i){
  const h=houses.find(q=>q.at.id===i.house);if(!h)return w;
  const d=toLocal({x:dx,z:dz},{x:0,z:0,yaw:h.at.yaw}),p=walk(h.world.floors[i.walk.level],i.walk.loco.position,d.x,d.z),level=stairLevel(h.ix,i.walk.level,p),at=toWorld(p,h.at);
  const body:Body={...b,x:at.x,z:at.z,y:h.at.pad+heightAt(h.ix,level,p)};
  return level===0&&!inRect(h.core,p,.25)?{body,inside:null}:{body,inside:{house:i.house,walk:{level,loco:{...i.walk.loco,position:p}},lift:0}};
 }
 const p=pushOut(b.x+dx,b.z+dz,land.solids(b.x+dx,b.z+dz));if(!land.ready(p.x,p.z)||shutAt(p))return w;
 const y=land.height(p.x,p.z),run=Math.hypot(p.x-b.x,p.z-b.z);if(y-b.y>.05&&(y-b.y)/Math.max(run,1e-6)>CLIMB)return w;
 const body:Body={...b,x:p.x,y,z:p.z},h=houses.find(q=>inRect(q.core,toLocal(body,q.at)));
 return h?enter(body,h):outdoors(body);
}

/** The arc of a teleport: thrown from the hand at SPEED, it falls like a ball and lands up to about 12 m away on level ground. */
export const SPEED=10,FALL=9.8,TICK=.04,LONGEST=3;
export type Aim={/** Points along the arc, for drawing. */path:P3[];/** Where it comes down; null when it never does. */hit:P3|null;/** The player standing there; null where nobody may go. */to:Walker|null};
/** The floor under a point for someone who is now at `w`: the storey they stand on, a house's ground floor seen from outside, or the land. */
function floorAt(land:Land,houses:readonly House[],w:Walker,x:number,z:number){
 const i=w.inside;for(const h of houses){const p=toLocal({x,z},h.at);if(inRect(h.core,p,.25))return h.at.pad+heightAt(h.ix,i?.house===h.at.id?i.walk.level:0,p)}
 return land.height(x,z);
}
export function aim(land:Land,houses:readonly House[],w:Walker,from:P3,dir:P3):Aim{
 const n=Math.hypot(dir.x,dir.y,dir.z),path:P3[]=[];if(![from.x,from.y,from.z,n].every(Number.isFinite)||n<1e-3)return{path,hit:null,to:null};
 const near=houses.filter(h=>Math.hypot(h.at.x-from.x,h.at.z-from.z)<60),vx=dir.x/n*SPEED,vz=dir.z/n*SPEED;let vy=dir.y/n*SPEED,p={...from},above=true;
 path.push(p);
 for(let t=0;t<LONGEST;t+=TICK){
  const q={x:p.x+vx*TICK,y:p.y+vy*TICK,z:p.z+vz*TICK};vy-=FALL*TICK;const floor=floorAt(land,near,w,q.x,q.z);
  if(q.y<=floor){
   // A hand reaching below the floor (a step down, a slope) is not a landing: the arc starts once it is above ground.
   if(!above){p=q;continue}
   const was=floorAt(land,near,w,p.x,p.z),k=Math.max(0,Math.min(1,(p.y-was)/Math.max(1e-6,p.y-was+floor-q.y))),x=p.x+(q.x-p.x)*k,z=p.z+(q.z-p.z)*k,hit={x,y:floorAt(land,near,w,x,z),z};
   path.push(hit);return{path,hit,to:stand(land,near,w,hit)};
  }
  above=true;p=q;path.push(p);
 }
 return{path,hit:null,to:null};
}

/** Whether the straight way from `a` to `b` comes near a building's own ground. */
function crosses(h:House,a:{x:number;z:number},b:{x:number;z:number}){
 const p=toLocal(a,h.at),q=toLocal(b,h.at),n=Math.max(1,Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/.4));
 for(let i=0;i<=n;i++)if(inRect(h.core,{x:p.x+(q.x-p.x)*i/n,z:p.z+(q.z-p.z)*i/n},.2))return true;return false;
}
/** The player at a landing point, if someone on foot could have gone straight there: through open doors, never through walls. */
export function stand(land:Land,houses:readonly House[],w:Walker,at:P3):Walker|null{
 const b=w.body,yaw=Math.hypot(at.x-b.x,at.z-b.z)>.05?Math.atan2(at.x-b.x,at.z-b.z):b.yaw;if(shutAt(at))return null;
 for(const h of houses){
  const level=w.inside?.house===h.at.id?w.inside.walk.level:0;
  if(w.inside?.house!==h.at.id&&!crosses(h,b,at))continue;
  const p=toLocal(at,h.at);if(!clearLine(h.world.floors[level],toLocal(b,h.at),p))return null;
  if(inRect(h.core,p,w.inside?.house===h.at.id?.25:0)){const to=stairLevel(h.ix,level,p),y=h.at.pad+heightAt(h.ix,to,p);return{body:standing(at.x,y,at.z,yaw),inside:{house:h.at.id,walk:restingWalk({level:to,p}),lift:0}}}
 }
 if(!land.ready(at.x,at.z))return null;const g=land.slope(at.x,at.z);if(Math.hypot(g.x,g.z)>CLIMB)return null;
 const p=pushOut(at.x,at.z,land.solids(at.x,at.z));if(Math.hypot(p.x-at.x,p.z-at.z)>.6)return null;
 return outdoors(standing(p.x,land.height(p.x,p.z),p.z,yaw));
}
