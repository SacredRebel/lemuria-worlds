// Mixamo-rigged fighting clips from Paul's own library (Tools & Skills/Game - dev/godot4-3d-characters-main.zip, "Y Bot" animation packs).
// RPM and Quaternius have no kick and no real guard, so those two are cut from here: bones lose the `mixamorig:` prefix,
// only rotations (and Hips travel) are kept, root motion dropped, and the T-pose clip's first frame is the rest pose.
// The source GLB is copied from the zip into the cache once and pinned by sha256; later builds need only the cache.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {packClip} from './quaternius-clips.mjs';

export const MSOURCE = 'Tools & Skills/Game - dev/godot4-3d-characters-main.zip (animations/custom-attack-punch-kick-pack)';
const ENTRY = 'godot4-3d-characters-main/animations/custom-attack-punch-kick-pack/custom-attack-punch-kick-pack.glb';
export const MHASH = '9560053f6776c71402347bf41beb78642307f9ea21b9d2fdacefa1ba07115028';
const ZIP = process.env.MIXAMO_ZIP ?? 'C:/AI-Work/Sacred-Rebel Ai/Tools & Skills/Game - dev/godot4-3d-characters-main.zip';
/** move -> source clip. `until` keeps only the first seconds; `holdAt` freezes the pose at that second (a guard held up). */
export const MPLAN = {
  kick: {src: 'Kicking'},
  block: {src: 'Center Block', holdAt: 0.7, note: 'Mixamo Center Block, frozen on the raised guard'},
};
const sha = (b) => createHash('sha256').update(b).digest('hex');
const strip = (n) => n.replace(/^mixamorig:/, '');

export function loadMixamo(cache) {
  const dir = join(cache, 'mixamo'); mkdirSync(dir, {recursive: true});
  const file = join(dir, 'custom-attack-punch-kick-pack.glb');
  let b = existsSync(file) ? readFileSync(file) : null;
  if (!b || sha(b) !== MHASH) {
    if (!existsSync(ZIP)) throw Error('Mixamo clips: neither the cache nor the library zip is there (set MIXAMO_ZIP)');
    b = execFileSync('unzip', ['-p', ZIP, ENTRY], {maxBuffer: 64 << 20});
    if (sha(b) !== MHASH) throw Error('Pinned source hash mismatch for the Mixamo punch-kick pack');
    writeFileSync(file, b);
  }
  const json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
  const at = 20 + b.readUInt32LE(12) + 8; // JSON chunk, then the BIN chunk's header
  return {gltf: json, bin: b.subarray(at)};
}

const NC = {SCALAR: 1, VEC3: 3, VEC4: 4};
function read({gltf, bin}, i) {
  const a = gltf.accessors[i], v = gltf.bufferViews[a.bufferView], n = a.count * NC[a.type];
  if (a.componentType !== 5126 || v.byteStride) throw Error('Unexpected animation accessor layout');
  const off = bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
  return {a, data: new Float32Array(bin.buffer.slice(off, off + n * 4))};
}

export function mixamoClip(lib, move, {src, until, holdAt}) {
  const {gltf} = lib, anim = gltf.animations.find((a) => a.name === src);
  if (!anim) throw Error('No such Mixamo clip: ' + src);
  const arm = gltf.nodes.findIndex((n) => n.name === 'Armature');
  const keep = gltf.nodes.map((n, i) => [n, i]).filter(([n, i]) => n.mesh === undefined && n.skin === undefined && n.name !== 'Armature' && i !== arm);
  const remap = new Map(keep.map(([, i], j) => [i, j]));
  const nodes = keep.map(([n]) => {
    const o = {name: strip(n.name)};
    for (const k of ['translation', 'rotation']) if (n[k]) o[k] = n[k];
    const c = (n.children ?? []).filter((x) => remap.has(x)).map((x) => remap.get(x)); if (c.length) o.children = c;
    return o;
  });
  // rest pose = the Y Bot T-pose clip's first frame
  const tp = gltf.animations.find((a) => a.name === 'Y Bot-T-Pose');
  for (const c of tp?.channels ?? []) {
    const j = remap.get(c.target.node); if (j === undefined || !['rotation', 'translation'].includes(c.target.path)) continue;
    const w = NC[c.target.path === 'rotation' ? 'VEC4' : 'VEC3'], v = read(lib, tp.samplers[c.sampler].output).data;
    nodes[j][c.target.path] = Array.from(v.slice(0, w));
  }
  const tracks = [];
  for (const c of anim.channels) {
    const j = remap.get(c.target.node), path = c.target.path;
    if (j === undefined || !(path === 'rotation' || (path === 'translation' && nodes[j].name === 'Hips'))) continue;
    const s = anim.samplers[c.sampler], t = read(lib, s.input).data, v = read(lib, s.output), w = NC[v.a.type];
    let n = t.length; if (until) n = Math.max(2, t.findIndex((x) => x > until));
    let times = t.slice(0, n), vals = v.data.slice(0, n * w);
    if (holdAt !== undefined) {
      const i = t.reduce((best, x, k) => (Math.abs(x - holdAt) < Math.abs(t[best] - holdAt) ? k : best), 0);
      times = new Float32Array([0, 1]); vals = new Float32Array([...v.data.slice(i * w, i * w + w), ...v.data.slice(i * w, i * w + w)]);
    }
    tracks.push({node: j, path, times, vals, type: v.a.type});
  }
  return packClip(nodes, remap.get(gltf.nodes.findIndex((n, i) => n.name === 'mixamorig:Root' && remap.has(i))), tracks, move, 'build-motion-kit (Mixamo, from the owner\'s library)');
}
