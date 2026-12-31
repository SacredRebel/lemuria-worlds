// Models drawn for a gallery carry their own ball-shaped trees, pebble-shaped shrubs and bare green floors. On the land
// those are read out of the model: the simple shapes are left out, and the same living plants that grow everywhere else
// stand in the same places at the same size. Nothing is moved and nothing is added where the model had nothing.
import {BufferAttribute,Matrix4,Mesh,Vector3,type BufferGeometry,type Material,type Object3D} from 'three';
import {hash,type Plant} from '../scatter';
import {SPECIES_OF,topOf,type PlantKind} from './species';

const LEAFY=/^(leaf|sage|oak_leaf|accent|(sage|sunlit|oak|olive)[ _]foliage)$/i,FLOOR=/^(grass|terrain|(ochre|dry sage)[ _]meadow)$/i,WOOD=/^(wood|cedar|bark|oiled[ _]cedar|timber)$/i;
type Piece={/** Middle, then size. */x:number;y:number;z:number;w:number;h:number;d:number;triangles:number[]};
const nameOf=(m:Mesh)=>(m.material as Material).name??'';
const corner=(g:BufferGeometry)=>{const i=g.getIndex();return i?(k:number)=>i.getX(k):(k:number)=>k};
/** The separate solids of one mesh: triangles that share a place belong together. */
export function pieces(m:Mesh,to:Matrix4):Piece[]{
 const g=m.geometry as BufferGeometry,p=g.getAttribute('position'),at=corner(g),n=(g.getIndex()?.count??p.count),v=new Vector3(),up:number[]=[],id=new Map<string,number>(),of=new Int32Array(p.count).fill(-1),X=new Float32Array(p.count*3);
 const root=(k:number)=>{while(up[k]!==k)k=up[k]=up[up[k]];return k};
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(to);X[i*3]=v.x;X[i*3+1]=v.y;X[i*3+2]=v.z;const key=Math.round(v.x*400)+','+Math.round(v.y*400)+','+Math.round(v.z*400);let k=id.get(key);if(k===undefined){k=up.length;id.set(key,k);up.push(k)}of[i]=k}
 for(let t=0;t+2<n;t+=3){const a=root(of[at(t)]);up[root(of[at(t+1)])]=a;up[root(of[at(t+2)])]=a}
 const out=new Map<number,{lo:number[];hi:number[];triangles:number[]}>();
 for(let t=0;t+2<n;t+=3){const r=root(of[at(t)]);let o=out.get(r);if(!o)out.set(r,o={lo:[1e9,1e9,1e9],hi:[-1e9,-1e9,-1e9],triangles:[]});o.triangles.push(t);for(let k=0;k<3;k++){const q=at(t+k)*3;for(let e=0;e<3;e++){o.lo[e]=Math.min(o.lo[e],X[q+e]);o.hi[e]=Math.max(o.hi[e],X[q+e])}}}
 return[...out.values()].map(o=>({x:(o.lo[0]+o.hi[0])/2,y:(o.lo[1]+o.hi[1])/2,z:(o.lo[2]+o.hi[2])/2,w:o.hi[0]-o.lo[0],h:o.hi[1]-o.lo[1],d:o.hi[2]-o.lo[2],triangles:o.triangles}));
}
/** The same geometry without some of its triangles; vertices are shared, so it costs an index. */
function without(m:Mesh,gone:ReadonlySet<number>){
 if(!gone.size)return;const g=m.geometry as BufferGeometry,at=corner(g),n=g.getIndex()?.count??g.getAttribute('position').count,keep:number[]=[];for(let t=0;t+2<n;t+=3)if(!gone.has(t))keep.push(at(t),at(t+1),at(t+2));
 if(!keep.length){m.visible=false;return}const c=g.clone();c.setIndex(new BufferAttribute(new Uint32Array(keep),1));c.groups=[];m.geometry=c;
}
const TREES:PlantKind[]=['oak','sycamore','valley-oak','cottonwood','walnut'],LOW:PlantKind[]=['sage','buckwheat','monkeyflower','mugwort'],HIGH:PlantKind[]=['toyon','coyote','ceanothus','laurel'];
/** What stands where the model had simple trees and shrubs, in the space of `to`; the simple ones are hidden. `vines` takes only the flat green lids of pergolas. */
export function replant(root:Object3D,to:Matrix4,seed:number,vines=false):Plant[]{
 root.updateMatrixWorld(true);const inv=new Matrix4().copy(root.matrixWorld).invert(),own=new Matrix4(),leaves:{m:Mesh;p:Piece}[]=[],trunks:{m:Mesh;p:Piece}[]=[],gone=new Map<Mesh,Set<number>>(),out:Plant[]=[];
 const take=(q:{m:Mesh;p:Piece})=>{let s=gone.get(q.m);if(!s)gone.set(q.m,s=new Set());for(const t of q.p.triangles)s.add(t)};
 root.traverse(o=>{if(!(o instanceof Mesh)||Array.isArray(o.material))return;const name=nameOf(o),leafy=LEAFY.test(name),wood=!vines&&WOOD.test(name);if(!leafy&&!wood)return;own.multiplyMatrices(to,own.multiplyMatrices(inv,o.matrixWorld));
  for(const p of pieces(o,own))if(leafy)leaves.push({m:o,p});else if(p.h>.7&&p.w<p.h*.35&&Math.abs(p.w-p.d)<Math.max(p.w,p.d)*.3)trunks.push({m:o,p})});
 const add=(kind:PlantKind,x:number,y:number,z:number,size:number,k:number)=>out.push({kind,x,y,z,size,yaw:hash(seed,k,81)*6.283,tone:hash(seed,k,82)});
 const crowns=new Map<{m:Mesh;p:Piece},Piece[]>();let k=0;
 for(const q of leaves){const p=q.p,wide=Math.max(p.w,p.d);k++;
  // A lid of vine over a pergola: many small sprays at its height.
  if(p.h<wide*.36&&wide>.9&&p.y>1.9&&(vines||p.h<.5)){take(q);const n=Math.min(40,Math.ceil(p.w*p.d*1.5));for(let i=0;i<n;i++){const a=i*2.4,r=Math.sqrt((i+.5)/n)*.5,s=.5+.35*hash(seed+i,k,83);add('laurel',p.x+Math.cos(a)*r*p.w,p.y-p.h*.5-.12,p.z+Math.sin(a)*r*p.d,s,k*50+i)}continue}
  if(vines)continue;
  if(p.triangles.length<=4&&p.h<.7){take(q);continue}
  if(p.h>.8&&wide>.9){let best=null as{m:Mesh;p:Piece}|null,near=3.4;for(const t of trunks){const top=t.p.y+t.p.h/2;if(top<p.y-p.h*1.1||t.p.y-t.p.h/2>p.y)continue;const d=Math.hypot(t.p.x-p.x,t.p.z-p.z);if(d<near){near=d;best=t}}if(best&&best.p.y+best.p.h/2>p.y-p.h*.75){const l=crowns.get(best);if(l)l.push(p);else crowns.set(best,[p]);take(q);continue}}
  if(p.h<.22||wide<.22||wide>p.h*4.5||wide>5)continue;
  take(q);const kinds=wide<.75?LOW:HIGH,kind=kinds[Math.floor(hash(seed,k,84)*kinds.length)];add(kind,p.x,p.y-p.h/2,p.z,Math.max(p.h,wide/SPECIES_OF[kind].wide)*1.05,k*50)}
 for(const[t,l]of crowns){take(t);k++;const top=Math.max(...l.map(p=>p.y+p.h/2)),foot=t.p.y-t.p.h/2,wide=Math.max(...l.map(p=>Math.hypot(p.x-t.p.x,p.z-t.p.z)+Math.max(p.w,p.d)/2))*2,tall=(top-foot)*1.08,
  kind=TREES[Math.floor(hash(Math.round(t.p.x*10),Math.round(t.p.z*10),85)*(wide>tall*.95?3:5))];add(kind,t.p.x,foot,t.p.z,tall/topOf(kind),k*50)}
 for(const[m,s]of gone)without(m,s);return out;
}

