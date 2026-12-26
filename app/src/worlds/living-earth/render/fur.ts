// A coat of hair on an animal, on three's own standard material. Hair does not shine like a painted hull: the sun makes one pale
// streak across the strands and a second, coloured one a little further on; light goes on past the shadow's edge; and against the
// light the outline glows. On Ultra, close by, the strands also stand up: thin skins one above another with the gaps cut out,
// so the outline itself is hair. Coats are Microsoft Rocketbox bodies (MIT), y up and facing +z at rest, in metres.
import {BufferAttribute,BufferGeometry,Mesh,MeshStandardMaterial,ShaderChunk,SkinnedMesh,type Object3D} from 'three';
import {fine} from './cascades';
import {f0Of} from './response';

/** Metres a hair stands, on the body; shorter on the legs, and none on the head, with its horns, eyes and muzzle. */
export const COAT={cow:.011,horse:.006,donkey:.013,goat:.026,dog:.024} as const;
export type Coat=keyof typeof COAT;
/** Skins in one coat, and how far off they are still drawn, in metres; within that, only while a pixel is finer than two hairs. */
export const SHELLS=8,CLOSE=7;

const VERT='varying vec3 vCoat,vComb;varying float vShell,vLong;\n';
// Combed from nose to tail and down; on the legs, down.
const COMB=/* glsl */`#include <skinnormal_vertex>
{vec3 c=mix(vec3(0.,-1.,-.15),vec3(0.,-.4,-1.),smoothstep(.36,.55,position.y/uCoat.y));c=normalize(c-normal*dot(c,normal)+vec3(0.,-1e-4,0.));
#ifdef USE_SKINNING
c=(skinMatrix*vec4(c,0.)).xyz;
#endif
vComb=normalMatrix*c;}`;
const PARS=/* glsl */`varying vec3 vCoat,vComb;varying float vShell,vLong;uniform vec2 uCoat;float strand=.5,seen=1.;
float fh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float fn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z);}
// Noise pulled out along the comb: strands a few millimetres wide, in locks of a few centimetres.
vec3 along(vec3 p){float leg=1.-step(.45,p.y/uCoat.y);vec3 c=normalize(leg>.5?vec3(0.,-1.,-.15):vec3(0.,-.4,-1.));return p+64.-c*dot(p,c)*.9;}
`;
const LIGHT='reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );',DIFFUSE='reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );';
// Marschner 2003 in Scheuermann's shape (2004): one streak from the outside of the strand, one that has been through it.
const SUN=/* glsl */`{ vec3 l=directLight.direction,v=geometryViewDir,n=geometryNormal,t=vComb-n*dot(vComb,n);t/=max(length(t),.05);vec3 h=normalize(l+v);float raw=dot(n,l);
 vec3 a=normalize(t+n*(.06+.25*(strand-.5))),b=normalize(t-n*(.12+.25*(strand-.5)));float da=dot(a,h),db=dot(b,h),s=pow(max(0.,1.-da*da),22.),s2=pow(max(0.,1.-db*db),7.),sky=saturate(raw*4.);
 float nv=saturate(dot(n,v)),edge=pow(1.-nv,3.);
 // Outer streak: hair mirrors ${f0Of(1.55).toFixed(4)} when faced. Inner: tinted twice by the strand.
 reflectedLight.directSpecular+=directLight.color*dotNL*sky*(s*${f0Of(1.55).toFixed(4)}*.7+s2*material.diffuseColor*.12);
 // Light carried past the edge of shade, no more in all than a plain surface sends back, and the glow of hair against the light.
 float w=.22,soft=saturate((raw+w)/((1.+w)*(1.+w)));reflectedLight.directDiffuse+=directLight.color*soft*(1.+edge*saturate(-dot(l,v))*1.6)*BRDF_Lambert(material.diffuseColor);}`;
let chunk='';
const lit=()=>{if(!chunk){const s=ShaderChunk.lights_physical_pars_fragment;if(!s.includes(LIGHT)||!s.includes(DIFFUSE))throw Error('three.js changed its light shader');chunk=s.replace(LIGHT,'').replace(DIFFUSE,SUN)}return chunk};

