// Quaternius "Universal Animation Library" (CC0, https://quaternius.com/packs/universalanimationlibrary.html), read from a
// GitHub copy of its free glTF release pinned to one commit. It is a Rigify-style rig (DEF-* bones, Z-up root), so each move is
// cut out as its own small GLB: bones renamed to the Mixamo/Rocketbox names, no mesh, one animation, hips travel kept,
// root motion dropped. motion-kit.ts retargets them from the rest pose written to rest.json under "quaternius".
import {download} from './download.mjs';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

export const QCOMMIT = 'e24c23cf2a1323488a3faa226ea7ea21f644b73e';
export const QSOURCE = 'https://github.com/J-Ponzo/gltf-universal-animation-library';
const QFILES = {
  'AnimationLibrary_Godot_Standard.gltf': '0ff075c7ad6855c5c2c37a171592ee8f0d6ab2f58259e2be77a9b63dd8027765',
  'AnimationLibrary_Godot_Standard.bin': '6e65377d81558333c4093dbb144a48fd19019343d82b1a3a7992a98ec0e0543c',
};
/** move -> source clip. `from` skips its first seconds; `low` takes out the hips' own rise (the game lifts the body itself); `end` freezes the clip's last pose (the library has no block: the guard raised by Punch_Enter). */
export const QPLAN = {
  punch: {src: 'Punch_Jab'},
  block: {src: 'Punch_Enter', end: true, note: 'The library has no block: the guard Punch_Enter raises, held on its last pose'},
  jumpLand: {src: 'Jump_Land'},
  hit: {src: 'Hit_Chest'},
  hitHead: {src: 'Hit_Head'},
  crouchIdle: {src: 'Crouch_Idle_Loop'},
  jumpStart: {src: 'Jump_Start', from: .2, low: true},
  jumpAir: {src: 'Jump_Loop'},
  crouchWalk: {src: 'Crouch_Fwd_Loop'},
  swim: {src: 'Swim_Fwd_Loop'},
  swimIdle: {src: 'Swim_Idle_Loop'},
};
const sha = (b) => createHash('sha256').update(b).digest('hex');

const PART = {hips: 'Hips', 'spine.001': 'Spine', 'spine.002': 'Spine1', 'spine.003': 'Spine2', neck: 'Neck', head: 'Head',
  shoulder: 'Shoulder', upper_arm: 'Arm', forearm: 'ForeArm', hand: 'Hand', thigh: 'UpLeg', shin: 'Leg', foot: 'Foot', toe: 'ToeBase'};
const FINGER = {f_index: 'Index', f_middle: 'Middle', f_ring: 'Ring', f_pinky: 'Pinky', thumb: 'Thumb'};
/** DEF-upper_arm.L -> LeftArm, DEF-f_index.02.R -> RightHandIndex2; undefined for anything the Rocketbox rig has no bone for. */
export function qBone(name) {
  const m = /^DEF-([a-z_.0-9]+?)(?:\.([LR]))?$/.exec(name);
  if (!m) return undefined;
  const side = m[2] === 'L' ? 'Left' : m[2] === 'R' ? 'Right' : '';
  const f = /^(f_\w+|thumb)\.0(\d)$/.exec(m[1]);
  if (f) return side + 'Hand' + FINGER[f[1]] + f[2];
  return PART[m[1]] && side + PART[m[1]];
}

export async function loadQuaternius(cache) {
  const dir = join(cache, 'quaternius'); mkdirSync(dir, {recursive: true});
  const got = {};
  for (const [f, hash] of Object.entries(QFILES)) {
    const file = join(dir, f); let b = existsSync(file) ? readFileSync(file) : null;
    if (!b || sha(b) !== hash) {
      const res = await download(`https://raw.githubusercontent.com/J-Ponzo/gltf-universal-animation-library/${QCOMMIT}/glTF/${f}`);
      if (!res.ok) throw Error('Download failed: ' + f);
      b = Buffer.from(await res.arrayBuffer());
      if (sha(b) !== hash) throw Error('Pinned source hash mismatch for ' + f);
      writeFileSync(file, b);
    }
    got[f] = b;
  }
  return {gltf: JSON.parse(got['AnimationLibrary_Godot_Standard.gltf'].toString()), bin: got['AnimationLibrary_Godot_Standard.bin']};
}

const COMP = {5126: Float32Array};
const NCOMP = {SCALAR: 1, VEC3: 3, VEC4: 4};
const read = ({gltf, bin}, i) => {
  const a = gltf.accessors[i], v = gltf.bufferViews[a.bufferView], n = a.count * NCOMP[a.type];
  const off = bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
  return {a, data: new COMP[a.componentType](bin.buffer.slice(off, off + n * 4))};
};

