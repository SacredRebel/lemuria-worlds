// World life and sound for Living Earth: CC0 farm animals and CC0 sound effects, pinned by commit and sha256.
// - Animals: Quaternius "Ultimate Animated Animal Pack" (CC0, https://quaternius.com), from a public GitHub copy of
//   its glTF files. Each is cut down to the four clips the village uses and written as one small GLB.
// - Sounds: Kenney's starter kits (sounds CC0, code MIT), copied as they are (small .ogg files).
// Output: assets/export/assets/life/*.glb and assets/export/assets/sound/*.ogg (git-ignored, like the motion kit).
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

const sha = (b) => createHash('sha256').update(b).digest('hex');
const ANIMALS_AT = 'https://raw.githubusercontent.com/benjaminpjones/catch-the-animal/cf8e52eeb64429a210cebb4b12fe62b3ab06af2b/models/glTF/';
export const ANIMALS = {
  Horse: '3deb61550dff1d2786d04b6e8559d63ad3907d6ab606ba28ce0af074ed96341b',
  Cow: 'b04af067688d9fadf1395b4456dbf3117c2f760fb49e704ee5c8b6391fc8adb5',
  Donkey: '4cbb2eb7d057789c945b6445d99d0c73b76c0caf7ac9b37ce88a04ca718be2ff',
  Alpaca: '5009bfa756c7b7af5e02263d47a6d9088cadaada2240b41b4e87f31327b0e063',
  ShibaInu: '3236979b94a840eb72d9ce091b1361da327a96f5ce068e666680297480f30f6b',
};
export const KEEP = ['Idle', 'Idle_2', 'Walk', 'Eating'];
const KENNEY = 'https://raw.githubusercontent.com/KenneyNL/';
export const SOUNDS = {
  // footsteps on grass (soft) and on paved ground (bright): one recording of several steps each, cut in the browser
  'steps-grass.ogg': [KENNEY + 'Starter-Kit-FPS/185fd2326d74a5cf858cffc616f87cf9696f9cc0/sounds/walking.ogg', '51d44e4ce2e06607f7be1bb7fe60d7630c78fdbcd608e7c65d5a8910cc88680c'],
  'steps-path.ogg': [KENNEY + 'Starter-Kit-3D-Platformer/3fa8a04b1c01ab23db43123d4ce814a34c3fc7f0/sounds/walking.ogg', 'e4043660b7bc15bd1ec208c4193838da5a2618bde6f35e3d76654557268aa221'],
  'jump-a.ogg': [KENNEY + 'Starter-Kit-FPS/185fd2326d74a5cf858cffc616f87cf9696f9cc0/sounds/jump_a.ogg', '8aba76c0bedcbb0eed297d1617500b48fefc674272b168b3f06418a2ab0a940b'],
  'jump-b.ogg': [KENNEY + 'Starter-Kit-FPS/185fd2326d74a5cf858cffc616f87cf9696f9cc0/sounds/jump_b.ogg', '47e6e32edfebfb884b9dfd6116dccf0cda81af09bd36009022cf99464837e59c'],
  'land.ogg': [KENNEY + 'Starter-Kit-3D-Platformer/3fa8a04b1c01ab23db43123d4ce814a34c3fc7f0/sounds/land.ogg', '145a1c17125dc4d344ac135bc5073e35ea12e19700ca30ee6e1e477010b4dca0'],
  'thud.ogg': [KENNEY + 'Starter-Kit-3D-Platformer/3fa8a04b1c01ab23db43123d4ce814a34c3fc7f0/sounds/fall.ogg', 'e5d4c5b36e738eeb55ee9c8deffd526af313623e50580a096302021c4e138268'],
};

async function pinned(cache, name, url, want) {
  const file = join(cache, name);
  if (existsSync(file) && sha(readFileSync(file)) === want) return readFileSync(file);
  const res = await fetch(url);
  if (!res.ok) throw Error('Download failed: ' + url);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (sha(bytes) !== want) throw Error('Pinned source hash mismatch for ' + url);
  writeFileSync(file, bytes);
  return bytes;
}

