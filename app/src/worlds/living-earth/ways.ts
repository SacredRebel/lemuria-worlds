// Roads, trails and footpaths of the land (world.json `ways`, made by scripts/assets/living-earth-ways.mjs). Recorded roads are
// only painted: the land under them is never touched. Concept footpaths are laid into the slope at a walkable grade, with walls
// where the slope needs one and bridges over real dips. One set of rules says how the ground lies, what is a deck, where nothing
// grows, where lamps stand and what the ground shader paints. Pure data and maths: no React, no three.js.
import {hash} from './hash';
export type WayPath={id:string;name:string;half:number;/** x, z, height and flags in turn. */points:number[]};
export type WaysData={credit:string;note:string;recorded:{kind:'track'|'road';half:number;line:number[]}[];paths:WayPath[];/** Point numbers on a path where a deck begins and ends. */bridges:{path:number;from:number;to:number;/** A lookout: the far end has a rail too, and it lies level. */closed?:boolean}[];
 /** Level round for the botanical garden; `yaw` looks from its middle to its gate. */botanical?:{x:number;z:number;r:number;pad:number;yaw:number}};
export const LEFT=1,RIGHT=2,DECK=4;
/** Rails stand this far outside the walked half width of a deck, and a deck is this thick. */
export const RAIL=.12,THICK=.16;
type Seg={ax:number;az:number;ay:number;bx:number;bz:number;by:number;half:number;left:boolean;right:boolean;/** Meets a deck at its first or last point. */first:boolean;last:boolean;path:number};
type Line={ax:number;az:number;bx:number;bz:number;half:number;kind:0|1|2};
export type Bridge={path:number;name:string;half:number;/** Deck points: x, z, height. */line:[number,number,number][];length:number;closed:boolean};
const CELL=16,key=(i:number,k:number)=>i*65536+k,smooth=(t:number)=>{const c=Math.max(0,Math.min(1,t));return c*c*(3-2*c)};
/** How far from its edge a path may change the ground. */
export const VERGE=3;
/** From the middle of a 5 m square to its corner, and a little. */
const SQUARE=3.7;
const finite=(...v:unknown[])=>v.every(n=>typeof n==='number'&&Number.isFinite(n));
/** Whether a land file's ways can be used; older files have none. */
export const waysFit=(w:WaysData)=>Array.isArray(w.paths)&&Array.isArray(w.recorded)&&Array.isArray(w.bridges)&&w.paths.every(p=>finite(p.half,...p.points)&&p.points.length>=8&&p.points.length%4===0)&&w.recorded.every(r=>finite(r.half,...r.line)&&r.line.length>=4&&r.line.length%2===0)&&w.bridges.every(b=>w.paths[b.path]&&b.from>=0&&b.to<w.paths[b.path].points.length/4&&b.to>b.from);
/** The deck between two abutments rises a little towards its middle. */
const arch=(span:number)=>Math.min(.34,span*.022);

