// Illustrative planting for the land: always the same plants in the same place, on every device. What grows where comes from
// nature/ecology.ts (slope, aspect, height, drainage, soil). It is scenery, not a vegetation survey.
import {padWeight,toWorld,type Ground,type Pad} from './terrain';
import {hash} from './hash';
import type {Solid} from './movement';
import {toShore} from './water';
import {BIOMES,biomesAt,BRUSH_COVER,BRUSH_OF,moistureAt,pick,siteAt,TREE_COVER,TREES_OF,type Biome,type Mix,type Site} from './nature/ecology';
import {isTree,SORT,SPECIES_OF,type PlantKind} from './nature/species';
/** `size` is about the plant's height in metres. */
export type Plant={kind:PlantKind;x:number;y:number;z:number;size:number;yaw:number;tone:number};
export{hash};
/** Smooth noise, 0 to 1, for patches of cover. */
export function patch(x:number,z:number,s:number,seed=0){const u=x/s,v=z/s,i=Math.floor(u),k=Math.floor(v),f=u-i,g=v-k,a=f*f*(3-2*f),b=g*g*(3-2*g),h=(p:number,q:number)=>hash(p,q,seed);return(h(i,k)*(1-a)+h(i+1,k)*a)*(1-b)+(h(i,k+1)*(1-a)+h(i+1,k+1)*a)*b}
/** Drainage lines by 40 m cell, for quick "how far is the nearest channel". */
export class Channels{
 private cells=new Map<string,number[][]>();private around=new Map<number,number[]>();
 constructor(readonly lines:readonly number[][]){for(const l of lines)for(let i=0;i+3<l.length;i+=2){const s=[l[i],l[i+1],l[i+2],l[i+3]],n=Math.max(1,Math.ceil(Math.hypot(s[2]-s[0],s[3]-s[1])/30));const seen=new Set<string>();for(let k=0;k<=n;k++){const key=Math.floor((s[0]+(s[2]-s[0])*k/n)/40)+','+Math.floor((s[1]+(s[3]-s[1])*k/n)/40);if(seen.has(key))continue;seen.add(key);const at=this.cells.get(key);if(at)at.push(s);else this.cells.set(key,[s])}}}
 /** Distance to the nearest line, up to 40 m; 40 when there is none that close. */
 near(x:number,z:number){const l=this.lie(Math.floor(x/40),Math.floor(z/40));let best=1600;
  for(let n=0;n<l.length;n+=5){const px=x-l[n],pz=z-l[n+1],dx=l[n+2],dz=l[n+3],t=Math.max(0,Math.min(1,(px*dx+pz*dz)*l[n+4])),ex=px-dx*t,ez=pz-dz*t,d=ex*ex+ez*ez;if(d<best)best=d}
  return Math.sqrt(best)}
 /** The lines of a 40 m square and the eight around it, laid out flat and kept: the ground asks for them at every corner it draws. */
 private lie(i:number,k:number){const key=i*65536+k;let l=this.around.get(key);if(!l){const all=new Set<number[]>();for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const s of this.cells.get((i+a)+','+(k+b))??[])all.add(s);
  l=[...all].flatMap(s=>{const dx=s[2]-s[0],dz=s[3]-s[1];return[s[0],s[1],dx,dz,1/(dx*dx+dz*dz||1)]});this.around.set(key,l)}return l}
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
  const key=g.key(p.x,p.z),q={kind,x:p.x,z:p.z,size:s*(kind==='oak'?7.4:kind==='shrub'?1.1:.8),yaw:hash(a,c,17)*6.283,tone:hash(a,c,i)};const l=by.get(key);if(l)l.push(q);else by.set(key,[q])}
 return by;
}
/** The ground at a point as ecology.ts sees it. It reads the overview heights, so it never depends on which tiles have loaded. */
export const siteOf=(g:Ground,c:Channels,x:number,z:number):Site=>siteAt({far:(a,b)=>g.far(a,b),channel:(a,b)=>c.near(a,b),shore:(a,b)=>{const d=toShore(g,a,b,40);return d>=40?99:d}},x,z);
/** The kinds of country here, with the broad patches that old fires and grazing leave. */
export const countryAt=(s:Site,x:number,z:number):Mix=>biomesAt(s,patch(x,z,170,5),patch(x,z,230,9));
/** Kinds gather in places of their own, so a slope reads as stands and not as an even mixture. */
const clump=(x:number,z:number)=>(k:PlantKind)=>{const n=patch(x,z,46+SORT[k]*3,300+SORT[k]);return .12+2.4*n*n};
export const BRUSH_CELL=3.2;
/** Ground a player is replanting is left to the player, whether or not it was levelled. */
const farmed=(g:Ground,x:number,z:number)=>(g.world.farm??[]).some(f=>f.pad===null&&Math.hypot(f.x-x,f.z-z)<f.r+1);
/** Trees and rocks of one 320 m tile, and whatever belongs to buildings. `density` thins them for small devices without moving the ones that stay. */
export function plantsIn(g:Ground,c:Channels,key:string,density=1):Plant[]{
 const o=g.tileOrigin(key),n=g.world.tile.cells*g.world.grid.cell/PLANT_CELL,out:Plant[]=[],pads=padsNear(g,o,n*PLANT_CELL,6);
 for(let k=0;k<n;k++)for(let i=0;i<n;i++){
  const a=Math.round(o.x/PLANT_CELL)+i,b=Math.round(o.z/PLANT_CELL)+k;if(hash(a,b,9)>density)continue;
  const x=o.x+(i+.1+.8*hash(a,b,1))*PLANT_CELL,z=o.z+(k+.1+.8*hash(a,b,2))*PLANT_CELL;if(!g.inside(x,z,3))continue;
  const s=siteOf(g,c,x,z),m=countryAt(s,x,z),roll=hash(a,b,3),rocks=.34*m.rock+.03*m.chaparral+(s.channel<7&&s.channel>1?.16:0);let trees=0;for(const q of BIOMES)trees+=m[q]*TREE_COVER[q];
  if(roll>=trees+rocks)continue;const near=pads.some(p=>padWeight(p,x,z)>0)||farmed(g,x,z);if(near||s.channel<2.5||toShore(g,x,z,6)<5||g.ways.edge(x,z)<1.7)continue;
  const wet=moistureAt(s),v=hash(a,b,4);let kind:PlantKind|null='rock';
  if(roll<trees){let t=roll/trees*trees,home:Biome=BIOMES[0];for(const q of BIOMES){home=q;t-=m[q]*TREE_COVER[q];if(t<=0)break}kind=pick(TREES_OF[home],s,wet,hash(a,b,6),clump(x,z))}
  // No tree stands on a face steeper than about 40 degrees.
  if(!kind)continue;const f=g.slope(x,z,4);if(kind!=='rock'&&Math.hypot(f.x,f.z)>.85)continue;
  const[lo,hi]=SPECIES_OF[kind].tall;out.push({kind,x,y:g.land(x,z),z,size:lo+(hi-lo)*(kind==='rock'?v*v:v*(.7+.3*wet)),yaw:hash(a,b,7)*6.283,tone:hash(a,b,8)});
 }
 for(const q of gardens(g).get(key)??[])if(q.kind==='oak'||q.tone<=density)out.push({...q,y:g.height(q.x,q.z)-.04});
 return out;
}
/** Shrubs, herbs and bunch grasses of one tile, by the same rules on a finer grid. Kept back from buildings, as brush is where fire is part of the country. */
export function brushIn(g:Ground,c:Channels,key:string,density=1):Plant[]{
 const o=g.tileOrigin(key),n=g.world.tile.cells*g.world.grid.cell/BRUSH_CELL,out:Plant[]=[],pads=padsNear(g,o,n*BRUSH_CELL,11);
 // The country changes slowly, so it is read every other cell and shared by the plants around that point.
 for(let k=0;k<n;k+=2)for(let i=0;i<n;i+=2){
  const cx=o.x+(i+1)*BRUSH_CELL,cz=o.z+(k+1)*BRUSH_CELL;if(!g.inside(cx,cz,8))continue;
  const s=siteOf(g,c,cx,cz),m=countryAt(s,cx,cz),wet=moistureAt(s),near=clump(cx,cz);let cover=0;for(const q of BIOMES)cover+=m[q]*BRUSH_COVER[q];cover=Math.min(.96,cover*(.7+.75*patch(cx,cz,31,12)));
  for(let e=0;e<4;e++){const a=Math.round(o.x/BRUSH_CELL)+i+(e&1),b=Math.round(o.z/BRUSH_CELL)+k+(e>>1),roll=hash(a,b,53);if(roll>=cover||hash(a,b,59)>density)continue;
   const x=(a+.08+.84*hash(a,b,51))*BRUSH_CELL,z=(b+.08+.84*hash(a,b,52))*BRUSH_CELL;if(pads.some(p=>padWeight(p,x,z)>0)||farmed(g,x,z)||c.near(x,z)<1.7||toShore(g,x,z,4)<2.2||g.ways.edge(x,z)<.9)continue;
   let t=hash(a,b,56),home:Biome=BIOMES[0],sum=0;for(const q of BIOMES)sum+=m[q]*BRUSH_COVER[q];t*=sum;for(const q of BIOMES){home=q;t-=m[q]*BRUSH_COVER[q];if(t<=0)break}
   const kind=pick(BRUSH_OF[home],s,wet,hash(a,b,57),near);if(!kind)continue;const v=hash(a,b,54),[lo,hi]=SPECIES_OF[kind].tall;
   out.push({kind,x,y:g.land(x,z),z,size:(lo+(hi-lo)*v*(.75+.25*wet))*(home==='chaparral'?1.5:1),yaw:hash(a,b,55)*6.283,tone:hash(a,b,58)})}
 }
 return out;
}
/** Expand once per tile. The cached terrain reach may be smaller than the
 * clearance at a rotated corner, even when the original pad fits. */
