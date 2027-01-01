// The horse or the winged animal under another traveller. Loaded only when somebody near really rides.
import {Group,Matrix4,Mesh,Vector3,type Object3D} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {AT} from '../../movement/bones.mjs';
import {BEASTS,type Flight} from '../../avatar-pack/sky';
import {RIDE} from '../../worlds/living-earth/kit/ride';
import {Horse,HORSE_FILE} from '../../worlds/living-earth/kit/horse';
import type {PersonBody} from '../../avatar-pack/person-body';
type At={x:number;y:number;z:number;yaw:number;speed:number};
/** While somebody flies, the number of their move says on whom. */
export const beastNumber=(id:string)=>BEASTS.findIndex(b=>b.id===id)+1;
export class Beast{
 readonly root=new Group();private horse:Horse|null=null;private wild:Awaited<ReturnType<typeof import('../../avatar-pack/Skyride').mountOf>>|null=null;private gone=false;private last:At|null=null;private roll=0;private pitch=0;private M=new Matrix4();private v=new Vector3();private lift=0;private beast=BEASTS[3];private hands=[new Vector3(),new Vector3()];
 constructor(readonly kind:'horse'|'wings',number:number,shadow:boolean){
  this.root.rotation.order='YXZ';const fail=(e:Error)=>console.warn('The mount could not load: '+e.message);this.beast=BEASTS[number-1]??BEASTS[3];
  if(kind==='horse')void new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(HORSE_FILE).then(g=>{if(this.gone)return;this.horse=new Horse(g,[],shadow);this.root.add(this.horse.root)},fail);
  else void import('../../avatar-pack/Skyride').then(m=>m.mountOf(this.beast.id)).then(m=>{if(this.gone){m.dispose();return}if(!shadow)m.root.traverse(o=>{if(o instanceof Mesh)o.castShadow=false});this.wild=m;this.root.add(m.root)},fail);
 }
 get ready(){return Boolean(this.horse||this.wild)}
 /** Puts the animal under the traveller and says where the rider's own frame goes. */
 step(at:At,dt:number):{x:number;y:number;z:number;pitch:number;roll:number}{
  const w=this.last,gone=w?Math.hypot(at.x-w.x,at.z-w.z):0,turned=w?Math.atan2(Math.sin(at.yaw-w.yaw),Math.cos(at.yaw-w.yaw))/Math.max(dt,.001):0,up=w?(at.y-w.y)/Math.max(dt,.001):0,v=Math.min(40,gone/Math.max(dt,.001)),e=1-Math.exp(-4*dt);this.last={...at};
  if(this.kind==='horse'){this.root.position.set(at.x,at.y,at.z);this.root.rotation.set(0,at.yaw,0);this.horse?.move(gone>3?0:gone,Math.min(at.speed,12),dt);return{x:at.x,y:at.y+RIDE.seat+(this.horse?.bob??0),z:at.z,pitch:0,roll:0}}
  this.roll+=(Math.max(-.7,Math.min(.7,-turned*.55))-this.roll)*e;this.pitch+=(Math.max(-.6,Math.min(.5,Math.atan2(up,Math.max(4,v))))-this.pitch)*e;const fly:Flight={x:at.x,y:at.y,z:at.z,yaw:at.yaw,pitch:this.pitch,roll:this.roll,v,vy:up,mode:v>.8||Math.abs(up)>.3?'air':'ground',beat:Math.max(.1,Math.min(1,.35+up*.18+(v<9?.4:0))),t:1};
  // What travels is the rider's place; the animal hangs under it.
  this.root.rotation.set(-this.pitch,at.yaw,this.roll);this.root.position.set(at.x,at.y,at.z);this.root.updateMatrixWorld(true);if(this.wild){this.wild.update(fly,this.beast,dt,false);this.wild.seat(this.M);this.v.setFromMatrixPosition(this.M).applyQuaternion(this.root.quaternion);this.lift=this.v.y;this.root.position.sub(this.v);this.root.updateMatrixWorld(true)}
  return{x:at.x,y:at.y,z:at.z,pitch:-this.pitch,roll:this.roll};
 }
 /** The reins end in the rider's hands. */
 reins(b:PersonBody){const h=this.horse??this.wild,bones=b.kit?.rig.bones as Object3D[]|undefined;if(!bones||!h?.hold)return;this.root.updateMatrixWorld(true);b.group.updateMatrixWorld(true);h.hold([bones[AT.LeftHand].getWorldPosition(this.hands[0]),bones[AT.RightHand].getWorldPosition(this.hands[1])])}
 dispose(){this.gone=true;this.root.removeFromParent();this.horse?.dispose();this.wild?.dispose()}
}
