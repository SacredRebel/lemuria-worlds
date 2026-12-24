// Draws the animals of wildlife.ts: one draw call a kind, shapes from code, wings and legs moved in the vertex shader.
import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {BufferAttribute,BufferGeometry,Color,CylinderGeometry,DoubleSide,Euler,InstancedBufferAttribute,InstancedMesh,Matrix4,MeshLambertMaterial,Quaternion,SphereGeometry,Vector3} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {Air} from './air';
import type {Channels,Plant} from './scatter';
import {isTree} from './nature/species';
import type {Ground} from './terrain';
import {inSight,WILDLIFE,Wild,type Animal,type AnimalId,type Budget,type Watcher} from './wildlife';

type Limb=[number,number,number];// kind (1 left wing, 2 right wing, 3 and 4 legs, 5 head), then its pivot
const none:Limb=[0,0,0];
const dress=(g:BufferGeometry,hex:string,l:Limb,under?:string)=>{const q=g.index?g.toNonIndexed():g;q.deleteAttribute('uv');const n=q.getAttribute('position').count,a=new Color(hex),b=new Color(under??hex),c=new Float32Array(n*3),k=new Float32Array(n*3),nor=q.getAttribute('normal');for(let i=0;i<n;i++){(nor.getY(i)<-.25?b:a).toArray(c,i*3);k.set(l,i*3)}q.setAttribute('color',new BufferAttribute(c,3));q.setAttribute('limb',new BufferAttribute(k,3));return q};
const ball=(x:number,y:number,z:number,rx:number,ry:number,rz:number,hex:string,l=none,under?:string,tilt=0)=>{const g=new SphereGeometry(1,8,6);g.scale(rx,ry,rz);if(tilt)g.rotateX(tilt);g.translate(x,y,z);return dress(g,hex,l,under)};
const rod=(a:Limb,b:Limb,r0:number,r1:number,hex:string,l=none)=>{const v=new Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=v.length(),g=new CylinderGeometry(r1,r0,n,6,1);g.translate(0,n/2,0);g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),v.normalize()));g.translate(...a);return dress(g,hex,l)};
/** Flat shapes for wings and tails, as fans of points in x and z. */
const flat=(pts:[number,number][],y:number,hex:string,l=none)=>{const p:number[]=[];for(let i=1;i<pts.length-1;i++)for(const q of[pts[0],pts[i],pts[i+1]])p.push(q[0],y,q[1]);const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));const n=new Float32Array(p.length);for(let i=1;i<n.length;i+=3)n[i]=1;g.setAttribute('normal',new BufferAttribute(n,3));g.setAttribute('uv',new BufferAttribute(new Float32Array(p.length/3*2),2));return dress(g,hex,l)};
const wings=(pts:[number,number][],y:number,hex:string,root:number)=>[flat(pts,y,hex,[1,root,y]),flat(pts.map(([x,z])=>[-x,z] as [number,number]),y,hex,[2,-root,y])];
const SHAPES:Record<AnimalId,()=>BufferGeometry[]>={
 deer:()=>{const c='#9a7a57',d='#7d6147',h:Limb=[5,1.02,.36],leg=(x:number,z:number,k:number)=>[rod([x,.88,z],[x,.44,z-.03],.062,.034,c,[k,.88,z]),rod([x,.44,z-.03],[x,.02,z],.03,.022,d,[k,.88,z])];
  return[ball(0,.98,0,.19,.215,.5,c,none,'#c9b293'),ball(0,1,-.34,.185,.22,.24,c,none,'#c9b293'),ball(0,1.02,-.565,.1,.13,.05,'#efe6d6'),ball(0,1.02,-.6,.03,.1,.03,'#3a2f27'),
   rod([0,1.02,.34],[0,1.42,.62],.13,.075,c,h),ball(0,1.47,.72,.075,.085,.17,c,h,'#d8c7ab',.25),ball(0,1.435,.87,.04,.04,.045,'#2f2721',h),ball(.13,1.6,.63,.05,.12,.022,d,h,undefined,-.3),ball(-.13,1.6,.63,.05,.12,.022,d,h,undefined,-.3),
   ...leg(.1,.33,3),...leg(-.1,.33,4),...leg(.1,-.36,4),...leg(-.1,-.36,3)]},
 rabbit:()=>{const c='#97826a',h:Limb=[5,.13,.07];return[ball(0,.1,-.02,.07,.085,.125,c,none,'#d9ccb7'),ball(0,.085,-.08,.075,.08,.08,c),ball(0,.165,.105,.043,.045,.06,c,h),ball(.024,.245,.085,.012,.062,.02,c,h,'#c3a896',-.25),ball(-.024,.245,.085,.012,.062,.02,c,h,'#c3a896',-.25),ball(0,.12,-.16,.03,.032,.026,'#f3ede2')]},
 quail:()=>{const c='#77818a',h:Limb=[5,.15,.06];return[ball(0,.115,0,.062,.066,.1,c,none,'#b9a67f'),ball(0,.12,-.1,.03,.02,.07,'#5c5f63'),ball(0,.195,.08,.033,.036,.036,'#5a4a3e',h),ball(0,.178,.1,.027,.02,.022,'#1c1a1a',h),rod([0,.225,.085],[0,.27,.1],.004,.004,'#171515',h),ball(0,.275,.112,.009,.016,.012,'#171515',h),ball(0,.196,.116,.006,.006,.012,'#3b352e',h),rod([.02,.06,0],[.02,0,.01],.005,.005,'#4b443c',[3,.06,0]),rod([-.02,.06,0],[-.02,0,.01],.005,.005,'#4b443c',[4,.06,0])]},
 hawk:()=>[ball(0,0,0,.085,.075,.24,'#6a4a33',none,'#e6d6bd'),ball(0,.02,.25,.055,.055,.07,'#5a3f2c'),ball(0,.01,.33,.014,.016,.03,'#2f2a22'),flat([[0,-.16],[.15,-.46],[.06,-.5],[-.06,-.5],[-.15,-.46]],0,'#b5623a'),...wings([[.05,.12],[.34,.17],[.62,.09],[.68,-.02],[.5,-.12],[.05,-.16]],.02,'#7d5b41',.05)],
 finch:()=>[ball(0,.03,0,.026,.028,.05,'#6f7a3c',none,'#e4c93c'),ball(0,.058,.042,.02,.02,.022,'#2b2b22'),flat([[0,-.03],[.018,-.1],[-.018,-.1]],.03,'#2f2f28'),...wings([[.012,.03],[.075,.022],[.105,-.01],[.05,-.035],[.012,-.03]],.045,'#35352c',.012)],
 owl:()=>[ball(0,.2,0,.115,.2,.11,'#6d5a45',none,'#8d7a60'),ball(0,.41,.02,.1,.085,.09,'#77634b'),ball(.036,.42,.098,.026,.026,.012,'#e9b93a'),ball(-.036,.42,.098,.026,.026,.012,'#e9b93a'),ball(.036,.42,.108,.012,.012,.006,'#14110e'),ball(-.036,.42,.108,.012,.012,.006,'#14110e'),rod([.06,.47,.02],[.085,.56,.01],.022,.003,'#4f4031'),rod([-.06,.47,.02],[-.085,.56,.01],.022,.003,'#4f4031'),ball(0,.05,-.08,.06,.12,.03,'#5b4a38'),...wings([[.08,.1],[.45,.12],[.62,.02],[.5,-.14],[.08,-.14]],.3,'#66543f',.08)],
 bat:()=>[ball(0,0,0,.02,.02,.045,'#3a2f29'),ball(0,.012,.048,.016,.016,.018,'#44372f'),...wings([[.01,.03],[.09,.05],[.155,.01],[.11,-.03],[.06,-.02],[.01,-.04]],0,'#2c2420',.01)],
 butterfly:()=>[ball(0,0,0,.006,.006,.028,'#2a211b'),...wings([[.004,.012],[.05,.046],[.068,.03],[.052,.002],[.004,0]],.001,'#e0813a',.004),...wings([[.004,0],[.046,-.004],[.045,-.034],[.02,-.042],[.004,-.02]],0,'#cf6b2c',.004),...wings([[.05,.046],[.068,.03],[.06,.022],[.046,.038]],.003,'#231c18',.004)],
 bee:()=>[ball(0,0,0,.011,.011,.015,'#1c1814'),ball(0,.001,.017,.01,.01,.009,'#f0cf3f'),ball(0,0,-.017,.0095,.0095,.009,'#1c1814'),ball(0,0,-.025,.006,.006,.005,'#e8c63a'),...wings([[.004,.008],[.028,.012],[.03,-.002],[.004,-.004]],.01,'#d9dee0',.004)],
 woodpecker:()=>[ball(0,.03,0,.036,.036,.075,'#1d1c20',none,'#e9e6dc'),ball(0,.05,.075,.028,.028,.03,'#1d1c20'),ball(0,.072,.068,.022,.012,.024,'#c22b22'),ball(0,.047,.098,.018,.018,.012,'#f0ead6'),rod([0,.048,.1],[0,.044,.15],.007,.002,'#2b2926'),flat([[0,-.05],[.026,-.15],[-.026,-.15]],.02,'#17161a'),...wings([[.015,.045],[.1,.035],[.15,-.01],[.075,-.055],[.015,-.05]],.05,'#19181c',.015),...wings([[.07,.03],[.1,.03],[.09,-.03],[.065,-.03]],.053,'#ece9df',.015)],
 jay:()=>[ball(0,.045,0,.04,.042,.08,'#5f7fae',none,'#cfcdc6'),ball(0,.085,.07,.03,.03,.034,'#3f6cab'),ball(0,.07,.085,.02,.014,.02,'#e8e6e0'),rod([0,.083,.098],[0,.079,.135],.008,.002,'#24242a'),flat([[0,-.05],[.03,-.22],[-.03,-.22]],.045,'#3565a8'),...wings([[.015,.05],[.11,.04],[.17,-.01],[.085,-.06],[.015,-.055]],.065,'#3b69a9',.015)],
 vulture:()=>[ball(0,0,0,.1,.085,.27,'#2c2420'),ball(0,-.01,.28,.035,.035,.05,'#a23a32'),flat([[0,-.18],[.09,-.5],[-.09,-.5]],0,'#4a4039'),...wings([[.05,.14],[.4,.2],[.78,.13],[.9,.02],[.88,-.12],[.5,-.05],[.05,-.02]],.02,'#241d19',.05),...wings([[.05,-.02],[.5,-.05],[.88,-.12],[.8,-.2],[.45,-.2],[.05,-.2]],.018,'#8b8279',.05)],
 coyote:()=>{const c='#a08a6c',d='#83705a',h:Limb=[5,.62,.3],leg=(x:number,z:number,k:number)=>[rod([x,.55,z],[x,.28,z-.02],.042,.024,c,[k,.55,z]),rod([x,.28,z-.02],[x,.01,z],.022,.016,'#b59a76',[k,.55,z])];
  return[ball(0,.6,0,.115,.135,.34,c,none,'#d5c7ae'),ball(0,.6,.2,.12,.15,.16,c,none,'#d5c7ae'),rod([0,.62,.26],[0,.78,.44],.085,.06,c,h),ball(0,.81,.5,.065,.066,.09,c,h,'#e0d5c0'),rod([0,.79,.56],[0,.765,.69],.036,.02,'#b0906c',h),ball(0,.77,.7,.016,.014,.014,'#1f1b19',h),ball(.045,.905,.46,.024,.065,.014,d,h),ball(-.045,.905,.46,.024,.065,.014,d,h),rod([0,.62,-.32],[0,.38,-.6],.04,.055,d),ball(0,.35,-.63,.04,.06,.04,'#37302a'),...leg(.07,.23,3),...leg(-.07,.23,4),...leg(.07,-.24,4),...leg(-.07,-.24,3)]},
 lizard:()=>{const c='#6b6253',leg=(x:number,z:number,k:number)=>rod([x*.4,.02,z],[x,.0,z+(z>0?.012:-.014)],.005,.003,c,[k,.02,z]);return[ball(0,.022,0,.017,.012,.042,c,none,'#4a78a8'),ball(0,.03,.05,.012,.009,.017,c),rod([0,.02,-.035],[0,.008,-.14],.009,.002,'#5c5447'),leg(.036,.026,3),leg(-.036,.026,4),leg(.038,-.026,4),leg(-.038,-.026,3)]},
 frog:()=>[ball(0,.018,0,.016,.014,.022,'#6f9440',none,'#dcd7b4',-.35),ball(0,.03,.018,.013,.01,.012,'#7da34a'),ball(.009,.039,.018,.004,.004,.004,'#2a2414'),ball(-.009,.039,.018,.004,.004,.004,'#2a2414'),ball(.017,.01,-.008,.008,.007,.016,'#5f8336'),ball(-.017,.01,-.008,.008,.007,.016,'#5f8336'),ball(0,.019,.024,.011,.01,.009,'#e3dba6',[5,.019,.02])],
};
/** Small creatures are drawn a little larger than life, or they would be specks. */
const SCALE:Record<AnimalId,number>={deer:1,rabbit:1.1,quail:1.2,hawk:1.25,finch:1.45,owl:1.1,bat:1.5,butterfly:1.7,bee:2,woodpecker:1.25,jay:1.2,vulture:1.2,coyote:1,lizard:1.3,frog:1.5};
const FLAP:Record<AnimalId,string>={deer:'0.',rabbit:'0.',quail:'0.',hawk:'.12+gait*.4*sin(phase)',finch:'.15+.9*sin(phase)',owl:'.1+.55*sin(phase)',bat:'.1+.8*sin(phase)',butterfly:'.55+.8*sin(phase)',bee:'.2+.6*sin(phase)',woodpecker:'.15+.85*sin(phase)',jay:'.15+.8*sin(phase)',vulture:'.24',coyote:'0.',lizard:'0.',frog:'0.'};
function hide(id:AnimalId){
 const m=new MeshLambertMaterial({vertexColors:true,side:DoubleSide});
 m.onBeforeCompile=s=>{s.vertexShader='attribute vec3 limb;attribute vec3 act;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
{float phase=act.x,gait=act.y,rest=act.z;
if(limb.x>.5&&limb.x<2.5){float s=limb.x<1.5?1.:-1.;vec2 q=transformed.xy-limb.yz;q.x*=mix(1.,.3,rest);float a=s*mix(${FLAP[id]},-1.25,rest);transformed.xy=limb.yz+vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));transformed.z-=rest*.02;}
else if(limb.x>2.5&&limb.x<4.5){vec2 q=transformed.yz-limb.yz;float a=sin(phase+(limb.x>3.5?3.1416:0.))*gait*.75;transformed.yz=limb.yz+vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));}
else if(limb.x>4.5){vec2 q=(transformed.yz-limb.yz)*(1.+rest*${id==='deer'?'.62':id==='frog'?'1.1':'.15'});float a=rest*${id==='deer'?'1.95':id==='frog'?'0.':'.9'};transformed.yz=limb.yz+vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));}}`);
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')};
 m.customProgramCacheKey=()=>'earth-animal-'+id;return m;
}
declare global{interface Window{__earthWildlife?:{count:Partial<Record<AnimalId,number>>;seen:AnimalId[];nearest:(id:AnimalId)=>{x:number;y:number;z:number}|null}}}

export function Wildlife({ground,channels,air,watcher,plants,most,beds,indoors,onSeen,shadow,heard,sync}:{ground:Ground;channels:Channels;air:Air;watcher:()=>Watcher;plants:()=>ReadonlyMap<string,Plant[]>;most:Budget;/** Places insects visit, in world metres: the garden beds. */beds:readonly{x:number;z:number}[];indoors:()=>boolean;/** Once a kind has been in view for a moment. May repeat after half a minute. */onSeen?:(id:AnimalId)=>void;shadow:boolean;/** Told a few times a second who is near, for the sound of the land. */heard?:(all:readonly Animal[])=>void;/** Ties the clock that loops follow to a shared one while playing together. */sync?:(clock:number)=>number}){
 const wild=useMemo(()=>new Wild(ground,channels,most,beds),[ground,channels,most,beds]);
 const herd=useMemo(()=>WILDLIFE.map(({id})=>{const g=mergeGeometries(SHAPES[id]())!,act=new InstancedBufferAttribute(new Float32Array(most[id]*3),3);g.setAttribute('act',act);const m=new InstancedMesh(g,hide(id),most[id]);m.count=0;m.frustumCulled=false;m.castShadow=shadow&&(id==='deer'||id==='rabbit'||id==='quail'||id==='coyote');m.receiveShadow=shadow;return{id,m,act}}),[most,shadow]);
 useEffect(()=>()=>{for(const h of herd){h.m.geometry.dispose();(h.m.material as MeshLambertMaterial).dispose();h.m.dispose()}delete window.__earthWildlife},[herd]);
 const trees=useRef<{from:ReadonlyMap<string,Plant[]>|null;x:number;z:number;list:Plant[]}>({from:null,x:0,z:0,list:[]}),held=useRef(new Map<AnimalId,number>()),told=useRef(new Map<AnimalId,number>()),tell=useRef(onSeen);tell.current=onSeen;
 const tmp=useMemo(()=>({m:new Matrix4(),q:new Quaternion(),e:new Euler(0,0,0,'YXZ'),v:new Vector3(),s:new Vector3(),look:new Vector3()}),[]),since=useRef(0);
 useFrame(({camera},raw)=>{
  const who=watcher(),from=plants(),t=trees.current;
  if(t.from!==from||Math.hypot(who.x-t.x,who.z-t.z)>20){t.from=from;t.x=who.x;t.z=who.z;t.list=[];for(const l of from.values())for(const p of l)if(isTree(p.kind)&&Math.abs(p.x-who.x)<150&&Math.abs(p.z-who.z)<150)t.list.push(p)}
  if(sync)wild.agree(sync(wild.time));wild.step(air.reduced?raw*.6:raw,who,air.now,t.list);
  const all=wild.all(),count:Partial<Record<AnimalId,number>>={};
  for(const{id,m,act}of herd){let n=0;for(const a of all){if(a.species!==id||n>=m.instanceMatrix.count)continue;const k=a.size*SCALE[id];tmp.q.setFromEuler(tmp.e.set(-(a.pitch??0),a.yaw,a.bank));m.setMatrixAt(n,tmp.m.compose(tmp.v.set(a.x,a.y,a.z),tmp.q,tmp.s.set(k,k,k)));act.setXYZ(n,a.phase%6.28318,a.gait,a.pose);n++}
   m.count=n;m.visible=n>0;count[id]=n;m.instanceMatrix.needsUpdate=true;act.needsUpdate=true}
  since.current+=raw;if(since.current<.2)return;const gone=since.current;since.current=0;heard?.(all);
  const seen=window.__earthWildlife?.seen??[];window.__earthWildlife={count,seen,nearest:id=>{const l=wild.all().filter(a=>a.species===id).sort((a,b)=>Math.hypot(a.x-who.x,a.z-who.z)-Math.hypot(b.x-who.x,b.z-who.z))[0];return l?{x:l.x,y:l.y,z:l.z}:null}};
  if(indoors()){held.current.clear();return}
  camera.getWorldDirection(tmp.look);const now=performance.now();
  for(const w of WILDLIFE){if(!all.some(a=>a.species===w.id&&inSight(a,camera.position,tmp.look))){held.current.delete(w.id);continue}
   const h=(held.current.get(w.id)??0)+gone;held.current.set(w.id,h);if(h<.7||now-(told.current.get(w.id)??-1e9)<30000)continue;told.current.set(w.id,now);if(!seen.includes(w.id))seen.push(w.id);tell.current?.(w.id)}
 });
 return<>{herd.map(h=><primitive key={h.id} object={h.m}/>)}</>;
}
