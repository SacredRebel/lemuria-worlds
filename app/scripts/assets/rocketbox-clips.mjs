// Microsoft Rocketbox motion capture (MIT), the clips made for the very bodies this game uses. Each move is read from its
// pinned FBX, sampled, renamed to the bone names our humans carry, and written as a small GLB without a mesh.
// The rest pose comes from the same library's own Male_Adult_04 and Female_Adult_07, so nothing has to be guessed.
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import * as T from 'three';
import {packClip} from './quaternius-clips.mjs';

export const RCOMMIT = '0943055db6ec570bcef9f2c8b41c9e5467c808f9';
export const RSOURCE = 'https://github.com/microsoft/Microsoft-Rocketbox';
const XY = 'all_animations_max_motextr_xy/', STILL = 'all_animations_max_motextr_static/', TURN = 'all_animations_max_motextr_xyz/';
/** move -> [folder, clip without its m_/f_ prefix, samples a second, played once instead of looped]. */
export const RPLAN = {
  idle: [STILL, 'idle_neutral_01', 15], walk: [XY, 'walk_neutral', 30], jog: [XY, 'run_neutral', 30], run: [XY, 'run_fast_01', 30],
  wave: [STILL, 'wave_01', 30], talk: [STILL, 'gestic_talk_neutral_01', 15], sit: [STILL, 'sit_chair_idle_neutral_01', 15],
  dance1: [STILL, 'dancing_neutral', 20], dance2: [STILL, 'dancing_cool', 20], dance3: [STILL, 'dancing_silly', 20], dance4: [STILL, 'dancing_aggressive', 20],
  // L70-05: conversation, work, sitting and the moves between moves
  listen: [STILL, 'gestic_listen_neutral_01', 15], nod: [STILL, 'gestic_listen_accept_01', 20], laugh: [STILL, 'gestic_laugh_low', 20], shrug: [STILL, 'gestic_shrug_01', 20], think: [STILL, 'gestic_thoughtful_01', 15],
  talkWarm: [STILL, 'gestic_talk_relaxed_01', 20], talkLively: [STILL, 'gestic_talk_excited_01', 20], clap: [STILL, 'claphands_01', 24], cheer: [STILL, 'cheer_01', 20], lookAround: [STILL, 'idle_look_around_01', 15],
  drink: [STILL, 'drink_drinking', 15], work: [STILL, 'work_mid', 20], stroll: [XY, 'walk_stroll_01', 30], walkStop: [XY, 'walk_stop', 30, true], runStop: [XY, 'run_stop', 30, true],
  turnLeft: [TURN, 'turn_left_90', 30, true], turnRight: [TURN, 'turn_right_90', 30, true], sitDown: [TURN, 'sit_down_chair_01', 24, true], standUp: [TURN, 'sit_stand_up_chair_01', 24, true], sitLook: [STILL, 'sit_chair_idle_look_around', 15],
};
const BODY = {masculine: 'Male_Adult_04', feminine: 'Female_Adult_07'};
const sha = (b) => createHash('sha256').update(b).digest('hex');

const PART = {Clavicle: 'Shoulder', UpperArm: 'Arm', Forearm: 'ForeArm', Hand: 'Hand', Thigh: 'UpLeg', Calf: 'Leg', Foot: 'Foot', Toe0: 'ToeBase'};
const FINGER = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
/** Bip01_L_Calf -> LeftLeg, Bip01_R_Finger21 -> RightHandMiddle2; undefined for faces, nubs and footsteps. */
export function rBone(name) {
  const n = name.replace(/^Bip01[ _]/, '').replace(/ /g, '_');
  if (n === 'Pelvis') return 'Hips';
  if (/^(Spine[12]?|Neck|Head)$/.test(n)) return n;
  const m = /^([LR])_(.+)$/.exec(n); if (!m) return undefined;
  const side = m[1] === 'L' ? 'Left' : 'Right', f = /^Finger(\d)([12])?$/.exec(m[2]);
  if (f) return +f[1] < 5 ? `${side}Hand${FINGER[+f[1]]}${+(f[2] ?? 0) + 1}` : undefined;
  return PART[m[2]] && side + PART[m[2]];
}

