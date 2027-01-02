// Other travellers in Skysea: their stags, themselves on foot, and their names.
import * as THREE from 'three';
import type {Land} from './plan';
import {clamp} from './plan';
import {join,litMaterial,loft,solid,col} from './shape';
import {buildStag,type Stag} from './stag';
import type {Mate} from './company';
import {bendLeg,drape,Legs,Robe} from '../../movement/index.mjs';
import {oldWalker} from '../../avatar-pack/old-walker';
import type {Stray} from './calls';
/** Nearest riders that are drawn. Everyone else is still here, in the list and in the calls. */
export const DRAWN=7;
const CLOAKS=['#2f7f80','#8a4b6d','#4a5f9c','#b0673a','#5d7a3c','#7a5aa0','#a83f4d'];
export const cloakOf=(id:string)=>{let h=7;for(const c of id)h=(h*31+c.charCodeAt(0))>>>0;return CLOAKS[h%CLOAKS.length]};
const smoothstep=(t:number)=>t*t*(3-2*t);
const cloth1=litMaterial(),cloth2=litMaterial({side:THREE.DoubleSide});
/** kit: false for the walk this world was made with (the player's own choice, or ?walker=old). */
export function walker(cloth:string,kit=!oldWalker()){
 const root=new THREE.Group(),dark=col(cloth).multiplyScalar(.7),legs=[1,-1].map(s=>{const g=new THREE.Group();g.position.set(.1*s,.82,0);g.add(new THREE.Mesh(loft([[0,.05,0],[0,-.4,0],[0,-.74,0],[0,-.79,.1]],[.085,.065,.05,.04],{sides:8,steps:9,paint:(t)=>col(t>.5?'#6b3f33':'#e8d9bd')}),cloth1));root.add(g);return g});
 const body=new THREE.Mesh(join([
  loft([[0,.42,-.04],[0,.8,0],[0,1.15,.01],[0,1.38,.02],[0,1.46,.03]],[[.3,.26],[.24,.19],[.22,.14],[.13,.1],[.06,.06]],{sides:16,steps:16,up:[0,0,-1],paint:(t,a)=>col(cloth).lerp(dark,.5+.5*Math.sin(a*5+t*3))}),
  loft([[0,1.4,-.03],[0,1.5,-.055],[0,1.64,-.04],[0,1.73,.01],[0,1.75,.05]],[[.1,.1],[.135,.14],[.135,.145],[.08,.09],0],{sides:14,steps:12,up:[0,0,-1],paint:cloth}),
  solid(new THREE.SphereGeometry(.098,12,10),'#b98262',{p:[0,1.555,.03],s:[.95,1.15,1]})]),cloth2);
 root.add(body);let ph=0;root.traverse(o=>{o.castShadow=true});if(kit)return onKit(root,legs.map(g=>g.children[0] as THREE.Mesh),body);
 return{root,pose(dt:number,speed:number,act:string,_o?:object){ph+=dt*(speed*2.4);const k=clamp(speed/3);legs.forEach((l,i)=>{l.rotation.x=Math.sin(ph+i*Math.PI)*.75*k});body.position.y=Math.abs(Math.sin(ph))*.04*k-(act==='heart'?.12:0);body.rotation.x=.06*k+(act==='heart'?.22:0)}};
}
/** The same figure on the movement kit: standing it is exactly as drawn; walking, each foot comes down and stays there, the knees bend and the robe answers to speed, turns, jumps and landings. */
function onKit(root:THREE.Group,legs:THREE.Mesh[],body:THREE.Mesh){
 const HIP=.82,THIGH=.39,SHIN=.35,robe=new Robe(),walk=new Legs({hip:HIP,wide:.1,thigh:THIGH,shin:SHIN}),kept=(m:THREE.Mesh)=>{const p=m.geometry.getAttribute('position') as THREE.BufferAttribute,n=m.geometry.getAttribute('normal') as THREE.BufferAttribute;p.setUsage(THREE.DynamicDrawUsage);return{p,n,rest:(p.array as Float32Array).slice(),up:(n.array as Float32Array).slice()}},parts=legs.map(kept),cloth=kept(body),at:number[]=[];
 for(let i=0;i<cloth.p.count;i++)if(cloth.p.getY(i)<1.18)at.push(i);let flat=true,bow=0,sunk=false;
 /** Sitting, the robe comes to lie on the ground around the body instead of going into it. */
 const pool=(sit:number)=>{const p=cloth.p.array as Float32Array,low=-body.position.y;for(const i of at){const j=i*3,under=low+.025-p[j+1];if(under<=0)continue;const x=p[j],z=p[j+2],l=Math.hypot(x,z)||1,k=1+under*.5/l;p[j]=x*k;p[j+2]=z*k;p[j+1]=low+.025+(j%5)*.002*sit}};
 // The robe hangs over the legs: a knee or a heel that would come out through the cloth stays just inside it. [height, half the width, half the depth, its middle] of the robe as drawn.
 const CUT=[[.42,.3,.26,-.04],[.8,.24,.19,0],[1.15,.22,.14,.01]],under=(p:Float32Array,hip:number)=>{const lean=Math.sin(body.rotation.x),roll=Math.sin(body.rotation.z);
  for(let i=0;i<p.length;i+=3){const y=p[i+1]+HIP-walk.drop-body.position.y,held=clamp((y-.3)/.14);if(!held)continue;const n=y<.8?0:1,t=clamp((y-CUT[n][0])/(CUT[n+1][0]-CUT[n][0])),at=(c:number)=>CUT[n][c]+(CUT[n+1][c]-CUT[n][c])*t,w=clamp((1.18-y)/.78),w2=w*w,wide=1+Math.min(0,robe.wide)*w2,mx=-robe.side*w2-y*roll,mz=at(3)-robe.back*w2+y*lean,x=p[i]+hip-mx,z=p[i+2]-mz,far=Math.hypot(x/(at(1)*wide),z/(at(2)*wide));
   if(far>.82){const k=1-held*(1-.82/far);p[i]=mx-hip+x*k;p[i+2]=mz+z*k}}};
 return{root,pose(dt:number,_speed:number,act:string,o:{air?:boolean;ground?:(x:number,z:number)=>number;/** Sitting, breathing in, bowing (avatar-pack/robe-acts.ts) and crouching, 0 to 1. */sit?:number;breath?:number;bow?:number;crouch?:number}={}){
  const sit=o.sit??0,air=o.breath??0;robe.low=sit*.44+(o.crouch??0)*.2;
  const place={x:root.position.x,y:root.position.y,z:root.position.z,ry:root.rotation.y,air:o.air};robe.step(place,dt);walk.step(place,robe,dt,o.ground);bow+=((act==='heart'?1:0)-bow)*(1-Math.exp(-dt*7));const nod=Math.max(bow,o.bow??0),down=smoothstep(sit)*.2;
  body.position.y=robe.bob*.8-walk.drop-nod*.12*(1-sit)-down;body.rotation.x=robe.lean*.8+nod*(o.bow&&!sit?.62:.22)+(o.crouch??0)*.16;body.rotation.z=robe.roll;body.scale.set(1+air*.035,1+air*.012,1+air*.07);
  legs.forEach((m,k)=>{const q=parts[k];m.visible=sit<.7;if(!m.visible)return;(m.parent as THREE.Object3D).position.y=HIP-walk.drop;bendLeg(walk.angles[k],THIGH,SHIN,q.rest,q.up,q.p.array as Float32Array,q.n.array as Float32Array);under(q.p.array as Float32Array,k?-.1:.1);q.p.needsUpdate=q.n.needsUpdate=true});
  if(!robe.still||!flat||sit>0||sunk){flat=robe.still;drape(robe,cloth.p.array as Float32Array,cloth.rest,at,1.18,.78,!flat);sunk=sit>0;if(sunk)pool(sit);cloth.p.needsUpdate=true}},
 /** A foot came down since the last call. */robe,legs:walk};
}
type One={stag:Stag|null;foot:ReturnType<typeof walker>;label:HTMLElement;x:number;y:number;z:number;yaw:number;speed:number;riding:boolean;rode:boolean};
export type Crowd=ReturnType<typeof buildCrowd>;
export function buildCrowd(scene:THREE.Scene,land:Land,labels:HTMLElement){
 const all=new Map<string,One>(),v=new THREE.Vector3(),/* Materials are shared by everyone, so only shapes go. */free=(o:THREE.Object3D)=>{scene.remove(o);o.traverse(q=>(q as THREE.Mesh).geometry?.dispose?.())};
 const drop=(id:string)=>{const o=all.get(id);if(!o)return;if(o.stag)free(o.stag.root);free(o.foot.root);o.label.remove();all.delete(id)};
 // ---- Strays in a call: smaller, riderless, and tame.
 let herd:Stag[]=[];
 const strays=(list:readonly Stray[],dt:number,time:number)=>{
  if(herd.length!==list.length){herd.forEach(h=>free(h.root));herd=list.map((_,i)=>{const s=buildStag({rider:false});s.root.scale.setScalar(.72);s.seed=i*3.1;scene.add(s.root);return s})}
  list.forEach((q,i)=>{const s=herd[i];s.pos.set(q.x,land.height(q.x,q.z),q.z);s.yaw=q.yaw;s.speed=q.speed;s.pose(dt,time,land,0,!q.by&&q.speed<.1)});
 };
 return{all,strays,drop,
  update(mates:readonly Mate[],me:{x:number;z:number},camera:THREE.PerspectiveCamera,w:number,h:number,dt:number,time:number){
   const near=[...mates].sort((a,b)=>Math.hypot(a.x-me.x,a.z-me.z)-Math.hypot(b.x-me.x,b.z-me.z)).slice(0,DRAWN),ids=new Set(near.map(m=>m.id));for(const id of[...all.keys()])if(!ids.has(id))drop(id);
   for(const m of near){
    let o=all.get(m.id);
    if(!o){const label=document.createElement('span');label.className='sky-mate';label.textContent=m.name;labels.append(label);const foot=walker(cloakOf(m.id));scene.add(foot.root);all.set(m.id,o={stag:null,foot,label,x:m.x,y:m.y,z:m.z,yaw:m.yaw,speed:0,riding:false,rode:false})}
    if(m.act==='sit')o.riding=true;else if(m.act!=='heart'&&m.act!=='wave')o.riding=false;
    const far=Math.hypot(m.x-o.x,m.z-o.z)>25,k=far?1:1-Math.exp(-dt*9),px=o.x,pz=o.z;o.x+=(m.x-o.x)*k;o.y+=(m.y-o.y)*k;o.z+=(m.z-o.z)*k;o.yaw+=Math.atan2(Math.sin(m.yaw-o.yaw),Math.cos(m.yaw-o.yaw))*k;
    const went=far?0:Math.hypot(o.x-px,o.z-pz)/Math.max(dt,.001);o.speed+=(Math.min(14,went)-o.speed)*(1-Math.exp(-dt*8));if(o.speed<.05)o.speed=0;
    if(o.riding&&!o.stag){o.stag=buildStag();o.stag.who.traverse(q=>{const g=(q as THREE.Mesh).geometry;if(g)tint(g,cloakOf(m.id))});scene.add(o.stag.root)}
    if(o.stag){const s=o.stag;if(o.riding){s.pos.set(o.x,Math.max(o.y,land.height(o.x,o.z)),o.z);s.yaw=o.yaw;s.speed=o.speed;s.air=m.y>land.height(o.x,o.z)+.35?.1:0}else{s.speed=0;s.air=0}s.who.visible=o.riding;s.pose(dt,time,land,0,!o.riding)}
    o.foot.root.visible=!o.riding;if(!o.riding){o.foot.root.position.set(o.x,o.y,o.z);o.foot.root.rotation.y=o.yaw;o.foot.pose(dt,o.speed,m.act,{air:m.act==='air'})}
    // Two people can arrive on the same spot. Nobody should have to look out through someone else.
    if(Math.hypot(o.x-camera.position.x,o.z-camera.position.z)<(o.riding?1.5:.8)){o.foot.root.visible=false;if(o.stag&&o.riding)o.stag.root.visible=false}else if(o.stag)o.stag.root.visible=true;
    v.set(o.x,o.y+(o.riding?3.5:2.05),o.z);const d=v.distanceTo(camera.position);v.project(camera);const seen=v.z<1&&Math.abs(v.x)<1.05&&Math.abs(v.y)<1.05&&d<130;o.label.hidden=!seen;if(seen)o.label.style.transform=`translate(-50%,-100%) translate(${((v.x+1)/2*w).toFixed(1)}px,${((1-v.y)/2*h).toFixed(1)}px)`;
   }},
  clear(){for(const id of[...all.keys()])drop(id);herd.forEach(h=>free(h.root));herd=[]}};
}
/** Turns the rider's sea-green cloth into this traveller's own colour, leaving skin and boots alone. */
function tint(g:THREE.BufferGeometry,cloth:string){const c=g.attributes.color as THREE.BufferAttribute|undefined;if(!c)return;const to=col(cloth),base=col('#2f7f80');for(let i=0;i<c.count;i++){const r=c.getX(i),b=c.getZ(i),y=c.getY(i);if(y>r*1.4&&b>r*1.4){const k=y/base.g;c.setXYZ(i,to.r*k,to.g*k,to.b*k)}}c.needsUpdate=true}
