// The whole land of the proposal as a model on a table. Pure: which part is shown, the ground as triangles, and what a
// ray points at. Everything is in metres around the middle of the part shown; the stage scales it down, so the ratio it
// prints is the real one and heights are never exaggerated.
import type {EarthWorld,Ground,Placed} from '../living-earth/terrain';
import {rayBox} from '../living-earth/xr-inspect';
import {heightOf} from './building-facts';
import type {P3} from '../../shared/spatial/xr-input';

export type Focus={id:string;name:string;/** Middle, in land metres. */x:number;z:number;/** Width and depth, in metres. */w:number;d:number;count:number};
export const WHOLE='whole-land';
const slug=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
/** Room left around a district, and the least and most it may show, in metres. */
const EDGE=70,LEAST=260,MOST=1400;

/** The whole land first, then each district as a square around its own buildings, largest first. */
export function focuses(w:EarthWorld):Focus[]{
 const g=w.grid,W=(g.cols-1)*g.cell,D=(g.rows-1)*g.cell,by=new Map<string,Placed[]>();
 for(const b of w.buildings){const l=by.get(b.district);if(l)l.push(b);else by.set(b.district,[b])}
 const out=[...by].map(([name,list])=>{
  const at=(k:'x'|'z')=>{const v=list.map(b=>b[k]),half=Math.max(...list.map(b=>Math.max(b.w,b.d)))/2;return{mid:(Math.min(...v)+Math.max(...v))/2,span:Math.max(...v)-Math.min(...v)+2*half}},x=at('x'),z=at('z');
  const s=Math.min(MOST,Math.max(LEAST,Math.max(x.span,z.span)+2*EDGE)),keep=(v:number,lo:number,len:number)=>Math.min(lo+len-s/2,Math.max(lo+s/2,v));
  return{id:slug(name),name,x:keep(x.mid,g.x0,W),z:keep(z.mid,g.z0,D),w:s,d:s,count:list.length};
 }).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
 return[{id:WHOLE,name:'The whole land',x:g.x0+W/2,z:g.z0+D/2,w:W,d:D,count:w.buildings.length},...out];
}
export const within=(f:Focus,b:{x:number;z:number})=>Math.abs(b.x-f.x)<=f.w/2&&Math.abs(b.z-f.z)<=f.d/2;
/** Detailed land tiles a part needs. The whole land is drawn from the overview. */
export function tilesFor(w:EarthWorld,f:Focus):string[]{
 if(f.id===WHOLE)return[];const s=w.grid.cell*w.tile.cells,i=(v:number,o:number,most:number)=>Math.min(most-1,Math.max(0,Math.floor((v-o)/s))),out:string[]=[];
 for(let k=i(f.z-f.d/2,w.grid.z0,w.tile.rows);k<=i(f.z+f.d/2,w.grid.z0,w.tile.rows);k++)for(let c=i(f.x-f.w/2,w.grid.x0,w.tile.cols);c<=i(f.x+f.w/2,w.grid.x0,w.tile.cols);c++)out.push(c+'-'+k);
 return out;
}

