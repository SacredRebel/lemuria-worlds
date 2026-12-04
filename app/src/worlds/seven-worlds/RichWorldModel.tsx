import {useEffect,useMemo} from 'react';
import {useFrame} from '@react-three/fiber';
import {useGLTF} from '@react-three/drei';
import * as THREE from 'three';

export type SurfaceKind='stone'|'wood'|'ground'|'leaf'|'water'|'metal'|'glass';
export function classifySurface(name:string):SurfaceKind|undefined{
 const n=name.toLowerCase();
 if(/water/.test(n))return 'water';
 if(/bronze|brass|gold|metal/.test(n))return 'metal';
 if(/glass/.test(n))return 'glass';
 if(/cedar|wood|timber|bark/.test(n))return 'wood';
 if(/foliage|leaf|sage$/.test(n))return 'leaf';
 if(/grass|meadow|soil|mulch|terrain/.test(n))return 'ground';
 if(/stone|plaster|paving|path|limestone|boulder|ivory|^sand$/.test(n))return 'stone';
 return undefined;
}
const mode:Record<SurfaceKind,number>={stone:1,wood:2,ground:3,leaf:4,water:5,metal:6,glass:7};
const glsl=`
varying vec3 lemuriaWorld;
uniform float lemuriaTime;
uniform float lemuriaKind;
float lhash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float lnoise(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(mix(lhash(i),lhash(i+vec3(1,0,0)),f.x),mix(lhash(i+vec3(0,1,0)),lhash(i+vec3(1,1,0)),f.x),f.y),mix(mix(lhash(i+vec3(0,0,1)),lhash(i+vec3(1,0,1)),f.x),mix(lhash(i+vec3(0,1,1)),lhash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
`;
const detail=`
vec3 lp=lemuriaWorld;
float coarse=lnoise(lp*2.5),fine=lnoise(lp*31.0);
if(lemuriaKind<1.5){
 float grain=lnoise(lp*9.0);float mineral=sin(lp.y*16.0+coarse*6.0)*.5+.5;
 diffuseColor.rgb*=.83+.22*coarse+.09*grain+.045*mineral;
}else if(lemuriaKind<2.5){
 float grain=lnoise(vec3(lp.x*16.0,lp.y*1.4,lp.z*16.0));
 diffuseColor.rgb*=.68+.46*grain+.10*fine;
}else if(lemuriaKind<3.5){
 float patchN=lnoise(lp*.65);diffuseColor.rgb*=.75+.34*patchN+.17*fine;
}else if(lemuriaKind<4.5){
 diffuseColor.rgb*=.77+.30*coarse+.13*fine;
}else if(lemuriaKind<5.5){
 float a=sin(lp.x*6.8+lp.z*3.7+lemuriaTime*.9+coarse*3.0);
 float b=sin(lp.z*9.1-lp.x*2.8-lemuriaTime*.7);
 float glint=pow(max(0.0,a*b),9.0);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.49,.42),.18+.12*a);
 diffuseColor.rgb+=vec3(.20,.32,.30)*glint*.34;
}else if(lemuriaKind<6.5){
 diffuseColor.rgb*=.88+.18*coarse;
}
`;
const relief=`
float lemuriaHeight=0.0;
if(lemuriaKind<1.5)lemuriaHeight=(coarse*.018+fine*.003);
else if(lemuriaKind<2.5)lemuriaHeight=sin(lp.x*42.0+lp.z*31.0+coarse*3.0)*.0018;
else if(lemuriaKind<4.5)lemuriaHeight=coarse*.012+fine*.006;
else if(lemuriaKind<5.5)lemuriaHeight=sin(lp.x*6.8+lp.z*3.7+lemuriaTime*.9)*.012+sin(lp.z*9.1-lp.x*2.8-lemuriaTime*.7)*.007;
vec3 ldx=dFdx(-vViewPosition),ldy=dFdy(-vViewPosition);
vec3 lr1=cross(ldy,normal),lr2=cross(normal,ldx);
float ldet=dot(ldx,lr1);
if(abs(ldet)>1e-8){
 vec3 lgradient=sign(ldet)*(dFdx(lemuriaHeight)*lr1+dFdy(lemuriaHeight)*lr2);
 normal=normalize(abs(ldet)*normal-lgradient);
}
`;
// Existing GLB geometry, UVs, maps and original material factors stay intact.
// A cloned material receives only a world-space micro-detail layer; never mutate the GLTF cache.
export function RichWorldModel({url,enabled}:{url:string;enabled:boolean}){
 const {scene}=useGLTF(url);
 const clock=useMemo(()=>({value:0}),[]);const motion=useMemo(()=>window.matchMedia('(prefers-reduced-motion: reduce)'),[]);
 const prepared=useMemo(()=>{
  const object=scene.clone(true),materials=new Map<THREE.Material,THREE.Material>();
  object.traverse(node=>{
   if(!(node instanceof THREE.Mesh))return;
   const clone=(source:THREE.Material)=>{
    const existing=materials.get(source);if(existing)return existing;
    const next=source.clone();materials.set(source,next);
    const kind=classifySurface(source.name);
    if(enabled&&kind&&next instanceof THREE.MeshStandardMaterial){
     next.onBeforeCompile=shader=>{
      shader.uniforms.lemuriaTime=clock;shader.uniforms.lemuriaKind={value:mode[kind]};
      shader.vertexShader='varying vec3 lemuriaWorld;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n lemuriaWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
      shader.fragmentShader=glsl+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+detail).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+relief);
     };
     next.customProgramCacheKey=()=> 'lemuria-surface-v2-'+kind;
     if(kind==='water'){next.roughness=.25;next.metalness=.08;}
     if(kind==='metal'){next.roughness=.42;}
    }
    return next;
   };
   node.material=Array.isArray(node.material)?node.material.map(clone):clone(node.material);
  });
  return {object,materials};
 },[scene,enabled,clock]);
 useEffect(()=>()=>{prepared.materials.forEach(m=>m.dispose())},[prepared]);
 useFrame((_,delta)=>{if(enabled&&!motion.matches)clock.value=(clock.value+Math.min(delta,.1))%10000});
 return <primitive object={prepared.object} dispose={null}/>;
}
