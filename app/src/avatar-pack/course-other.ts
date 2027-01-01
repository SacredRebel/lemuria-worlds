// The ready-made mover beside ours on the practice course: three-player-controller 0.6.3 (MIT) with its own feet, camera left to the
// course. Fetched only when somebody switches it on; no world uses it. What came of the comparison: docs/tasks/done/M1.md.
import {Group,Vector3,type PerspectiveCamera,type Scene} from 'three';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {playerController} from 'three-player-controller';
import {FootIK} from 'three-player-controller/foot-ik';
import {TABLE,type Mover} from '../movement/index.mjs';
import {loadKitClips} from './motion-kit';
import {dressPerson} from './human-materials';
import {loadPerson,personOf,type PersonLook} from './people';

export type OtherMover={step:(i:{x:number;z:number;yaw:number;run:boolean;jump:boolean},dt:number)=>void;place:()=>{x:number;y:number;z:number;yaw:number};dispose:()=>void};
export async function otherMover({look,scene,camera,solid,at}:{look:PersonLook;scene:Scene;camera:PerspectiveCamera;solid:Group;at:Mover}):Promise<OtherMover>{
 const g=await loadPerson(look.id,'far'),model=clone(g.scene),clips=await loadKitClips(clone(g.scene),personOf(look.id)!.sex,['idle','walk','jog','jumpStart','jumpAir','jumpLand'],g.scene),animations=Object.values(clips).filter(c=>c!==undefined);
 const dress=dressPerson(model);dress.apply(look);model.traverse(o=>{const l=/^(Mid|Far)/.exec(o.name);if(l)o.visible=l[1]==='Mid';o.frustumCulled=false;o.castShadow=true});
 const player=new playerController(),before=new Set(scene.children);
 await player.init({scene,camera,controls:{enabled:false,target:new Vector3(),update(){}},manageCamera:false,bindKeyboardEvents:false,bindLookEvents:false,isShowMobileControls:false,initPos:new Vector3(at.x,at.y+1,at.z),
  playerModelConfig:{model,animations,/* it counts in centimetres: a person of 180, made smaller by scale */scale:.01,idleAnim:'idle',walkAnim:'walk',runAnim:'jog',jumpAnim:['jumpStart','jumpAir','jumpLand'],headBoneName:'Head',gravity:-TABLE.gravity*100,speed:TABLE.walk*100,runSpeed:TABLE.run*100,jumpHeight:Math.sqrt(2*TABLE.gravity*TABLE.jump)*100},
  colliders:[{motion:'static',shape:{kind:'mesh',source:solid},useWorker:false}]});
 const legs=(s:string)=>({upper:s+'UpLeg',lower:s+'Leg',foot:s+'Foot',toe:s+'ToeBase'});
 player.use(new FootIK({skeleton:{hips:'Hips',legs:{left:legs('Left'),right:legs('Right')}},predictivePlacement:true,straightPoleEnabled:true}));
 const w=new Vector3(),f=new Vector3();
 return{step:(i,dt)=>{const s=Math.sin(i.yaw),c=Math.cos(i.yaw);player.setInput({moveX:i.x*c-i.z*s,moveY:-(i.z*c+i.x*s),shift:i.run,jump:i.jump});void player.update(dt)},
  place:()=>{const m=player.getPlayerModel()!;m.getWorldPosition(w);m.getWorldDirection(f);return{x:w.x,y:w.y,z:w.z,yaw:Math.atan2(f.x,f.z)}},
  dispose:()=>{player.destroy();for(const o of[...scene.children])if(!before.has(o)&&(o===model||o.children.includes(model)))scene.remove(o);model.removeFromParent();dress.materials.forEach(m=>m.dispose())}};
}
