// The ten peoples in motion. Bodies are Lyra's own (assets/source/lyra/people.py); they stand on the skeleton of the app's
// movement kit (src/movement), so its walks, talk and dances move them. Sitting on the ground in thought, and flying, are made here.
// ?walker=old in the address moves them as before the kit.
import {paceOf,type KitMove} from '@/avatar-pack/motion-kit';
import {asMade,oldWalker} from '@/avatar-pack/old-walker';
import {BodyLayer} from '@/avatar-pack/body-layer';
import {stopAct} from '@/avatar-pack/doing';
import {Performer} from '@/avatar-pack/performer';
import {probe} from '@/avatar-pack/probe';
import {readWay,watchWay,wearWay} from '@/avatar-pack/ways';
import {carried,createMover,createPerson,heard,ownMove,type Ground as Floor,type Mover} from '../../movement/index.mjs';
import * as THREE from 'three';
import type {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {dress,type Shared} from './look';
import {FORMS,type PeopleId} from './story';
export const MOVES=['idle','walk','run','talk','sit','wave','dance1'] as const;export type MoveName=typeof MOVES[number]|'meditate'|'fly'|'leap';
type Sex='masculine'|'feminine';type Kit={clips:Map<MoveName,THREE.AnimationClip>;pace:Map<string,number>};
const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
/** Takes the travel out of a clip and answers how fast it was, so that feet can be kept on the ground. */
export function plant(clip:THREE.AnimationClip):number{
 const t=clip.tracks.find(t=>t.name==='Hips.position');if(!t)return 0;const v=t.values,n=v.length/3,dx=v[(n-1)*3]-v[0],dz=v[(n-1)*3+2]-v[2],x=v[0],z=v[2],T=t.times[n-1]||1;for(let i=0;i<n;i++){const k=t.times[i]/T;v[i*3]-=x+dx*k;v[i*3+2]-=z+dz*k}return Math.hypot(dx,dz)/T;
}
/** Points bones where they should go, in the model's own space, and keeps the result as a clip. */
function pose(root:THREE.Object3D,name:MoveName,hips:number,aims:[string,string,THREE.Vector3][],breath:string[]):THREE.AnimationClip{
 const b=(n:string)=>root.getObjectByName(n)!,q=new THREE.Quaternion(),p=new THREE.Quaternion(),a=V(0,0,0),c=V(0,0,0);root.updateMatrixWorld(true);const h=b('Hips');h.position.y=hips;
 for(const[bone,child,to]of aims){const o=b(bone),k=b(child);root.updateMatrixWorld(true);o.getWorldPosition(a);k.getWorldPosition(c);q.setFromUnitVectors(c.sub(a).normalize(),to.clone().normalize());o.parent!.getWorldQuaternion(p);o.quaternion.premultiply(p.clone().invert().multiply(q).multiply(p))}
 const tracks:THREE.KeyframeTrack[]=[new THREE.VectorKeyframeTrack('Hips.position',[0,2,4],[0,hips,0,0,hips+.008,0,0,hips,0])];
 root.traverse(o=>{if(!(o as THREE.Bone).isBone||/Wing|Tail/.test(o.name))return;const r=o.quaternion,w=breath.includes(o.name)?new THREE.Quaternion().setFromAxisAngle(V(0,0,1),-.035).premultiply(r):r;tracks.push(new THREE.QuaternionKeyframeTrack(o.name+'.quaternion',[0,2,4],[...r.toArray(),...w.toArray(),...r.toArray()]))});return new THREE.AnimationClip(name,4,tracks);
}
export type Being={root:THREE.Group;people:PeopleId;/** Height of the eyes. */eyes:number;head:THREE.Object3D|null;play:(m:MoveName,speed?:number)=>void;dye:(c:string)=>void;look:(at:THREE.Vector3|null)=>void;talk:(on:boolean)=>void;/** mover: the kit's own state of a body that is steered; without one the body is read from where its root is put. ground: the floor for its feet. far: metres to whoever looks. */update:(dt:number,o?:{mover?:Mover;ground?:Floor|null;far?:number;foot?:(foot:number)=>void;/** The way a move itself covers, for the player's body. */carry?:(x:number,z:number)=>void;/** How fast it goes where no mover steers it: Lyra's own first walk. */pace?:number;/** Nothing holds this body: it may do an activity. */free?:boolean})=>void;cast:(on:boolean)=>void;dispose:()=>void};
export function makePeoples(loader:GLTFLoader,base:string,motion:string,shared:Shared){
 const shares=new Map<string,Map<string,unknown>>(),files=new Map<string,Promise<THREE.Group>>(),kits=new Map<string,Promise<Kit>>(),mats=new Set<THREE.Material>();
 const body=(p:PeopleId,lite:boolean)=>{const f='being-'+p+(lite?'-lite':'');let g=files.get(f);if(!g){g=loader.loadAsync(base+f+'.glb').then(q=>{q.scene.traverse(o=>{const m=o as THREE.SkinnedMesh;if(!m.isMesh)return;const a=m.geometry;a.setAttribute('aGlow',a.getAttribute('uv'));a.setAttribute('aSurf',a.getAttribute('uv1'));a.deleteAttribute('uv');a.deleteAttribute('uv1')});return q.scene});files.set(f,g)}return g};
 const kit=(x:Sex,rest:THREE.Object3D,onKit:boolean)=>{const of=x+(onKit?'':'-before');let k=kits.get(of);if(!k){k=(async()=>{const clips=new Map<MoveName,THREE.AnimationClip>(),pace=new Map<string,number>();if(!onKit)await Promise.all(MOVES.map(async m=>{const c=(await loader.loadAsync(motion+x+'-'+m+'.glb')).animations[0];/* Most walks and runs come without their travel: the kit has it on record. */const own=plant(c);pace.set(m,own>.3?own:paceOf(m as KitMove,x)??0);clips.set(m,c)}));
   const s=1;const sit=clone(rest);clips.set('meditate',pose(sit,'meditate',.17,[['Spine','Spine1',V(0,1,.05)],...([1,-1] as const).flatMap(k=>{const n=k>0?'Left':'Right';return[[n+'UpLeg',n+'Leg',V(.78*k*s,.1,.62)],[n+'Leg',n+'Foot',V(-.86*k,-.2,.3)],[n+'Arm',n+'ForeArm',V(.38*k,-.9,.12)],[n+'ForeArm',n+'Hand',V(.3*k,-.42,.85)]] as [string,string,THREE.Vector3][]})],['Spine1','Spine2']));
   const fly=clone(rest);clips.set('fly',pose(fly,'fly',.9,([1,-1] as const).flatMap(k=>{const n=k>0?'Left':'Right';return[[n+'UpLeg',n+'Leg',V(.08*k,-1,-.12)],[n+'Leg',n+'Foot',V(.02*k,-1,-.4)],[n+'Arm',n+'ForeArm',V(.72*k,-.62,-.1)],[n+'ForeArm',n+'Hand',V(.55*k,-.75,.1)],[n+'Foot',n+'ToeBase',V(0,-1,.15)]] as [string,string,THREE.Vector3][]}),['Spine1']));
   // Off the ground: one knee leads, the feet point down, the hands go out a little. Landing is the way back out of it.
   const leap=clone(rest);clips.set('leap',pose(leap,'leap',.93,([1,-1] as const).flatMap(k=>{const n=k>0?'Left':'Right';return[[n+'UpLeg',n+'Leg',k>0?V(.1,-.82,.56):V(-.1,-.97,.16)],[n+'Leg',n+'Foot',k>0?V(.02,-.92,-.34):V(-.02,-.8,-.58)],[n+'Arm',n+'ForeArm',V(.56*k,-.8,.02)],[n+'ForeArm',n+'Hand',V(.4*k,-.62,.5)],[n+'Foot',n+'ToeBase',V(0,-.62,.7)]] as [string,string,THREE.Vector3][]}),['Spine1']));return{clips,pace}})();kits.set(of,k)}return k};
 async function make(people:PeopleId,o:{lite?:boolean;dye?:string;/** The player's own body: it goes in the way they chose, and does their activities. */player?:boolean}={}):Promise<Being>{
  const onKit=o.player?!asMade():!oldWalker(),form=FORMS[people],proto=await body(people,!!o.lite),k=await kit(form.sex,proto,onKit),inner=clone(proto) as THREE.Group,root=new THREE.Group(),lean=new THREE.Group();lean.add(inner);root.add(lean);if(onKit)inner.scale.multiplyScalar(form.tall);else root.scale.setScalar(form.tall);const tall=onKit?form.tall:1;
  let skin!:THREE.SkinnedMesh;inner.traverse(q=>{if((q as THREE.SkinnedMesh).isSkinnedMesh)skin=q as THREE.SkinnedMesh});const dye={value:new THREE.Color(o.dye??'#ffffff')},clear=people==='crystal';
  const m=dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,envMapIntensity:.9}),shared),before=m.onBeforeCompile;
  m.onBeforeCompile=(q,r)=>{before.call(m,q,r);q.uniforms.uDye=dye;q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aGlow,aSurf;varying vec2 vGlow,vSurf;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGlow=aGlow;vSurf=aSurf;');
   q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uDye;uniform float uTime;varying vec2 vGlow,vSurf;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(1.),uDye,vGlow.y);').replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vSurf.x,.06,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vSurf.y;')
    .replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=diffuseColor.rgb*vGlow.x*(1.6+.5*sin(uTime*2.+vWorld.y*5.));float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);totalEmissiveRadiance+=diffuseColor.rgb*rim*${clear?'1.1':'.22'};`)};
  m.customProgramCacheKey=()=>'lyra-being'+(clear?'c':'');mats.add(m);skin.material=m;skin.castShadow=true;skin.receiveShadow=true;skin.frustumCulled=false;
  const mixer=new THREE.AnimationMixer(inner),acts=new Map<MoveName,THREE.AnimationAction>();let now:THREE.AnimationAction|null=null,name:MoveName|null=null;
  const bone=(n:string)=>inner.getObjectByName(n)??null,head=bone('Head'),neck=bone('Neck'),wings=(['Left','Right'] as const).flatMap(s=>[1,2,3].map(i=>{const b=bone(s+'Wing'+i);return b?{b,i,s:s==='Left'?1:-1,q:b.quaternion.clone()}:null})).filter(w=>w!==null),tail=[1,2,3,4].map(i=>{const b=bone('Tail'+i);return b?{b,i,q:b.quaternion.clone()}:null}).filter(w=>w!==null);
  const morph=skin.morphTargetDictionary??{},face=(n:string,v:number)=>{if(skin.morphTargetInfluences&&morph[n]!==undefined)skin.morphTargetInfluences[morph[n]]=v};
  let time=Math.random()*20,blink=2+Math.random()*4,speaking=false,smile=0,goal:THREE.Vector3|null=null,turn=0,nod=0,air=0;const a=V(0,0,0),b=V(0,0,0),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),e=new THREE.Euler();
  /** Turns a bone about an axis of the whole figure. */
  const swing=(o:THREE.Object3D,axis:THREE.Vector3,angle:number)=>{o.parent!.getWorldQuaternion(q1);root.getWorldQuaternion(q2);q1.premultiply(q2.invert());a.copy(axis).applyQuaternion(q1.invert());o.quaternion.premultiply(q2.setFromAxisAngle(a.normalize(),angle))};
  const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);
  // On the kit: starts, stops, turns and steps are the library's; the two poses of Lyra itself are handed to it as moves of this body.
  const person=onKit?createPerson(lean,{sex:form.sex,classic:!o.player/* Mark's peoples keep the steps they have */}):null,mine=createMover();if(person){await person.ready.catch(e=>console.warn('Lyra: the moves are missing',e));person.body.idleAt=Math.random()*6;
   let share=shares.get(people);if(!share)shares.set(people,share=new Map());for(const n of['meditate','fly'] as const){const c=k.clips.get(n)!,had=share.get(n);if(had)person.body.own.set(n,had);else{const q=mixer.clipAction(c);q.play();share.set(n,ownMove(person,n,{seconds:c.duration,fps:4,loop:true,feet:false,pose:t=>{mixer.setTime(t);lean.updateMatrixWorld(true)}}));q.stop();mixer.uncacheClip(c)}}}
  const layer=person&&o.player?new BodyLayer(lean):null,performer=person&&layer?new Performer(person,layer,lean,null,()=>1.75*form.tall):null,ways=person&&performer?watchWay(()=>void wearWay(person,readWay())):null;if(person&&performer)await wearWay(person,readWay());
  const being:Being={root,people,head,eyes:(form.sex==='feminine'?1.58:1.68)*form.tall,
   play(n,speed=0){if(person){if(n===name)return;name=n;if(n==='idle'||n==='walk'||n==='run'||n==='leap'||n==='fly')person.stop();else{if(performer)stopAct();person.play(n,{hold:n!=='wave',half:.16})}return}if(n!==name){const c=k.clips.get(n);if(!c)return;let q=acts.get(n);if(!q){q=mixer.clipAction(c);acts.set(n,q)}q.reset();if(n==='idle'||n==='talk'||n==='sit')q.time=Math.random()*c.duration;q.play();if(now)now.crossFadeTo(q,.28,false);now=q;name=n}if(now&&(n==='walk'||n==='run'))now.timeScale=Math.min(1.9,Math.max(.5,speed/(k.pace.get(n)||1.4)/form.tall))},
   dye(c){dye.value.set(c)},look(at){goal=at},talk(on){speaking=on},cast(on){skin.castShadow=on},
   update(dt,o={}){time+=dt;const f=name==='fly'?1:0;air+=(f-air)*Math.min(1,dt*4);lean.rotation.x=air*1.02;lean.position.y=air*.5*tall;lean.position.z=-air*.55*tall;
    if(person){const m=o.mover??carried(mine,{x:root.position.x,y:root.position.y,z:root.position.z,yaw:root.rotation.y,air:name==='leap'},dt);if(f){m.mode='held';m.pose={move:'fly',time:time%4,half:.2};m.hand=m.foot=null}
     performer?.step(m,!!o.free);layer?.restore();person.update(m,dt,{ground:o.ground??null},(o.far??0)>34?2:(o.far??0)>12?1:0);if(o.foot)heard(person.body,m,(w,k)=>{if(w==='step')o.foot!(k??0)});performer?.after(m,dt,o.carry)}else mixer.update(dt);
    if(o.carry)probe({x:root.position.x,y:root.position.y,z:root.position.z,yaw:root.rotation.y,speed:o.mover?.speed??o.pace??0},person?person.body.report.move:name??'');
    if((blink-=dt)<-.14)blink=1.6+Math.random()*4.5;face('blink',blink<0?Math.sin(Math.min(1,-blink/.14)*Math.PI):name==='meditate'?1:0);face('jaw',speaking?Math.max(0,Math.sin(time*11)*.35+Math.sin(time*17.3)*.3+.1):0);smile+=((speaking||goal?.75:.15)-smile)*Math.min(1,dt*2);face('smile',smile);
    let ty=0,tx=0;if(goal&&head){root.updateMatrixWorld();a.copy(goal);root.worldToLocal(a);head.getWorldPosition(b);root.worldToLocal(b);a.sub(b);if(a.z>-.2){ty=Math.max(-.95,Math.min(.95,Math.atan2(a.x,a.z)));tx=Math.max(-.4,Math.min(.4,-Math.atan2(a.y,Math.hypot(a.x,a.z))))}}turn+=(ty-turn)*Math.min(1,dt*4);nod+=(tx-nod)*Math.min(1,dt*4);
    if(head&&neck&&(Math.abs(turn)>.01||Math.abs(nod)>.01||air>.01)){swing(neck,Y,turn*.45);swing(head,Y,turn*.5);swing(head,X,nod-air*.75)}
    for(const t of tail){t.b.quaternion.copy(t.q);swing(t.b,Y,Math.sin(time*1.4-t.i*.8)*.13);swing(t.b,X,Math.sin(time*.9-t.i*.6)*.05)}
    if(wings.length){const beat=Math.sin(time*7.5);for(const w of wings){w.b.quaternion.copy(w.q);swing(w.b,Z,w.s*(air*(w.i===1?.55+beat*.62:w.i===2?-.25+Math.sin(time*7.5-.7)*.34:Math.sin(time*7.5-1.3)*.3)+(1-air)*Math.sin(time*1.1)*.02));if(w.i===1)swing(w.b,Y,-w.s*air*.7)}}
    void e},
   dispose(){ways?.();performer?.dispose();mixer.stopAllAction();mixer.uncacheRoot(inner);m.dispose();mats.delete(m);skin.skeleton.dispose()}};being.play('idle');return being;
 }
 return{make,dispose(){for(const f of files.values())void f.then(g=>g.traverse(o=>(o as THREE.Mesh).geometry?.dispose())).catch(()=>{});for(const m of mats)m.dispose()}};
}
export type Peoples=ReturnType<typeof makePeoples>;
