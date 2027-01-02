// The traveller, and everyone else: a robe, a hood with a light in it, and wings that open when the ground is gone.
// Nobody has a face. The keepers of the gates are the same people, a little taller, without wings.
import * as THREE from 'three';
import {dressed} from './materials';
import type {MateAct} from './company';
import {turnTo} from './plan';
export type Pose={x:number;y:number;z:number;yaw:number;speed:number;act:MateAct;bank?:number;vy?:number;/** Holding something. */carry?:boolean};
export type Look={robe?:string;cape?:string;wings?:boolean;size?:number;ghost?:boolean};
export type Figure={o:THREE.Group;pose:(p:Pose,dt:number)=>void;hand:THREE.Object3D;step:number;/** Its parts by name, and the group that leans with them. */P:Record<string,THREE.Object3D>;lean:THREE.Group;dispose:()=>void};
const ROBES=['#f3ecff','#ffe3cf','#d9efff','#e0f6e4','#ffd9e4','#f6efc4','#dcdcff','#ffe9f7'];
export const robeOf=(id:string)=>ROBES[[...id].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)>>>0&7];
export function figure(parts:Map<string,THREE.Object3D>,look:Look={}):Figure{
 const o=new THREE.Group(),lean=new THREE.Group(),P:Record<string,THREE.Object3D>={};o.add(lean);lean.position.y=.98;
 for(const[n,src]of parts){if(n.startsWith('wing')&&look.wings===false)continue;const c=src.clone(true);c.position.y-=.98;c.traverse(q=>{const m=q as THREE.Mesh;if(!m.isMesh)return;const k=(m.material as THREE.Material).name;if(look.ghost){m.material=ghost();m.castShadow=false}else if(k==='robe'&&look.robe)m.material=dressed('robe',look.robe);else if((k==='cape'||k==='hood')&&look.cape)m.material=dressed(k,look.cape);m.frustumCulled=false});lean.add(c);P[n]=c}
 o.scale.setScalar(look.size??1);const hand=new THREE.Group();hand.position.set(0,.18,.62);lean.add(hand);
 let ph=0,open=0,t=Math.random()*9,lastYaw=0;const base:Record<string,THREE.Vector3>={};for(const k in P)base[k]=P[k].position.clone();
 const f:Figure={o,hand,step:0,P,lean,dispose(){o.removeFromParent()},pose(p,dt){
  t+=dt;o.position.set(p.x,p.y,p.z);o.rotation.y=p.yaw;const flying=p.act==='glide'||p.act==='fly',air=p.act==='air',s=Math.min(1,p.speed/8.4);if(!flying&&!air)ph+=dt*(3.2+p.speed*1.02);f.step=ph/Math.PI;void lastYaw;lastYaw=p.yaw;
  const sw=Math.sin(ph)*(flying||air?0:Math.min(1,p.speed/3.5))*(.34+.42*s),bob=flying||air?0:Math.abs(Math.cos(ph))*.055*s,k=1-Math.exp(-dt*7),glide=p.act==='glide'?1:p.act==='fly'?Math.min(1,.25+p.speed/16):0;
  open+=((flying?1:0)-open)*k;lean.position.y=.98+bob+(flying?.06*Math.sin(t*2.1):0);
  const pitch=flying?glide*1.18-.1*(p.vy??0)*.06:air?.12:s*.20;lean.rotation.x+=(pitch-lean.rotation.x)*k;lean.rotation.z+=(-(p.bank??0)*(flying?1:.3)-lean.rotation.z)*k;
  P.legL.rotation.x=flying?.18+.05*Math.sin(t*2):sw*1.1;P.legR.rotation.x=flying?.14-.05*Math.sin(t*2):-sw*1.1;P.legL.position.y=base.legL.y;
  const up=p.act==='heart'?-1.15:p.act==='wave'?-2.7:0,hold=p.carry?-1.25:0;P.armL.rotation.x=hold||(up&&p.act==='heart'?up:-sw*.8-.06);P.armR.rotation.x=hold||(up||sw*.8-.06);P.armL.rotation.z=-(open*.95+.05+(p.carry?-.32:0));P.armR.rotation.z=open*.95+.05+(p.carry?-.32:0)+(p.act==='wave'?.3+.35*Math.sin(t*7):0);
  if(p.act==='heart'){P.armL.rotation.z=.5;P.armR.rotation.z=-.5}
  P.head.rotation.x=-lean.rotation.x*.72+.03*Math.sin(t*.9);P.head.rotation.y=.12*Math.sin(t*.43)*(1-s);P.cape.rotation.x=.05+s*.42+open*.18+(air?.5:0)+.03*Math.sin(t*2.3);
  for(let i=0;i<7;i++)for(const[n,d]of[['L',-1],['R',1]] as const){const w=P['wing'+n+i];if(!w)continue;const flap=p.act==='fly'?Math.sin(t*4.2-i*.16)*.30*(1.1-Math.min(1,p.speed/20)*.5):Math.sin(t*1.5-i*.3)*.045+Math.max(-.2,Math.min(.35,(p.vy??0)*.05));
   // folded, the feathers hang down the back like a mantle; open, they spread as a fan
   const fold=1.36+i*.035,fan=-.52+i*.235;w.rotation.set(0,d*(.10+.22*(1-open)+i*.02*(1-open)),-d*(fold*(1-open)+fan*open)+d*flap*open,'YXZ');w.scale.setScalar(.60+.62*open);w.position.set(base['wing'+n+i].x,base['wing'+n+i].y-.0*i,base['wing'+n+i].z-.012*i)}
  void turnTo}};
 return f}
let ghostM:THREE.Material|null=null;
function ghost(){return ghostM??=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{},vertexShader:'varying vec3 n,v;void main(){vec4 w=modelMatrix*vec4(position,1.);n=normalize(mat3(modelMatrix)*normal);v=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'varying vec3 n,v;void main(){float f=pow(1.-abs(dot(normalize(n),v)),1.6);gl_FragColor=vec4(vec3(.45,.72,1.)*(f*1.3+.10),1.);}'})}
