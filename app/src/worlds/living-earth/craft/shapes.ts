// Solid shapes for the village's handmade things, collected by material. Every edge a hand could touch is cut back a little,
// no two stones or boards are quite alike, and the names of the materials are those the material library dresses
// (render/library.ts), so a bench is lit, weathered and rained on like the houses around it. No model files.
import {BufferAttribute,BufferGeometry,Color,Group,Mesh,MeshStandardMaterial} from 'three';
import {hash} from '../hash';

export type V=[number,number,number];
export const STUFF={
 limestone:{colour:'#cdbd9d',rough:.9},fieldstone:{colour:'#a89c84',rough:.95},lime_plaster:{colour:'#e2d6bf',rough:.92},
 timber:{colour:'#8a6b49',rough:.82},cedar:{colour:'#79583b',rough:.82},terracotta:{colour:'#a5674b',rough:.88},clay:{colour:'#a06a48',rough:.82},
 ceramic:{colour:'#7f9f98',rough:.34},cream:{colour:'#e8dcc3',rough:.42},bronze:{colour:'#6b5139',rough:.46,metal:.75},linen:{colour:'#d9ccb0',rough:.95},sage_cloth:{colour:'#8a9474',rough:.95},
 straw:{colour:'#b99a5d',rough:.95},soil:{colour:'#4a3626',rough:1},gravel:{colour:'#b3a68c',rough:.95},water:{colour:'#2c4a45',rough:.05},fruit:{colour:'#c8642c',rough:.5},paper:{colour:'#e9e0cb',rough:.9},
} as const satisfies Record<string,{colour:string;rough:number;metal?:number}>;
export type Stuff=keyof typeof STUFF;
/** Where a piece stands: turned by `yaw` (three.js rotation.y) about its own foot. */
export type Stand={x:number;y:number;z:number;yaw:number};
const HERE:Stand={x:0,y:0,z:0,yaw:0};

/** Normals that round a small cut into the faces beside it and keep real corners: each corner takes the faces that turn less than
 * fifty degrees, the large ones counting most. */
export function softNormals(p:readonly number[]):Float32Array{
 const n=p.length/3,F=new Float32Array(n),out=new Float32Array(n*3),at=new Map<string,number[]>();
 for(let t=0;t+2<n;t+=3){const o=t*3,ax=p[o+3]-p[o],ay=p[o+4]-p[o+1],az=p[o+5]-p[o+2],bx=p[o+6]-p[o],by=p[o+7]-p[o+1],bz=p[o+8]-p[o+2];F[t]=ay*bz-az*by;F[t+1]=az*bx-ax*bz;F[t+2]=ax*by-ay*bx;for(let k=0;k<3;k++){const q=(t+k)*3,key=Math.round(p[q]*2000)+','+Math.round(p[q+1]*2000)+','+Math.round(p[q+2]*2000),l=at.get(key);if(l)l.push(t);else at.set(key,[t])}}
 for(const[key,l]of at){void key;for(const t of l){const x=F[t],y=F[t+1],z=F[t+2],m=Math.hypot(x,y,z)||1;let sx=0,sy=0,sz=0;for(const u of l){const a=F[u],b=F[u+1],c=F[u+2];if((a*x+b*y+c*z)>.64*m*(Math.hypot(a,b,c)||1)){sx+=a;sy+=b;sz+=c}}const s=Math.hypot(sx,sy,sz)||1;for(let k=0;k<3;k++){const q=(t+k)*3;if(!out[q]&&!out[q+1]&&!out[q+2]||l.length===1){const kk=Math.round(p[q]*2000)+','+Math.round(p[q+1]*2000)+','+Math.round(p[q+2]*2000);if(kk===key){out[q]=sx/s;out[q+1]=sy/s;out[q+2]=sz/s}}}}}
 return out;
}