// A model can say itself where its trees stand (extras.trees: leaf, x, y, z, height). The land has no orchard kinds, so
// each takes the living form nearest to its own; the place and the height stay as designed.
const NEAREST:Record<string,PlantKind>={'coast-live-oak':'oak',olive:'willow',citrus:'laurel',fig:'walnut',fruit:'walnut','western-redbud':'walnut',toyon:'toyon'};
/** The trees a model names, in the space of `to`; the model's own are hidden. */
export function regrow(root:Object3D,to:Matrix4,seed:number):Plant[]{
 const out:Plant[]=[],v=new Vector3();root.traverse(o=>{const l=o.userData.trees as[string,number,number,number,number][]|undefined;if(!Array.isArray(l))return;o.visible=false;
  l.forEach(([leaf,x,y,z,tall],k)=>{const kind=NEAREST[leaf]??'oak';v.set(x,y,z).applyMatrix4(to);out.push({kind,x:v.x,y:v.y,z:v.z,size:tall/topOf(kind),yaw:hash(seed,k,86)*6.283,tone:hash(seed,k,87)})})});return out;
}

/** Where a model has green floor under open sky, so the meadow can grow on it. */
export type Lawn={x:number;z:number;n:number;/** Height of the green floor, or NaN. */floor:Float32Array;/** 1 where something stands or lies on it. */taken:Uint8Array};
const STEP=.2;
export function lawnOf(root:Object3D,at:{x:number;y:number;z:number},reach:number):Lawn{
 root.updateMatrixWorld(true);const n=Math.ceil(reach*2/STEP),floor=new Float32Array(n*n).fill(NaN),taken=new Uint8Array(n*n),inv=new Matrix4().copy(root.matrixWorld).invert(),own=new Matrix4(),v=new Vector3(),T=new Float32Array(9);
 const each=(green:boolean,go:(T:Float32Array)=>void)=>root.traverse(o=>{if(!(o instanceof Mesh)||!o.visible||Array.isArray(o.material)||FLOOR.test(nameOf(o))!==green)return;own.multiplyMatrices(inv,o.matrixWorld);const g=o.geometry as BufferGeometry,p=g.getAttribute('position'),c=corner(g),m=g.getIndex()?.count??p.count;
  for(let t=0;t+2<m;t+=3){for(let k=0;k<3;k++){v.fromBufferAttribute(p,c(t+k)).applyMatrix4(own);T[k*3]=(v.x+reach)/STEP;T[k*3+1]=v.y+at.y;T[k*3+2]=(v.z+reach)/STEP}go(T)}});
 const fill=(T:Float32Array,put:(i:number,y:number)=>void)=>{const[ax,ay,az,bx,by,bz,cx,cy,cz]=T,area=(bx-ax)*(cz-az)-(cx-ax)*(bz-az);
  if(Math.abs(area)<.6){ // Upright faces have no ground area: walk their edges.
   for(const[x,y,z,u,w,q]of[[ax,ay,az,bx,by,bz],[bx,by,bz,cx,cy,cz],[cx,cy,cz,ax,ay,az]]){const s=Math.max(1,Math.ceil(Math.hypot(u-x,q-z)));if(s>n)continue;for(let e=0;e<=s;e++){const i=Math.floor(x+(u-x)*e/s),k=Math.floor(z+(q-z)*e/s);if(i>=0&&k>=0&&i<n&&k<n)put(k*n+i,Math.min(y,w))}}return}
  for(let k=Math.max(0,Math.floor(Math.min(az,bz,cz)));k<=Math.min(n-1,Math.max(az,bz,cz));k++)for(let i=Math.max(0,Math.floor(Math.min(ax,bx,cx)));i<=Math.min(n-1,Math.max(ax,bx,cx));i++){const x=i+.5,z=k+.5,s=((x-ax)*(cz-az)-(cx-ax)*(z-az))/area,t=((bx-ax)*(z-az)-(x-ax)*(bz-az))/area;if(s>=0&&t>=0&&s+t<=1)put(k*n+i,ay+(by-ay)*s+(cy-ay)*t)}};
 each(true,T=>fill(T,(i,y)=>{if(!(floor[i]>y))floor[i]=y}));
 each(false,T=>fill(T,(i,y)=>{const f=floor[i];if(f===f?y>f-.03&&y<f+1.7:y<at.y+1.7)taken[i]=1}));
 return{x:at.x-reach,z:at.z-reach,n,floor,taken};
}

/** What has been read out of the models that stand on the land now. The land draws `plants`; the meadow asks `lawnAt`. */
export const replanted={version:0,sets:new Map<string,{plants:Plant[];lawn:Lawn|null;x:number;z:number}>()};
export function settle(id:string,set:{plants:Plant[];lawn:Lawn|null;x:number;z:number}|null){if(set)replanted.sets.set(id,set);else if(!replanted.sets.delete(id))return;replanted.version++}
/** Height of a model's green floor here; null where a model covers the ground with something else; undefined where there is no model. */
export function lawnAt(x:number,z:number):number|null|undefined{
 let y:number|undefined,over=false;for(const{lawn:l}of replanted.sets.values()){if(!l)continue;const i=Math.floor((x-l.x)/STEP),k=Math.floor((z-l.z)/STEP);if(i<1||k<1||i>=l.n-1||k>=l.n-1)continue;const q=k*l.n+i;
  if(l.taken[q]||l.taken[q-1]||l.taken[q+1]||l.taken[q-l.n]||l.taken[q+l.n])over=true;const f=l.floor[q];if(f===f)y=Math.max(y??-1e9,f)}
 return over?null:y;
}