/** Packs nodes + one animation into a self-contained GLB. tracks: [{node, path, times: Float32Array, vals: Float32Array, type: 'VEC3'|'VEC4'}]; returns it with the rest pose of its nodes. */
export function packClip(nodes, root, tracks, name, generator) {
  const chunks = [], views = [], accessors = [], channels = [], samplers = [];
  const add = (data, type, count, minmax) => {
    const buf = Buffer.from(data.buffer, data.byteOffset, data.byteLength); views.push({buffer: 0, byteOffset: chunks.reduce((s, c) => s + c.length, 0), byteLength: buf.length}); chunks.push(buf);
    accessors.push({bufferView: views.length - 1, componentType: 5126, count, type, ...(minmax && {min: [Math.min(...data)], max: [Math.max(...data)]})});
    return accessors.length - 1;
  };
  for (const {node, path, times, vals, type} of tracks) {
    samplers.push({input: add(times, 'SCALAR', times.length, true), output: add(vals, type, times.length), interpolation: 'LINEAR'});
    channels.push({sampler: samplers.length - 1, target: {node, path}});
  }
  const bin = Buffer.concat(chunks), pad = (b, x) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4, x)]);
  const json = pad(Buffer.from(JSON.stringify({
    asset: {version: '2.0', generator}, scene: 0, scenes: [{nodes: [root]}],
    nodes, buffers: [{byteLength: bin.length}], bufferViews: views, accessors, animations: [{name, channels, samplers}],
  })), 0x20), body = pad(bin, 0);
  const head = Buffer.alloc(12); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + json.length + 8 + body.length, 8);
  const ch = (len, type) => { const b = Buffer.alloc(8); b.writeUInt32LE(len, 0); b.write(type, 4, 'latin1'); return b; };
  const glb = Buffer.concat([head, ch(json.length, 'JSON'), json, Buffer.concat([ch(body.length, 'BIN\0'), body])]);
  return {glb, rest: Object.fromEntries(nodes.filter((n) => n.rotation).map((n) => [n.name, {p: n.translation ?? [0, 0, 0], q: n.rotation}]))};
}

/** One move as a self-contained GLB (nodes + one animation); returns it with the rest pose of its nodes. */
export function clipGlb(lib, move, {src, end, from = 0, low}) {
  const {gltf} = lib, anim = gltf.animations.find((a) => a.name === src);
  if (!anim) throw Error('No such Quaternius clip: ' + src);
  const keep = gltf.nodes.map((n, i) => [n, i]).filter(([n]) => n.mesh === undefined);
  const remap = new Map(keep.map(([, i], j) => [i, j]));
  const nodes = keep.map(([n]) => {
    const o = {name: qBone(n.name) ?? n.name};
    for (const k of ['translation', 'rotation']) if (n[k]) o[k] = n[k];
    const c = (n.children ?? []).filter((x) => remap.has(x)).map((x) => remap.get(x)); if (c.length) o.children = c;
    return o;
  });
  const tracks = [];
  for (const c of anim.channels) {
    const node = gltf.nodes[c.target.node], name = qBone(node.name), path = c.target.path;
    if (!name || !(path === 'rotation' || (path === 'translation' && name === 'Hips'))) continue; // root motion and scale are dropped
    const s = anim.samplers[c.sampler], t = read(lib, s.input), v = read(lib, s.output), w = NCOMP[v.a.type];
    let times = t.data, vals = v.data;
    const first = Math.max(0, times.findIndex((x) => x >= from));
    if (first) { times = times.slice(first).map((x) => x - times[first]); vals = vals.slice(first * w); }
    if (low && path === 'translation') { const at = node.translation, up = [0, 1, 2].reduce((m, k) => (Math.abs(at[k]) > Math.abs(at[m]) ? k : m), 0); vals = vals.map((x, k) => (k % 3 === up && Math.abs(x) > Math.abs(at[up]) ? at[up] : x)); }
    if (end) { times = new Float32Array([0, 1]); vals = new Float32Array([...vals.slice(-w), ...vals.slice(-w)]); }
    tracks.push({node: remap.get(gltf.nodes.indexOf(node)), path, times, vals, type: v.a.type});
  }
  return packClip(nodes, remap.get(gltf.nodes.findIndex((n) => n.name === 'Rig')), tracks, move, 'build-motion-kit (Quaternius UAL, CC0)');
}