export class Shapes{
 /** `light`: square edges and fewer sides to round things, for a distance and for slow computers and phones. */constructor(readonly light=false){}
 readonly parts=new Map<Stuff,{p:number[];c:number[]}>();private c=1;private s=0;private at:Stand=HERE;/** The frame things are drawn in now. */get frame(){return this.at}
 /** Everything after this is drawn in the frame of `at`. */
 stand(at:Stand){this.at=at;this.c=Math.cos(at.yaw);this.s=Math.sin(at.yaw);return this}
 get triangles(){let n=0;for(const q of this.parts.values())n+=q.p.length/9;return n}
 get materials(){return[...this.parts.keys()]}
 /** Every corner of one material, in turn; for tests and for merging. */
 corners(m:Stuff):readonly number[]{return this.parts.get(m)?.p??[]}
 tri(m:Stuff,a:V,b:V,d:V,shade:number){let q=this.parts.get(m);if(!q)this.parts.set(m,q={p:[],c:[]});const{c,s,at}=this;for(const v of[a,b,d]){q.p.push(at.x+c*v[0]+s*v[2],at.y+v[1],at.z-s*v[0]+c*v[2]);q.c.push(shade,shade,shade)}}
 quad(m:Stuff,a:V,b:V,c:V,d:V,shade=1){this.tri(m,a,b,c,shade);this.tri(m,a,c,d,shade)}
 /** A closed skin between rings of the same number of points, each going round the same way; flat lids at both ends. */
 loft(m:Stuff,rings:readonly(readonly V[])[],shade=1,lids:readonly[boolean,boolean]=[true,true]){
  // Which way out is, from the volume the skin encloses: whoever calls need not think about it.
  let vol=0;const face=(a:V,b:V,c:V)=>{vol+=a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])},o=rings[0][0],r=(v:V):V=>[v[0]-o[0],v[1]-o[1],v[2]-o[2]],list:[V,V,V][]=[];
  const put=(a:V,b:V,c:V)=>{face(r(a),r(b),r(c));list.push([a,b,c])};
  for(let i=0;i+1<rings.length;i++){const a=rings[i],b=rings[i+1],n=a.length;for(let k=0;k<n;k++){const l=(k+1)%n;put(a[k],a[l],b[l]);put(a[k],b[l],b[k])}}
  const lid=(q:readonly V[],back:boolean)=>{for(let k=1;k+1<q.length;k++)if(back)put(q[0],q[k+1],q[k]);else put(q[0],q[k],q[k+1])};lid(rings[0],true);lid(rings[rings.length-1],false);
  const ends=lids[0]&&lids[1]?list:list.slice(0,list.length-(rings[0].length-2)*((lids[0]?0:1)+(lids[1]?0:1)));
  for(const[a,b,c]of ends)if(vol>=0)this.tri(m,a,b,c,shade);else this.tri(m,a,c,b,shade)}
 /** A block about its middle, its long edges cut back by `cut`, turned by `turn` about the upright. */
 block(m:Stuff,[x,y,z]:V,[w,h,d]:V,o:{shade?:number;cut?:number;turn?:number;/** Unevenness of its corners in metres, and which piece it is. */rough?:number;id?:number;/** Top narrower than the foot. */taper?:number}={}){
  const cut=Math.min(o.cut??.008,w*.3,h*.3,d*.3),c=Math.cos(o.turn??0),s=Math.sin(o.turn??0),id=o.id??0,j=(k:number)=>o.rough?(hash(id,k,611)-.5)*2*o.rough:0,t=o.taper??1;
  const ring=(up:number,inset:number,k:number,n:number):V[]=>{const a=w/2*n-inset,b=d/2*n-inset;return([[-a,-b+cut],[-a+cut,-b],[a-cut,-b],[a,-b+cut],[a,b-cut],[a-cut,b],[-a+cut,b],[-a,b-cut]] as const).map(([p,q],i):V=>{const e=i>>1,u=p+j(e*2+10),v=q+j(e*2+11);return[x+c*u+s*v,y+up+j(k*7+e+30)*.5,z-s*u+c*v]}).filter((_,i)=>!this.light||i%2===0)};if(this.light){this.loft(m,[ring(-h/2,0,0,1),ring(h/2,0,1,t)],o.shade??1);return}
  this.loft(m,[ring(-h/2,cut,0,1),ring(-h/2+cut,0,0,1),ring(h/2-cut,0,1,t),ring(h/2,cut,1,t)],o.shade??1)}
 /** A straight piece from a to b, `w` wide and `h` high, with cut edges; its middle runs along the line. */
 bar(m:Stuff,a:V,b:V,w:number,h=w,shade=1){
  const d:V=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1,n:V=[d[0]/l,d[1]/l,d[2]/l],ref:V=Math.abs(n[1])>.95?[1,0,0]:[0,1,0],sx=ref[1]*n[2]-ref[2]*n[1],sy=ref[2]*n[0]-ref[0]*n[2],sz=ref[0]*n[1]-ref[1]*n[0],sl=Math.hypot(sx,sy,sz)||1,S:V=[sx/sl,sy/sl,sz/sl],U:V=[n[1]*S[2]-n[2]*S[1],n[2]*S[0]-n[0]*S[2],n[0]*S[1]-n[1]*S[0]],c=Math.min(.008,w*.22,h*.22);
  const ring=(p:V):V[]=>([[-w/2,-h/2+c],[-w/2+c,-h/2],[w/2-c,-h/2],[w/2,-h/2+c],[w/2,h/2-c],[w/2-c,h/2],[-w/2+c,h/2],[-w/2,h/2-c]] as const).map(([u,v]):V=>[p[0]+S[0]*u+U[0]*v,p[1]+S[1]*u+U[1]*v,p[2]+S[2]*u+U[2]*v]).filter((_,i)=>!this.light||i%2===0);this.loft(m,[ring(a),ring(b)],shade)}
 /** A round piece through points, `r` thick. */
 rod(m:Stuff,line:readonly V[],r:number|readonly number[],sides=7,shade=1){if(this.light)sides=Math.max(3,Math.ceil(sides*.6));
  let S:V|null=null;const rings=line.map((p,i):V[]=>{const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],d:V=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1,n:V=[d[0]/l,d[1]/l,d[2]/l],ref:V=S??(Math.abs(n[1])>.9?[1,0,0]:[0,1,0]),k=ref[0]*n[0]+ref[1]*n[1]+ref[2]*n[2],q:V=[ref[0]-n[0]*k,ref[1]-n[1]*k,ref[2]-n[2]*k],ql=Math.hypot(...q)||1;const s:V=S=[q[0]/ql,q[1]/ql,q[2]/ql];
   const u:V=[n[1]*s[2]-n[2]*s[1],n[2]*s[0]-n[0]*s[2],n[0]*s[1]-n[1]*s[0]],w=typeof r==='number'?r:r[i];return Array.from({length:sides},(_,e)=>{const t=e/sides*6.28318,c=Math.cos(t)*w,v=Math.sin(t)*w;return[p[0]+s[0]*c+u[0]*v,p[1]+s[1]*c+u[1]*v,p[2]+s[2]*c+u[2]*v]})});this.loft(m,rings,shade)}
 /** A turned piece: radius and height from the foot up, round an upright axis. Going back down inside makes a bowl. */
 turned(m:Stuff,x:number,y:number,z:number,line:readonly(readonly[r:number,h:number])[],sides=14,shade=1){if(this.light)sides=Math.max(6,Math.ceil(sides/2));this.loft(m,line.map(([r,h],i)=>Array.from({length:sides},(_,k):V=>{const a=k/sides*6.28318,w=r*(1+.012*Math.sin(a*3+i*2.1+x*9));return[x+Math.cos(a)*w,y+h,z+Math.sin(a)*w]})),shade)}
 /** All of it as one mesh with the colours kept on the corners: a single draw, for things some way off. */
 whole(){const p:number[]=[],c:number[]=[];for(const[k,q]of this.parts){const t=new Color(STUFF[k].colour);for(const v of q.p)p.push(v);for(let i=0;i<q.c.length;i+=3)c.push(q.c[i]*t.r,q.c[i+1]*t.g,q.c[i+2]*t.b)}
  const b=new BufferGeometry();b.setAttribute('position',new BufferAttribute(new Float32Array(p),3));b.setAttribute('color',new BufferAttribute(new Float32Array(c),3));b.setAttribute('normal',new BufferAttribute(softNormals(p),3));b.computeBoundingSphere();const m=new MeshStandardMaterial({roughness:.85,vertexColors:true});m.name='whole';const g=new Group();g.add(new Mesh(b,m));return g}
 /** One mesh a material, ready for the finish of the houses. */
 group(name=''){const g=new Group();g.name=name;for(const[k,q]of this.parts){const l:{colour:string;rough:number;metal?:number}=STUFF[k],b=new BufferGeometry();b.setAttribute('position',new BufferAttribute(new Float32Array(q.p),3));b.setAttribute('color',new BufferAttribute(new Float32Array(q.c),3));b.setAttribute('normal',new BufferAttribute(softNormals(q.p),3));b.computeBoundingSphere();
   const m=new MeshStandardMaterial({color:new Color(l.colour),roughness:l.rough,metalness:l.metal??0,vertexColors:true});m.name=k;const o=new Mesh(b,m);o.castShadow=o.receiveShadow=true;g.add(o)}return g}
}
