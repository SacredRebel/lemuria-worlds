import {useEffect,useMemo,useRef,type MutableRefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import {ShaderMaterial,type Mesh} from 'three';

/**
 * Comfort vignette drawn in clip space, so each eye darkens its own peripheral view with no
 * dependence on head pose (no one-frame lag). strength.current is 0..0.85, driven by artificial
 * motion only (smooth movement or turning), never by physical head movement.
 */
export function ComfortVignette({strength}:{strength:MutableRefObject<number>}){
 const mesh=useRef<Mesh>(null);
 const material=useMemo(()=>new ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
  uniforms:{strength:{value:0}},
  vertexShader:'varying vec2 vUv;void main(){vUv=position.xy;gl_Position=vec4(position.xy,0.0,1.0);}',
  fragmentShader:'uniform float strength;varying vec2 vUv;void main(){float r=length(vUv);float edge=mix(1.25,0.55,strength);float a=smoothstep(edge,edge+0.35,r)*strength;gl_FragColor=vec4(0.0,0.0,0.0,a);}',
 }),[]);
 useEffect(()=>()=>material.dispose(),[material]);
 useFrame(()=>{const s=Number.isFinite(strength.current)?strength.current:0;material.uniforms.strength.value=s;if(mesh.current)mesh.current.visible=s>.001});
 return <mesh ref={mesh} name="comfort-vignette" frustumCulled={false} renderOrder={1000} material={material} visible={false}>
  <planeGeometry args={[2,2]}/>
 </mesh>;
}
