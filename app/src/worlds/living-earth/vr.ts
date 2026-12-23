// VR in Living Earth: the rules, without WebXR or three.js. A headset is one more way to steer the same walker: every
// step, thumbstick push and teleport goes through stepWalker, so doors, walls, stairs, trees and the lake hold in VR too.
// `Rig` places the player's room (the headset's own floor space) on the land: turned by `yaw`, then moved to x, y, z.
import {still,type Land,type Move} from './movement';
import {stepWalker,type House,type Walker} from './world-walk';

export type Flat={x:number;z:number};
export type Rig=Flat&{y:number;yaw:number};
export type Point=Flat&{y:number};
/** The same turn three.js uses: a positive yaw turns left. */
export const turned=(p:Flat,yaw:number):Flat=>{const c=Math.cos(yaw),s=Math.sin(yaw);return{x:p.x*c+p.z*s,z:-p.x*s+p.z*c}};
/** Room to land, and the land to the room. */
export const toLand=(r:Rig,p:Point):Point=>{const q=turned(p,r.yaw);return{x:q.x+r.x,y:p.y+r.y,z:q.z+r.z}};
export const unrig=(r:Rig):Rig=>{const q=turned({x:-r.x,z:-r.z},-r.yaw);return{x:q.x,y:-r.y,z:q.z,yaw:-r.yaw}};
/** Which way a head looks on the flat, from its quaternion; `last` when it looks straight up or down. */
export function heading(q:{x:number;y:number;z:number;w:number},last=0){
 const fx=-2*(q.x*q.z+q.w*q.y),fz=-(1-2*(q.x*q.x+q.y*q.y));return Math.hypot(fx,fz)<.12?last:Math.atan2(-fx,-fz);
}
const SLICE=1/60;
const halted=(w:Walker):Walker=>({body:{...w.body,vx:0,vz:0},inside:w.inside&&{...w.inside,walk:{...w.inside.walk,loco:{...w.inside.walk.loco,velocity:{x:0,z:0}}}}});
/** Walks toward a point at once, in the walker's own slices, until it is there, something is in the way, or `most` seconds are up. */
function towards(land:Land,houses:readonly House[],from:Walker,to:Flat,near:number,most:number,pace:Partial<Move>):Walker{
 let w=from,best=Infinity,stuck=0;
 for(let t=0;t<most;t+=SLICE){
  const dx=to.x-w.body.x,dz=to.z-w.body.z,d=Math.hypot(dx,dz);if(d<=near)break;
  if(d<best-.002){best=d;stuck=0}else if((stuck+=SLICE)>.3)break;
  const v=Math.hypot(w.body.vx,w.body.vz),k=Math.min(1,Math.max(.25,d/Math.max(.02,v*.12)));
  w=stepWalker(land,houses,w,{...still,...pace,x:dx/d*k,z:dz/d*k},SLICE);
 }
 return w;
}
/** The farthest a teleport goes, metres. */
export const REACH=12;
/** A teleport is the straight walk there, taken at once: it stops at a wall, a trunk, a slope or a shut door like any walk. */
export function dash(land:Land,houses:readonly House[],from:Walker,to:Flat):Walker{
 const dx=to.x-from.body.x,dz=to.z-from.body.z,d=Math.hypot(dx,dz);if(!Number.isFinite(d)||d<.05)return from;
 const k=Math.min(1,REACH/d);return halted(towards(land,houses,halted(from),{x:from.body.x+dx*k,z:from.body.z+dz*k},.12,5,{}));
}
/** The player really walked in their room: the body follows the head. Its speed is left as it was. */
export function follow(land:Land,houses:readonly House[],from:Walker,by:Flat):Walker{
 const w=towards(land,houses,halted(from),{x:from.body.x+by.x,z:from.body.z+by.z},.012,.4,{walk:true});
 return w.inside?w:{...w,body:{...w.body,vx:from.body.vx,vz:from.body.vz}};
}
/** Where a thrown arc from a hand meets the floor. Indoors the floor is the storey the player stands on. */
export function throwArc(from:Point,dir:Point,floor:(x:number,z:number)=>number,speed=9.5,gravity=9.8):{path:Point[];hit:Point|null}{
 const n=Math.hypot(dir.x,dir.y,dir.z)||1,v={x:dir.x/n*speed,y:dir.y/n*speed,z:dir.z/n*speed},path:Point[]=[{...from}];
 for(let i=1;i<=48;i++){const t=i*.045,p={x:from.x+v.x*t,y:from.y+v.y*t-gravity*t*t/2,z:from.z+v.z*t},h=floor(p.x,p.z);
  if(p.y<=h){const a=path[path.length-1],ha=a.y-floor(a.x,a.z),hb=p.y-h,k=ha>0?ha/(ha-hb):0,x=a.x+(p.x-a.x)*k,z=a.z+(p.z-a.z)*k,hit={x,y:floor(x,z),z};path.push(hit);return{path,hit}}
  path.push(p)}
 return{path,hit:null};
}
/** Where a ray meets an upright card of the given size (metres, from its middle), or null. The card faces `yaw`, tipped back by `tip`. */
export function onCard(from:Point,dir:Point,card:Point&{yaw:number;tip:number},half:{w:number;h:number}){
 const local=(p:Point)=>{const q=turned(p,-card.yaw),c=Math.cos(-card.tip),s=Math.sin(-card.tip);return{x:q.x,y:p.y*c-q.z*s,z:p.y*s+q.z*c}};
 const o=local({x:from.x-card.x,y:from.y-card.y,z:from.z-card.z}),d=local(dir);if(d.z>=-1e-4)return null;
 const t=-o.z/d.z;if(t<=0)return null;const x=o.x+d.x*t,y=o.y+d.y*t;return Math.abs(x)<=half.w&&Math.abs(y)<=half.h?{x,y}:null;
}
/** Browsers that live in a headset: they need smooth edges in the picture from the start (it cannot be added later). */
export const inHeadset=(ua:string)=>/OculusBrowser|Quest|VisionOS|Pico|Wolvic/i.test(ua);
