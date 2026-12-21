// The lie of the courtyard: land height, paths, and where trees, bushes, stones and grass stand. Pure data.
import type {Collider,Point} from './sanctuary';
import {groundHeight,solidColliders,TEMPLE} from './courtyard-motion';
import {sanctuaryBasin} from './sanctuary-movement';

/** The pond behind the temple. */
export const pond={x:0,z:-13.6,rx:6.4,rz:3.3,level:-.13};
const pondDistance=(x:number,z:number)=>Math.hypot((x-pond.x)/pond.rx,(z-pond.z)/pond.rz);
/** Flat where people walk (inside 9 x 8), then a bank and hills, with a hollow for the pond. */
export function landHeight(x:number,z:number){
 const edge=Math.max(0,Math.hypot(Math.max(0,Math.abs(x)-9),Math.max(0,Math.abs(z)-8)));
 const hill=Math.min(4.6,edge*.2)*(.66+.34*Math.sin(x*.27+z*.11)*Math.cos(z*.24));
 const t=Math.max(0,Math.min(1,(pondDistance(x,z)-.8)/.75)),dry=t*t*(3-2*t);
 return hill*dry-.55*(1-dry)*Math.min(1,edge)-.012;
}
/** Small repeatable random numbers, so the place is the same on every visit. */
export function dice(seed:number){return()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const paths:[number,number,number,number,number][]=[
 [0,1.2,0,-2,1.75],[0,2.4,-5,4,.72],[0,2.4,5,4,.72],[0,-.4,-5,-4,.72],[0,-.4,5,-4,.72],[0,0,-7.4,0,.62],
];
/** Metres to the edge of the paving; negative on it. */
export function toPaving(x:number,z:number){
 let d=Math.hypot(x-sanctuaryBasin.x,z-sanctuaryBasin.z)-3.1;
 for(const [ax,az,bx,bz,half] of paths){
  const vx=bx-ax,vz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz)));
  d=Math.min(d,Math.hypot(x-ax-vx*t,z-az-vz*t)-half);
 }
 return d;
}
export type Placed={x:number;y:number;z:number;s:number;turn:number;tone:number;/** Radians off upright. */lean?:number};
/** Broad crown, low spreading crown, slim cypress. */
export type TreeKind=0|1|2;
// Where trees, bushes, far trees and stones stand. A better model only needs these lists, nothing else in the scene.
export const trees:(Placed&{kind:TreeKind})[]=Array.from({length:28},(_,i)=>{const a=i*2.3999632297,x=Math.cos(a)*13.8,far=Math.sin(a)*11.7,z=pondDistance(x,far)<1.25?far-7:far;return {x,z,y:landHeight(x,z),s:.72+.42*(.5+.5*Math.sin(i*1.71)),turn:i*1.7,tone:(i*.618)%1,lean:Math.sin(i*2.3)*.07,kind:([0,1,0,2,1] as const)[i%5]}});
/** Tree trunks and low crowns the camera should not pass through. */
export const courtyardOccluders:Collider[]=trees.map(t=>({kind:'circle',x:t.x,z:t.z,r:(t.kind===2?.55:1.25)*t.s}));
export const bushes:Placed[]=Array.from({length:96},(_,i)=>{const a=i*2.399963,r=9.4+(i%9)*.42,x=Math.cos(a)*r,wet=Math.sin(a)*r,z=pondDistance(x,wet)<1.1?wet*.82:wet;return {x,z,y:landHeight(x,z),s:.3+(i%7)*.11,turn:i,tone:(i*.41)%1}});
export const farTrees:Placed[]=(()=>{const r=dice(7),out:Placed[]=[];for(let i=0;i<170;i++){const a=i/170*Math.PI*2+r()*.05,d=27+r()*24,x=Math.cos(a)*d,z=Math.sin(a)*d;out.push({x,z,y:landHeight(x,z),s:1.15+r()*.95,turn:r()*6,tone:r()})}return out})();
/** Flagstones in broken courses, kept wherever their centre lies on the paving. */
export const stones=(()=>{const r=dice(3),out:(Placed&{w:number;d:number})[]=[];
 for(let z=-5;z<7;z+=.6)for(let x=-8-r()*.6;x<6;){const w=.5+r()*.5,cx=x+w/2;x+=w;if(toPaving(cx,z)<-.08&&Math.hypot(cx-sanctuaryBasin.x,z-sanctuaryBasin.z)>.8&&Math.hypot(cx-TEMPLE.x,z-TEMPLE.z)>2.9)out.push({x:cx,z,y:.004+r()*.008,w:w-.045,d:.555,s:1,turn:(r()-.5)*.035,tone:r()})}
 return out})();
/** True where a blade of grass would grow through something. */
const taken=(p:Point)=>groundHeight(p)>.05||toPaving(p.x,p.z)<.03||solidColliders.some(c=>c.kind==='circle'?Math.hypot(p.x-c.x,p.z-c.z)<c.r+.18:Math.abs(p.x-c.x)<c.w/2+.05&&Math.abs(p.z-c.z)<c.d/2+.05);
/** Splits a list into slices round the centre, so slices behind the camera are not drawn. */
export function slices<T extends Point>(items:readonly T[],count:number):T[][]{
 const out:T[][]=Array.from({length:count},()=>[]);
 for(const p of items)out[Math.floor((Math.atan2(p.z,p.x)/(Math.PI*2)+1)*count)%count].push(p);
 return out.filter(s=>s.length);
}
/** `count` tufts, thickest near where people walk. */
export function grassTufts(count:number):Placed[]{
 const r=dice(11),out:Placed[]=[];
 while(out.length<count){
  const a=r()*Math.PI*2,d=Math.pow(r(),.62)*15.5,x=Math.cos(a)*d,z=Math.sin(a)*d*.9;
  if(taken({x,z})||pondDistance(x,z)<1)continue;
  const wild=Math.min(1,Math.max(0,toPaving(x,z))/2.5);
  out.push({x,z,y:landHeight(x,z),s:.42+wild*.3+r()*.33,turn:r()*6.3,tone:r()});
 }
 return out;
}
