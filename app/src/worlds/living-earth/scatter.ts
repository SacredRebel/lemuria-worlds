// Illustrative planting for the land: always the same plants in the same place, chosen from slope and drainage.
// It is scenery, not a vegetation survey.
import {padWeight,type Ground} from './terrain';
import type {Solid} from './movement';
export type Plant={kind:'oak'|'shrub'|'rock';x:number;y:number;z:number;size:number;yaw:number;tone:number};
export function hash(a:number,b:number,c=0){let h=(Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,2147483647-1))|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
/** Smooth noise, 0 to 1, for patches of cover. */
export function patch(x:number,z:number,s:number,seed=0){const u=x/s,v=z/s,i=Math.floor(u),k=Math.floor(v),f=u-i,g=v-k,a=f*f*(3-2*f),b=g*g*(3-2*g),h=(p:number,q:number)=>hash(p,q,seed);return(h(i,k)*(1-a)+h(i+1,k)*a)*(1-b)+(h(i,k+1)*(1-a)+h(i+1,k+1)*a)*b}
/** Drainage lines by 40 m cell, for quick "how far is the nearest channel". */
export class Channels{
 private cells=new Map<string,number[][]>();
 constructor(readonly lines:readonly number[][]){for(const l of lines)for(let i=0;i+3<l.length;i+=2){const s=[l[i],l[i+1],l[i+2],l[i+3]],n=Math.max(1,Math.ceil(Math.hypot(s[2]-s[0],s[3]-s[1])/30));const seen=new Set<string>();for(let k=0;k<=n;k++){const key=Math.floor((s[0]+(s[2]-s[0])*k/n)/40)+','+Math.floor((s[1]+(s[3]-s[1])*k/n)/40);if(seen.has(key))continue;seen.add(key);const at=this.cells.get(key);if(at)at.push(s);else this.cells.set(key,[s])}}}
 /** Distance to the nearest line, up to 40 m; 40 when there is none that close. */
 near(x:number,z:number){let best=40;const i=Math.floor(x/40),k=Math.floor(z/40);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const s of this.cells.get((i+a)+','+(k+b))??[]){const dx=s[2]-s[0],dz=s[3]-s[1],t=Math.max(0,Math.min(1,((x-s[0])*dx+(z-s[1])*dz)/(dx*dx+dz*dz||1)));best=Math.min(best,Math.hypot(x-s[0]-dx*t,z-s[1]-dz*t))}return best}
 /** Nearest point of any line, for the compass. */
 nearest(x:number,z:number){let best={x:0,z:0,d:Infinity};for(const l of this.lines)for(let i=0;i<l.length;i+=2){const d=Math.hypot(l[i]-x,l[i+1]-z);if(d<best.d)best={x:l[i],z:l[i+1],d}}return best}
}
export const PLANT_CELL=10;
/** Plants of one 320 m tile. `density` thins them for small devices without moving the ones that stay. */
export function plantsIn(g:Ground,c:Channels,key:string,density=1):Plant[]{
 const o=g.tileOrigin(key),n=g.world.tile.cells*g.world.grid.cell/PLANT_CELL,out:Plant[]=[];
 for(let k=0;k<n;k++)for(let i=0;i<n;i++){
  const a=Math.round(o.x/PLANT_CELL)+i,b=Math.round(o.z/PLANT_CELL)+k,x=o.x+(i+hash(a,b,1))*PLANT_CELL,z=o.z+(k+hash(a,b,2))*PLANT_CELL;
  if(!g.inside(x,z,3)||g.pads.some(p=>padWeight({...p,hx:p.hx+3,hz:p.hz+3},x,z)>0)||hash(a,b,9)>density)continue;
  const s=g.slope(x,z,4),steep=Math.hypot(s.x,s.z),wet=c.near(x,z),roll=hash(a,b,3),wood=patch(x,z,170,5);
  const kind=wet<14&&wet>2.5&&roll<.42?'oak':steep<.62&&roll<(wood-.52)*.95?'oak':steep>.5&&roll>.965?'rock':roll>.62&&roll<.62+(steep>.3?.34:.1)*patch(x,z,70,6)*1.4?'shrub':null;
  if(!kind)continue;const v=hash(a,b,4);
  out.push({kind,x,y:g.natural(x,z),z,size:kind==='oak'?3.6+v*4.4:kind==='shrub'?.6+v*1.1:.5+v*1.4,yaw:hash(a,b,7)*6.283,tone:hash(a,b,8)});
 }
 return out;
}
export const plantSolid=(p:Plant):Solid|null=>p.kind==='oak'?{x:p.x,z:p.z,r:.05*p.size+.08}:p.kind==='rock'?{x:p.x,z:p.z,r:p.size*.7}:null;
