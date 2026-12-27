// The built parts of the footpaths, worked out from the land they stand on: dry-stone walls that hold a cut or a fill, timber
// bridges on stone abutments, lanterns, signposts and the edging and seat of the botanical garden. Each is plain geometry on a
// few named materials, so the material library dresses it like any other building (render/library.ts). No model files.
import {BufferAttribute,BufferGeometry,Color,Group,Mesh,MeshStandardMaterial} from 'three';
import {hash} from './hash';
import {bedEdges,gardenPoint} from './nature/botanical';
import type {Ground} from './terrain';
import {LEFT,RAIL,RIGHT,THICK,type Bridge,type WayPath} from './ways';

export type V=[number,number,number];
export type Stuff='fieldstone'|'timber'|'cedar'|'bronze'|'lamp'|'limestone'|'compacted_limestone'|'copper'|'tile_teal'|'soil'|'cloth'|'canvas'|'flagstone';
const LOOK:Record<Stuff,{colour:string;rough:number;metal?:number}>={fieldstone:{colour:'#a89c84',rough:.95},timber:{colour:'#8a6b49',rough:.85},cedar:{colour:'#6f5138',rough:.85},bronze:{colour:'#57483a',rough:.5,metal:.7},lamp:{colour:'#ffe2b0',rough:.4},
 limestone:{colour:'#d9ccb0',rough:.88},compacted_limestone:{colour:'#cbbc9c',rough:.95},copper:{colour:'#5f8a7c',rough:.6,metal:.35},tile_teal:{colour:'#2f7f7b',rough:.4},soil:{colour:'#5d4a35',rough:1},cloth:{colour:'#b8583a',rough:.95},canvas:{colour:'#ece0c6',rough:.95},flagstone:{colour:'#cfc1a3',rough:.72}};
/** Collects faces by material, with a shade of its own for every piece. */
export class Kit{
 private parts=new Map<Stuff,{p:number[];c:number[]}>();
 private of(m:Stuff){let q=this.parts.get(m);if(!q)this.parts.set(m,q={p:[],c:[]});return q}
 quad(m:Stuff,a:V,b:V,c:V,d:V,shade=1){const q=this.of(m);q.p.push(...a,...b,...c,...a,...c,...d);for(let i=0;i<6;i++)q.c.push(shade,shade,shade)}
 /** A six-sided block from its two ends: each end is four corners, going round. It turns its faces outward itself, whichever end comes first. */
 block(m:Stuff,one:readonly V[],two:readonly V[],shade=1){
  const[p,q,,r]=one,u=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],v=[r[0]-p[0],r[1]-p[1],r[2]-p[2]],w=[two[0][0]-p[0],two[0][1]-p[1],two[0][2]-p[2]],out=(u[1]*v[2]-u[2]*v[1])*w[0]+(u[2]*v[0]-u[0]*v[2])*w[1]+(u[0]*v[1]-u[1]*v[0])*w[2]>0,a=out?one:two,b=out?two:one;
  for(let i=0;i<4;i++){const j=(i+1)%4;this.quad(m,a[i],a[j],b[j],b[i],shade)}this.quad(m,a[3],a[2],a[1],a[0],shade);this.quad(m,b[0],b[1],b[2],b[3],shade)}
 /** A straight beam between two points: `w` across, `h` high, its top at the points. */
 beam(m:Stuff,a:V,b:V,w:number,h:number,shade=1){const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1,x=dz/l*w/2,z=-dx/l*w/2,end=(p:V):V[]=>[[p[0]-x,p[1]-h,p[2]-z],[p[0]+x,p[1]-h,p[2]+z],[p[0]+x,p[1],p[2]+z],[p[0]-x,p[1],p[2]-z]];this.block(m,end(a),end(b),shade)}
 /** An upright of `w` by `d`, turned by the direction (ux,uz), narrowing to `top` of its width. */
 post(m:Stuff,x:number,y0:number,y1:number,z:number,ux:number,uz:number,w:number,d=w,top=1,shade=1){const end=(y:number,k:number):V[]=>([[-1,-1],[1,-1],[1,1],[-1,1]] as const).map(([a,b])=>[x+(ux*a*w+uz*b*d)*k/2,y,z+(uz*a*w-ux*b*d)*k/2]);this.block(m,end(y0,1),end(y1,top),shade)}
 /** Another kit's faces, turned about the upright and set down at a point. */
 add(o:Kit,x:number,z:number,yaw:number){const c=Math.cos(yaw),s=Math.sin(yaw);for(const[m,q]of o.parts){const to=this.of(m);for(let i=0;i<q.p.length;i+=3)to.p.push(x+c*q.p[i]+s*q.p[i+2],q.p[i+1],z-s*q.p[i]+c*q.p[i+2]);to.c.push(...q.c)}}
 group(){const g=new Group();for(const[name,q]of this.parts){const b=new BufferGeometry(),l=LOOK[name];b.setAttribute('position',new BufferAttribute(new Float32Array(q.p),3));b.setAttribute('color',new BufferAttribute(new Float32Array(q.c),3));b.computeVertexNormals();b.computeBoundingSphere();
   const m=new MeshStandardMaterial({color:new Color(l.colour),roughness:l.rough,metalness:l.metal??0,vertexColors:true});m.name=name;const s=new Mesh(b,m);s.castShadow=name!=='lamp';s.receiveShadow=true;g.add(s)}return g}
}

