// The fine ground of the garden's practice bed: 25 cm squares where the city's ground is left out, on the very same heights plus what was
// dug or heaped, so the rim meets the land round it without a line. The ground's own material paints it; where it was changed, the grass
// ends in a ragged edge and bare soil shows.
import {BufferAttribute,BufferGeometry,type DataTexture} from 'three';
import {groundMaterial,type Level,type Materials} from './look';
import {CELL,NX,NZ,PLOT,STEP,type Land} from '../../land/land.mjs';
import {noise,SIZE,terrain} from './plan';
let shape:BufferGeometry|null=null,state:Land|null=null;
/** The city's own materials, for what is planted and lies on this ground. */
export let dress_:Materials|null=null;
export function dugMaterial(level:Level,mask:DataTexture){
 const m=groundMaterial(level,mask),ground=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.onBeforeCompile=(s,r)=>{ground.call(m,s,r);s.vertexShader='attribute float bare;varying float vBare;\n'+s.vertexShader.replace('vAt=','vBare=bare;vAt=');
  s.fragmentShader='varying float vBare;\n'+s.fragmentShader.replace('#include <alphamap_fragment>',`float grain_ = texture2D( map, vAt.xz * 1.9 ).g, clod_ = texture2D( map, vAt.xz * .61 + .17 ).g;
   vec3 soil_ = vec3( .19, .105, .05 ) * ( .45 + 2.6 * grain_ ) * ( .7 + 1.4 * clod_ ) * vColor;
   diffuseColor.rgb = mix( diffuseColor.rgb, soil_, smoothstep( .47, .53, vBare + ( grain_ - .2 ) * 1.1 ) );\n#include <alphamap_fragment>`)};
 m.customProgramCacheKey=()=>key+'-dug';return m;
}
export function dugShape(mats:Materials){
 dress_=mats;
 const g=shape=new BufferGeometry(),ix:number[]=[],n=NX*NZ;for(let j=0;j<NZ-1;j++)for(let i=0;i<NX-1;i++){const k=j*NX+i;ix.push(k,k+NX,k+1,k+1,k+NX,k+NX+1)}
 for(const[name,size]of[['position',3],['normal',3],['uv',2],['color',3],['bare',1]]as const)g.setAttribute(name,new BufferAttribute(new Float32Array(n*size),size));g.setIndex(ix);redraw(state);return g;
}
/** After every change. terrain() already holds the change, so this only reads it. */
export function redraw(land:Land|null){
 state=land;const g=shape;if(!g)return;const p=g.attributes.position,q=g.attributes.normal,c=g.attributes.color,b=g.attributes.bare,e=CELL;
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=j*NX+i,x=PLOT.x+i*CELL,z=PLOT.z+j*CELL,dx=terrain(x-e,z)-terrain(x+e,z),dz=terrain(x,z-e)-terrain(x,z+e),l=Math.hypot(dx,2*e,dz),
  h=(land?.h[k]??0)*STEP,light=(.86+.22*noise((x+SIZE)*.09,(z+SIZE)*.09))*(1-Math.min(.55,Math.max(0,-h)*1.25)+Math.max(0,h)*.35);
  p.setXYZ(k,x,terrain(x,z),z);q.setXYZ(k,dx/l,2*e/l,dz/l);c.setXYZ(k,light,light,light);b.setX(k,Math.min(1,Math.abs(h)/.07))}
 p.needsUpdate=q.needsUpdate=c.needsUpdate=b.needsUpdate=true;g.computeBoundingSphere();
}
