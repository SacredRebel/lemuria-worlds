// One living person: a skeleton that walks, talks, looks and stands on the ground, wearing as much detail as its distance needs.
// The skeleton comes with the far file and never changes; the detailed body is hung on it when someone comes close.
import {AnimationMixer,Box3,Group,LoopOnce,LoopRepeat,MathUtils,Matrix4,Mesh,Skeleton,SkinnedMesh,Sphere,Vector3,type AnimationAction,type AnimationClip,type Bone,type Material,type Object3D} from 'three';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {BodyLayer,type LayerInput} from './body-layer';
import {breathBody} from './breath-body';
import {dressPerson,type Dress} from './human-materials';
import {cadence,KIT_LOCO,KIT_LOOPS,KIT_PACE,paceOf,loadKitClips,locoWeights,type KitMove} from './motion-kit';
import {readGait,type Gait} from './gait';
import {fullPictures,fullPicturesAllowed,wearFull} from './full-pictures';
import {breathAt,BREATHS,carried,createMover,createPerson,LIBRARY,type Breath,type BreathNow,type Mover,type Person} from '../movement/index.mjs';
import {oldWalker} from './old-walker';
import {WAYS,wearWay} from './ways';
import {wearRobe,type Cut} from './robe';
import {defaultLook,loadPerson,personOf,type PersonLook} from './people';

export type Detail='near'|'mid'|'far'|'none';
/** Metres at which a body changes detail, with a margin so nobody flickers on the line. */
export const DETAIL={near:13,mid:38,far:170};
export function detailAt(d:number,was:Detail,k=1):Detail{const m=(v:number,inside:boolean)=>v*k*(inside?1.12:1);return d<m(DETAIL.near,was==='near')?'near':d<m(DETAIL.mid,was==='near'||was==='mid')?'mid':d<m(DETAIL.far,was!=='none')?'far':'none'}
/** Seconds between animation steps: every frame close by, 30 a second further off, 12 far away, 2 behind the camera. */
export const stepOf=(d:Detail,inView:boolean)=>!inView?.5:d==='near'?0:d==='mid'?1/30:1/12;

// Clips are made once per person and move, and shared by everyone who wears that person.
const clips=new Map<string,Promise<AnimationClip|undefined>>();
let line=Promise.resolve();
function clipFor(id:string,move:KitMove):Promise<AnimationClip|undefined>{
 const key=id+':'+move;let p=clips.get(key);
 if(!p){p=loadPerson(id,'far').then(g=>{
   // one at a time, a breath between, so a village waking up does not stop the picture
   const made=line.then(async()=>{const c=(await loadKitClips(clone(g.scene),personOf(id)!.sex,[move],g.scene))[move];await new Promise(r=>setTimeout(r,0));return c});line=made.then(()=>{},()=>{});return made});
  p.catch(()=>clips.delete(key));clips.set(key,p)}
 return p;
}
const BOUNDS=new Sphere(new Vector3(0,.95,0),1.35),unlit=(o:Object3D)=>{o.traverse(n=>{if(n instanceof SkinnedMesh){n.boundingSphere=BOUNDS.clone();n.boundingBox=new Box3(new Vector3(-1,-.2,-1),new Vector3(1,2.2,1))}})};

/** The old names of two moves the library calls otherwise. */
const NOW:Partial<Record<KitMove,string>>={turnLeft:'turnLeft90',turnRight:'turnRight90'};
/** Seconds of the captured sitters that a player waits for: they take their time (up to 5 s). */
const SEAT=2.3;