/** Stretches of one path that need a wall on one side: first and last point. */
export function wallRuns(p:WayPath,side:typeof LEFT|typeof RIGHT,most=14){const out:[number,number][]=[],n=p.points.length/4;for(let i=0;i<n;i++){if(!(p.points[i*4+3]&side))continue;let k=i;while(k+1<n&&p.points[(k+1)*4+3]&side&&k-i<most)k++;if(k>i)out.push([i,k]);i=k===i+most?k-1:k}return out}
/** A battered dry-stone wall with coping stones. It holds back a cut, or carries the path over a fill. */
export function wallKit(ground:Ground,p:WayPath,side:typeof LEFT|typeof RIGHT,from:number,to:number,kit=new Kit()){
 const q=p.points,s=side===LEFT?1:-1,row:{x:number;z:number;nx:number;nz:number;y:number;top:number;foot:number;cut:boolean}[]=[];
 for(let i=from;i<=to;i++){const a=Math.max(0,i-1)*4,b=Math.min(q.length/4-1,i+1)*4,dx=q[b]-q[a],dz=q[b+1]-q[a+1],l=Math.hypot(dx,dz)||1,nx=dz/l*s,nz=-dx/l*s,x=q[i*4],z=q[i*4+1],y=q[i*4+2],o=p.half+1.25,land=ground.natural(x+nx*o,z+nz*o),cut=land>y;
  row.push({x,z,nx,nz,y,cut,top:cut?Math.min(y+2.3,Math.max(y+.42,land+.12)):y+.36,foot:cut?y-.35:Math.max(y-3.4,Math.min(y-.5,ground.natural(x+nx*(p.half+.95),z+nz*(p.half+.95))-.35))})}
 // The wall steps down at both ends instead of stopping short.
 const last=row.length-1,ease=(i:number)=>Math.min(1,.45+.55*Math.min(i,last-i)/1.5);for(const[i,r]of row.entries())r.top=r.y+(r.top-r.y)*ease(i);
 const at=(r:typeof row[0],o:number,y:number):V=>[r.x+r.nx*(p.half+o),y,r.z+r.nz*(p.half+o)],IN=.24,OUT=.72,lean=.1;
 for(let i=0;i<last;i++){const a=row[i],b=row[i+1];
  // Faces lean into the slope: the foot is wider than the top.
  const ends=(r:typeof a):V[]=>[at(r,IN-(r.cut?lean:0),r.foot),at(r,OUT+(r.cut?0:lean*2),r.foot),at(r,OUT,r.top),at(r,IN,r.top)];
  const A=ends(a),B=ends(b);kit.block('fieldstone',A,B,.92);
  const len=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.round(len/.62));
  for(let k=0;k<n;k++){const j=hash(from+i,k,500+p.points.length+side),u=(k+.02+.03*j)/n,v=(k+.98-.04*hash(i,k,501))/n,mix=(t:number,o:number,up:number):V=>{const e=at(a,o,a.top+up),f=at(b,o,b.top+up);return[e[0]+(f[0]-e[0])*t,e[1]+(f[1]-e[1])*t,e[2]+(f[2]-e[2])*t]},h=.09+.07*j,w0=IN-.05-.05*hash(i,k,502),w1=OUT+.05+.06*hash(i,k,503),end=(t:number):V[]=>[mix(t,w0,-.04),mix(t,w1,-.04),mix(t,w1-.03,h),mix(t,w0+.03,h*(.85+.3*j))];
   const C=end(u),D=end(v);kit.block('fieldstone',C,D,.82+.3*j)}}
 return kit;
}

