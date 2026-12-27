// A tide door: a standing ring of coral and pearl with a skin of moving water. The same one stands in Lemuria's village
// and in Skysea, so a traveller knows it again on the other side. It uses no shared lighting, so any scene can hold it.
import * as THREE from 'three';
import {col,join,loft,solid} from './shape';
export type TideDoor=ReturnType<typeof buildTideDoor>;
/** Slow and quick swells along the ring that never repeat evenly, about -1 to 1: grown, not turned on a lathe. */
const swell=(t:number)=>(Math.sin(t*37)+Math.sin(t*61+1.7)+Math.sin(t*113+.6)*.8)/2.8;
/** `answered` doors keep a gold rim. The ring stands along x and faces z; the ground is y 0. */
export function buildTideDoor({answered=false,open=true}:{answered?:boolean;open?:boolean}={}){
 const root=new THREE.Group(),TAU=Math.PI*2,R=1.75,cy=1.72,pts:[number,number,number][]=Array.from({length:49},(_,i)=>{const a=.32+(TAU-.64)*i/48+Math.PI,r=R+.02*swell(i/48+.3);return[Math.sin(a)*r,cy+Math.cos(a)*r*1.06,0]});
 const rim=col(answered?'#c99a55':'#b05a50'),deep=col(answered?'#6b4326':'#4f2630'),pearl=col('#e3d0bb');
 const parts:THREE.BufferGeometry[]=[loft(pts,pts.map((_,i)=>.2+.09*Math.abs(24-i)/24+.03*swell(i/48)),{sides:10,steps:96,up:[0,0,1],paint:(t,a)=>{const s=swell(t+.02*Math.sin(a*2))+.16*Math.sin(a*3+t*260),band=THREE.MathUtils.smoothstep(s,.08,.8);return rim.clone().lerp(pearl,.08+.78*band).lerp(deep,.45*(.5-.5*Math.sin(a))+.4*THREE.MathUtils.smoothstep(-s,.05,.8))}})];
 for(const s of[1,-1])parts.push(solid(new THREE.CylinderGeometry(.42,.62,.5,12),'#cdb79f',{p:[s*.58,.12,0]}));
 for(let i=0;i<9;i++){const a=Math.PI*(.32+i/8*1.36)+Math.PI,s=i%2?.075:.11;parts.push(solid(new THREE.SphereGeometry(s,10,8),'#fff6e6',{p:[Math.sin(a)*(R+.24),cy+Math.cos(a)*(R+.24)*1.06,0]}))}
 const stone=new THREE.Mesh(join(parts),new THREE.MeshLambertMaterial({vertexColors:true,emissive:new THREE.Color('#40202a'),emissiveIntensity:.35}));stone.castShadow=true;stone.receiveShadow=true;root.add(stone);
 let lastTime:number|undefined;
 const uniforms={uTime:{value:0},uNear:{value:0},uOpen:{value:open?1:.25},uTint:{value:new THREE.Color(answered?'#ffd79a':'#7fe3e6')}};
 // Looking into water: dark and far in the middle, where a pale light stands deep inside; lit from above; two layers of light nets that
 // slide against each other as the eye moves; a thin bright edge where it meets the ring.
 const skin=new THREE.Mesh(new THREE.CircleGeometry(R*.98,48),new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'varying vec2 vP,vS;void main(){vP=uv*2.-1.;vec4 e=modelViewMatrix*vec4(position,1.);vec3 v=normalize(-e.xyz)*normalMatrix;vS=v.xy/max(.35,abs(v.z));gl_Position=projectionMatrix*e;}',
  fragmentShader:`uniform float uTime,uNear,uOpen;uniform vec3 uTint;varying vec2 vP,vS;
float net(vec2 p,float t){p+=.35*vec2(sin(p.y*1.7+t),sin(p.x*1.9-t*.8));p+=.22*vec2(sin(p.y*3.1-t*1.3),sin(p.x*2.7+t));return pow(1.-abs(sin(p.x*1.6+sin(p.y*1.3))*sin(p.y*1.5+.6)),6.);}
void main(){float r=length(vP);vec2 far=vP-vS*.35;float glow=exp(-3.2*dot(far,far)),up=.5+.5*vP.y;
float a=net(vP*3.2,uTime*.55),b=net(far*5.4+3.,uTime*.4);
vec3 c=mix(vec3(.01,.06,.1),uTint*.32,.06+.6*up*(.35+.65*r));c+=uTint*glow*(.16+.35*uNear);c+=uTint*(b*.07+a*.2*(.3+.7*r))*(.35+.65*up);
float edge=1.-smoothstep(.95,1.,r);
// Water/air IOR 1.333 gives F0=.0204. Approximate a reflected sky tint without a new framebuffer.
float cosI=inversesqrt(1.+dot(vS,vS)),f=.0204+.9796*pow(1.-cosI,5.);
c=mix(c,uTint*.62,f*.24);c+=vec3(1.,.95,.85)*smoothstep(.86,1.,r)*(.18+.3*up);
gl_FragColor=vec4(c,edge*(.74+.18*uNear)*uOpen+edge*.12);
#include <colorspace_fragment>
}`}));skin.position.y=cy;skin.scale.y=1.06;root.add(skin);
 return{root,/** `near` from 0 to 1: the skin wakes as someone comes close. */tick(time:number,near:number){if(!Number.isFinite(time)||!Number.isFinite(near))return;const dt=lastTime===undefined?1/60:Math.max(0,Math.min(.1,time-lastTime));lastTime=time;uniforms.uTime.value=time;uniforms.uNear.value+=(THREE.MathUtils.clamp(near,0,1)-uniforms.uNear.value)*(-Math.expm1(Math.log(.92)*60*dt))},dispose(){stone.geometry.dispose();(stone.material as THREE.Material).dispose();skin.geometry.dispose();skin.material.dispose()}};
}