export function plantingPads(pads:readonly Pad[],o:{x:number;z:number},side:number,margin:number){
 const near:Pad[]=[];
 for(const p of pads){
  const hx=p.hx+margin,hz=p.hz+margin,reach=Math.hypot(hx,hz)+p.blend;
  if(p.x+reach<o.x||p.x-reach>o.x+side||p.z+reach<o.z||p.z-reach>o.z+side)continue;
  near.push({...p,hx,hz,reach});
 }
 return near;
}
const padsNear=(g:Ground,o:{x:number;z:number},s:number,margin:number)=>plantingPads(g.pads,o,s,margin);
export const plantSolid=(p:Plant):Solid|null=>isTree(p.kind)?{x:p.x,z:p.z,r:.05*p.size+.08}:p.kind==='rock'?{x:p.x,z:p.z,r:p.size*.7}:null;
/** Where wildflowers grow, and which: above 0 poppy patches, below 0 lupine, 0 none. The ground is tinted from the same value. */
export function flowerPatch(x:number,z:number){const f=patch(x,z,54,21)*.7+patch(x,z,13,23)*.3,s=Math.max(0,(f-.56)/.3);return s<=0?0:Math.min(1,s)*(patch(x,z,150,22)>.46?1:-1)}
/** How much a place belongs to trees and to brush, 0 to 1: the cover animals stay close to. */
export function coverAt(g:Ground,c:Channels,x:number,z:number){const m=countryAt(siteOf(g,c,x,z),x,z);return{wood:m.oak+m.riparian+.4*m.savanna,brush:m.chaparral+m.scrub+.4*m.riparian,open:m.grass+m.savanna,rock:m.rock}}
