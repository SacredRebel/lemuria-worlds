// The ground of the Lyran worlds. Pure: no three.js, no page. The capital is walked on a grid made from its real models
// (assets/source/lyra/citygrid.py); the six smaller worlds are shaped by arithmetic here, so what is drawn is what is walked.
import {MEND} from './mend';
export type XZ={x:number;z:number};export type XYZ=XZ&{y:number};
export const REALMS=['aurelia','arcturus','pleiades','aerie','sirius','moon','sun'] as const;export type RealmId=typeof REALMS[number];
export const isRealm=(v:unknown):v is RealmId=>REALMS.includes(v as RealmId);
export type WalkInfo={x0:number;z0:number;nx:number;nz:number;cell:number;low:number;extra:number;rooms:number[][]};
export type Plan={version:number;walk:WalkInfo;layout:[string,number,number,number,number,number,string][];plants:Record<string,number[]>};
/** One world's floor. `floor` answers the height under a step from `y`, or null where nobody can stand. */
export type Ground={floor:(x:number,z:number,y:number)=>number|null;/** Is the way from here to there open? Both are near each other. */open:(a:XYZ,x:number,z:number)=>boolean};
export const STEP=.62;

/** The capital's floors, several storeys deep. Raw layout: a dense layer of 16-bit cells, then (cell, value) pairs. */
export class Walk implements Ground{
 private base:Uint16Array;private more=new Map<number,number[]>();
 constructor(readonly i:WalkInfo,raw:ArrayBuffer){
  const n=i.nx*i.nz,e=i.extra;if(raw.byteLength!==n*2+e*6)throw Error('The walk grid does not match its plan');this.base=new Uint16Array(raw,0,n);
  const at=new Uint32Array(raw.slice(n*2,n*2+e*4)),v=new Uint16Array(raw.slice(n*2+e*4));for(let k=0;k<e;k++){const l=this.more.get(at[k]);if(l)l.push(v[k]);else this.more.set(at[k],[v[k]])}
 }
 /** Puts whole cells in place of the old ones: the cell of every floor, and the floors. */
 mend(at:Uint32Array,v:Uint16Array){at.forEach((c,k)=>{if(at[k-1]!==c){this.base[c]=v[k];this.more.delete(c)}else{const l=this.more.get(c);if(l)l.push(v[k]);else this.more.set(c,[v[k]])}})}
 private cell(x:number,z:number){const c=Math.floor((x-this.i.x0)/this.i.cell),r=Math.floor((z-this.i.z0)/this.i.cell);return c<0||r<0||c>=this.i.nx||r>=this.i.nz?-1:r*this.i.nx+c}
 private y(v:number){return(v>>2)/64+this.i.low}
 /** Every floor of a cell, for tests and for the camera. */
 floors(x:number,z:number):number[]{const c=this.cell(x,z);if(c<0||!this.base[c])return[];return[this.base[c],...(this.more.get(c)??[])].map(v=>this.y(v))}
 private near(c:number,y:number,reach:number):number{let best=0,d=reach;if(c<0||!this.base[c])return 0;const t=(v:number)=>{const q=Math.abs(this.y(v)-y);if(q<=d){d=q;best=v}};t(this.base[c]);const m=this.more.get(c);if(m)for(const v of m)t(v);return best}
 /** The floor, eased between neighbouring cells so that stairs feel like a slope. */
 floor(x:number,z:number,y:number){
  const h=this.near(this.cell(x,z),y,STEP);if(!h)return null;const c=this.i.cell,u=(x-this.i.x0)/c-.5,v=(z-this.i.z0)/c-.5,a=Math.floor(u),b=Math.floor(v),mid=this.y(h);let s=0,w=0;
  for(const[i,j]of[[0,0],[1,0],[0,1],[1,1]]){const k=(i?u-a:1-u+a)*(j?v-b:1-v+b),q=this.near(this.cell((a+i+.5)*c+this.i.x0,(b+j+.5)*c+this.i.z0),mid,STEP);s+=k*(q?this.y(q):mid);w+=k}
  return w?s/w:mid;
 }
 open(p:XYZ,x:number,z:number){
  const c=this.cell(p.x,p.z),d=this.cell(x,z);if(d<0)return false;const to=this.near(d,p.y,STEP);if(!to)return false;if(c===d)return true;const from=this.near(c,p.y,STEP);if(!from)return true;
  const e=d-c,n=this.i.nx;if(e===1)return Boolean(from&1);if(e===-1)return Boolean(to&1);if(e===n)return Boolean(from&2);if(e===-n)return Boolean(to&2);return true;
 }
 /** The nearest place to stand around a wished-for spot. */
 stand(p:XYZ,reach=4):XYZ|null{let best:XYZ|null=null,d=1e9;const c=this.i.cell;for(let j=-reach;j<=reach;j+=c)for(let i=-reach;i<=reach;i+=c){const x=(Math.floor((p.x+i-this.i.x0)/c)+.5)*c+this.i.x0,z=(Math.floor((p.z+j-this.i.z0)/c)+.5)*c+this.i.z0;for(const y of this.floors(x,z)){const q=Math.hypot(x-p.x,z-p.z)+Math.abs(y-p.y)*1.5;if(Math.abs(y-p.y)<2.2&&q<d){d=q;best={x,y,z}}}}return best}
}
const inflate=(b:BlobPart)=>new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
export async function loadWalk(info:WalkInfo,packed:ArrayBuffer){
 const w=new Walk(info,await inflate(packed));if(packed.byteLength!==MEND.bytes)return w;
 const b=await inflate(Uint8Array.from(atob(MEND.data),c=>c.charCodeAt(0)));w.mend(new Uint32Array(b,0,MEND.pairs),new Uint16Array(b,MEND.pairs*4));return w;
}

