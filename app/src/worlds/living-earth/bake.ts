// Light baked into the village's buildings for Low quality, which has no shadows: walls darken toward the ground, the
// undersides of eaves and floors are shaded, and a soft contact shadow sits under each building. Done once per model as
// it loads (vertex colours), so it costs nothing per frame. Far-off houses on Low also get a cheaper material.
import {BufferAttribute,CanvasTexture,Material,Mesh,MeshLambertMaterial,MeshStandardMaterial,Vector3,type BufferGeometry,type Object3D} from 'three';

/** Brightness at a point of a wall, floor or soffit: `y` metres above the building's ground, `ny` its normal's height. Pure. */
export function shade(y:number,ny:number){
 const t=Math.max(0,Math.min(1,y/2.8)),ground=.5+.5*t*t*(3-2*t);
 if(ny<-.4)return .7*ground;// eaves, ceilings, balcony undersides
 return ny>.5?Math.max(ground,.92):ground;// tops (roofs, floors) are open to the sky
}

const baked=new WeakSet<BufferGeometry>(),lit=new WeakMap<Material,Material>(),cheap=new WeakMap<Material,Material>();
const p=new Vector3(),n=new Vector3();
function bakeGeometry(g:BufferGeometry,m:Mesh){
 if(baked.has(g)||g.getAttribute('color')||!g.getAttribute('normal'))return;baked.add(g);
 const pos=g.getAttribute('position'),nor=g.getAttribute('normal'),c=new Float32Array(pos.count*3);
 // shortcut: a geometry used twice in one model is shaded where it first stands; models here don't reuse parts across floors
 for(let i=0;i<pos.count;i++){p.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld);n.fromBufferAttribute(nor,i).transformDirection(m.matrixWorld);const k=shade(p.y,n.y);c[i*3]=c[i*3+1]=c[i*3+2]=k}
 g.setAttribute('color',new BufferAttribute(c,3));
}
/** Bakes the light into a building model (its own clone, at the model's origin) and gives it materials that show it. */
export function bakeLight(model:Object3D,cheaper:boolean){
 model.updateMatrixWorld(true);
 model.traverse(o=>{const m=o as Mesh;if(!m.isMesh||Array.isArray(m.material))return;bakeGeometry(m.geometry,m);
  const src=m.material,swap=cheaper?cheap:lit;let to=swap.get(src);
  if(!to){if(cheaper&&src instanceof MeshStandardMaterial){const l=new MeshLambertMaterial({color:src.color,map:src.map,emissive:src.emissive,emissiveMap:src.emissiveMap,emissiveIntensity:src.emissiveIntensity,transparent:src.transparent,opacity:src.opacity,side:src.side,alphaTest:src.alphaTest,name:src.name});to=l}else to=src.clone();
   to.vertexColors=Boolean(m.geometry.getAttribute('color'));swap.set(src,to)}
  m.material=to});
}

let blob:CanvasTexture|null=null;
/** A soft-edged rectangle, dark in the middle: the contact shadow under a building. */
export function contactTexture(){
 if(blob)return blob;const s=64,c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d')!;
 for(let i=0;i<8;i++){const e=i*1.5;x.fillStyle='rgba(0,0,0,.1)';x.beginPath();x.roundRect(e,e,s-2*e,s-2*e,12-i);x.fill()}
 return blob=new CanvasTexture(c);
}