export class Ways{
 readonly paths:readonly WayPath[];readonly bridges:readonly Bridge[];readonly lines:Line[]=[];
 private segs=new Map<number,Seg[]>();private near=new Map<number,Line[]>();private decks=new Map<number,Bridge[]>();
 constructor(readonly data?:WaysData,extra:readonly{half:number;line:number[]}[]=[]){
  this.paths=data?.paths??[];
  const add=<T,>(m:Map<number,T[]>,q:T,x0:number,z0:number,x1:number,z1:number)=>{for(let i=Math.floor(x0/CELL);i<=Math.floor(x1/CELL);i++)for(let k=Math.floor(z0/CELL);k<=Math.floor(z1/CELL);k++){const l=m.get(key(i,k));if(l)l.push(q);else m.set(key(i,k),[q])}};
  const put=(l:Line)=>{this.lines.push(l);const r=l.half+3;add(this.near,l,Math.min(l.ax,l.bx)-r,Math.min(l.az,l.bz)-r,Math.max(l.ax,l.bx)+r,Math.max(l.az,l.bz)+r)};
  this.paths.forEach((p,path)=>{const q=p.points,n=q.length/4,deck=(i:number)=>i>=0&&i<n-1&&Boolean((q[i*4+3]|q[i*4+7])&DECK);
   for(let i=0;i+1<n;i++){const o=i*4;if(deck(i))continue;const s:Seg={ax:q[o],az:q[o+1],ay:q[o+2],bx:q[o+4],bz:q[o+5],by:q[o+6],half:p.half,left:Boolean(q[o+3]&q[o+7]&LEFT),right:Boolean(q[o+3]&q[o+7]&RIGHT),first:deck(i-1),last:deck(i+1),path},r=p.half+VERGE+SQUARE;
    add(this.segs,s,Math.min(s.ax,s.bx)-r,Math.min(s.az,s.bz)-r,Math.max(s.ax,s.bx)+r,Math.max(s.az,s.bz)+r);put({ax:s.ax,az:s.az,bx:s.bx,bz:s.bz,half:p.half,kind:0})}});
  for(const e of extra)for(let i=0;i+3<e.line.length;i+=2)put({ax:e.line[i],az:e.line[i+1],bx:e.line[i+2],bz:e.line[i+3],half:e.half,kind:0});
  for(const r of data?.recorded??[])for(let i=0;i+3<r.line.length;i+=2)put({ax:r.line[i],az:r.line[i+1],bx:r.line[i+2],bz:r.line[i+3],half:r.half,kind:r.kind==='track'?1:2});
  this.bridges=(data?.bridges??[]).map(b=>{const p=this.paths[b.path],line:[number,number,number][]=[];let length=0;for(let i=b.from;i<=b.to;i++){const o=i*4;line.push([p.points[o],p.points[o+1],p.points[o+2]]);if(i>b.from)length+=Math.hypot(p.points[o]-p.points[o-4],p.points[o+1]-p.points[o-3])}
   let s=0;const out=line.map((q,i):[number,number,number]=>{if(i)s+=Math.hypot(q[0]-line[i-1][0],q[1]-line[i-1][1]);return[q[0],q[1],q[2]+(b.closed?0:arch(length))*Math.sin(Math.PI*s/length)]});return{path:b.path,name:p.name,half:p.half,line:out,length,closed:Boolean(b.closed)}});
  for(const b of this.bridges){const r=b.half+1,x=b.line.map(q=>q[0]),z=b.line.map(q=>q[1]);add(this.decks,b,Math.min(...x)-r,Math.min(...z)-r,Math.max(...x)+r,Math.max(...z)+r)}
 }
 private cell(x:number,z:number){return key(Math.floor(x/CELL),Math.floor(z/CELL))}
 /** The ground with paths laid into it; `h` is the recorded height there. */
 land(x:number,z:number,h:number){
  const l=this.segs.get(this.cell(x,z));if(!l)return h;let top=0,sum=0,mix=0;
  for(const s of l){
   const dx=s.bx-s.ax,dz=s.bz-s.az,q=dx*dx+dz*dz||1,u=((x-s.ax)*dx+(z-s.az)*dz)/q,t=Math.max(0,Math.min(1,u)),d=Math.hypot(x-s.ax-dx*t,z-s.az-dz*t),out=d-s.half;if(out>=VERGE)continue;
   const y=s.ay+(s.by-s.ay)*t,walled=(x-s.ax)*dz-(z-s.az)*dx>0?s.left:s.right;
   // Behind a wall the slope is cut or filled within the wall's own thickness; elsewhere it eases back over a few metres.
   let w=1-smooth(walled?(out-(h>y?.5:.05))/.7:(out-.2)/(VERGE-.2));
   // Where a deck takes over, the bank ends at the abutment and the drainage line below stays as it is.
   const past=Math.sqrt(q)*(u<0&&s.first?-u:u>1&&s.last?u-1:0);if(past>0)w*=1-smooth(past/.7);
   if(w<=0)continue;const k=w/(.05+d*d*d*d);top=Math.max(top,w);sum+=k;mix+=k*y;
  }
  return top>0?h*(1-top)+mix/sum*top:h;
 }
 /** Whether paths reshape the ground of the 5 m square round a point. */
 shapes(x:number,z:number){for(const s of this.segs.get(this.cell(x,z))??[]){const dx=s.bx-s.ax,dz=s.bz-s.az,t=Math.max(0,Math.min(1,((x-s.ax)*dx+(z-s.az)*dz)/(dx*dx+dz*dz||1)));if(Math.hypot(x-s.ax-dx*t,z-s.az-dz*t)<s.half+VERGE+SQUARE-.1)return true}return false}
 /** Every 5 m square that paths may reshape, once each, as its corner numbers on a grid that starts at (x0,z0). */
 squares(x0:number,z0:number,cell:number){const out=new Map<number,[number,number]>();for(const p of this.paths){const r=Math.ceil((p.half+VERGE+4)/cell);for(let i=0;i<p.points.length;i+=4){const a=Math.floor((p.points[i]-x0)/cell),b=Math.floor((p.points[i+1]-z0)/cell);for(let c=a-r;c<=a+r;c++)for(let d=b-r;d<=b+r;d++)out.set(key(c,d),[c,d])}}return out.values()}
 /** Height of a deck here, or null. */
 deck(x:number,z:number){
  for(const b of this.decks.get(this.cell(x,z))??[])for(let i=0;i+1<b.line.length;i++){const[ax,az,ay]=b.line[i],[bx,bz,by]=b.line[i+1],dx=bx-ax,dz=bz-az,t=((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1);
   if(t<-.02||t>1.02)continue;const c=Math.max(0,Math.min(1,t));if(Math.hypot(x-ax-dx*c,z-az-dz*c)<=b.half+RAIL+.1)return ay+(by-ay)*c}
  return null;
 }
 /** Metres to the edge of the nearest path or road, below 0 on it; 3 when there is none closer. Nothing grows on them. */
 edge(x:number,z:number){let best=3;for(const s of this.near.get(this.cell(x,z))??[]){const dx=s.bx-s.ax,dz=s.bz-s.az,t=Math.max(0,Math.min(1,((x-s.ax)*dx+(z-s.az)*dz)/(dx*dx+dz*dz||1)));best=Math.min(best,Math.hypot(x-s.ax-dx*t,z-s.az-dz*t)-s.half)}
  // The land under a deck stays open too.
  if(best>0)for(const b of this.decks.get(this.cell(x,z))??[])for(let i=0;i+1<b.line.length;i++){const[ax,az]=b.line[i],[bx,bz]=b.line[i+1],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));best=Math.min(best,Math.hypot(x-ax-dx*t,z-az-dz*t)-b.half-.2)}
  return best}
}

