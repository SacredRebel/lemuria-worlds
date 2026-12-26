// Thin things between the camera and the player (posts, beams, poles, trunks) turn see-through instead of pulling the
// camera in; the boom (../view.ts) no longer stops for them. Mark's posts are merged into whole buildings, so this works
// in the shader: a fragment inside a narrow tube from the camera to the player's head is dithered away (3 of 4 pixels),
// which needs no sorting and no transparency. Walls and buildings still stop the boom, so they are never in the tube.
// Materials are patched once, a few at a time, as the player comes near; people (skinned) are never touched.
import {useEffect,useMemo} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Material,Mesh,ShaderMaterial,Vector3,type Object3D,type WebGLProgramParametersWithUniforms} from 'three';

type At={x:number;y:number;z:number};
declare global{interface Window{__kitFade?:{patched:number;on:boolean;off:boolean}}}
const NEAR=45,PER_SWEEP=12;
const U={uSrHead:{value:new Vector3()},uSrCam:{value:new Vector3()},uSrOn:{value:0}};
const VERT_HEAD='varying vec3 vSrW;\n';
const VERT_BODY=`#include <project_vertex>
vec4 srW=vec4(transformed,1.);
#ifdef USE_INSTANCING
srW=instanceMatrix*srW;
#endif
vSrW=(modelMatrix*srW).xyz;`;
const FRAG_HEAD='uniform vec3 uSrHead;uniform vec3 uSrCam;uniform float uSrOn;varying vec3 vSrW;\n';
// Leaves and their branches, which a camera can stand in the middle of: whatever is within two metres of the lens melts
// away, and a wide cone stays open as far as the player. A fine grain carries the edge, so nothing blinks out.
const LEAVES=`
if(uSrOn>.5){vec3 d=uSrHead-uSrCam,q=vSrW-uSrCam;float L=length(d),t=dot(q,d/L),near=smoothstep(1.7,2.7,length(q)),w=mix(1.5,1.1,clamp(t/L,0.,1.))+.2*max(0.,L-4.5),cone=t>0.&&t<L+.3?smoothstep(w*.7,w,length(q-d/L*t)):1.;
 if(min(near,cone)<=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))discard;}`;
// the tube widens from 0.25 m at the camera to 0.6 m near the head and stops 0.35 m short of it
const FRAG_BODY=(leaves:boolean)=>`void main(){${leaves?LEAVES:''}
if(uSrOn>.5){vec3 d=uSrHead-uSrCam;float L=length(d),t=dot(vSrW-uSrCam,d/L);
 if(t>.05&&t<L-.35&&length(vSrW-uSrCam-d/L*t)<mix(.25,.6,t/L)&&(mod(floor(gl_FragCoord.x),2.)+mod(floor(gl_FragCoord.y),2.))>.5)discard;}`;

/** Adds the cut-out to a built-in material, once, keeping any patch it already had. */
function patch(m:Material){
 if(m.userData.srFade||m instanceof ShaderMaterial)return false;m.userData.srFade=true;
 const leaves=m.alphaTest>0;const before=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey.bind(m);
 m.onBeforeCompile=(s:WebGLProgramParametersWithUniforms,r)=>{before(s,r);Object.assign(s.uniforms,U);
  s.vertexShader=VERT_HEAD+s.vertexShader.replace('#include <project_vertex>',VERT_BODY);
  s.fragmentShader=FRAG_HEAD+s.fragmentShader.replace('void main() {',FRAG_BODY(leaves))};
 m.customProgramCacheKey=()=>key()+(leaves?'|srLeaves':'|srFade');m.needsUpdate=true;return true;
}

export default function Fade({head,on}:{head:()=>At|null;on:()=>boolean}){
 const camera=useThree(s=>s.camera),scene=useThree(s=>s.scene);
 const st=useMemo(()=>({t:1,patched:0}),[]),probe=useMemo(()=>({patched:0,on:false,off:false}),[]);// off: lets a probe compare with and without
 useEffect(()=>{window.__kitFade=probe;return()=>{U.uSrOn.value=0;if(window.__kitFade===probe)delete window.__kitFade}},[probe]);
 useFrame((_,dt)=>{
  const h=head(),live=Boolean(h&&on()&&!probe.off);U.uSrOn.value=live?1:0;probe.on=live;if(!live)return;
  U.uSrHead.value.set(h!.x,h!.y,h!.z);U.uSrCam.value.copy(camera.position);
  st.t+=dt;if(st.t<1)return;st.t=0;let n=0;
  // shortcut: a sweep a second, a dozen new materials at most, so shader compiles never come in one lump
  scene.traverse((o:Object3D)=>{const m=o as Mesh;if(n>=PER_SWEEP||!m.isMesh||(m as {isSkinnedMesh?:boolean}).isSkinnedMesh)return;
   const mats=Array.isArray(m.material)?m.material:[m.material];if(mats.every(x=>x.userData.srFade))return;
   if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere();const c=m.geometry.boundingSphere!.center.clone().applyMatrix4(m.matrixWorld);
   if(!(m as {isInstancedMesh?:boolean}).isInstancedMesh&&Math.hypot(c.x-h!.x,c.z-h!.z)>NEAR+m.geometry.boundingSphere!.radius)return;
   for(const x of mats)if(patch(x))n++});
  st.patched+=n;probe.patched=st.patched;
 });
 return null;
}
