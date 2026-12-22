// A tide door: a standing ring of coral and pearl with a skin of moving water. The same one stands in Lemuria's village
// and in Skysea, so a traveller knows it again on the other side. It uses no shared lighting, so any scene can hold it.
import * as THREE from 'three';
import {col,join,loft,solid} from './shape';
export type TideDoor=ReturnType<typeof buildTideDoor>;
/** `answered` doors keep a gold rim. The ring stands along x and faces z; the ground is y 0. */
export function buildTideDoor({answered=false,open=true}:{answered?:boolean;open?:boolean}={}){
 const root=new THREE.Group(),TAU=Math.PI*2,R=1.75,cy=1.72,pts:[number,number,number][]=Array.from({length:25},(_,i)=>{const a=.32+(TAU-.64)*i/24+Math.PI;return[Math.sin(a)*R,cy+Math.cos(a)*R*1.06,0]});
 const rim=answered?'#e9b45e':'#c9455d',parts:THREE.BufferGeometry[]=[loft(pts,pts.map((_,i)=>.2+.09*Math.abs(12-i)/12),{sides:10,steps:72,up:[0,0,1],paint:(t,a)=>col(Math.sin(t*88)>.72?'#f7ecdc':rim).lerp(col('#7a2f45'),.35*(.5-.5*Math.sin(a)))})];
 for(const s of[1,-1])parts.push(solid(new THREE.CylinderGeometry(.42,.62,.5,12),'#cdb79f',{p:[s*.58,.12,0]}));
 for(let i=0;i<9;i++){const a=Math.PI*(.32+i/8*1.36)+Math.PI,s=i%2?.075:.11;parts.push(solid(new THREE.SphereGeometry(s,10,8),'#fff6e6',{p:[Math.sin(a)*(R+.24),cy+Math.cos(a)*(R+.24)*1.06,0]}))}
 const stone=new THREE.Mesh(join(parts),new THREE.MeshLambertMaterial({vertexColors:true,emissive:new THREE.Color('#40202a'),emissiveIntensity:.35}));stone.castShadow=true;stone.receiveShadow=true;root.add(stone);
 const uniforms={uTime:{value:0},uNear:{value:0},uOpen:{value:open?1:.25},uTint:{value:new THREE.Color(answered?'#ffd79a':'#7fe3e6')}};
 const skin=new THREE.Mesh(new THREE.CircleGeometry(R*.98,48),new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'varying vec2 vP;void main(){vP=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uTime,uNear,uOpen;uniform vec3 uTint;varying vec2 vP;void main(){float r=length(vP),a=atan(vP.y,vP.x);float w=sin(r*13.-uTime*1.5+sin(a*3.+uTime*.6)*1.3)*.5+.5,l=pow(1.-abs(sin(vP.x*6.+sin(vP.y*5.+uTime)*1.2+uTime*.4)),5.);
vec3 c=mix(vec3(.03,.2,.27),uTint,.18+.42*w*r+.5*l*(.4+.6*uNear));float edge=smoothstep(1.,.93,r);gl_FragColor=vec4(c+vec3(1.,.95,.85)*smoothstep(.8,1.,r)*.35,edge*(.5+.32*uNear)*uOpen+edge*.12);
#include <colorspace_fragment>
}`}));skin.position.y=cy;skin.scale.y=1.06;root.add(skin);
 return{root,/** `near` from 0 to 1: the skin wakes as someone comes close. */tick(time:number,near:number){uniforms.uTime.value=time;uniforms.uNear.value+=(near-uniforms.uNear.value)*.08},dispose(){stone.geometry.dispose();(stone.material as THREE.Material).dispose();skin.geometry.dispose();skin.material.dispose()}};
}
