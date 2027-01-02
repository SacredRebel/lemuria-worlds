import * as THREE from 'three';
import {GLTFLoader,type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import manifest from './data/motion-kit.v1.json';
import {personOf} from './people';
import type {Seat} from './saddle';

/** Microsoft Rocketbox mocap (MIT, made for these bodies) plus Quaternius (CC0) clips Rocketbox lacks (punch, hit, crouch, jump,
 *  landing, swimming), loaded only when asked for. A move's `rig` in the manifest says which source it comes from. */
export type KitMove = keyof typeof manifest.moves;
export const kitMoves = Object.keys(manifest.moves) as KitMove[];
/** Conversation, work, sitting and in-between moves: loaded when a body first needs them, not with the walk and the run. */
export const KIT_LATER = new Set<KitMove>(['listen', 'nod', 'laugh', 'shrug', 'think', 'talkWarm', 'talkLively', 'clap', 'cheer', 'lookAround', 'drink', 'work', 'sitDown', 'standUp', 'sitLook',
  // The six largest, 3.3 MB together: they stood between arriving and walking on a phone.
  'sit', 'talk', 'dance1', 'dance2', 'dance3', 'dance4']);
export const kitCore = kitMoves.filter((m) => !KIT_LATER.has(m));

const FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
const SIDES = ['Left', 'Right'];
/** Body bones every source is given by name when it is cut (plain Mixamo-style names); face bones are not animated. */
export const kitBones = new Set(['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head',
  ...SIDES.flatMap((s) => [s + 'Shoulder', s + 'Arm', s + 'ForeArm', s + 'Hand', s + 'UpLeg', s + 'Leg', s + 'Foot', s + 'ToeBase',
    ...FINGERS.flatMap((f) => [1, 2, 3].map((i) => `${s}Hand${f}${i}`))])]);
/** The bone a bone points at (for matching rest directions); undefined for tips. */
export function CHILD(n: string): string | undefined {
  const spine: Record<string, string> = {Hips: 'Spine', Spine: 'Spine1', Spine1: 'Spine2', Spine2: 'Neck', Neck: 'Head'};
  const side = /^(Left|Right)/.exec(n)?.[1] ?? '', r = n.slice(side.length);
  const limb: Record<string, string> = {Shoulder: 'Arm', Arm: 'ForeArm', ForeArm: 'Hand', Hand: 'HandMiddle1', UpLeg: 'Leg', Leg: 'Foot', Foot: 'ToeBase'};
  const f = /^Hand(\w+?)([12])$/.exec(r);
  return side ? (f ? `${side}Hand${f[1]}${+f[2] + 1}` : limb[r] && side + limb[r]) : spine[n];
}
/** The source bone that drives a Rocketbox bone, or undefined when the rig has none. */
export const kitBoneName = (name: string) => (kitBones.has(name) ? name : undefined);

const files = new Map<string, Promise<GLTF>>();
/** A file that could not be fetched (the connection was gone) may be asked for again after this many milliseconds. */
const AGAIN = 4000;
const loadFile = (url: string) => {
  let p = files.get(url);
  if (!p) { files.set(url, p = new GLTFLoader().loadAsync(url)); p.catch(() => setTimeout(() => files.delete(url), AGAIN)); }
  return p;
};
type Rest = Record<string, {p: number[]; q: number[]}>;
let restFile: Promise<Record<string, Rest>> | undefined;
const loadRest = () => {
  if (!restFile) { restFile = fetch('/assets/motion/rest.json').then((r) => { if (!r.ok) throw Error('Motion kit rest pose unavailable'); return r.json(); }); restFile.catch(() => setTimeout(() => { restFile = undefined; }, AGAIN)); }
  return restFile;
};
/** Each source has its own rest pose in rest.json: one per body for Rocketbox, one for Quaternius. */
const restOf = (rests: Record<string, Rest>, sex: string, move: KitMove) => {
  const rig = (manifest.moves[move] as {rig?: string}).rig;
  return rig === 'quaternius' ? rests[rig] : rests[sex];
};
const urlOf = (sex: string, move: string) => `/assets/motion/${sex}-${move}.glb`;

const skinnedMeshOf = (o: THREE.Object3D) => { let s: THREE.SkinnedMesh | undefined; o.traverse((c) => { if (!s && (c as THREE.SkinnedMesh).isSkinnedMesh) s = c as THREE.SkinnedMesh; }); return s; };
const q = (o: THREE.Object3D) => { const r = new THREE.Quaternion(); o.matrixWorld.decompose(new THREE.Vector3(), r, new THREE.Vector3()); return r; };
const pos = (o: THREE.Object3D) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);