export type Relief={position:Float32Array;colour:Float32Array;uv:Float32Array;index:Uint32Array;/** Vertices across and along. */nx:number;nz:number;/** Height that sits on the table top. */floor:number;/** Lowest and highest ground, without the base under it. */low:number;top:number};
/** The ground of a part with straight sides down to the table, like a block cut out of the land. */
export function relief(ground:Pick<Ground,'height'|'far'>,f:Focus,most=128):Relief{
 const step=Math.max(5,Math.max(f.w,f.d)/most),nx=Math.round(f.w/step)+1,nz=Math.round(f.d/step)+1,whole=f.id===WHOLE,h=new Float32Array(nx*nz);let low=Infinity,top=-Infinity;
 // The last row lies exactly on the edge of the mapped land; a centimetre inside it is the same ground.
 const x=(i:number)=>-f.w/2+f.w*i/(nx-1),z=(k:number)=>-f.d/2+f.d*k/(nz-1),inset=(v:number,half:number)=>Math.max(-half+.01,Math.min(half-.01,v));
 for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){const px=f.x+inset(x(i),f.w/2),pz=f.z+inset(z(k),f.d/2),y=whole?ground.far(px,pz):ground.height(px,pz);h[k*nx+i]=y;low=Math.min(low,y);top=Math.max(top,y)}
 const floor=low-Math.max(f.w,f.d)*.012,rim=2*(nx+nz)-4,n=nx*nz,position=new Float32Array((n+rim*2)*3),colour=new Float32Array((n+rim*2)*3),uv=new Float32Array((n+rim*2)*2),index:number[]=[];
 for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){
  const q=k*nx+i,y=h[q],e=h[k*nx+Math.min(nx-1,i+1)]-h[k*nx+Math.max(0,i-1)],s=h[Math.min(nz-1,k+1)*nx+i]-h[Math.max(0,k-1)*nx+i],steep=Math.min(1,Math.hypot(e,s)/(2*step)*1.6),up=Math.max(0,Math.min(1,(y+190)/600));
  position.set([x(i),y-floor,z(k)],q*3);uv.set([(i+.5)/nx,1-(k+.5)/nz],q*2);
  // Green in the hollows, straw on the heights, bare earth where it is steep.
  colour.set([.2+.24*up+.16*steep,.27+.09*up+.02*steep,.12+.05*up+.04*steep],q*3);
  if(i<nx-1&&k<nz-1)index.push(q,q+nx,q+1,q+1,q+nx,q+nx+1);
 }
 const edge:number[]=[];for(let i=0;i<nx;i++)edge.push(i);for(let k=1;k<nz;k++)edge.push(k*nx+nx-1);for(let i=nx-2;i>=0;i--)edge.push((nz-1)*nx+i);for(let k=nz-2;k>0;k--)edge.push(k*nx);
 edge.forEach((q,j)=>{const a=n+j*2;for(const[v,y]of[[a,position[q*3+1]],[a+1,0]]){position.set([position[q*3],y,position[q*3+2]],v*3);colour.set([.22,.15,.09],v*3);uv.set([uv[q*2],uv[q*2+1]],v*2)}const b=n+(j+1)%edge.length*2;index.push(a,b,a+1,b,b+1,a+1)});
 return{position,colour,uv,index:new Uint32Array(index),nx,nz,floor,low,top};
}

/** What can be picked on the table: a building of a district, or on the whole land a district itself. */
export type Item={id:string;kind:'building'|'district';name:string;x:number;z:number;yaw:number;w:number;d:number;pad:number;h:number};
export function items(ground:Pick<Ground,'far'|'world'>,f:Focus,all:readonly Focus[]):Item[]{
 if(f.id===WHOLE)return all.filter(q=>q.id!==WHOLE).map(q=>({id:q.id,kind:'district' as const,name:q.name,x:q.x,z:q.z,yaw:0,w:f.w*.018,d:f.w*.018,pad:ground.far(q.x,q.z),h:f.w*.045}));
 return ground.world.buildings.filter(b=>within(f,b)).map(b=>({id:b.id,kind:'building' as const,name:b.name,x:b.x,z:b.z,yaw:b.yaw,w:b.w,d:b.d,pad:b.pad,h:heightOf(b)}));
}
/** Names for a list: the same name more than once gets a number, so no two buttons read alike. */
export function labels(list:readonly Item[]):Map<string,string>{
 const all=new Map<string,number>(),seen=new Map<string,number>(),out=new Map<string,string>();for(const i of list)all.set(i.name,(all.get(i.name)??0)+1);
 for(const i of list){const n=(seen.get(i.name)??0)+1;seen.set(i.name,n);out.set(i.id,all.get(i.name)!>1?i.name+' '+n:i.name)}return out;
}
/** The item a ray in the model's own metres meets first. Small things get a little room round them, or no hand could hit them. */
export function pick(list:readonly Item[],f:Focus,floor:number,from:P3,dir:P3):Item|null{
 const n=Math.hypot(dir.x,dir.y,dir.z);if(!(n>1e-9))return null;const way={x:dir.x/n,y:dir.y/n,z:dir.z/n},room=Math.max(f.w,f.d)*.006;let best:Item|null=null,near=Infinity;
 for(const i of list){const t=rayBox(from,way,{x:i.x-f.x,z:i.z-f.z,yaw:i.yaw,w:i.w+2*room,d:i.d+2*room,pad:i.pad-floor-room},i.h+2*room);if(t!==null&&t<near){near=t;best=i}}
 return best;
}

/** Width of the model on the table, in metres of the real room. */
export const NARROW=.3,WIDE=2,TABLE=.9;
export const fitWidth=(w:number)=>Number.isFinite(w)?Math.min(WIDE,Math.max(NARROW,w)):TABLE;
export const ratio=(f:Focus,width:number)=>Math.round(f.w/width);
/** A round length for the scale bar, about a quarter of the model. */
export function barLength(f:Focus){const want=f.w/4,p=10**Math.floor(Math.log10(want));return[5,2,1].map(k=>k*p).find(v=>v<=want)??p}
