// The fine ground of the garden's practice bed: 25 cm squares where the city's ground is left out, on the very same heights plus what was
// dug or heaped, so the rim meets the land round it without a line. The ground's own material paints it; dug earth is darker.
import {BufferAttribute,BufferGeometry} from 'three';
import {CELL,NX,NZ,PLOT,STEP,type Land} from '../../land/land.mjs';
import {noise,SIZE,terrain} from './plan';
let shape:BufferGeometry|null=null,state:Land|null=null;
export function dugShape(){
 const g=shape=new BufferGeometry(),ix:number[]=[],n=NX*NZ;for(let j=0;j<NZ-1;j++)for(let i=0;i<NX-1;i++){const k=j*NX+i;ix.push(k,k+NX,k+1,k+1,k+NX,k+NX+1)}
 for(const[name,size]of[['position',3],['normal',3],['uv',2],['color',3]]as const)g.setAttribute(name,new BufferAttribute(new Float32Array(n*size),size));g.setIndex(ix);redraw(state);return g;
}
/** After every change. terrain() already holds the change, so this only reads it. */
export function redraw(land:Land|null){
 state=land;const g=shape;if(!g)return;const p=g.attributes.position,q=g.attributes.normal,c=g.attributes.color,e=CELL;
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=j*NX+i,x=PLOT.x+i*CELL,z=PLOT.z+j*CELL,dx=terrain(x-e,z)-terrain(x+e,z),dz=terrain(x,z-e)-terrain(x,z+e),l=Math.hypot(dx,2*e,dz),light=.86+.22*noise((x+SIZE)*.09,(z+SIZE)*.09),
  // changed earth is bare and damp: the more it moved, the browner
  bare=Math.min(1,Math.abs(land?.h[k]??0)*STEP/.14),deep=Math.min(1,Math.max(0,-(land?.h[k]??0))*STEP/.6);
  p.setXYZ(k,x,terrain(x,z),z);q.setXYZ(k,dx/l,2*e/l,dz/l);c.setXYZ(k,light*(1-bare*.52-deep*.16),light*(1-bare*.68-deep*.12),light*(1-bare*.78-deep*.08))}
 p.needsUpdate=q.needsUpdate=c.needsUpdate=true;g.computeBoundingSphere();
}
