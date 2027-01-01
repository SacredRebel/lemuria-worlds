// The land of a new world, in numbers: how high the floor is, what stands in the way, where the water is and what may be climbed.
// Replace it piece by piece with your own. The drawing (World.tsx), the walk and the tests all read these same shapes.
import type {World} from '../../world-kit/index.mjs';

/** A round hill, a stair up to a terrace, a garden wall, a crate, a pond. Metres, y up. */
export const HILL={x:-16,z:-14,r:13,h:3.4},TERRACE={x:10,z:-12,w:9,d:7,y:1.36},STAIR={x:10,z0:-8.5,n:8,going:.34,w:3},WALL={x:0,z:-20,w:9,d:.45,top:1.05},CRATE={x:6.5,z:-2,w:1.6,d:1.6,top:.9},POND={x:-13,z:8,r:7,deep:2.2,level:-.15};
/** The world ends softly here. */
export const EDGE=46;
const inside=(b:{x:number;z:number;w:number;d:number},x:number,z:number,pad=0)=>Math.abs(x-b.x)<b.w/2+pad&&Math.abs(z-b.z)<b.d/2+pad;
/** The open land alone: hill, pond and a little unevenness. */
export const land=(x:number,z:number)=>{let y=Math.sin(x*.13)*Math.cos(z*.11)*.16;const a=Math.hypot(x-HILL.x,z-HILL.z)/HILL.r;if(a<1)y+=HILL.h*(.5+.5*Math.cos(a*Math.PI));const p=Math.hypot(x-POND.x,z-POND.z)/POND.r;if(p<1.25)y=y*Math.min(1,Math.max(0,(p-.6)/.65))-POND.deep*(1-Math.min(1,p*p));return y};
/** What one stands on, for somebody whose feet are at `from`. */
export function floor(x:number,z:number,from=1e4){
 let y=land(x,z);const on=(h:number)=>{if(h>y&&h<=from+.45)y=h};
 if(inside(TERRACE,x,z))on(TERRACE.y);if(Math.abs(x-STAIR.x)<STAIR.w/2&&z>STAIR.z0&&z<STAIR.z0+STAIR.n*STAIR.going)on(TERRACE.y*(1-Math.floor((z-STAIR.z0)/STAIR.going+1)/STAIR.n));
 if(inside(WALL,x,z))on(WALL.top);if(inside(CRATE,x,z))on(CRATE.top);return y;
}
const BODY=.32,stops=(x:number,y:number,z:number)=>Math.hypot(x,z)>EDGE||[{...WALL,y:WALL.top},{...CRATE,y:CRATE.top},TERRACE].some(b=>b.y>y+.42&&inside(b,x,z,BODY)&&!(b===TERRACE&&Math.abs(x-STAIR.x)<STAIR.w/2-BODY&&z>STAIR.z0-.5));
export const world:World={world:'start',floor,at:{x:0,z:6,yaw:Math.PI},
 walls:(from,by)=>{const to={x:from.x+by.x,z:from.z+by.z};if(!stops(to.x,from.y,to.z)||stops(from.x,from.y,from.z))return by;if(!stops(to.x,from.y,from.z))return{x:by.x,z:0};if(!stops(from.x,from.y,to.z))return{x:0,z:by.z};return{x:0,z:0}},
 water:(x,z)=>Math.hypot(x-POND.x,z-POND.z)<POND.r*1.1?POND.level:-Infinity,
 climb:[{kind:'block',x:WALL.x,z:WALL.z,w:WALL.w,d:WALL.d,top:WALL.top,bottom:0},{kind:'block',x:CRATE.x,z:CRATE.z,w:CRATE.w,d:CRATE.d,top:CRATE.top,bottom:0}]};
