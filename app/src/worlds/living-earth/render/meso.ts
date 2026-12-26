// Joints and parts between a hand and an arm long, as real geometry: they have an outline against the sky and throw a shadow,
// which a picture of a seam does not. Sizes and their reasons: assets/physical-detail.v1.json (tests/physical-detail.test.ts).
import {BoxGeometry,BufferAttribute,BufferGeometry,CylinderGeometry,Vector3} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** A double-folded standing seam, metres. */
export const SEAM={high:.028,wide:.014,/** Roofs flatter than this have welded sheets and no ribs. */least:.17,flattest:.985};
type Run={v0:number;v1:number;t:number};
/** Adds ribs to every slope of a metal roof laid flat by `layFlat(…,'down')`, one every `spacing` metres. */
export function withSeams(g:BufferGeometry,spacing:number):BufferGeometry{
 const uv=g.getAttribute('flatUv'),at=g.getAttribute('spot'),pos=g.getAttribute('position');if(!uv||!at||g.index)return g;
 const runs=new Map<string,Run[]>(),n=pos.count,a=new Vector3(),b=new Vector3(),c=new Vector3(),N=new Vector3();
 for(let i=0;i+2<n;i+=3){
  a.fromBufferAttribute(at,i);b.fromBufferAttribute(at,i+1);c.fromBufferAttribute(at,i+2);N.crossVectors(b.sub(a),c.sub(a)).normalize();if(N.y<SEAM.least||N.y>SEAM.flattest)continue;
  const U=[uv.getX(i),uv.getX(i+1),uv.getX(i+2)],V=[uv.getY(i),uv.getY(i+1),uv.getY(i+2)],plane=[N.x*50,N.y*50,N.z*50,N.dot(a)*50].map(Math.round).join();
  for(let k=Math.ceil(Math.min(...U)/spacing);k*spacing<Math.max(...U);k++){const u=k*spacing,hit:number[]=[];
   for(let e=0;e<3;e++){const f=(e+1)%3,d=U[f]-U[e];if((U[e]-u)*(U[f]-u)<=0&&Math.abs(d)>1e-6)hit.push(V[e]+(V[f]-V[e])*(u-U[e])/d)}
   if(hit.length<2)continue;const v0=Math.min(...hit),v1=Math.max(...hit);if(v1-v0<1e-4)continue;
   const key=plane+'/'+k,l=runs.get(key);if(l)l.push({v0,v1,t:i});else runs.set(key,[{v0,v1,t:i}])}}
 // Pieces of one line that touch are one rib.
 const ribs:{u:number;v0:number;v1:number;t:number}[]=[];
 for(const[key,l]of runs){const u=Number(key.slice(key.lastIndexOf('/')+1))*spacing;l.sort((p,q)=>p.v0-q.v0);let r={...l[0]};for(const q of l.slice(1)){if(q.v0<=r.v1+.004)r.v1=Math.max(r.v1,q.v1);else{ribs.push({u,...r});r={...q}}}ribs.push({u,...r})}
 const kept=ribs.filter(r=>r.v1-r.v0>.12);if(!kept.length)return g;
 const add=kept.length*30,out=new BufferGeometry(),grown:Record<string,Float32Array>={};
 for(const[k,s]of Object.entries(g.attributes)){const w=s.itemSize,x=grown[k]=new Float32Array((n+add)*w);for(let i=0;i<n;i++)for(let j=0;j<w;j++)x[i*w+j]=s.getComponent(i,j)}
 let to=n;const p=new Vector3(),q=new Vector3();
 for(const r of kept){const t=r.t,U=[uv.getX(t),uv.getX(t+1),uv.getX(t+2)],V=[uv.getY(t),uv.getY(t+1),uv.getY(t+2)],det=(U[1]-U[0])*(V[2]-V[0])-(U[2]-U[0])*(V[1]-V[0]);
  // From the flat sheet back to the roof, in the mesh's own space and in the building's.
  const back=(k:'position'|'spot')=>{const s=g.getAttribute(k),o=new Vector3().fromBufferAttribute(s,t),e=new Vector3().fromBufferAttribute(s,t+1).sub(o),f=new Vector3().fromBufferAttribute(s,t+2).sub(o),du=e.clone().multiplyScalar(V[2]-V[0]).addScaledVector(f,-(V[1]-V[0])).divideScalar(det),dv=f.clone().multiplyScalar(U[1]-U[0]).addScaledVector(e,-(U[2]-U[0])).divideScalar(det),nn=new Vector3().crossVectors(e,f).normalize();
   return{o,du,dv,nn,size:du.length(),put:(u:number,v:number,h:number,v3:Vector3)=>v3.copy(o).addScaledVector(du,u-U[0]).addScaledVector(dv,v-V[0]).addScaledVector(nn,h*du.length())}},P=back('position'),S=back('spot'),w=SEAM.wide/2,h=SEAM.high,m=.012;
  // Two sides, the fold on top, and both ends; stopped a finger short of ridge and eave.
  const v0=r.v0+m,v1=r.v1-m,L=[r.u-w,v0,-.002],M=[r.u-w,v1,-.002],Lt=[r.u-w,v0,h],Mt=[r.u-w,v1,h],R=[r.u+w,v0,-.002],Q=[r.u+w,v1,-.002],Rt=[r.u+w,v0,h],Qt=[r.u+w,v1,h];
  const hand=new Vector3().crossVectors(P.du,P.dv).dot(P.nn)>0;
  for(const[f,nu,nv,nh]of[[[L,Lt,Mt,M],-1,0,0],[[R,Q,Qt,Rt],1,0,0],[[Lt,Rt,Qt,Mt],0,0,1],[[L,R,Rt,Lt],0,-1,0],[[M,Mt,Qt,Q],0,1,0]] as [number[][],number,number,number][]){
   const nrm=new Vector3().addScaledVector(P.du,nu/P.size).addScaledVector(P.dv,nv/P.size).addScaledVector(P.nn,nh).normalize();
   for(const i of hand?[0,1,2,0,2,3]:[0,2,1,0,3,2]){const[u,v,z]=f[i];
    for(const k of Object.keys(grown)){const s=g.getAttribute(k),x=grown[k],z3=to*s.itemSize;
     if(k==='position'){P.put(u,v,z,p).toArray(x,z3)}else if(k==='spot'){S.put(u,v,z,q).toArray(x,z3)}else if(k==='normal')nrm.toArray(x,z3);
     // The rib is plain metal: it reads the middle of a sheet, not a drawn joint.
     else if(k==='flatUv'){x[z3]=r.u+spacing*.4+(u-r.u)+z;x[z3+1]=v}else for(let j=0;j<s.itemSize;j++)x[z3+j]=s.getComponent(t,j)}
    to++}}}
 for(const[k,x]of Object.entries(grown))out.setAttribute(k,new BufferAttribute(x,g.getAttribute(k).itemSize));out.userData={...g.userData,seams:kept.length};return out;
}

