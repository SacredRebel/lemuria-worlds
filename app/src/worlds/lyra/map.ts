// The round map of the Lyran worlds, drawn from the same floors that are walked: streets, water, buildings and gates in sand,
// gold and lapis. Pure pixels, no page and no three.js, so a test can look at it. The capital also reads its one small picture of
// what covers the ground (land.webp: red is garden, blue is paving). game.ts lays gates, the goal and the traveller on top.
import {EDGE,GATE,ISLES,rise,type Plan,type Post,type RealmId,type Walk,type XZ} from './plan';
export type Cover={data:ArrayLike<number>;width:number;height:number};
/** A picture seen from above, north up: `cell` metres to a pixel, its corner at x0, z0. */
export type Sheet={x0:number;z0:number;cell:number;w:number;h:number;rgba:Uint8ClampedArray;/** What lies beyond its edge. */beyond:string};
type C=readonly [number,number,number];
const hex=(s:string):C=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)],mix=(a:C,b:C,t:number):C=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
export const INK={sand:'#cfa66a',dune:'#b98f58',garden:'#a99a55',street:'#f3dca8',terrace:'#ecd09a',hall:'#f2c26b',wall:'#8a5a2a',water:'#23559a',shore:'#7fb4d8',deep:'#16306b',night:'#0c1230'} as const;
const P=Object.fromEntries(Object.entries(INK).map(([k,v])=>[k,hex(v)])) as Record<keyof typeof INK,C>;
/** The middle of the river. */
export const riverZ=(x:number)=>36+9*Math.sin(x/62);
const LAND=264;
function sheet(x0:number,z0:number,w:number,h:number,cell:number,beyond:string,at:(x:number,z:number,i:number)=>C):Sheet{
 const rgba=new Uint8ClampedArray(w*h*4);for(let r=0,i=0;r<h;r++)for(let c=0;c<w;c++,i++){const p=at(x0+(c+.5)*cell,z0+(r+.5)*cell,i);rgba[i*4]=p[0];rgba[i*4+1]=p[1];rgba[i*4+2]=p[2];rgba[i*4+3]=255}
 return{x0,z0,cell,w,h,rgba,beyond};
}
/** The capital. Whatever cannot be walked and is shut in by streets is a building; what reaches the edge of the plan is dune. */
export function capitalSheet(plan:Plan,walk:Walk,cover:Cover|null):Sheet{
 const i=plan.walk,cell=1,w=Math.floor(i.nx*i.cell/cell),h=Math.floor(i.nz*i.cell/cell),n=w*h,low=-99,floor=new Float32Array(n),out=new Uint8Array(n),todo:number[]=[];
 for(let k=0;k<n;k++){const f=walk.floors(i.x0+(k%w+.5)*cell,i.z0+(Math.floor(k/w)+.5)*cell);floor[k]=f.length?f[0]:low}
 const wild=(k:number)=>{if(!out[k]&&floor[k]===low){out[k]=1;todo.push(k)}};
 for(let c=0;c<w;c++){wild(c);wild(n-w+c)}for(let r=0;r<h;r++){wild(r*w);wild(r*w+w-1)}
 while(todo.length){const k=todo.pop()!,c=k%w;if(c)wild(k-1);if(c<w-1)wild(k+1);if(k>=w)wild(k-w);if(k<n-w)wild(k+w)}
 const rooms=i.rooms.filter(r=>r[1]>-3);
 const look=(x:number,z:number,c:number)=>{if(!cover)return 0;const u=Math.min(cover.width-1,Math.max(0,Math.floor((x+LAND)/(LAND*2)*cover.width))),v=Math.min(cover.height-1,Math.max(0,Math.floor((z+LAND)/(LAND*2)*cover.height)));return cover.data[(v*cover.width+u)*4+c]/255};
 return sheet(i.x0,i.z0,w,h,cell,INK.dune,(x,z,k)=>{
  const y=floor[k],off=Math.abs(z-riverZ(x));
  if(off<12.5)return y>.6?P.street:off>11.6?P.shore:P.water;
  if(out[k])return mix(P.dune,P.garden,look(x,z,0)*.4);
  if(y===low){const a=Math.abs(x),b=Math.abs(z+160);/* The great pyramid shows its four sides. */if(a<61&&b<61)return a>b?mix(P.wall,P.hall,x<0?.34:.02):mix(P.wall,P.hall,z<-160?.2:.1);return P.wall}
  if(rooms.some(r=>x>r[0]&&x<r[3]&&z>r[2]&&z<r[5]))return P.hall;
  if(y>.3)return P.terrace;
  return mix(mix(P.sand,P.garden,look(x,z,0)*.55),P.street,look(x,z,2));
 });
}
/** One of the six smaller worlds: its land lit from the north west, its water or its open sky in lapis, what stands on it in gold. */
export function realmSheet(id:Exclude<RealmId,'aurelia'>,posts:readonly Post[]):Sheet{
 const R=EDGE[id]+(id==='aerie'?0:8),w=Math.ceil(R*2),sky=id==='aerie'||id==='sun',sea=id==='sirius'?-.9:id==='pleiades'?-1.1:id==='arcturus'?-1.5:-1e9;
 const big=posts.filter(p=>p.r>=1);
 return sheet(-R,-R,w,w,1,sky?INK.night:INK.deep,(x,z)=>{
  const y=rise(id,x,z),d=Math.hypot(x,z);
  if(y<-30||d>EDGE[id]&&y<sea)return sky?P.night:P.deep;
  if(d>EDGE[id])return id==='moon'?P.deep:sea>-1e8?P.water:P.deep;
  for(const p of big)if(Math.hypot(p.x-x,p.z-z)<p.r)return P.wall;
  if(id==='sirius'&&Math.hypot(x,z+34)<13.5)return mix(P.terrace,P.shore,.45);
  if(y<sea)return mix(P.water,P.deep,Math.min(1,(sea-y)/8));
  const near=(a:number,b:number)=>{const q=rise(id,a,b);return q<-30?y:q};
  const light=Math.max(-.5,Math.min(.5,(near(x+1,z+1)-near(x-1,z-1))*-.28)),high=id==='aerie'?ISLES.reduce((m,i)=>Math.hypot(i.x-x,i.z-z)<i.r+1?i.y/34:m,0):Math.max(0,Math.min(1,y/(id==='arcturus'?7:9)));
  const c=mix(P.sand,P.street,high*.8);
  if(y-sea<.35&&sea>-1e8)return mix(c,P.shore,.6);
  return light>0?mix(c,[255,246,220],light*.6):mix(c,P.wall,-light*.8);
 });
}
/** Gates in each world: the way to Lemuria is the turquoise one. */
export const gatesOf=(id:RealmId,lemuria:XZ,star:XZ):readonly (XZ&{home:boolean})[]=>id==='aurelia'?[{...star,home:false},{...lemuria,home:true}]:[{...GATE,home:false}];