/** A timber bridge: planks on two bowed beams, a rail on each side, and a stone abutment at each bank. */
export function bridgeKit(ground:Ground,b:Bridge){
 const kit=new Kit(),L=b.length,at=[0];for(let i=1;i<b.line.length;i++)at.push(at[i-1]+Math.hypot(b.line[i][0]-b.line[i-1][0],b.line[i][1]-b.line[i-1][1]));
 /** A point of the deck: `s` metres along, `o` metres to the left, `up` over the boards. */
 const p=(s:number,o:number,up:number):V=>{let i=0;while(i<b.line.length-2&&at[i+1]<s)i++;const[ax,az,ay]=b.line[i],[bx,bz,by]=b.line[i+1],l=at[i+1]-at[i]||1,t=(s-at[i])/l;return[ax+(bx-ax)*t+(bz-az)/l*o,ay+(by-ay)*t+up,az+(bz-az)*t-(bx-ax)/l*o]};
 const W=b.half+RAIL+.06,n=Math.round(L/.21);
 for(let i=0;i<n;i++){const s=(i+.03)*L/n,t=(i+.95)*L/n,c=hash(i,Math.round(L*10),510),o=.03*hash(i,3,511);kit.block('cedar',[p(t,-W-o,-.055),p(t,W+o,-.055),p(t,W+o,0),p(t,-W-o,0)],[p(s,-W-o,-.055),p(s,W+o,-.055),p(s,W+o,0),p(s,-W-o,0)],.8+.4*c)}
 const m=Math.ceil(L/1.2),deep=(s:number)=>b.closed?.26:.24+.3*(1-Math.sin(Math.PI*s/L));
 for(const o of[-W+.2,W-.2])for(let i=0;i<m;i++){const s=i*L/m,t=(i+1)*L/m;kit.block('timber',[p(t,o-.09,-.055-deep(t)),p(t,o+.09,-.055-deep(t)),p(t,o+.09,-.055),p(t,o-.09,-.055)],[p(s,o-.09,-.055-deep(s)),p(s,o+.09,-.055-deep(s)),p(s,o+.09,-.055),p(s,o-.09,-.055)],.85)}
 const posts=Math.max(2,Math.round(L/1.55)),dir=(s:number)=>{const a=p(Math.max(0,s-.1),0,0),c=p(Math.min(L,s+.1),0,0),l=Math.hypot(c[0]-a[0],c[2]-a[2])||1;return[(c[0]-a[0])/l,(c[2]-a[2])/l] as const};
 for(const o of[-W+.03,W-.03]){for(let i=0;i<=posts;i++){const s=Math.min(L-.06,Math.max(.06,i*L/posts)),[x,y,z]=p(s,o,0),[u,v]=dir(s);kit.post('timber',x,y-.2,y+1.04,z,u,v,.095,.095,.9,.95)}
  for(let i=0;i<m;i++){const s=i*L/m,t=(i+1)*L/m;kit.beam('cedar',p(s,o,1.12),p(t,o,1.12),.15,.07,1.05);for(const up of[.76,.44])kit.beam('timber',p(s,o,up),p(t,o,up),.045,.085,.9)}}
 if(b.closed){const k=5;for(let i=0;i<=k;i++){const o=(i/k*2-1)*(W-.03),[x,y,z]=p(L-.06,o,0),[u,v]=dir(L);kit.post('timber',x,y-.2,y+1.04,z,u,v,.095,.095,.9,.95)}kit.beam('cedar',p(L-.06,-W,1.12),p(L-.06,W,1.12),.15,.07,1.05);for(const up of[.76,.44])kit.beam('timber',p(L-.06,-W,up),p(L-.06,W,up),.045,.085,.9);
  // Piles into the shallows, and a bench that looks over the water.
  for(const s of[L*.35,L*.68,L-.3])for(const o of[-W+.25,W-.25]){const[x,y,z]=p(s,o,-.2),[u,v]=dir(s);kit.post('timber',x,ground.land(x,z)-.5,y,z,u,v,.2,.2,1,.6)}
  for(const o of[-.55,.55]){const[x,y,z]=p(L-1.3,o,0),[u,v]=dir(L);kit.post('timber',x,y,y+.4,z,u,v,.34,.09)}for(const d of[-.13,.02,.17])kit.beam('cedar',p(L-1.3+d,-.8,.47),p(L-1.3+d,.8,.47),.13,.06,1.05)}
 for(const[s,out]of(b.closed?[[0,-1]]:[[0,-1],[L,1]]) as [number,number][]){
  // The abutment reaches under the deck and into the bank, and goes down to the ground in front of it.
  const near=Math.max(0,Math.min(L,s-out*.55)),[u,v]=dir(s),base=p(near,0,0),end=p(s,0,0),foot=Math.min(...[-1,0,1].map(k=>ground.natural(base[0]+v*k*W,base[2]-u*k*W)))-.5,o=W+.32,back=(k:number,y:number):V=>[end[0]+u*out*.9+v*k,y,end[2]+v*out*.9-u*k],front=(k:number,y:number):V=>[base[0]+v*k,y,base[2]-u*k],top=end[1]-THICK-.02;
  const A=[front(-o,foot),front(o,foot),front(o,top),front(-o,top)],B=[back(-o,foot),back(o,foot),back(o,top),back(-o,top)];kit.block('fieldstone',A,B,.95);
  for(const k of[-1,1]){const x=end[0]+u*out*.32+v*k*(o-.18),z=end[2]+v*out*.32-u*k*(o-.18);kit.post('fieldstone',x,foot,end[1]+.86,z,u,v,.62,.5,.9,1);kit.post('fieldstone',x,end[1]+.86,end[1]+.98,z,u,v,.72,.6,.92,1.12)}
 }
 return kit;
}