let loader;
export async function parse(bytes) {
  // three's loader asks the browser for textures; a clip has none and the body's are not wanted, so a stand-in picture does.
  globalThis.self ??= globalThis; globalThis.window ??= globalThis;
  globalThis.document ??= {createElementNS: () => ({addEventListener() {}, removeEventListener() {}, set src(_) {}})};
  loader ??= new (await import('three/examples/jsm/loaders/FBXLoader.js')).FBXLoader();
  return loader.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
}
export async function pinned(cache, path, want) {
  const dir = join(cache, 'rocketbox'); mkdirSync(dir, {recursive: true});
  const file = join(dir, path.replaceAll('/', '__')); let b = existsSync(file) ? readFileSync(file) : null;
  if (!b || (want && sha(b) !== want)) {
    // Some 200 files come from here: one dropped connection must not end a whole build.
    for (let tries = 0; ; tries++) try {
      const res = await fetch(`https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/${RCOMMIT}/Assets/${path}`);
      if (!res.ok) throw Error('Download failed (' + res.status + '): ' + path);
      b = Buffer.from(await res.arrayBuffer()); break;
    } catch (e) { if (tries > 3) throw e; await new Promise(k => setTimeout(k, 800 * 2 ** tries)); }
    if (want && sha(b) !== want) throw Error('Pinned source hash mismatch for ' + path);
    writeFileSync(file, b);
  }
  return b;
}
/** The body bones of a parsed figure, parents first, each with its nearest kept parent. */
function skeleton(root) {
  const list = [], at = new Map();
  root.traverse((o) => { const name = o.name && rBone(o.name); if (!name || at.has(name)) return; let p = o.parent; while (p && !at.has(rBone(p.name ?? ''))) p = p.parent; at.set(name, list.length); list.push({name, o, up: p ? at.get(rBone(p.name)) : -1}); });
  if (list.length !== 52) throw Error('Expected 52 body bones, found ' + list.length);
  return list;
}
/** Each bone in its kept parent's frame; metres. */
function pose(root, list) {
  root.updateMatrixWorld(true);
  const m = list.map(({o}) => { const p = new T.Vector3(), q = new T.Quaternion(); o.matrixWorld.decompose(p, q, new T.Vector3()); return new T.Matrix4().compose(p.multiplyScalar(.01), q, new T.Vector3(1, 1, 1)); });
  return list.map(({up}, i) => { const p = new T.Vector3(), q = new T.Quaternion(); (up < 0 ? m[i] : m[up].clone().invert().multiply(m[i])).decompose(p, q, new T.Vector3()); return {p, q}; });
}
const round = (v) => Math.round(v * 1e6) / 1e6;
function pack(list, start, times, frames, move, note) {
  const nodes = list.map(({name}, i) => ({name, translation: start[i].p.toArray().map(round), rotation: start[i].q.toArray().map(round), children: list.flatMap((b, k) => (b.up === i ? [k] : []))})).map((n) => (n.children.length ? n : (({children, ...o}) => o)(n)));
  const root = nodes.push({name: 'Rig', children: list.flatMap((b, k) => (b.up < 0 ? [k] : []))}) - 1, t = new Float32Array(times);
  const tracks = list.map((_, i) => {
    const vals = new Float32Array(times.length * 4); let last = null;
    frames.forEach((f, k) => { const q = f[i].q; if (last && last.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); last = q; q.toArray(vals, k * 4); });
    return {node: i, path: 'rotation', times: t, vals, type: 'VEC4'};
  });
  tracks.push({node: 0, path: 'translation', times: t, vals: new Float32Array(frames.flatMap((f) => f[0].p.toArray())), type: 'VEC3'});
  return packClip(nodes, root, tracks, move, 'build-motion-kit (' + note + ')').glb;
}