/** Puts the skin's bones back in the model's authored rest pose, copied by name from the untouched loaded scene. (Skeleton.pose()
 *  can't be used: it reads a root bone's bind matrix as its local transform, so Hips under the humans' scaled Bip01 shrank away.) */
function restPose(skin: THREE.SkinnedMesh, from: THREE.Object3D) {
  for (const b of skin.skeleton.bones) { const r = from.getObjectByName(b.name); if (r) { b.position.copy(r.position); b.quaternion.copy(r.quaternion); b.scale.copy(r.scale); } }
  let top: THREE.Object3D = skin; while (top.parent) top = top.parent;
  top.updateMatrixWorld(true);
}

/**
 * Re-aims the target's bones at the source's world-space motion: each bone turns by the same world rotation the source bone
 * turned from its rest pose (both rigs rest in a T-pose), after the rigs' facing is lined up. Hip travel is scaled to the
 * target's leg length and kept vertical, so the clip plays in place.
 */
export function retargetKitClip(skin: THREE.SkinnedMesh, src: THREE.Object3D, clip: THREE.AnimationClip, name: string, rest: Rest, hold = false, restFrom?: THREE.Object3D, loop = false): THREE.AnimationClip {
  const bones = skin.skeleton.bones.filter((b) => kitBoneName(b.name) && src.getObjectByName(b.name));
  if (restFrom) restPose(skin, restFrom); else skin.skeleton.pose();
  src.traverse((o) => { const r = rest[o.name]; if (r) { o.position.fromArray(r.p); o.quaternion.fromArray(r.q); } });
  src.updateMatrixWorld(true); skin.updateWorldMatrix(true, true);
  const srcOf = (b: THREE.Bone) => src.getObjectByName(b.name)!;
  const srcRest = new Map(bones.map((b) => [b, q(srcOf(b)).invert()] as const));
  const side = (g: (n: string) => THREE.Object3D) => pos(g('RightUpLeg')).sub(pos(g('LeftUpLeg'))).setY(0).normalize();
  const F = new THREE.Quaternion().setFromUnitVectors(side((n) => src.getObjectByName(n)!), side((n) => skin.skeleton.getBoneByName(n)!));
  const Fi = F.clone().invert();
  // The sources rest differently (arms down, or in a T): turn each target bone to point where the source's rest bone points.
  const tgtRest = new Map<THREE.Bone, THREE.Quaternion>();
  for (const b of bones) {
    const c = CHILD(b.name), tc = c && skin.skeleton.getBoneByName(c), sc = c && src.getObjectByName(c);
    const rest = q(b);
    if (tc && sc) rest.premultiply(new THREE.Quaternion().setFromUnitVectors(pos(tc).sub(pos(b)).normalize(), pos(sc).sub(pos(srcOf(b))).normalize().applyQuaternion(F)));
    else if (b.parent && tgtRest.has(b.parent as THREE.Bone)) rest.premultiply(tgtRest.get(b.parent as THREE.Bone)!.clone().multiply(q(b.parent).invert()));
    tgtRest.set(b, rest);
  }
  const height = (g: (n: string) => THREE.Object3D) => pos(g('Hips')).y - pos(g('LeftFoot')).y;
  const k = height((n) => skin.skeleton.getBoneByName(n)!) / height((n) => src.getObjectByName(n)!);
  const hips = skin.skeleton.getBoneByName('Hips')!, srcHips = src.getObjectByName('Hips')!;
  const hipRest = pos(srcHips), hipLocal0 = hips.position.clone(), hipWorld0 = pos(hips);
  const parentInv = hips.parent!.matrixWorld.clone().invert();

  const mixer = new THREE.AnimationMixer(src); mixer.clipAction(clip).play();
  const times = clip.tracks.reduce((a, t) => (t.times.length > a.length ? t.times : a), clip.tracks[0].times);
  const sample = hold ? [0] : Array.from(times);
  const quat = new Map(bones.map((b) => [b, [] as number[]] as const)), hipPos: number[] = [];
  const parentW = new Map<THREE.Object3D, THREE.Quaternion>();
  for (const t of sample) {
    mixer.setTime(t); src.updateMatrixWorld(true);
    parentW.clear();
    for (const b of bones) { // skeleton order is parent-first
      const d = q(srcOf(b)).multiply(srcRest.get(b)!);
      const w = F.clone().multiply(d).multiply(Fi).multiply(tgtRest.get(b)!);
      parentW.set(b, w);
      const p = parentW.get(b.parent!) ?? q(b.parent!);
      quat.get(b)!.push(...p.clone().invert().multiply(w).toArray());
    }
    const dy = (pos(srcHips).y - hipRest.y) * k;
    hipPos.push(...hipLocal0.clone().add(hipWorld0.clone().setY(hipWorld0.y + dy).applyMatrix4(parentInv).sub(hipWorld0.clone().applyMatrix4(parentInv))).toArray());
  }
  mixer.stopAllAction();
  const t = hold ? [0, 1] : sample, two = (a: number[], n: number) => (hold ? [...a, ...a] : a).slice(0, t.length * n);
  const seam = loop && !hold;
  const tracks: THREE.KeyframeTrack[] = bones.map((b) => new THREE.QuaternionKeyframeTrack(`${b.name}.quaternion`, t, seam ? closeLoop(quat.get(b)!, 4, true) : two(quat.get(b)!, 4)));
  tracks.push(new THREE.VectorKeyframeTrack('Hips.position', t, seam ? closeLoop(hipPos, 3, false) : two(hipPos, 3)));
  return new THREE.AnimationClip(name, hold ? 1 : clip.duration, tracks);
}