/** Rails as rows of posts, for walkers that only know circles. The ends stay open, but for the far end of a lookout. */
export const railSolids=(w:Ways)=>w.bridges.flatMap(b=>[...endOf(b),...b.line.flatMap(([x,z],i)=>{if(i+1>=b.line.length)return[];const[u,v]=b.line[i+1],l=Math.hypot(u-x,v-z)||1,nx=(v-z)/l,nz=-(u-x)/l,o=b.half+RAIL,n=Math.ceil(l/.45);return Array.from({length:n},(_,k)=>k/n).flatMap(t=>[1,-1].map(s=>({x:x+(u-x)*t+nx*o*s,z:z+(v-z)*t+nz*o*s,r:.16})))})]);
const endOf=(b:Bridge)=>{if(!b.closed)return[];const[x,z]=b.line[b.line.length-1],[u,v]=b.line[b.line.length-2],l=Math.hypot(x-u,z-v)||1,n=Math.ceil(b.half*2/.45);return Array.from({length:n+1},(_,i)=>{const o=(i/n*2-1)*(b.half+RAIL);return{x:x+(z-v)/l*o,z:z-(x-u)/l*o,r:.16}})};

export type Lamp={x:number;z:number;/** Turned to face the path. */yaw:number;path:number};
/** Low lanterns beside the footpaths, on alternating sides: closer together on the wide village walks than on the trails. */
export function lampsOf(w:Ways,free:(x:number,z:number)=>boolean=()=>true):Lamp[]{
 const out:Lamp[]=[];
 w.paths.forEach((p,path)=>{const every=p.half>1.5&&p.points.length<400?17:p.half>1.2?27:19;let run=every*.5,side=1;const q=p.points;
  for(let i=4;i+4<q.length;i+=4){const dx=q[i]-q[i-4],dz=q[i+1]-q[i-3],l=Math.hypot(dx,dz);run+=l;if(run<every||l<.5||q[i+3]&DECK)continue;
   // A wall reaches to the points beside it. Between two walls there is no room: the lantern waits for the next open place.
   const walls=q[i-1]|q[i+3]|q[i+7],open=[side,-side].find(k=>!(walls&(k>0?LEFT:RIGHT)));if(open===undefined)continue;
   const s=open,o=p.half+.42,x=q[i]+dz/l*o*s,z=q[i+1]-dx/l*o*s;
   if(w.edge(x,z)<.3||!free(x,z)||out.some(k=>Math.hypot(k.x-x,k.z-z)<9))continue;out.push({x,z,yaw:Math.atan2(-dz/l*s,dx/l*s),path});run=0;side=-side}});
 return out;
}
type Placed={ways:Ways;world:{buildings:readonly{x:number;z:number;w:number;d:number;yaw:number}[];grounds?:Record<string,{x:number;z:number;r?:number}>|null}};
/** The lanterns that stand: none within 6 m of a building, so that doors and the way to them stay open, nor on the player's garden and sanctuary. */
export const lampsOn=(g:Placed)=>lampsOf(g.ways,(x,z)=>!g.world.buildings.some(b=>{const c=Math.cos(b.yaw),s=Math.sin(b.yaw),dx=x-b.x,dz=z-b.z;return Math.abs(c*dx-s*dz)<b.w/2+6&&Math.abs(s*dx+c*dz)<b.d/2+6})&&!Object.values(g.world.grounds??{}).some(q=>Math.hypot(x-q.x,z-q.z)<(q.r??15)+2));