/** A framed door, metres: the frame carries the panels in a groove, so the panels lie back from its face. */
export const DOOR={thick:.05,stile:.115,top:.115,lock:.16,foot:.22,panel:.026,lever:1,rose:.026,reach:.12,bar:.0095,hinge:.1};
const leaves=new Map<string,{wood:BufferGeometry;iron:BufferGeometry}>();
/** Leaf and ironmongery for a clear size, hung at x = 0 with its foot at y = 0. Shared: do not dispose. */
export function doorLeaf(w:number,h:number){const key=w.toFixed(3)+'x'+h.toFixed(3),had=leaves.get(key);if(had)return had;
 const D=DOOR,/* `tone` is the shade a part lies in: panels sit back, beads lie in the corner. It is what shows the panels where there are no maps and no sun. */box=(x0:number,x1:number,y0:number,y1:number,t:number,tone=1)=>{const g=new BoxGeometry(x1-x0,y1-y0,t).toNonIndexed().translate((x0+x1)/2,(y0+y1)/2,0);g.setAttribute('color',new BufferAttribute(new Float32Array(g.getAttribute('position').count*3).fill(tone),3));return g},s=Math.min(D.stile,w*.2),lock=[D.lever-D.lock*.75,D.lever+D.lock*.25],parts=[
  // Stiles run through; rails stand between them with a half-millimetre shoulder line.
  box(0,s,0,h,D.thick),box(w-s,w,0,h,D.thick),box(s,w-s,h-D.top,h,D.thick-.001),box(s,w-s,0,D.foot,D.thick-.001)],inner=w-2*s,middle=inner>.62?[s+inner/2-s*.42,s+inner/2+s*.42]:null,split=h>1.6;
 if(split)parts.push(box(s,w-s,lock[0],lock[1],D.thick-.001));
 for(const[y0,y1]of split?[[D.foot,lock[0]],[lock[1],h-D.top]]:[[D.foot,h-D.top]]){if(middle)parts.push(box(middle[0],middle[1],y0,y1,D.thick-.002));
  for(const[x0,x1]of middle?[[s,middle[0]],[middle[1],w-s]]:[[s,w-s]]){parts.push(box(x0,x1,y0,y1,D.panel,.8));const b=.012,t=(D.thick+D.panel)/2;// A bead round each panel holds it and breaks the corner.
   parts.push(box(x0,x0+b,y0,y1,t,.6),box(x1-b,x1,y0,y1,t,.6),box(x0+b,x1-b,y0,y0+b,t,.6),box(x0+b,x1-b,y1-b,y1,t,.6))}}
 const iron:BufferGeometry[]=[],y=split?D.lever:h/2,x=w-s/2;
 for(const side of[1,-1]){const f=side*D.thick/2;iron.push(new CylinderGeometry(D.rose,D.rose,.008,16).rotateX(Math.PI/2).translate(x,y,f+side*.004),new CylinderGeometry(D.bar,D.bar,.045,12).rotateX(Math.PI/2).translate(x,y,f+side*.0285),
  new CylinderGeometry(D.bar,D.bar*.85,D.reach,12).rotateZ(Math.PI/2).translate(x-D.reach/2+D.bar,y,f+side*.05),new CylinderGeometry(D.rose*.8,D.rose*.8,.006,12).rotateX(Math.PI/2).translate(x,y-.075,f+side*.003))}
 for(const q of h>1.9?[.2,h*.55,h-.2]:[.18,h-.18])iron.push(new CylinderGeometry(.007,.007,D.hinge,10).translate(-.004,q,D.thick/2+.004));
 const strip=(l:BufferGeometry[])=>{const m=mergeGeometries(l.map(q=>q.index?q.toNonIndexed():q))!;l.forEach(q=>q.dispose());return m},made={wood:strip(parts),iron:strip(iron)};leaves.set(key,made);return made}