const SIZE = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16}, BYTES = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4};
/** A .gltf with one embedded buffer -> a GLB holding only the meshes, skins and the `keep` clips (and only their bytes). */
export function compactGlb(gltf, keep) {
  const j = structuredClone(gltf);
  if (j.buffers.length !== 1 || !j.buffers[0].uri?.startsWith('data:')) throw Error('Expected one embedded buffer');
  const src = Buffer.from(j.buffers[0].uri.split(',')[1], 'base64');
  j.animations = (j.animations ?? []).filter((a) => keep.includes(a.name));
  const used = new Set();
  for (const m of j.meshes) for (const p of m.primitives) {
    Object.values(p.attributes).forEach((a) => used.add(a)); if (p.indices !== undefined) used.add(p.indices);
    for (const t of p.targets ?? []) Object.values(t).forEach((a) => used.add(a));
  }
  for (const s of j.skins ?? []) if (s.inverseBindMatrices !== undefined) used.add(s.inverseBindMatrices);
  for (const a of j.animations) for (const s of a.samplers) used.add(s.input).add(s.output);
  const parts = [], views = [], remap = new Map(), accessors = [];
  let at = 0;
  [...used].sort((a, b) => a - b).forEach((i) => {
    const acc = j.accessors[i];
    if (acc.sparse || acc.bufferView === undefined) throw Error('Sparse or empty accessors are not handled');
    const bv = j.bufferViews[acc.bufferView], elem = SIZE[acc.type] * BYTES[acc.componentType], stride = bv.byteStride ?? elem;
    const start = (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0), len = stride * (acc.count - 1) + elem;
    parts.push(src.subarray(start, start + len)); const pad = (4 - (len % 4)) % 4; if (pad) parts.push(Buffer.alloc(pad));
    views.push({buffer: 0, byteOffset: at, byteLength: len, ...(bv.byteStride && {byteStride: bv.byteStride}), ...(bv.target && {target: bv.target})});
    remap.set(i, accessors.length); accessors.push({...acc, bufferView: views.length - 1, byteOffset: 0}); at += len + pad;
  });
  const r = (i) => remap.get(i);
  for (const m of j.meshes) for (const p of m.primitives) {
    for (const k in p.attributes) p.attributes[k] = r(p.attributes[k]); if (p.indices !== undefined) p.indices = r(p.indices);
    for (const t of p.targets ?? []) for (const k in t) t[k] = r(t[k]);
  }
  for (const s of j.skins ?? []) if (s.inverseBindMatrices !== undefined) s.inverseBindMatrices = r(s.inverseBindMatrices);
  for (const a of j.animations) for (const s of a.samplers) { s.input = r(s.input); s.output = r(s.output); }
  j.accessors = accessors; j.bufferViews = views; j.buffers = [{byteLength: at}];
  const bin = Buffer.concat(parts);
  let text = Buffer.from(JSON.stringify(j)); text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)]);
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + text.length + 8 + bin.length, 8);
  const chunk = (b, type) => { const h = Buffer.alloc(8); h.writeUInt32LE(b.length, 0); h.writeUInt32LE(type, 4); return Buffer.concat([h, b]); };
  return Buffer.concat([head, chunk(text, 0x4e4f534a), chunk(bin, 0x004e4942)]);
}

export async function buildLifeKit({cache, out}) {
  const dir = join(cache, 'life'); mkdirSync(dir, {recursive: true});
  const life = join(out, 'assets/life'), sound = join(out, 'assets/sound'); mkdirSync(life, {recursive: true}); mkdirSync(sound, {recursive: true});
  const report = {};
  for (const [name, want] of Object.entries(ANIMALS)) {
    const gltf = JSON.parse((await pinned(dir, name + '.gltf', ANIMALS_AT + name + '.gltf', want)).toString());
    const glb = compactGlb(gltf, KEEP);
    // self-check: the clips we play are there, and the cut file still parses as a GLB
    const back = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString());
    if (!['Idle', 'Walk'].every((n) => back.animations.some((a) => a.name === n))) throw Error(name + ': Idle or Walk clip missing');
    if (glb.readUInt32LE(8) !== glb.length) throw Error(name + ': bad GLB length');
    writeFileSync(join(life, name.toLowerCase() + '.glb'), glb); report[name] = glb.length;
  }
  for (const [name, [url, want]] of Object.entries(SOUNDS)) writeFileSync(join(sound, name), await pinned(dir, 'sound-' + name, url, want));
  writeFileSync(join(life, 'LICENSE.txt'), 'Animals: Quaternius, Ultimate Animated Animal Pack, CC0 1.0 (https://quaternius.com).\nSounds (../sound): Kenney starter kits, CC0 1.0 (https://kenney.nl).\n');
  return report;
}

if (process.argv[1]?.endsWith('build-life-kit.mjs')) {
  const app = join(import.meta.dirname, '../..');
  console.log(await buildLifeKit({cache: join(app, '.cache/asset-sources'), out: join(app, '../assets/export')}));
}