/** Moves that repeat; their last frame is eased onto their first so the loop has no seam (captured loops never quite meet). */
export const KIT_LOOPS = new Set<KitMove>(['idle', 'walk', 'jog', 'run', 'crouchIdle', 'crouchWalk', 'sit', 'talk', 'swim', 'swimIdle', 'dance1', 'dance2', 'dance3', 'dance4', 'stroll', 'listen', 'think', 'talkWarm', 'talkLively', 'lookAround', 'drink', 'work', 'sitLook'] as KitMove[]);
/** Eases the last `frac` of a flat key array (`stride` numbers per key) onto its first key; rotations are nlerped on the short arc. */
export function closeLoop(vals: number[], stride: number, quat: boolean, frac = 0.25): number[] {
  const n = vals.length / stride, m = Math.max(2, Math.ceil(n * frac)), out = vals.slice();
  if (n < 4) return out;
  const first = vals.slice(0, stride);
  for (let i = n - m; i < n; i++) {
    const u = (i - (n - m) + 1) / m, w = u * u * (3 - 2 * u); // smoothstep, 1 on the last key
    const a = vals.slice(i * stride, (i + 1) * stride);
    const sign = quat && a.reduce((d, x, k) => d + x * first[k], 0) < 0 ? -1 : 1;
    const r = a.map((x, k) => x * (1 - w) + first[k] * sign * w);
    const len = quat ? Math.hypot(...r) : 1;
    r.forEach((x, k) => { out[i * stride + k] = x / len; });
  }
  return out;
}

/** Loads (once per file) and retargets the requested moves onto `target`; default is `kitCore`. */
export async function loadKitClips(target: THREE.Object3D, sex: 'masculine' | 'feminine', moves: KitMove[] = kitCore, restFrom?: THREE.Object3D): Promise<Partial<Record<KitMove, THREE.AnimationClip>>> {
  const skin = skinnedMeshOf(target);
  if (!skin) throw Error('Motion kit: the target has no skinned mesh');
  const rests = await loadRest(), out: Partial<Record<KitMove, THREE.AnimationClip>> = {};
  await Promise.all(moves.map(async (m) => {
    const g = await loadFile(urlOf(sex, m));
    // the source scene is shared between calls, so retarget from a fresh copy
    out[m] = g.animations[0] && retargetKitClip(skin, g.scene.clone(true), g.animations[0], m, restOf(rests, sex, m), 'hold' in manifest.moves[m], restFrom, KIT_LOOPS.has(m));
  }));
  return out;
}

