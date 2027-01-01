// ported from playground-app src/character; Playground is the owner; keep in step.
// Source: src/character/dye.ts + masks/dye.json at a269c1f. Adapted for Worlds: the four mask pictures are not
// committed here (binary guard); the build fetches them from Playground's pinned commit (scripts/assets/build-all.mjs) and
// serves them itself, so a visitor does not depend on GitHub. Their SHA-256 is checked, like the stock bodies. Colours come from the Playground card. Same three 0.176 shader chunks as Playground.
import {Color,DataTexture,Mesh,NoColorSpace,TextureLoader,Vector3,type Material,type Object3D,type Texture} from 'three';
import meta from './data/dye.json';
import type {CardColors} from '../plugs/character-entry';
import {rim} from './rim';

const HERE='/assets/avatars/masks/',MASKS='https://raw.githubusercontent.com/SacredRebel/playground-app/a269c1f2eba7dddee81b5bb27b1f59382cf965eb/src/character/masks/';
const maskSha:Record<string,string>={
 'aarav-head':'57d7d9c50032e9f85f16a1537fd1b599fa912788d08f4acbc4fb940565399ca5',
 'aarav-body':'01bc8675656ae9c4c7542c770d8f3389b10d2d4b5ff8c7f017ffb206c12cd221',
 'ananya-head':'9395b67f8d171814315c00564a46a32f8c75d524407ea9d0ea6080574db4760b',
 'ananya-body':'a8c3827bb6254dceb917b7096ea3fa113dc21499267b9e7a1ae316695bcb5527',
};
// Playground's naturalColors and default eye colour: a colour equal to these leaves that part untouched.
export const naturalColors={skin:'#b97a57',hair:'#33251d',outfit:'#176b5b',eyes:'#493525'};
type Part='head'|'body'|'opacity';
type Uniforms={pgMask:{value:Texture};pgR:{value:Color};pgG:{value:Color};pgB:{value:Color};pgOn:{value:Vector3};pgMean:{value:Vector3}};
export type Dye={apply:(colors:CardColors|null)=>void};

export function dyeChannels(part:Part,c:CardColors|null):[string|null,string|null,string|null]{
 if(!c)return [null,null,null];
 const pick=(value:string|null,natural:string)=>!value||value.toLowerCase()===natural?null:value;
 const skin=pick(c.skin,naturalColors.skin),hair=pick(c.hair,naturalColors.hair);
 if(part==='opacity')return [null,hair,null];
 if(part==='head')return [skin,hair,pick(c.eyes,naturalColors.eyes)];
 return [skin,null,pick(c.outfit,naturalColors.outfit)];
}

async function loadMask(name:string):Promise<Texture>{
 const from=async(folder:string)=>{
  const r=await fetch(folder+name+'.png',{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
  if(!r.ok)throw Error('Dye mask unavailable');
  const bytes=await r.arrayBuffer();
  const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(b=>b.toString(16).padStart(2,'0')).join('');
  if(sha!==maskSha[name])throw Error('Dye mask SHA256 mismatch');
  return bytes;
 };
 const bytes=await from(HERE).catch(()=>from(MASKS));
 const url=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));
 try{return await new TextureLoader().loadAsync(url)}finally{URL.revokeObjectURL(url)}
}

function patch(material:Material,uniforms:Uniforms){
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>','#include <common>\nuniform sampler2D pgMask;uniform vec3 pgR,pgG,pgB,pgOn,pgMean;')
   .replace('#include <map_fragment>',`#include <map_fragment>
#ifdef USE_MAP
{ vec3 m=texture2D(pgMask,vMapUv).rgb*pgOn; float l=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
  diffuseColor.rgb=mix(diffuseColor.rgb,pgR*pow(clamp(l/pgMean.r,0.,2.2),.65),m.r);
  diffuseColor.rgb=mix(diffuseColor.rgb,pgG*clamp(l/pgMean.g,0.,2.2),m.g);
  diffuseColor.rgb=mix(diffuseColor.rgb,pgB*clamp(l/pgMean.b,0.,2.2),m.b); }
#endif`);
 };
 material.customProgramCacheKey=()=>'pg-dye';
 rim(material,material.transparent||material.alphaTest>0?.4:1);
 material.needsUpdate=true;
}

const made=new WeakMap<Object3D,Promise<Dye>>();
/** Once per loaded stock scene; clones share its materials, so every body drawn from it follows. */
export function dyeFor(scene:Object3D):Promise<Dye>{
 let p=made.get(scene);
 if(!p){p=createDye(scene);made.set(scene,p)}
 return p;
}
async function createDye(scene:Object3D):Promise<Dye>{
 const targets:{part:Part;uniforms:Uniforms}[]=[],materials=new Set<Material>();
 scene.traverse(o=>{if(o instanceof Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m)});
 for(const material of materials){
  const info=(meta as Record<string,{mask:string;mean:number[]}>)[material.name];
  if(!info)continue;
  let mask:Texture;
  if(info.mask==='hair'){mask=new DataTexture(new Uint8Array([0,255,0,255]),1,1);mask.needsUpdate=true}
  else mask=await loadMask(info.mask);
  mask.flipY=false;mask.colorSpace=NoColorSpace;
  const uniforms:Uniforms={pgMask:{value:mask},pgR:{value:new Color()},pgG:{value:new Color()},pgB:{value:new Color()},pgOn:{value:new Vector3()},pgMean:{value:new Vector3(...info.mean.map(v=>v||1))}};
  patch(material,uniforms);
  targets.push({part:material.name.split('_')[1] as Part,uniforms});
 }
 return {apply(colors){for(const {part,uniforms} of targets){const c=dyeChannels(part,colors);[uniforms.pgR,uniforms.pgG,uniforms.pgB].forEach((u,i)=>{if(c[i])u.value.set(c[i]!)});uniforms.pgOn.value.set(c[0]?1:0,c[1]?1:0,c[2]?1:0)}}};
}