/** One lantern about its own foot, facing +x: a stone, a tapered post and a hood that lets light only downward. */
export function lanternKit(){
 const kit=new Kit();kit.post('fieldstone',0,-.25,.1,0,1,0,.34,.34,.88);kit.post('cedar',0,.08,.7,0,1,0,.13,.13,.86);
 for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])kit.post('bronze',a*.062,.7,.87,b*.062,1,0,.018);
 kit.post('lamp',0,.71,.85,0,1,0,.085,.085,1);kit.post('bronze',0,.86,.9,0,1,0,.27,.27,.96);kit.post('bronze',0,.9,.98,0,1,0,.26,.26,.22);return kit;
}
/** A finger post about its own foot, its board along +x. */
export function signKit(){const kit=new Kit();kit.post('fieldstone',0,-.2,.12,0,1,0,.42,.42,.85);kit.post('cedar',0,.1,2.05,0,1,0,.14,.14,.92);kit.block('cedar',[[.05,1.55,-.03],[1.02,1.55,-.03],[1.02,1.86,-.03],[.05,1.86,-.03]].reverse() as V[],[[.05,1.55,.03],[1.02,1.55,.03],[1.02,1.86,.03],[.05,1.86,.03]].reverse() as V[],1.15);return kit}
/** Edging stones of the beds, a stone seat round the oak and a small post for each bed's name. */
export function gardenKit(g:{x:number;z:number;r:number;pad:number;yaw:number},posts:readonly{x:number;z:number}[]){
 const kit=new Kit();
 for(const[i,[ax,az,bx,bz]]of bedEdges(g).entries()){const j=hash(i,1,520),k=.03+.03*hash(i,2,520),x=(bx-ax)*k,z=(bz-az)*k;kit.beam('fieldstone',[ax+x,g.pad+.13+.05*j,az+z],[bx-x,g.pad+.13+.05*hash(i,4,520),bz-z],.2+.07*hash(i,3,520),.4,.8+.35*j)}
 // The seat is broken in four, so one can step to the trunk.
 for(let i=0;i<24;i++){if(i%6===0)continue;const a=(i+.06)/24*Math.PI*2,b=(i+.94)/24*Math.PI*2,p=(r:number,t:number,y:number):V=>{const q=gardenPoint(g,r,t);return[q.x,g.pad+y,q.z]};kit.block('fieldstone',[p(3.02,a,-.2),p(3.44,a,-.2),p(3.44,a,.44),p(3.02,a,.44)],[p(3.02,b,-.2),p(3.44,b,-.2),p(3.44,b,.44),p(3.02,b,.44)],.95);kit.block('cedar',[p(2.96,a,.44),p(3.5,a,.44),p(3.5,a,.5),p(2.96,a,.5)],[p(2.96,b,.44),p(3.5,b,.44),p(3.5,b,.5),p(2.96,b,.5)],1.05)}
 for(const p of posts){kit.post('cedar',p.x,g.pad-.2,g.pad+.62,p.z,1,0,.07);kit.post('bronze',p.x,g.pad+.62,g.pad+.66,p.z,1,0,.34,.24)}
 return kit;
}