// ---- The six smaller worlds --------------------------------------------------------------------------------------------------------
const hash=(i:number,j:number,s:number)=>{const h=Math.sin(i*127.1+j*311.7+s*74.7)*43758.5453;return h-Math.floor(h)};
export function noise(x:number,z:number,s=0){const i=Math.floor(x),j=Math.floor(z);let u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return(hash(i,j,s)*(1-u)+hash(i+1,j,s)*u)*(1-v)+(hash(i,j+1,s)*(1-u)+hash(i+1,j+1,s)*u)*v}
export const smooth=(a:number,b:number,x:number)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
export type Isle={x:number;z:number;r:number;y:number};
export const ISLES:readonly Isle[]=[{x:0,z:36,r:26,y:0},{x:-52,z:-8,r:16,y:9},{x:2,z:-52,r:21,y:18},{x:58,z:-30,r:15,y:26},{x:52,z:30,r:13,y:12},{x:-4,z:-118,r:19,y:34},{x:-76,z:-74,r:13,y:28}];
/** Where everyone steps out of a star gate, and where the gate home stands, in every smaller world. */
export const ARRIVE:XZ={x:0,z:40},GATE:XZ={x:0,z:47};
export const EDGE:Record<Exclude<RealmId,'aurelia'>,number>={arcturus:96,pleiades:104,aerie:170,sirius:104,moon:112,sun:78};
const lake=(x:number,z:number)=>Math.hypot(x,z+34);
/** Height of the land, before asking whether anyone can stand there. */
export function rise(id:RealmId,x:number,z:number):number{
 const r=Math.hypot(x,z),flat=1-smooth(9,20,Math.hypot(x,z-42));
 if(id==='arcturus'){const t=r/13,k=Math.floor(t),e=smooth(.72,1,t-k);return Math.max(0,(4.5-k-e))*1.5*(1-flat)-smooth(88,108,r)*22}
 if(id==='pleiades')return(noise(x/24,z/24,3)*6+noise(x/9,z/9,4)*1.1-2+14*Math.exp(-((x-34)**2+(z+58)**2)/620))*(1-flat)*smooth(0,16,Math.abs(x+18-Math.sin(z/19)*9)+2)-smooth(94,118,r)*26;
 if(id==='sirius'){// a causeway cross, a ring, and a stair of sand down into the bowl of the drowned library
  const ring=Math.abs(r-62),way=Math.min(Math.abs(x),ring),isle=Math.min(Math.hypot(x-62,z),Math.hypot(x+62,z));let h=-7+7*(1-smooth(4.5,8.5,way));h=Math.max(h,-7+8*(1-smooth(13,19,isle)),-7+7.4*(1-smooth(14,22,Math.hypot(x,z-42))));
  const d=lake(x,z);if(d<30)h=Math.min(h,-11+11*smooth(13,30,d));return h-smooth(92,112,r)*20}
 if(id==='moon'){let h=noise(x/30,z/30,8)*5+noise(x/7,z/7,9)*.7-2.4;for(const[a,b,c,d]of[[-40,-18,20,5],[44,8,15,4],[14,-62,26,8],[-62,44,14,4]] as const){const q=Math.hypot(x-a,z-b)/c;h+=q<1?-d*(1-q*q)+d*.42*q**8:d*.42*Math.exp(-(((q-1)*4)**2))}return h*(1-flat)-smooth(104,124,r)*24}
 if(id==='sun'){const a=Math.atan2(x,z),spoke=Math.abs(Math.sin(a*3.5))*r;return r<27||(r<66&&spoke<4.2)||Math.abs(r-60)<7||Math.hypot(x,z-44)<11?0:-40}
 if(id==='aerie'){let h=-90;for(const i of ISLES){const d=Math.hypot(x-i.x,z-i.z);if(d<i.r)h=Math.max(h,i.y+(noise(x/8,z/8,6)-.5)*1.4*smooth(0,.6,1-d/i.r))}return h}
 return 0;
}
export type Post=XZ&{r:number};
export class Land implements Ground{
 constructor(readonly id:Exclude<RealmId,'aurelia'>,/** Things to walk round. */readonly posts:readonly Post[]=[]){}
 height(x:number,z:number){return rise(this.id,x,z)}
 floor(x:number,z:number,y:number){if(Math.hypot(x,z)>EDGE[this.id])return null;const h=this.height(x,z);if(h<-30||(this.id==='sirius'&&h<-.9&&lake(x,z)>31))return null;return Math.abs(h-y)<=1.1?h:null}
 open(a:XYZ,x:number,z:number){return this.floor(x,z,a.y)!==null&&!this.posts.some(p=>{const d=Math.hypot(p.x-x,p.z-z);return d<p.r+.35&&d<Math.hypot(p.x-a.x,p.z-a.z)})}
}
/** Slides along whatever is in the way: the whole step, then each half of it. */
export function walk(g:Ground,p:XYZ,dx:number,dz:number):XYZ{
 let q={...p};const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.24));dx/=n;dz/=n;
 for(let i=0;i<n;i++)for(const[a,b]of[[dx,dz],[dx,0],[0,dz]]){if(!a&&!b)continue;const x=q.x+a,z=q.z+b;if(!g.open(q,x,z))continue;const y=g.floor(x,z,q.y);if(y===null)continue;q={x,y,z};break}
 return q;
}
/** Rings flown through on wings in the Aerie. */
export const RINGS:Record<'first'|'storm',readonly XYZ[]>={
 first:[{x:-24,y:15,z:18},{x:-52,y:20,z:-8},{x:-26,y:28,z:-34},{x:2,y:31,z:-52},{x:32,y:37,z:-44},{x:58,y:39,z:-30}],
 storm:[{x:62,y:34,z:4},{x:52,y:26,z:30},{x:20,y:30,z:4},{x:-34,y:38,z:-48},{x:-76,y:42,z:-74},{x:-56,y:50,z:-104},{x:-30,y:52,z:-122},{x:-4,y:48,z:-118}]};