function coated(src:MeshStandardMaterial,uCoat:{value:[number,number]},shell:boolean):MeshStandardMaterial{
 const m=src.clone();m.roughness=.9;m.metalness=0;
 m.onBeforeCompile=s=>{s.uniforms.uCoat=uCoat;
  s.vertexShader=VERT+'uniform vec2 uCoat;\n'+(shell?'attribute float shell;\n':'')+s.vertexShader.replace('#include <skinnormal_vertex>',COMB).replace('#include <begin_vertex>',`#include <begin_vertex>
 vCoat=position;float up=position.y/uCoat.y,face=smoothstep(.30,.42,position.z/uCoat.y);vLong=mix(.35,1.,smoothstep(.2,.5,up))*(1.-face)*smoothstep(.03,.09,up);vShell=0.;
 ${shell?`vShell=shell;{vec3 c=normalize(mix(vec3(0.,-1.,-.15),vec3(0.,-.4,-1.),smoothstep(.36,.55,up)));c-=normal*dot(c,normal);transformed+=(normal*shell*(1.-shell*.35)+c*shell*shell*.8)*uCoat.x*vLong;}`:''}`)
   // Too far off to see a hair: the skins fold away to nothing and cost no pixels.
   .replace('#include <project_vertex>','#include <project_vertex>\n'+(shell?`if(-mvPosition.z>${CLOSE.toFixed(1)})gl_Position=vec4(2.,2.,2.,1.);`:''));
  s.fragmentShader=PARS+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {vec3 q=along(vCoat);float px=max(length(dFdx(vCoat)),length(dFdy(vCoat)));${shell?'if(px>.0024||vLong<.05)discard;':''}seen=1.-smoothstep(.0012,.004,px);float fineHair=fn(q*330.),lock=fn(q*75.);strand=mix(.5,fineHair*.6+lock*.4,seen);
 ${shell?`if(fn((vCoat+64.)*420.)*.7+lock*.3<.22+vShell*.55+smoothstep(.0011,.0024,px))discard;`:''}
 // Between strands it is dark; tips are paler than roots.
 diffuseColor.rgb*=(.72+.56*strand)*${shell?'mix(.72,1.12,vShell)':'mix(1.,.94,seen)'};}`)
   .replace('#include <lights_physical_pars_fragment>',lit())
   .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>\nmaterial.specularColor=vec3(${f0Of(1.55).toFixed(4)});`)};
 // Light reaches past the edge of shade by this much (cascades.ts).
 m.defines={...m.defines,SUN_PAST:'-.22'};m.customProgramCacheKey=()=>'earth-coat'+(shell?'-shell':'');return m;
}
/** The same skin SHELLS times over, each copy with its height in `shell`. */
export function shells(g:BufferGeometry,n=SHELLS):BufferGeometry{
 const to=new BufferGeometry(),count=g.getAttribute('position').count;
 for(const k of['position','normal','uv','skinIndex','skinWeight']){const a=g.getAttribute(k);if(!a)continue;const from=(a as BufferAttribute).array,A=from.constructor as new(n:number)=>Float32Array,all=new A(count*a.itemSize*n);for(let i=0;i<n;i++)all.set(from as Float32Array,i*from.length);to.setAttribute(k,new BufferAttribute(all,a.itemSize,a.normalized))}
 const h=new Float32Array(count*n);for(let i=0;i<n;i++)h.fill((i+1)/n,i*count,(i+1)*count);to.setAttribute('shell',new BufferAttribute(h,1));
 const ix=g.getIndex()!,all=new Uint32Array(ix.count*n);for(let i=0;i<n;i++)for(let k=0;k<ix.count;k++)all[i*ix.count+k]=ix.getX(k)+i*count;to.setIndex(new BufferAttribute(all,1));return to;
}
/** Puts a coat on every part of `body` named Coat. Returns what to free. `stand`: hairs that stand up close by; by default, on Ultra. */
export function wearCoat(body:Object3D,kind:Coat,stand=fine()):()=>void{
 const free:(()=>void)[]=[],parts:SkinnedMesh[]=[];
 body.traverse(o=>{if(o instanceof SkinnedMesh&&(o.material as MeshStandardMaterial).name==='Coat')parts.push(o)});
 for(const o of parts){o.geometry.computeBoundingBox();const src=o.material as MeshStandardMaterial,uCoat={value:[COAT[kind],o.geometry.boundingBox!.max.y] as [number,number]},m=coated(src,uCoat,false);o.material=m;free.push(()=>{o.material=src;m.dispose()});
  if(!stand)continue;
  const g=shells(o.geometry),top=coated(src,uCoat,true),s=new SkinnedMesh(g,top);s.name='coat';s.bind(o.skeleton,o.bindMatrix);s.position.copy(o.position);s.quaternion.copy(o.quaternion);s.scale.copy(o.scale);s.frustumCulled=o.frustumCulled;s.boundingSphere=o.boundingSphere;s.receiveShadow=o.receiveShadow;(o as Mesh).parent!.add(s);free.push(()=>{s.removeFromParent();g.dispose();top.dispose()})}
 return()=>free.forEach(f=>f());
}
