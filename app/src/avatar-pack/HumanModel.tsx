import {isWorldInputPaused} from '../plugs/world-input';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AnimationMixer, Bone, Box3, Group, MathUtils, Mesh, LoopOnce, LoopRepeat, Quaternion, SkinnedMesh, Vector3, type Skeleton, type AnimationAction } from 'three';
import {expressionOffset} from './stock-preset.mjs';
import {bodyStep} from './body-step';
import {strideSpeed} from './stride';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { useHumanAvatar } from './HumanAvatarContext';
import type {PilotClip} from './avatar-pilot.mjs';
import type { Position } from './higher-self';
import type { BodyMotion } from './Character';

const pitch = new Vector3(1, 0, 0);

const LIVE_CLIP: Record<string,string|undefined> = {sit:'Sit',wave:'Wave',heart:'HeartGreeting',dance:'Dance'};
export function HumanModel({ bend, position = { x: 0, z: 0 }, animated = false, sprint = false, worldAction = 'Idle', controlledInput=false, onRenderedPosition, motion, act }: {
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
}) {
  const { model,previewAction,stockPreset } = useHumanAvatar();
  const root = useRef<Group>(null);
  const initial = useRef<[number,number,number]>([position.x,0,position.z]);
  const active = useRef<AnimationAction | null>(null);
  const gait = useRef({ phase: 0, stride: 0 });
  const swing = useMemo(() => new Quaternion(), []);
  const canvas = useThree(state => state.gl.domElement);
  const observed = useRef({clip: '', pose: '', changed: false, walkFrames: 0});

  const prepared = useMemo(() => {
    if (!model) return null;
    const object = clone(model.gltf.scene);
    const box = new Box3().setFromObject(object);
    const scale = 1.8 / box.getSize(new Vector3()).y;
    const center = box.getCenter(new Vector3());
    object.scale.multiplyScalar(scale);
    object.position.sub(new Vector3(center.x, box.min.y, center.z).multiplyScalar(scale));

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
    return { joints, angle:0, object, mixer, limbs, chest, morphs, actions, poseBones, poseMeshes, idle: action(/idle|stand/i), walk, run, walkSpeed: motion ? strideSpeed(object, mixer, walk, feet) : 0, runSpeed: motion ? strideSpeed(object, mixer, run, feet) : 0 };
  }, [model, !motion]);// eslint-disable-line react-hooks/exhaustive-deps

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
      const skeletons = new Set<Skeleton>();
      prepared.object.traverse(node => { if (node instanceof SkinnedMesh) skeletons.add(node.skeleton); });
      skeletons.forEach(skeleton => skeleton.dispose());
    };
  }, [prepared, canvas]);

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
    if (live) { group.position.set(live.x, live.y, live.z); group.rotation.y = live.yaw; }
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
    const next = moving ? movement ?? prepared.idle : animated ? prepared.actions.get((LIVE_CLIP[act?.current??'']??worldAction).toLowerCase())??prepared.idle : prepared.actions.get(previewAction.toLowerCase())??prepared.idle;
    if (next !== active.current) {
      active.current?.fadeOut(0.18);
      if(next){const loop=/^(idle|walk|dance|run|meditation|speak)$/i.test(next.getClip().name);next.reset().setEffectiveWeight(1).setLoop(loop?LoopRepeat:LoopOnce,loop?Infinity:1);next.clampWhenFinished=!loop;next.fadeIn(.18).play()}
      active.current = next;
    }
    const natural = next === prepared.walk ? prepared.walkSpeed : next === prepared.run ? prepared.runSpeed : 0;
    next?.setEffectiveTimeScale(live && moving && natural > .2 ? MathUtils.clamp(live.speed / natural, .4, 2.4) : running && next === prepared.walk ? 1.55 : 1);
    // Restore the previous sample before the mixer runs, even for unchanged tracks.
    if(prepared.angle)for(const j of prepared.joints)j.bone.quaternion.copy(j.base);
    prepared.mixer.update(dt);

    for(const m of prepared.morphs){const values=m.mesh.morphTargetInfluences;if(!values)continue;m.previous=values[m.index]??0;if(stockPreset&&model?.stockId===stockPreset.stockId)values[m.index]=MathUtils.clamp(m.previous+expressionOffset(m.name,stockPreset),0,1)}
    if (animated && !prepared.walk && !prepared.run) {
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
    if(prepared.angle||bend){
      const target=prepared.joints.length===7?(bend?.()??0):0;
      const angle=MathUtils.damp(prepared.angle,target,25,dt);
      prepared.angle=angle<.001?0:angle;
      for(const j of prepared.joints){
        j.base.copy(j.bone.quaternion);
        j.bone.quaternion.premultiply(swing.setFromAxisAngle(j.axis,j.weight*prepared.angle));
      }
      group.position.y=(live?.y??0)-.84*(1-Math.cos(prepared.angle));
    }
    // Observe the actual cloned skeleton/morph state after the mixer advances, not the selected UI button.
    const sample = observed.current, clip = next?.getClip().name ?? '';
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
    canvas.dataset.renderedX = group.position.x.toFixed(3);
    canvas.dataset.renderedZ = group.position.z.toFixed(3);
    canvas.dataset.renderedAt = performance.now().toFixed(1);
  });

  return prepared ? <group ref={root} position={initial.current}><group scale={stockPreset&&model?.stockId===stockPreset.stockId?[stockPreset.width,stockPreset.height/1.8,stockPreset.width]:[1,1,1]}><primitive object={prepared.object} dispose={null} /></group></group> : null;
}