/** What the game asks the body to do: a looping base move (by speed and state) and a one-off act on top (punch,
 *  kick, wave, a dance), retriggered whenever `actId` changes. */
export type KitDrive = {readonly current: {base: KitMove; act: KitMove | null; actId: number; speed: number; /** Set while the body rides (saddle.ts). */ seat?: Seat; /** upper: from the hips up, the legs walk on. */ how?: {upper?: boolean; hold?: boolean; from?: number; half?: number; then?: string}; /** What the hands hold while they work (work-props.ts). */ workProp?: import('./work-props').WorkKind}};
/** Natural ground speed of each travelling clip in m/s (measured from the captures: manifest `pace`), so the feet keep pace when the body moves faster or slower. */
export const KIT_PACE: Partial<Record<KitMove, number>> = {stroll: .81, walk: 1.35, jog: 3.1, run: 5.6, crouchWalk: 1.2};
/** Speed-blended ground and crouch moves: [clip, natural pace in m/s], slowest first. The blend tree weights the two nearest by speed. */
/** The pace this body's own clip was captured at: the two casts do not walk alike. */
export const paceOf = (m: KitMove, sex: 'masculine' | 'feminine'): number | undefined => KIT_PACE[m] && ((manifest.moves as unknown as Record<string, Record<string, {pace?: number}>>)[m]?.[sex]?.pace ?? KIT_PACE[m]);
export const KIT_LOCO: Record<'ground' | 'crouch', [KitMove, number][]> = {
  ground: [['idle', 0], ['stroll', KIT_PACE.stroll!], ['walk', KIT_PACE.walk!], ['jog', KIT_PACE.jog!], ['run', KIT_PACE.run!]] as [KitMove, number][],
  crouch: [['crouchIdle', 0], ['crouchWalk', KIT_PACE.crouchWalk!]] as [KitMove, number][],
};
/** 1D blend tree: weight of each clip at `speed` (linear between the two neighbouring paces, summing to 1). */
export function locoWeights(points: [string, number][], speed: number): Record<string, number> {
  const out: Record<string, number> = Object.fromEntries(points.map(([n]) => [n, 0]));
  const s = Math.max(0, speed), last = points.length - 1;
  if (s >= points[last][1]) { out[points[last][0]] = 1; return out; }
  const i = points.findIndex(([, p], k) => k < last && s < points[k + 1][1] && s >= p);
  const t = (s - points[i][1]) / (points[i + 1][1] - points[i][1]);
  out[points[i][0]] = 1 - t; out[points[i + 1][0]] = t;
  return out;
}
/** Strides a second for a blend of walks, so the feet cover exactly the ground the body does: speed over the blended length of one full stride.
 *  Standing still counts as a stride of nothing, which is why a slow blend must step at its own rate and not at the walk's. */
export function cadence(mix: readonly {weight: number; pace: number; seconds: number}[], speed: number, size = 1): number {
  let all = 0, stride = 0, beat = 0, moving = 0;
  for (const m of mix) { all += m.weight; if (m.pace) { stride += m.weight * m.pace * m.seconds; beat += m.weight / m.seconds; moving += m.weight; } }
  if (stride < 1e-5 || moving < 1e-5) return 0;
  const natural = beat / moving; return Math.max(natural * .5, Math.min(natural * 1.7, speed / (stride / all * size)));
}
/** Whose captures suit a loaded body. */
export const kitSexOf = (m: {name: string; stockId?: string; lookId?: string}) =>
  personOf(m.stockId)?.sex ?? (/ananya|feminine/i.test(`${m.stockId ?? ''} ${m.lookId ?? ''} ${m.name}`) ? 'feminine' as const : 'masculine' as const);