/** Every Rocketbox move for both bodies, plus the authored kick: writes the GLBs and returns the manifest entries and rest poses. */
export async function rocketboxClips({cache, old, write}) {
  const moves = {}, rest = {}, restFiles = {};
  for (const [sex, body] of Object.entries(BODY)) {
    const path = `Avatars/Adults/${body}/Export/${body}.fbx`, bytes = await pinned(cache, path, old.rest?.[sex]?.path === path ? old.rest[sex].sha256 : undefined);
    const figure = await parse(bytes), bones = skeleton(figure), stand = pose(figure, bones);
    restFiles[sex] = {path, size: bytes.length, sha256: sha(bytes)};
    rest[sex] = Object.fromEntries(bones.map((b, i) => [b.name, {p: stand[i].p.toArray().map(round), q: stand[i].q.toArray().map(round)}]));
    for (const [move, [folder, clip, rate, once]] of Object.entries(RPLAN)) {
      const from = `Animations/${folder}${sex[0]}_${clip}.max.fbx`, b = await pinned(cache, from, old.moves?.[move]?.[sex]?.path === from ? old.moves[move][sex].sha256 : undefined);
      const root = await parse(b), a = root.animations[0], list = skeleton(root), mixer = new T.AnimationMixer(root), n = Math.max(2, Math.round(a.duration * rate) + 1), times = [], frames = [];
      const act = mixer.clipAction(a); act.setLoop(T.LoopOnce, 1); act.clampWhenFinished = true; act.play();
      const travel = a.tracks.find((t) => t.name === 'Bip01.position').values, m = travel.length;
      for (let i = 0; i < n; i++) { const t = a.duration * i / (n - 1); mixer.setTime(t); times.push(t); frames.push(pose(root, list)); }
      // Walks and runs carry their real travel: keep the pace on record and play the move on the spot.
      const far = frames[n - 1][0].p.clone().sub(frames[0][0].p).setY(0), pace = folder === XY && !once ? round(far.length() / a.duration) : undefined;
      if (pace) frames.forEach((f, i) => f[0].p.addScaledVector(far, -i / (n - 1)));
      // The game turns the body itself, so a turn keeps its steps and gives up its turning.
      let turned; if (/^turn/.test(move)) { const inv = frames[0][0].q.clone().invert(); let last = 0; for (const f of frames) { const d = f[0].q.clone().multiply(inv); let y = 2 * Math.atan2(d.y, d.w); y = last + Math.atan2(Math.sin(y - last), Math.cos(y - last)); last = y; f[0].q.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -y)); } turned = Math.round(last * 180 / Math.PI); }
      write(sex, move, pack(list, pose(root, list), times, frames, move, 'Microsoft Rocketbox, MIT'));
      (moves[move] ??= {rig: 'rocketbox'})[sex] = {path: from, size: b.length, sha256: sha(b), ...(pace ? {pace} : {}), ...(turned ? {turned} : {})};
      if (m < 6) throw Error('No motion in ' + from);
      if (move === 'idle') {
        // No library here has a kick, so this one is written by hand: weight back, knee up, leg out, and down again.
        const ease = (keys, t) => { let i = keys.findIndex(([k]) => k >= t); if (i <= 0) return i ? keys.at(-1)[1] : keys[0][1]; const [a0, x] = keys[i - 1], [b0, y] = keys[i], u = (t - a0) / (b0 - a0), s = u * u * (3 - 2 * u); return x + (y - x) * s; };
        const turn = (name, deg) => { const o = list.find((q) => q.name === name).o; o.parent.updateWorldMatrix(true, false); const pq = o.parent.getWorldQuaternion(new T.Quaternion()), w = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), deg * Math.PI / 180); o.quaternion.premultiply(pq.clone().invert().multiply(w).multiply(pq)); };
        const kt = [], kf = [], long = .9; mixer.setTime(0); const at0 = list.map(({o}) => o.quaternion.clone());
        for (let i = 0; i <= 27; i++) {
          const t = i / 27; list.forEach(({o}, k) => o.quaternion.copy(at0[k]));
          turn('Spine', ease([[0, 0], [.22, 8], [.5, -16], [.7, -8], [1, 0]], t)); turn('RightUpLeg', ease([[0, 0], [.2, 22], [.36, -62], [.5, -88], [.62, -70], [1, 0]], t)); turn('RightLeg', ease([[0, 0], [.2, 48], [.36, 96], [.5, 6], [.64, 60], [1, 0]], t));
          turn('LeftLeg', ease([[0, 0], [.3, 14], [.6, 12], [1, 0]], t)); turn('LeftUpLeg', ease([[0, 0], [.3, -7], [.6, -6], [1, 0]], t)); turn('LeftArm', ease([[0, 0], [.5, -42], [1, 0]], t)); turn('RightArm', ease([[0, 0], [.5, 34], [1, 0]], t)); turn('LeftForeArm', ease([[0, 0], [.5, -40], [1, 0]], t)); turn('RightForeArm', ease([[0, 0], [.5, -34], [1, 0]], t));
          kt.push(t * long); kf.push(pose(root, list));
        }
        const glb = pack(list, kf[0], kt, kf, 'kick', 'written for this project on a Rocketbox stance, MIT'); write(sex, 'kick', glb);
        (moves.kick ??= {rig: 'rocketbox', note: 'Written by hand in rocketbox-clips.mjs, starting and ending in the idle stance'})[sex] = {path: from, size: b.length, sha256: sha(b)};
      }
    }
  }
  return {moves, rest, restFiles};
}