/** Bytes that say how far each spot is from an edge: 128 on it, less inside, 16 a metre. Read smoothly they give edges finer than the picture's own dots. */
const byte=(d:number)=>Math.max(0,Math.min(255,Math.round(128+d*16)));
/** Bytes of a picture that owns its buffer. Said this way it holds in TypeScript before and after 5.7, where Uint8Array became generic. */
const bytes=(n:number)=>new Uint8Array(n);
export type Bytes=ReturnType<typeof bytes>;
/** Four pictures of one square of land, for the ground shader: distance to footpaths, roads, tracks and drainage lines. */
export function paintWays(w:Ways,channels:readonly(readonly number[])[],x0:number,z0:number,nx:number,nz:number,step:number,out:Bytes=bytes(nx*nz*4)){
 out.fill(255);const x1=x0+nx*step,z1=z0+nz*step;
 const draw=(ax:number,az:number,bx:number,bz:number,half:(x:number,z:number)=>number,most:number,c:number)=>{
  const r=most+8;if(Math.max(ax,bx)<x0-r||Math.min(ax,bx)>x1+r||Math.max(az,bz)<z0-r||Math.min(az,bz)>z1+r)return;const dx=bx-ax,dz=bz-az,q=dx*dx+dz*dz||1,l=Math.sqrt(q);
  const k0=Math.max(0,Math.floor((Math.min(az,bz)-r-z0)/step)),k1=Math.min(nz-1,Math.ceil((Math.max(az,bz)+r-z0)/step));
  for(let k=k0;k<=k1;k++){const z=z0+(k+.5)*step;
   // Only the part of the row that lies near the line.
   let i0=Math.max(0,Math.floor((Math.min(ax,bx)-r-x0)/step)),i1=Math.min(nx-1,Math.ceil((Math.max(ax,bx)+r-x0)/step));
   if(Math.abs(dz)>1e-3){const mid=ax+(z-az)*dx/dz,o=r*l/Math.abs(dz);i0=Math.max(i0,Math.floor((mid-o-x0)/step));i1=Math.min(i1,Math.ceil((mid+o-x0)/step))}
   for(let i=i0;i<=i1;i++){const x=x0+(i+.5)*step,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/q)),v=byte(Math.hypot(x-ax-dx*t,z-az-dz*t)-half(x,z)),at=(k*nx+i)*4+c;if(v<out[at])out[at]=v}}
 };
 for(const s of w.lines)draw(s.ax,s.az,s.bx,s.bz,()=>s.half,s.half,s.kind===0?0:s.kind===2?1:2);
 // Dry drainage lines widen and narrow as they go.
 for(const c of channels)for(let i=0;i+3<c.length;i+=2)draw(c[i],c[i+1],c[i+2],c[i+3],(x,z)=>.55+.9*hash(Math.floor(x/7),Math.floor(z/7),71),1.45,3);
 return out;
}
