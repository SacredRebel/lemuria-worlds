// Illustrative planting for the land: always the same plants in the same place, chosen from slope and drainage.
// It is scenery, not a vegetation survey.
import {padWeight,toWorld,type Ground} from './terrain';
import type {Solid} from './movement';
import {toShore} from './water';
export type Plant={kind:'oak'|'sycamore'|'shrub'|'sage'|'rock';x:number;y:number;z:number;size:number;yaw:number;tone:number};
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
const tended=new WeakMap<object,Map<string,Omit<Plant,'y'>[]>>();
/** The oaks and brush that belong to buildings (world.gardens), by tile. They are grown like every other plant of the land. */
function gardens(g:Ground){
 const done=tended.get(g.world);if(done)return done;const by=new Map<string,Omit<Plant,'y'>[]>();tended.set(g.world,by);
 if(g.world.gardens)for(const b of g.world.buildings)for(const[i,[kind,lx,lz,s]]of(g.world.gardens[b.model]??[]).entries()){
  const p=toWorld({x:lx,z:lz},b),a=Math.round(p.x*10),c=Math.round(p.z*10);if(!g.inside(p.x,p.z,3)||toShore(g,p.x,p.z,3)<2)continue;
  const key=g.key(p.x,p.z),q={kind,x:p.x,z:p.z,size:s*(kind==='oak'?7.4:kind==='shrub'?1.7:1.25),yaw:hash(a,c,17)*6.283,tone:hash(a,c,i)};const l=by.get(key);if(l)l.push(q);else by.set(key,[q])}
 return by;
}
/** Plants of one 320 m tile. `density` thins them for small devices without moving the ones that stay. */
export function plantsIn(g:Ground,c:Channels,key:string,density=1):Plant[]{
 const o=g.tileOrigin(key),n=g.world.tile.cells*g.world.grid.cell/PLANT_CELL,out:Plant[]=[];
 for(let k=0;k<n;k++)for(let i=0;i<n;i++){
  const a=Math.round(o.x/PLANT_CELL)+i,b=Math.round(o.z/PLANT_CELL)+k,x=o.x+(i+hash(a,b,1))*PLANT_CELL,z=o.z+(k+hash(a,b,2))*PLANT_CELL;
  if(!g.inside(x,z,3)||g.pads.some(p=>padWeight({...p,hx:p.hx+3,hz:p.hz+3},x,z)>0)||hash(a,b,9)>density||toShore(g,x,z,6)<5)continue;
  const s=g.slope(x,z,4),steep=Math.hypot(s.x,s.z),wet=c.near(x,z),roll=hash(a,b,3),wood=patch(x,z,170,5);
  // Sycamores keep to the drainage lines; oaks fill the woods; chaparral thickens on slopes, with sage on the driest of it.
  const brush=roll>.62&&roll<.62+(steep>.3?.34:.1)*patch(x,z,70,6)*1.4;
  const kind=wet<12&&wet>2.5&&roll<.2?'sycamore':wet<14&&wet>2.5&&roll<.42?'oak':steep<.62&&roll<(wood-.52)*.95?'oak':steep>.5&&roll>.965?'rock':brush?(hash(a,b,6)<.25+patch(x,z,90,11)*.45?'sage':'shrub'):null;
  if(!kind)continue;const v=hash(a,b,4);
  out.push({kind,x,y:g.natural(x,z),z,size:kind==='oak'?3.6+v*4.4:kind==='sycamore'?5.2+v*4.6:kind==='shrub'?.9+v*1.3:kind==='sage'?.6+v*.7:.5+v*1.4,yaw:hash(a,b,7)*6.283,tone:hash(a,b,8)});
 }
 for(const q of gardens(g).get(key)??[])if(q.kind==='oak'||q.tone<=density)out.push({...q,y:g.height(q.x,q.z)-.04});
 return out;
}
export const plantSolid=(p:Plant):Solid|null=>p.kind==='oak'||p.kind==='sycamore'?{x:p.x,z:p.z,r:.05*p.size+.08}:p.kind==='rock'?{x:p.x,z:p.z,r:p.size*.7}:null;
/** Where wildflowers grow, and which: above 0 poppy patches, below 0 lupine, 0 none. The ground is tinted from the same value. */
export function flowerPatch(x:number,z:number){const f=patch(x,z,54,21)*.7+patch(x,z,13,23)*.3,s=Math.max(0,(f-.56)/.3);return s<=0?0:Math.min(1,s)*(patch(x,z,150,22)>.46?1:-1)}
/** How much a place belongs to woods or brush, 0 to 1: the cover animals stay close to. */
export const coverAt=(x:number,z:number)=>patch(x,z,170,5);
