// Skin, cloth and their relief at the size Microsoft drew them (2048 pixels), for bodies close by on High and Ultra.
// Compressed for the graphics card, so all four together take less of its memory than one plain picture of that size.
import {NoColorSpace,SRGBColorSpace,type MeshStandardMaterial,type Texture,type WebGLRenderer} from 'three';
import {personOf} from './people';
import {KTX2Loader} from 'three/examples/jsm/loaders/KTX2Loader.js';
const NAMES=['body','body_normal','head','head_normal'] as const;
export type FullPictures=Record<typeof NAMES[number],Texture>;
let screen:WebGLRenderer|null=null,loader:KTX2Loader|null=null;const kept=new Map<string,Promise<FullPictures|null>>();
/** Says which screen may show them; null goes back to the small pictures for bodies that come from now on. */
export function allowFullPictures(gl:WebGLRenderer|null){if(gl===screen)return;screen=gl;loader?.dispose();loader=null;for(const p of kept.values())void p.then(v=>v&&Object.values(v).forEach(t=>t.dispose()));kept.clear()}
export const fullPicturesAllowed=()=>screen!==null;
export function fullPictures(id:string):Promise<FullPictures|null>{
 const gl=screen;if(!gl||!personOf(id))return Promise.resolve(null);let p=kept.get(id);
 if(!p){const l=loader??=new KTX2Loader().setTranscoderPath('/surfaces/basis/').detectSupport(gl);
  p=Promise.all(NAMES.map(async n=>{const t=await l.loadAsync(`/assets/people/${id}-${n}.ktx2`);t.colorSpace=n.endsWith('normal')?NoColorSpace:SRGBColorSpace;t.anisotropy=Math.min(8,gl.capabilities.getMaxAnisotropy());return[n,t] as const})).then(a=>Object.fromEntries(a) as unknown as FullPictures).catch(()=>null);kept.set(id,p)}
 return p;
}
/** Hangs them on a detailed body's materials, by the part each material says it is. */
export function wearFull(materials:readonly MeshStandardMaterial[],f:FullPictures){
 for(const m of materials){const part=m.userData.part as string|undefined;if(part==='body'){m.map=f.body;m.normalMap=f.body_normal}else if(part==='head'){m.map=f.head;m.normalMap=f.head_normal}else if(part==='eyes')m.map=f.head;else continue;m.needsUpdate=true}
}
