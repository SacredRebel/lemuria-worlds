import {WorkProp} from './work-props';
import {isWorldInputPaused} from '../plugs/world-input';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AnimationMixer, Bone, Group, MathUtils, Mesh, LoopOnce, LoopRepeat, Quaternion, SkinnedMesh, Vector3, type Skeleton, type AnimationAction } from 'three';
import {expressionOffset} from './stock-preset.mjs';
import {posedBox} from './posed-box';
import {bodyStep} from './body-step';
import {probe} from './probe';
import {strideSpeed} from './stride';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { useHumanAvatar } from './HumanAvatarContext';
import type {PilotClip} from './avatar-pilot.mjs';
import type { Position } from './higher-self';
import { saddle } from './saddle';
import type { BodyMotion } from './Character';
import {KIT_LATER,KIT_LOCO,KIT_LOOPS,KIT_PACE,paceOf,kitSexOf,loadKitClips,locoWeights,type KitDrive,type KitMove} from './motion-kit';
import {BodyLayer,type LayerInput} from './body-layer';
import {dressPerson} from './human-materials';
import {lookFor,personOf,watchPersonLook} from './people';

const pitch = new Vector3(1, 0, 0);

const LIVE_CLIP: Record<string,string|undefined> = {sit:'Sit',wave:'Wave',heart:'HeartGreeting',dance:'Dance'};
export function HumanModel({ bend, position = { x: 0, z: 0 }, animated = false, sprint = false, worldAction = 'Idle', controlledInput=false, onRenderedPosition, motion, act, kit, sense }: {
  /** What the body can sense: the ground under its feet, whom to look at, what to touch, its own voice. Without it the body still blinks and looks about. */
  sense?:{readonly current:Partial<LayerInput>};
  /** What a live player is doing while standing still: 'sit', 'wave', 'heart' or 'dance'. */
  act?: {readonly current: string};
  bend?:()=>number;
  position?: Position;
  animated?: boolean;
  sprint?: boolean;
  worldAction?: PilotClip;
  controlledInput?:boolean;
  onRenderedPosition?:(p:Position)=>void;
  motion?:BodyMotion;
  /** Drives the motion-kit clips (Ready Player Me mocap) instead of the model's own; loaded on first use. */
  kit?:KitDrive;
}) {
  const { model,previewAction,stockPreset } = useHumanAvatar();
  const root = useRef<Group>(null);
  const tool=useMemo(()=>new WorkProp(),[]);useEffect(()=>()=>tool.dispose(),[tool]);
  const initial = useRef<[number,number,number]>([position.x,0,position.z]);
  const active = useRef<AnimationAction | null>(null);
  const gait = useRef({ phase: 0, stride: 0 });
  const swing = useMemo(() => new Quaternion(), []);
  const canvas = useThree(state => state.gl.domElement);
  const observed = useRef({clip: '', pose: '', changed: false, walkFrames: 0});

  const prepared = useMemo(() => {
    if (!model) return null;
    const object = clone(model.gltf.scene);
    const box = posedBox(object);
    const scale = 1.8 / box.getSize(new Vector3()).y;
    const center = box.getCenter(new Vector3());
    object.scale.multiplyScalar(scale);
    object.position.sub(new Vector3(center.x, box.min.y, center.z).multiplyScalar(scale));

    const holder = new Group(); holder.add(object);
    const person = personOf(model.stockId), dress = person ? dressPerson(object) : null;
    const layer = new BodyLayer(holder);
    const mixer = new AnimationMixer(object);
    const limbs: { bone: Bone; rest: Quaternion; side: number; joint: 'arm' | 'thigh' | 'knee' }[] = [];
    let chest: { bone: Bone; rest: Quaternion } | undefined;
    object.traverse(bone => {
      if (!(bone instanceof Bone)) return;
      const name = bone.name.toLowerCase().replace(/[^a-z]/g, '');
      const side = name.includes('left') || name.startsWith('bipl') ? 1
        : name.includes('right') || name.startsWith('bipr') ? -1 : 0;
      if (!chest && /(?:spine1|chest)$/.test(bone.name.toLowerCase().replace(/[^a-z0-9]/g, ''))) {
        chest = { bone, rest: bone.quaternion.clone() };
      }
      const joint = /(?:upleg|thigh)$/.test(name) ? 'thigh'
        : /(?:lowerleg|calf|leg)$/.test(name) ? 'knee'
        : name.endsWith('arm') && !name.endsWith('forearm') ? 'arm' : null;
      if (side && joint) limbs.push({ bone, rest: bone.quaternion.clone(), side, joint });
    });
    const morphs:{mesh:Mesh;index:number;name:string;previous:number}[]=[];
    object.traverse(o=>{if(!(o instanceof Mesh)||!o.morphTargetDictionary||!o.morphTargetInfluences)return;for(const name of ['mouthSmileLeft','mouthSmileRight','browInnerUp']){const index=o.morphTargetDictionary[name];if(index!==undefined)morphs.push({mesh:o,index,name,previous:o.morphTargetInfluences[index]??0})}});
    const actions=new Map(model.gltf.animations.map(clip=>[clip.name.toLowerCase(),mixer.clipAction(clip)]));
    function action(pattern: RegExp) {
      const clip = model.gltf.animations.find(candidate => pattern.test(candidate.name));
      return clip ? mixer.clipAction(clip) : null;
    }
    const poseBones: Bone[] = [], poseMeshes: Mesh[] = [];
    object.traverse(node => { if (node instanceof Bone) poseBones.push(node); if (node instanceof Mesh && node.morphTargetInfluences) poseMeshes.push(node); });
    // Convert character-space pitch to each parent bone's rest frame once.
    const flex:Record<string,number>={LeftUpLeg:-1,RightUpLeg:-1,LeftLeg:2,RightLeg:2,
      LeftFoot:-1,RightFoot:-1,Spine:.42};
    const joints=poseBones.filter(b=>Object.prototype.hasOwnProperty.call(flex,b.name)).map(bone=>{
      const axis=pitch.clone().applyQuaternion(bone.parent!.getWorldQuaternion(new Quaternion()).invert());
      return {bone,axis,weight:flex[bone.name],base:new Quaternion()};
    });
    const walk = action(/walk/i), run = action(/run|jog/i);
    const feet = poseBones.filter(b => /foot$/i.test(b.name));
    return { joints, saddle: motion ? saddle(object) : null, angle:0, holder, layer, dress, person, object, mixer, limbs, chest, morphs, actions, poseBones, poseMeshes, idle: action(/idle|stand/i), walk, run, walkSpeed: motion ? strideSpeed(object, mixer, walk, feet) : 0, runSpeed: motion ? strideSpeed(object, mixer, run, feet) : 0 };
  }, [model, !motion]);// eslint-disable-line react-hooks/exhaustive-deps

  // One of Lemuria's people: height, build and colours follow the wardrobe at once.
  const [height,setHeight]=useState(1.8);
  useEffect(()=>{if(!prepared?.person||!prepared.dress){setHeight(1.8);return}const wear=()=>{const l=lookFor(prepared.person!.id);prepared.dress!.apply(l);setHeight(l.height);prepared.object.traverse(o=>{if(o instanceof Mesh&&o.morphTargetDictionary&&'build'in o.morphTargetDictionary&&o.morphTargetInfluences)o.morphTargetInfluences[o.morphTargetDictionary.build]=l.build})};wear();return watchPersonLook(wear)},[prepared]);
  // The motion kit: mocap clips retargeted onto this body, loaded lazily the first time a kit driver asks.
  const [kitMade,setKitMade]=useState<{of:unknown;acts:Map<string,AnimationAction>}|null>(null);
  // Only the moves made for the body on screen: for a frame or two after the body changes the old ones are still here, and
  // playing one of those on its emptied mixer throws.
  const kitActs=kitMade&&kitMade.of===prepared?kitMade.acts:null;
  const kitPlay=useRef<{base:AnimationAction|null;act:AnimationAction|null;actId:number;w:Record<string,number>}>({base:null,act:null,actId:0,w:{}});
  // A world that only says where the body is and how fast (`motion`) gets the captured walk, jog and run as well; standing and
  // gestures stay the model's own. Without this only the village walked well and every other world kept the stiff stock walk.
  const auto=useRef<{base:KitMove;act:KitMove|null;actId:number;speed:number}>({base:'idle',act:null,actId:0,speed:0});
  const own=!kit&&Boolean(motion)&&Boolean(prepared?.idle),wantKit=Boolean(kit)||own;
  useEffect(()=>{
    setKitMade(null);kitPlay.current={base:null,act:null,actId:kit?.current.actId??0,w:{}};
    if(!wantKit||!prepared||!model)return;let live=true;
    loadKitClips(prepared.object,kitSexOf(model),own?['walk','jog','run']:undefined,model.gltf.scene).then(clips=>{if(!live)return;const m=new Map<string,AnimationAction>();for(const[k,clip]of Object.entries(clips))if(clip)m.set(k,prepared.mixer.clipAction(clip));if(own){for(const[k,a]of prepared.actions)m.set('own:'+k,a);m.set('idle',prepared.idle!)}setKitMade({of:prepared,acts:m})})
      .catch(e=>console.warn('Motion kit unavailable; the body keeps its own moves.',e));
    return()=>{live=false};
  },[wantKit,own,prepared,model]);// eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    active.current = null;
    gait.current = { phase: 0, stride: 0 };
    observed.current = {clip: '', pose: '', changed: false, walkFrames: 0};
    return () => {
      for (const key of ['renderedAvatar','renderedClip','renderedClipTime','renderedPoseChanged','renderedWalkFrames','renderedX','renderedZ','renderedAt']) delete canvas.dataset[key];
      if (!prepared) return;
      prepared.mixer.stopAllAction();
      prepared.mixer.uncacheRoot(prepared.object);
      // SkeletonUtils clones own their skeletons; geometry/materials remain provider-owned.
      prepared.dress?.materials.forEach(m => m.dispose());
      const skeletons = new Set<Skeleton>();
      prepared.object.traverse(node => { if (node instanceof SkinnedMesh) skeletons.add(node.skeleton); });
      skeletons.forEach(skeleton => skeleton.dispose());
    };
  }, [prepared, canvas]);

  /** A move nobody has used yet: fetched once, then played if nothing else was asked for meanwhile. */
  function fetchMove(m:KitMove){const at=prepared,mine=kit!.current.actId;if(!at||!model)return;
    // made on a copy: the body on screen is in the middle of moving
    void loadKitClips(clone(model.gltf.scene),kitSexOf(model),[m],model.gltf.scene).then(c=>{if(!c[m]||kitMade?.of!==at)return;kitMade.acts.set(m,at.mixer.clipAction(c[m]!));const d=kit!.current;if(d.actId===mine){d.act=m;d.actId++}}).catch(()=>{})}
  /** One frame of the kit: an act on top while it plays, else the ground/crouch moves blended by speed (idle-walk-jog-run on
   *  a 1D tree, each clip paced to its natural speed and phase-locked so the feet stay in step), else a one-off base (jump). */
  function kitStep(fallback:AnimationAction|null,dt:number){
    const d:{base:KitMove;act:KitMove|null;actId:number;speed:number}=kit?.current??auto.current,acts=kitActs!,k=kitPlay.current;
    const fam=d.base==='crouchIdle'||d.base==='crouchWalk'?'crouch':d.base==='idle'||d.base==='walk'||d.base==='jog'||d.base==='run'?'ground':null;
    const want=k.act||fam?null:acts.get(d.base)??acts.get('idle')??fallback;
    if(d.act&&d.actId!==k.actId&&!acts.has(d.act)&&KIT_LATER.has(d.act)){fetchMove(d.act);d.act=null;k.actId=d.actId}
    if(d.actId!==k.actId){k.actId=d.actId;const a=d.act?acts.get(d.act):undefined;
      if(a){const loop=KIT_LOOPS.has(d.act!);k.act?.fadeOut(.1);a.reset().setLoop(loop?LoopRepeat:LoopOnce,loop?Infinity:1);a.clampWhenFinished=true;a.setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(.12).play();k.base?.fadeOut(.12);k.base=null;k.act=a}}
    if(k.act&&(d.act===null||(k.act.loop===LoopOnce&&k.act.time>=k.act.getClip().duration-.12))){k.act.fadeOut(.22);k.act=null}
    if(want!==k.base){k.base?.fadeOut(.2);if(want){const once=/^(jump|own:(?!idle|walk|dance|run|meditation|speak))/.test(d.base);want.reset().setLoop(once?LoopOnce:LoopRepeat,once?1:Infinity);want.clampWhenFinished=once;want.setEffectiveWeight(1).fadeIn(.2).play()}k.base=want}
    // the blend tree: target weights by speed in the base's family, nothing while an act or a jump has the body
    const target=fam&&!k.act?locoWeights(KIT_LOCO[fam],fam==='ground'&&d.base==='idle'?0:d.speed>.1?d.speed:0):{};
    const rate=1-Math.exp(-12*dt);let lead:AnimationAction|null=null,lw=0;
    for(const[name]of[...KIT_LOCO.ground,...KIT_LOCO.crouch]){
      const a=acts.get(name);if(!a)continue;
      const w=k.w[name]=(k.w[name]??0)+((target[name]??0)-(k.w[name]??0))*rate;
      if(w<.003&&!target[name]){if(a.isRunning())a.stop();k.w[name]=0;continue}
      if(!a.isRunning())a.reset().setLoop(LoopRepeat,Infinity).play();
      a.setEffectiveWeight(w);
      const pace=paceOf(name as KitMove,kitSexOf(model!));
      a.setEffectiveTimeScale(pace&&d.speed>.1?MathUtils.clamp(d.speed/pace,.5,1.8):1);
      if(pace&&w>lw){lw=w;lead=a}
    }
    if(lead)for(const[name]of[...KIT_LOCO.ground,...KIT_LOCO.crouch]){ // phase-lock the other travelling clips to the strongest
      const a=acts.get(name);if(!a||a===lead||!a.isRunning()||!KIT_PACE[name as keyof typeof KIT_PACE])continue;
      const l=lead as AnimationAction;a.time=(l.time/l.getClip().duration%1)*a.getClip().duration;
    }
    return k.act??k.base??lead??fallback;
  }

  useFrame(({ clock }, delta) => {
    const group = root.current;
    if (!group || !prepared) return;
    if(controlledInput&&isWorldInputPaused())return;
    // Real elapsed time, so the body keeps up with the explorer and the walk/run clips play at true speed on slow
    // frames (software rendering, 2-5 fps phones). Clamping every frame to 50 ms left the body metres behind the
    // simulated position and played the clips at a tenth of their speed (sliding feet). A stall longer than
    // STALL_FRAME (tab switch, GC pause) advances only STALL_STEP, matching the Sanctuary locomotion integrator.
    const dt = bodyStep(delta);
    const dx = position.x - group.position.x;
    const dz = position.z - group.position.z;
    const live = motion?.current;
    const moving = live ? live.speed > .12 : animated && Math.hypot(dx, dz) > 0.035;
    const running = live ? live.speed > 3.1 : moving && sprint;
    if (live) { group.position.set(live.x, live.y, live.z); group.rotation.set(live.lean?.x ?? 0, live.yaw, live.lean?.z ?? 0, 'YXZ'); }
    else {
      group.position.x = MathUtils.damp(group.position.x, position.x, running ? 12 : 9, dt);
      group.position.z = MathUtils.damp(group.position.z, position.z, running ? 12 : 9, dt);
    }
    onRenderedPosition?.({x:group.position.x,z:group.position.z});
    if (moving && !live) {
      const angle = Math.atan2(dx, dz) - group.rotation.y;
      group.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-14 * dt));
    }

    const movement = running ? prepared.run ?? prepared.walk : prepared.walk;
    for(const m of prepared.morphs)if(m.mesh.morphTargetInfluences)m.mesh.morphTargetInfluences[m.index]=m.previous;
    const kitOn=Boolean(wantKit&&kitActs);
    if(own){const stand='own:'+(LIVE_CLIP[act?.current??'']??worldAction).toLowerCase();auto.current.speed=live?.speed??0;auto.current.base=moving?'walk':stand!=='own:idle'&&kitActs?.has(stand)?stand as KitMove:'idle'}
    // The body's own move started while the kit loaded; let it go, or it blends 50/50 with every kit clip.
    if(kitOn&&active.current){active.current.fadeOut(.2);active.current=null}
    const next = kitOn ? kitStep(prepared.idle,dt) : moving ? movement ?? prepared.idle : animated ? prepared.actions.get((LIVE_CLIP[act?.current??'']??worldAction).toLowerCase())??prepared.idle : prepared.actions.get(previewAction.toLowerCase())??prepared.idle;
    if (!kitOn && next !== active.current) {
      active.current?.fadeOut(0.18);
      if(next){const loop=/^(idle|walk|dance|run|meditation|speak)$/i.test(next.getClip().name);next.reset().setEffectiveWeight(1).setLoop(loop?LoopRepeat:LoopOnce,loop?Infinity:1);next.clampWhenFinished=!loop;next.fadeIn(.18).play()}
      active.current = next;
    }
    const natural = next === prepared.walk ? prepared.walkSpeed : next === prepared.run ? prepared.runSpeed : 0;
    if(!kitOn)next?.setEffectiveTimeScale(live && moving && natural > .2 ? MathUtils.clamp(live.speed / natural, .4, 2.4) : running && next === prepared.walk ? 1.55 : 1);
    // Undone in the reverse order of how it was put on: the seat last, so it goes first.
    prepared.saddle?.undo();
    prepared.layer.restore();
    // Restore the previous sample before the mixer runs, even for unchanged tracks.
    if(prepared.angle)for(const j of prepared.joints)j.bone.quaternion.copy(j.base);
    prepared.mixer.update(dt);

    for(const m of prepared.morphs){const values=m.mesh.morphTargetInfluences;if(!values)continue;m.previous=values[m.index]??0;if(stockPreset&&model?.stockId===stockPreset.stockId)values[m.index]=MathUtils.clamp(m.previous+expressionOffset(m.name,stockPreset),0,1)}
    if (!kitOn && animated && !prepared.walk && !prepared.run) {
      gait.current.phase += dt * (running ? 13 : 8);
      gait.current.stride = MathUtils.damp(gait.current.stride, moving ? (running ? 0.54 : 0.32) : 0, 12, dt);
      for (const limb of prepared.limbs) {
        const swingPhase = Math.sin(gait.current.phase) * limb.side;
        const bend = limb.joint === 'knee' ? Math.max(0, -swingPhase) * 0.7
          : limb.joint === 'arm' ? -swingPhase * 0.65 : swingPhase;
        const angle = bend * gait.current.stride;
        limb.bone.quaternion.copy(limb.rest).multiply(swing.setFromAxisAngle(pitch, angle));
      }
    }
    if (!next && prepared.chest) {
      const { bone, rest } = prepared.chest;
      const breath = Math.sin(clock.elapsedTime * 2.2) * 0.012;
      bone.quaternion.copy(rest).multiply(swing.setFromAxisAngle(pitch, breath + gait.current.stride * 0.12));
    }
    if(!(kitOn&&kit)&&(prepared.angle||bend)){
      const target=prepared.joints.length===7?(bend?.()??0):0;
      const angle=MathUtils.damp(prepared.angle,target,25,dt);
      prepared.angle=angle<.001?0:angle;
      for(const j of prepared.joints){
        j.base.copy(j.bone.quaternion);
        j.bone.quaternion.premultiply(swing.setFromAxisAngle(j.axis,j.weight*prepared.angle));
      }
      group.position.y=(live?.y??0)-.84*(1-Math.cos(prepared.angle));
    }
    const feel=sense?.current;
    prepared.layer.update(dt,{...feel,speed:live?live.speed:0,planted:Boolean(feel?.planted&&feel.ground)&&!/^(sit|stand|dance|jump|swim)/i.test(next?.getClip().name??'')});
    if(kit?.current.seat)prepared.saddle?.sit(kit.current.seat,group);
    tool.update(prepared.object,kit?.current.workProp??null);
    // Observe the actual cloned skeleton/morph state after the mixer advances, not the selected UI button.
    const sample = observed.current, played = next?.getClip().name ?? '', clip = own ? ({walk:'Walk',jog:'Run',run:'Run'} as Record<string,string>)[played] ?? played : played;
    if (sample.clip !== clip) { sample.clip = clip; sample.pose = ''; sample.changed = false; }
    if (next && next.getEffectiveWeight() > .5 && !sample.changed) {
      const values = prepared.poseBones.flatMap(b => [...b.position.toArray(), ...b.quaternion.toArray(), ...b.scale.toArray()]);
      for (const mesh of prepared.poseMeshes) values.push(...(mesh.morphTargetInfluences ?? []));
      const pose = values.map(value => value.toFixed(4)).join(',');
      if (sample.pose && pose !== sample.pose) sample.changed = true;
      sample.pose = pose;
    }
    if (moving && next && /^(walk|run)$/i.test(clip) && next.time > 0) sample.walkFrames++;
    canvas.dataset.renderedAvatar = model?.name ?? '';
    canvas.dataset.renderedClip = clip;
    canvas.dataset.renderedClipTime = String(next?.time ?? 0);
    canvas.dataset.renderedPoseChanged = String(sample.changed);
    canvas.dataset.renderedWalkFrames = String(sample.walkFrames);
    if (motion?.current) probe({...motion.current, y: group.position.y}, canvas.dataset.renderedClip ?? '');
    canvas.dataset.renderedX = group.position.x.toFixed(3);
    canvas.dataset.renderedZ = group.position.z.toFixed(3);
    canvas.dataset.renderedAt = performance.now().toFixed(1);
  });

  return prepared ? <group ref={root} position={initial.current}><group scale={stockPreset&&model?.stockId===stockPreset.stockId?[stockPreset.width,stockPreset.height/1.8,stockPreset.width]:prepared.person?[height/1.8,height/1.8,height/1.8]:[1,1,1]}><primitive object={prepared.holder} dispose={null} /></group></group> : null;
}
