// The table as one USDZ file for Apple's own AR viewer, made on the device. iPhone and iPad browsers have no WebXR, so this
// is how the masterplan gets onto a real table there. The ground keeps its colours as a small picture; buildings are pale
// blocks, as in an architect's model.
import {BoxGeometry,CanvasTexture,Group,Mesh,MeshStandardMaterial,SRGBColorSpace,type BufferGeometry} from 'three';
import {usdzRootEntry} from '../sanctuary/quick-look';
import {WHOLE,type Focus,type Item,type Relief} from './masterplan';

const tone=(v:number)=>Math.round(255*Math.min(1,Math.max(0,v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)));
/** The ground's vertex colours as a picture, one pixel for each point. */
export function groundPixels(r:Relief){const out=new Uint8ClampedArray(r.nx*r.nz*4);for(let i=0;i<r.nx*r.nz;i++)out.set([tone(r.colour[i*3]),tone(r.colour[i*3+1]),tone(r.colour[i*3+2]),255],i*4);return out}

export async function tableUsdz(focus:Focus,r:Relief,ground:BufferGeometry,list:readonly Item[],width:number):Promise<Blob>{
 const {USDZExporter}=await import('three/examples/jsm/exporters/USDZExporter.js'),table=new Group(),drop:{dispose:()=>void}[]=[];
 try{
  const c=document.createElement('canvas');c.width=r.nx;c.height=r.nz;const g=c.getContext('2d');if(!g)throw Error('This browser cannot draw the ground picture.');const img=g.createImageData(r.nx,r.nz);img.data.set(groundPixels(r));g.putImageData(img,0,0);
  const map=new CanvasTexture(c);map.colorSpace=SRGBColorSpace;const land=new MeshStandardMaterial({map,roughness:1}),stone=new MeshStandardMaterial({color:'#e2d6bd',roughness:.9}),gold=new MeshStandardMaterial({color:'#e3b85c',roughness:.6});
  const plain=ground.clone();plain.deleteAttribute('color');drop.push(map,land,stone,gold,plain);table.add(new Mesh(plain,land));
  const thin=focus.id===WHOLE?.15:1;
  for(const i of list){const b=new BoxGeometry(i.w*thin,i.h,i.d*thin);drop.push(b);const m=new Mesh(b,i.kind==='district'?gold:stone);m.position.set(i.x-focus.x,i.pad-r.floor+i.h/2,i.z-focus.z);m.rotation.y=i.yaw;table.add(m)}
  table.scale.setScalar(width/focus.w);table.updateMatrixWorld(true);
  // Installed Three.js exports parseAsync; the older @types/three does not declare it.
  const bytes=new Uint8Array(await(new USDZExporter() as unknown as {parseAsync:(s:Group,o:{quickLookCompatible:boolean})=>Promise<Uint8Array>}).parseAsync(table,{quickLookCompatible:true}));
  if(!usdzRootEntry(bytes))throw Error('The model file could not be made.');return new Blob([bytes],{type:'model/vnd.usdz+zip'});
 }finally{drop.forEach(d=>d.dispose())}
}
