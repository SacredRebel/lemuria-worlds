import {isWorldInputPaused} from '../plugs/world-input';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AnimationMixer, Bone, Box3, Group, MathUtils, Mesh, LoopOnce, LoopRepeat, Quaternion, SkinnedMesh, Vector3, type Skeleton, type AnimationAction } from 'three';
import {expressionOffset} from './stock-preset.mjs';
import {bodyStep} from './body-step';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { useHumanAvatar } from './HumanAvatarContext';
import type {PilotClip} from './avatar-pilot.mjs';
import type { Position } from './higher-self';
import {useOptionalCharacter, bodyOfModel} from './CharacterContext';
import {appearanceSignature, phaseMatchedTime, profileForWorld, transitionSeconds, worldRules} from './character-profile';
import {attach, attachmentKeys, captureIdlePose, type AttachmentHandle} from './character-attachments';

/** Resting expression (V17): offsets on the kit's existing smile and brow targets. */
const restingExpression: Record<string, Record<string, number>> = {
  calm: {}, warm: {mouthSmileLeft: 0.22, mouthSmileRight: 0.22}, bright: {mouthSmileLeft: 0.4, mouthSmileRight: 0.4, browInnerUp: 0.12},
};

const pitch = new Vector3(1, 0, 0);

export function HumanModel({ position = { x: 0, z: 0 }, animated = false, sprint = false, worldAction = 'Idle', controlledInput=false, onRenderedPosition }: {
  position?: Position;
  animated?: boolean;
  sprint?: boolean;
  worldAction?: PilotClip;
  controlledInput?:boolean;
  onRenderedPosition?:(p:Position)=>void;
}) {
  const { model,previewAction,stockPreset } = useHumanAvatar();
  const character = useOptionalCharacter();
  const gl = useThree(state => state.gl);
  const [xr, setXr] = useState(() => gl.xr.isPresenting);
  useEffect(() => {
    const on = () => setXr(true), off = () => setXr(false);
    gl.xr.addEventListener('sessionstart', on); gl.xr.addEventListener('sessionend', off);
    return () => { gl.xr.removeEventListener('sessionstart', on); gl.xr.removeEventListener('sessionend', off); };
  }, [gl]);
  // What this world shows of the character, and what it had to withdraw (held items in AR/VR).
  const world = useMemo(() => { const rules = worldRules(typeof window === 'undefined' ? '/' : window.location.pathname, xr); return {rules, ...profileForWorld(character, rules)}; }, [character, xr]);
  const attachments = useRef<AttachmentHandle | null>(null);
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
    // V17: anchors for accessories and held items, taken from the Idle pose once (the rig itself is unchanged).
    const idle = action(/idle|stand/i);
    if (idle) { idle.play(); mixer.update(0); }
    const idlePose = captureIdlePose(object);
    mixer.stopAllAction();
    return { object, mixer, limbs, chest, morphs, actions, poseBones, poseMeshes, idlePose, idle, walk: action(/walk/i), run: action(/run|jog/i) };
  }, [model]);

  useEffect(() => {
    active.current = null;
    gait.current = { phase: 0, stride: 0 };
    observed.current = {clip: '', pose: '', changed: false, walkFrames: 0};
    return () => {
      for (const key of ['renderedAvatar','renderedClip','renderedClipTime','renderedPoseChanged','renderedWalkFrames','renderedX','renderedZ','renderedAt','renderedAppearance','renderedAttachments','renderedWithdrawn','renderedWorld']) delete canvas.dataset[key];
      if (!prepared) return;
      prepared.mixer.stopAllAction();
      prepared.mixer.uncacheRoot(prepared.object);
      // SkeletonUtils clones own their skeletons; geometry/materials remain provider-owned.
      const skeletons = new Set<Skeleton>();
      prepared.object.traverse(node => { if (node instanceof SkinnedMesh) skeletons.add(node.skeleton); });
      skeletons.forEach(skeleton => skeleton.dispose());
    };
  }, [prepared, canvas]);

  // Accessories, hair style and equipment for this world. Rebuilt only when what is shown changes; withdrawing an
  // item removes and disposes its meshes.
  const body = bodyOfModel(model) ?? 'feminine';
  const shownKeys = attachmentKeys(world.profile).join('+');
  useEffect(() => {
    if (!prepared) return;
    const handle = attach(prepared.object, prepared.idlePose, body, world.profile);
    attachments.current = handle;
    return () => { handle.remove(); if (attachments.current === handle) attachments.current = null; };
  }, [prepared, body, shownKeys, world.profile.personal, world.profile.hair]); // eslint-disable-line react-hooks/exhaustive-deps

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
    const moving = animated && Math.hypot(dx, dz) > 0.035;
    const running = moving && sprint;
    group.position.x = MathUtils.damp(group.position.x, position.x, running ? 12 : 9, dt);
    group.position.z = MathUtils.damp(group.position.z, position.z, running ? 12 : 9, dt);
    onRenderedPosition?.({x:group.position.x,z:group.position.z});
    if (moving) {
      const angle = Math.atan2(dx, dz) - group.rotation.y;
      group.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-14 * dt));
    }

    const movement = running ? prepared.run ?? prepared.walk : prepared.walk;
    for(const m of prepared.morphs)if(m.mesh.morphTargetInfluences)m.mesh.morphTargetInfluences[m.index]=m.previous;
    const next = moving ? movement ?? prepared.idle : animated ? prepared.actions.get(worldAction.toLowerCase())??prepared.idle : prepared.actions.get(previewAction.toLowerCase())??prepared.idle;
    if (next !== active.current) {
      // V17 natural transitions: per-pair cross-fade times, and walk/run enter at the other's gait phase.
      const previous = active.current, fade = Math.max(.12, transitionSeconds(previous?.getClip().name ?? '', next?.getClip().name ?? ''));
      previous?.fadeOut(fade);
      if(next){const loop=/^(idle|walk|dance|run|meditation|speak)$/i.test(next.getClip().name);next.reset().setEffectiveWeight(1).setLoop(loop?LoopRepeat:LoopOnce,loop?Infinity:1);next.clampWhenFinished=!loop;
        if(previous&&/^(walk|run)$/i.test(previous.getClip().name)&&/^(walk|run)$/i.test(next.getClip().name))next.time=phaseMatchedTime(previous.time,previous.getClip().duration,next.getClip().duration);
        next.fadeIn(fade).play()}
      active.current = next;
    }
    next?.setEffectiveTimeScale(running && next === prepared.walk ? 1.55 : 1);
    prepared.mixer.update(dt);

    const resting = restingExpression[world.profile.expression] ?? {};
    for(const m of prepared.morphs){const values=m.mesh.morphTargetInfluences;if(!values)continue;m.previous=values[m.index]??0;const preset=stockPreset&&model?.stockId===stockPreset.stockId?expressionOffset(m.name,stockPreset):0;const rest=resting[m.name]??0;if(preset||rest)values[m.index]=MathUtils.clamp(m.previous+preset+rest,0,1)}
    // Held items are put away while the hands are busy, and follow the hand bones otherwise.
    const handle = attachments.current;
    if (handle) { handle.setHandsBusy(next?.getClip().name ?? ''); handle.update(); }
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
    canvas.dataset.renderedAppearance = appearanceSignature(world.profile);
    canvas.dataset.renderedAttachments = (handle?.attached.filter(a => a.object.visible).map(a => a.key).join('+')) || '-';
    canvas.dataset.renderedWithdrawn = world.withdrawn.join('+') || '-';
    canvas.dataset.renderedWorld = world.rules.id;
  });

  return prepared ? <group ref={root} position={initial.current}><group scale={stockPreset&&model?.stockId===stockPreset.stockId?[stockPreset.width,stockPreset.height/1.8,stockPreset.width]:[1,1,1]}><primitive object={prepared.object} dispose={null} /></group></group> : null;
}