export class PersonBody{
 readonly group=new Group();readonly mixer:AnimationMixer;readonly layer:BodyLayer;detail:Detail='mid';
 private rig:Object3D;private bones=new Map<string,Bone>();private mid:Object3D[]=[];private far:Object3D[]=[];private near:SkinnedMesh[]|null=null;private asked=false;private dress:Dress;private nearDress:Dress|null=null;
 private acts=new Map<KitMove,AnimationAction>();private wanted=new Set<KitMove>();private w:Record<string,number>={};private act:AnimationAction|null=null;private base:AnimationAction|null=null;private after:KitMove|null=null;private leading:KitMove='walk';private owed=0;private gone=false;private full=false;private skeletons=new Set<Skeleton>();private was:LayerInput|null=null;
 /** The body on the movement kit; null with ?walker=old. */kit:Person|null=null;private mover:Mover|null=null;private rest:[Object3D,Object3D['position'],Object3D['quaternion']][]=[];
 get sex(){return personOf(this.look.id)!.sex}
 /** The move showing now, for checks. */
 showing='';
 private gaits=new Map<KitMove,Gait>();
 private constructor(public look:PersonLook,private scene:Object3D,public shadow:boolean,/** Also the moves that no world may use: for the page that shows them all. */private every=false){
  this.rig=clone(scene);this.group.add(this.rig);this.rig.updateMatrixWorld(true);unlit(this.rig);
  this.rig.traverse(o=>{if((o as Bone).isBone){this.bones.set(o.name,o as Bone);this.rest.push([o,o.position.clone(),o.quaternion.clone()])}const l=/^(Mid|Far)/.exec(o.name)??/^(Mid|Far)/.exec(o.parent?.name??'');if(o instanceof SkinnedMesh&&l){(l[1]==='Mid'?this.mid:this.far).push(o);this.skeletons.add(o.skeleton);o.castShadow=o.receiveShadow=shadow}});
  this.dress=dressPerson(this.rig);this.mixer=new AnimationMixer(this.rig);this.layer=new BodyLayer(this.group);this.wear(look);this.setDetail('mid');
 }
 static async make(look:PersonLook,shadow=false,moves:KitMove[]=['idle','stroll','walk'],every=false){const g=await loadPerson(look.id,'far'),p=new PersonBody(look,g.scene,shadow,every);if(p.kit){await p.kit.ready;await Promise.all(moves.map(m=>p.need(m)));return p}await Promise.all(moves.map(m=>p.need(m)));p.mixer.update(Math.random()*3);return p}
 /** Height, build and colours. */
 wear(look:PersonLook){this.look=look;if(this.kit)void wearWay(this.kit,look.way??WAYS[0].id);const size=look.height/this.tall();if(size!==this.rig.scale.x||!this.kit&&!oldWalker()){this.rig.scale.setScalar(size);this.measure()}this.dress.apply(look);this.nearDress?.apply(look);this.rig.traverse(o=>{if(o instanceof Mesh&&o.morphTargetDictionary&&'build'in o.morphTargetDictionary)o.morphTargetInfluences![o.morphTargetDictionary.build]=look.build})}
 /** The kit reads the resting skeleton, in this size. */
 private measure(){if(oldWalker())return;const g=this.group,up=g.parent,at=g.position.clone(),turn=g.rotation.clone(),was=this.kit?.body.report.move;up?.remove(g);for(const[o,p,q]of this.rest){o.position.copy(p);o.quaternion.copy(q)}
  g.position.set(0,0,0);g.rotation.set(0,0,0);g.updateMatrixWorld(true);this.kit=createPerson(g,{sex:this.sex,any:this.every});g.position.copy(at);g.rotation.copy(turn);up?.add(g);if(was)this.kit?.moves.get(was);if(this.kit&&this.look.way)void wearWay(this.kit,this.look.way)}
 private robe:SkinnedMesh|null=null;
 /** Clothes of the city over the body's own; null takes them off. */
 robed(cut:Cut|null){if(this.robe){this.robe.removeFromParent();this.robe.geometry.dispose();(this.robe.material as Material).dispose();this.robe.skeleton.dispose();this.robe=null}if(cut)this.robe=wearRobe(this.rig,this.mid as SkinnedMesh[],cut,this.shadow);for(const d of[this.dress,this.nearDress])d?.under(!!cut)}
 private height=0;private tall(){if(!this.height){const g=this.mid[0] as SkinnedMesh,b=new Box3();for(const m of[...this.mid,...this.far])b.union(new Box3().setFromBufferAttribute((m as Mesh).geometry.attributes.position as never));this.height=g?b.max.y:1.75}return this.height}
 /** Loads a move ahead of its use. */
 async need(m:KitMove){this.wanted.add(m);if(this.kit){await this.kit.moves.need(NOW[m]??m).catch(()=>{});return}const c=await clipFor(this.look.id,m);if(c&&!this.gone&&!this.acts.has(m)){if(KIT_PACE[m])this.gaits.set(m,readGait(c,()=>{const r=clone(this.scene);r.position.set(0,0,0);r.rotation.set(0,0,0);r.scale.setScalar(1);return r}));this.acts.set(m,this.mixer.clipAction(c))}}
 has(m:KitMove){return this.kit?this.kit.moves.has(NOW[m]??m):this.acts.has(m)}
 /** The same for a move that is only wished for: without a connection the body goes on as it is, and the move is asked for again later. */
 private wish(m:KitMove){return this.need(m).catch(()=>{setTimeout(()=>this.wanted.delete(m),5000)})}
 /** Seconds a move takes here. The captured sitters take their time (up to 5 s); a player would not wait for that. */
 lengthOf(m:KitMove){if(this.kit){const d=(this.kit.moves.get(NOW[m]??m)as{seconds:number}|null)?.seconds??0;return m==='sitDown'||m==='standUp'?Math.min(d,SEAT):d}const d=this.acts.get(m)?.getClip().duration??0;return m==='sitDown'||m==='standUp'?Math.min(d,2.3):d}
 setDetail(d:Detail){
  if(d==='near'&&!this.near){if(!this.asked){this.asked=true;void loadPerson(this.look.id,'near').then(g=>this.hang(g.scene)).catch(()=>{this.asked=false})}}
  if(d==='near'&&this.nearDress&&!this.full&&fullPicturesAllowed()){this.full=true;void fullPictures(this.look.id).then(f=>{if(f&&!this.gone)wearFull(this.nearDress!.materials,f)})}
  this.detail=d;const near=d==='near'&&this.near!==null;this.group.visible=d!=='none';for(const m of this.near??[])m.visible=near;for(const m of this.mid)m.visible=d==='mid'||(d==='near'&&!near);for(const m of this.far)m.visible=d==='far';
 }
 private hang(scene:Object3D){
  if(this.gone||this.near)return;const made:SkinnedMesh[]=[],holder=new Group();let skeleton:Skeleton|null=null;scene.updateMatrixWorld(true);
  scene.traverse(o=>{if(!(o instanceof SkinnedMesh))return;skeleton??=new Skeleton(o.skeleton.bones.map(b=>this.bones.get(b.name)??this.bones.values().next().value!),o.skeleton.boneInverses.map(m=>m.clone()));
   const m=new SkinnedMesh(o.geometry,o.material);m.name=o.name;m.morphTargetDictionary=o.morphTargetDictionary;m.morphTargetInfluences=o.morphTargetInfluences?.map(()=>0);m.castShadow=this.shadow;m.receiveShadow=this.shadow;holder.add(m);m.bind(skeleton,new Matrix4());made.push(m)});
  if(skeleton)this.skeletons.add(skeleton);unlit(holder);this.rig.add(holder);this.near=made;this.nearDress=dressPerson(holder);this.nearDress.under(!!this.robe);this.wear(this.look);this.layer.faces();this.setDetail(this.detail);
 }
 /** Plays a one-off or a held move on top of standing and walking; null goes back to them. */
 play(m:KitMove|null,then:KitMove|null=null,fade=.3){
  if(this.kit){const k=this.kit,body=k.body;if(!m){k.stop();return}const n=NOW[m]??m;if(LIBRARY[n]?.is!=='good'&&!n.startsWith('act-')||body.act?.t.name===n&&body.act.t.loop)return;const long=(k.moves.get(n)as{seconds:number}|null)?.seconds??0;k.play(n,{then:then?NOW[then]??then:null,half:Math.min(.2,fade*.6),speed:long?long/(this.lengthOf(m)||1):1});return}
  this.after=then;if(!m){this.act?.fadeOut(fade);this.act=null;return}
  const a=this.acts.get(m);if(!a){void this.wish(m).then(()=>{if(this.acts.has(m)&&!this.gone)this.play(m,then,fade)});return}
  if(this.act===a&&KIT_LOOPS.has(m))return;const loop=KIT_LOOPS.has(m);this.act?.fadeOut(fade);a.reset().setLoop(loop?LoopRepeat:LoopOnce,loop?Infinity:1);a.clampWhenFinished=true;a.setEffectiveTimeScale(a.getClip().duration/(this.lengthOf(m)||1)).setEffectiveWeight(1).fadeIn(fade).play();this.act=a;
 }
 /** Breathes a pattern of movement/breath.mjs over its held move; null stops. Nobody breathes visibly unless asked. */
 breathe(id:string|null){
  const b=BREATHS.find(x=>x.id===id)??null,k=this.kit;if(b===(this.breathing?.b??null))return;
  this.breathing=b&&k?{b,t:0,w:0}:null;this.breath=null;for(const d of[this.dress,this.nearDress])d?.breath(0,0);
  if(!k)return;if(!b||b.base==='idle')k.stop();else k.play(b.base,{hold:true});
 }
 private breathing:{b:Breath;t:number;w:number}|null=null;/** Where the breath stands, for a guide. */breath:BreathNow|null=null;
 private breatheStep(dt:number){
  const s=this.breathing!,k=this.kit!;s.t+=dt;s.w=Math.min(1,s.w+dt/.8);const now=this.breath=breathAt(s.b,s.t);
  // lying: the first moment of getting up is lying flat on the back
  if(s.b.base==='laytoidle'&&k.body.act?.t.name==='laytoidle')k.body.time=0;
  for(const d of[this.dress,this.nearDress])d?.breath(now.belly*s.w,now.chest*s.w,s.b.base==='laytoidle'?this.group.position.y+.004:undefined);
  breathBody(this.layer,n=>this.bones.get(n)!,s.b,now,this.look.height/1.75,s.w*s.w*(3-2*s.w),(this.nearDress??this.dress).front);
  if(s.b.eyes){this.layer.shape('eyeBlinkLeft',s.w);this.layer.shape('eyeBlinkRight',s.w)}
  if(now.mouth)this.layer.shape('viseme_aa',now.mouth);
 }
 get acting():string|null{return this.kit?this.kit.body.acting:this.act?.getClip().name??null}
 /** One step. `speed` in m/s picks and paces the walk; `state` covers crouching and jumping. */
 update(dt:number,o:LayerInput&{state?:'ground'|'crouch'|'jumpStart'|'jumpAir'|'jumpLand';inView?:boolean;/** Where the world has its own mover; else the body reads from its place how it moves. */mover?:Mover}){
  if(this.detail==='none')return;this.owed+=dt;if(this.owed<stepOf(this.detail,o.inView??true))return;dt=Math.min(this.owed,.5);this.owed=0;
  this.layer.restore();if(this.kit){this.live(dt,o);return}
  const state=o.state??'ground',fam=state==='crouch'?'crouch':state==='ground'?'ground':null;
  if(this.act&&this.act.loop===LoopOnce&&this.act.time>=this.act.getClip().duration-.2){if(this.after)this.play(this.after);else this.play(null)}
  const jump=fam?null:this.acts.get(state as KitMove)??null;if(!fam&&!jump&&!this.wanted.has(state as KitMove))void this.wish(state as KitMove);
  if(jump!==this.base){this.base?.fadeOut(.16);if(jump){jump.reset().setLoop(LoopOnce,1).setEffectiveWeight(1).fadeIn(.12).play();jump.clampWhenFinished=true}this.base=jump}
  const points=fam?KIT_LOCO[fam]:[],target=fam&&!this.act?locoWeights(points,o.speed<.08?0:o.speed):{},rate=1-Math.exp(-9*dt);let lead:AnimationAction|null=null,best=0;const mix:{weight:number;pace:number;seconds:number}[]=[];
  for(const[n]of[...KIT_LOCO.ground,...KIT_LOCO.crouch]){
   if((target[n]??0)>.01&&!this.wanted.has(n))void this.wish(n);const a=this.acts.get(n);if(!a)continue;const w=this.w[n]=(this.w[n]??0)+((target[n]??0)-(this.w[n]??0))*rate;
   if(w<.004&&!target[n]){if(a.isRunning())a.stop();this.w[n]=0;continue}if(!a.isRunning())a.reset().setLoop(LoopRepeat,Infinity).play();a.setEffectiveWeight(w);
   const pace=this.gaits.get(n)?.pace||paceOf(n,this.sex);mix.push({weight:w,pace:pace??0,seconds:a.getClip().duration});if(w>best){best=w;if(pace){lead=a;this.leading=n}this.showing=n}
  }
  // One step rate for all of them, from the length of the blended stride.
  const beat=cadence(mix,o.speed,this.rig.scale.y);if(beat)for(const[n]of[...KIT_LOCO.ground,...KIT_LOCO.crouch]){const a=this.acts.get(n);if(a?.isRunning()&&KIT_PACE[n])a.setEffectiveTimeScale(beat*a.getClip().duration)}
  if(lead)for(const[n]of[...KIT_LOCO.ground,...KIT_LOCO.crouch]){const a=this.acts.get(n);if(a&&a!==lead&&a.isRunning()&&KIT_PACE[n])a.time=(((lead as AnimationAction).time/(lead as AnimationAction).getClip().duration-(this.gaits.get(this.leading)?.phase??0)+(this.gaits.get(n)?.phase??0)+2)%1)*a.getClip().duration}
  if(this.act)this.showing=this.act.getClip().name;else if(jump)this.showing=state;
  this.mixer.update(dt);if(this.detail!=='far'){this.was=o;this.layer.update(dt,{...o,planted:o.planted&&!/^sit|^stand|^dance|^jump/.test(this.showing)})}else this.was=null;
 }
 /** On the movement kit: the group stands where the world put it, and the body finds the steps for that. */
 private live(dt:number,o:Parameters<PersonBody['update']>[1]){
  const k=this.kit!,g=this.group,m=o.mover??carried(this.mover??=createMover(g.position.x,g.position.y,g.position.z,g.rotation.y),{x:g.position.x,y:g.position.y,z:g.position.z,yaw:g.rotation.y,air:o.state==='jumpStart'||o.state==='jumpAir',crouch:o.state==='crouch'},dt);
  const r=o.reach,hand=r?[0,1].map(i=>(i?'Right':'Left')===r.side?{x:r.at.x,y:r.at.y,z:r.at.z,w:r.weight,rate:6}:null):undefined;
  k.update(m,dt,{ground:o.ground??null,look:o.look,hand},this.detail==='near'?0:this.detail==='mid'?1:2);this.showing=k.body.report.move;
  if(this.detail!=='far'){this.was=o;this.layer.update(dt,{...o,face:true});if(this.breathing)this.breatheStep(dt)}else this.was=null;
 }
 dispose(){this.gone=true;this.robed(null);this.mixer.stopAllAction();this.mixer.uncacheRoot(this.rig);this.group.removeFromParent();for(const s of this.skeletons)s.dispose();for(const m of[...this.dress.materials,...(this.nearDress?.materials??[])])m.dispose()}
}
