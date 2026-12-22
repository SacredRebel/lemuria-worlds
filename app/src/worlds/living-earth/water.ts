// The recorded pond: its shore, its level and how deep the player stands in it. Pure data and maths, no three.js.
// The shoreline and the level surface are measured (wetland inventory, 2018 lidar). Nobody has sounded the bottom, so the
// depth is illustrative: the build shapes a gentle bowl under the recorded surface (living-earth-pack.mjs, carveWater).
export type Water={id:string;name:string;/** Height of the surface, metres from the local origin. */level:number;/** Shoreline, x and z in turn. */ring:number[];/** Open bank to arrive at, facing the water. */bank:{x:number;z:number;yaw:number};acres:number;note:string};
type Wet={world:{waters?:readonly Water[]};height:(x:number,z:number)=>number};

/** Metres from the shoreline: above 0 on the water, below 0 on land. */
export function shore(ring:readonly number[],x:number,z:number){
 let best=Infinity,inside=false;const n=ring.length;
 for(let i=0,j=n-2;i<n;j=i,i+=2){
  const ax=ring[j],az=ring[j+1],bx=ring[i],bz=ring[i+1],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
  best=Math.min(best,Math.hypot(x-ax-dx*t,z-az-dz*t));
  if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
 }
 return inside?best:-best;
}
const boxes=new WeakMap<object,[number,number,number,number]>();
/** The ring's own box, 5 m wider: most of the land is ruled out by four comparisons. */
export function boxOf(w:Water){let b=boxes.get(w);if(!b){b=[Infinity,Infinity,-Infinity,-Infinity];for(let i=0;i<w.ring.length;i+=2){b[0]=Math.min(b[0],w.ring[i]-5);b[1]=Math.min(b[1],w.ring[i+1]-5);b[2]=Math.max(b[2],w.ring[i]+5);b[3]=Math.max(b[3],w.ring[i+1]+5)}boxes.set(w,b)}return b}
/** The water at a point, and its depth there; null on dry land. The far side of the bank is lower than the pond and stays dry. */
export function waterAt(g:Wet,x:number,z:number):{water:Water;depth:number}|null{
 for(const w of g.world.waters??[]){const b=boxOf(w);if(x<b[0]||z<b[1]||x>b[2]||z>b[3])continue;const depth=w.level-g.height(x,z);if(depth>0&&shore(w.ring,x,z)>-5)return{water:w,depth}}
 return null;
}
export const depthAt=(g:Wet,x:number,z:number)=>waterAt(g,x,z)?.depth??0;
/** Metres to the nearest shoreline from land; 0 on the water; `far` when there is none that close. */
export function toShore(g:Wet,x:number,z:number,far=60){let d=far;for(const w of g.world.waters??[]){const b=boxOf(w);if(x<b[0]-far||z<b[1]-far||x>b[2]+far||z>b[3]+far)continue;d=Math.min(d,Math.max(0,-shore(w.ring,x,z)))}return d}

/** How much of a person stays under water when they swim: up to the shoulders. */
export const FLOAT=1.24;
/** Where feet rest: the ground, or, out of depth, that far under the surface. */
export function footing(g:Wet,x:number,z:number){const h=g.height(x,z),w=waterAt(g,x,z);return w&&w.depth>FLOAT?w.water.level-FLOAT:h}
/** The same rule for slopes, so nobody slides down a bottom they do not touch. */
export function footingSlope(g:Wet&{slope:(x:number,z:number,d?:number)=>{x:number;z:number}},x:number,z:number){return depthAt(g,x,z)>FLOAT?{x:0,z:0}:g.slope(x,z)}
export type Wading='dry'|'wade'|'swim';
export const wading=(depth:number):Wading=>depth>FLOAT?'swim':depth>.25?'wade':'dry';
/** The camera stays over whichever is higher, the ground or the surface. */
export function overWater(g:Wet,x:number,z:number){const h=g.height(x,z),w=waterAt(g,x,z);return w?Math.max(h,w.water.level-.08):h}

/** Rings on the surface: footfalls, swimming and feeding fish. Fixed room, oldest replaced first; the shader reads the array. */
export const RINGS=10;
export class Rings{
 /** x, z, the time each began, and its strength, four numbers a ring. */
 readonly data=new Float32Array(RINGS*4).fill(-1e3);private next=0;
 constructor(){for(let i=0;i<RINGS;i++)this.data[i*4+3]=0}
 add(x:number,z:number,time:number,strength:number){this.data.set([x,z,time,strength],this.next*4);this.next=(this.next+1)%RINGS}
}
