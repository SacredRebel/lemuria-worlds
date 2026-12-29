// Gym models: fetched from poly.pizza, checked by hash, written to assets/export/assets/gym/<name>.glb in real metres, on the floor, centred, small.
// Run by `npm run assets`; nothing binary is kept in Git. Authors and licences: assets/LICENSES.md.
//   node scripts/gym/pack.mjs [out]
import {NodeIO, getBounds} from '@gltf-transform/core';
import {dedup, flatten, join, prune, quantize, weld} from '@gltf-transform/functions';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {join as at} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {download} from '../assets/download.mjs';

const HOST = process.env.GYM_HOST ?? 'https://static.poly.pizza';
// source file: [poly.pizza file id, sha256]
const SOURCES = {
  dumbbell: ['a9b5fb20-6ecb-4f20-996f-88743f2519da', '9093c61e7c336df566e20921fbcb19e1bbda03416628038d769a41d4d4b2e768'],
  kettlebell: ['9044238c-c3ef-47ae-a8e1-5a140cb64e78', '318a14c6bc289fd794cf802e823ef8464f9ebbf0d568c2d3a588eda1e91b5780'],
  treadmill: ['3e287848-b63e-4856-9aa8-f42fc18f9226', 'd31981cb7df90a09cd5205cd89239d8b2a58c293327da64c1263e26a7c4c7025'],
  bike: ['0ce0d750-b13d-4b7b-9f7b-23a4fa46f418', '8225bf4be9dd8f3625035bf1c870958b0d36328296f0de33d704b576483a9e57'],
  bag: ['90587b18-dc2a-4e7f-ab90-c20fd8fced09', '27a4d4c9935ff2930937e72850cad95723031cc0184e62311cc41d408f9423e2'],
  gong: ['6911f3f9-d9c5-475c-a16f-638627854007', '8d369df160d1963df128dd7cc9ea38a7106d54910d6537883d645a6df8c933f8'],
  drum: ['58bd1985-0f3e-47f3-8c36-c19f958eea74', 'e4733e13ea998a663ad0ea8aa03096b57dd61655bdeaf073688697c36417aeee'],
  lantern: ['686aaafe-8e8e-4f39-8719-511311724193', '6bb865b350746ef3b65050d0d960f86c384b3111db1f269f5a693cc2ce3292ca'],
  benchset: ['bb8bd6c6-b960-47de-902b-1fde4f7c4841', 'd76cc05e9bafec8f2b30df479fa8d17d6f669594f338150b1728af477abb45fb'],
  dummy: ['2b9e9ce4-5434-4a0d-ae66-9224dad78a77', '789c3f05b248a2a76c777a660e3908793f531afdefebbff5a867064c4bd418af']};
const PIECES = {
  dumbbell: ['dumbbell', 'x', .34, 0], kettlebell: ['kettlebell', 'y', .29, 0], treadmill: ['treadmill', 'z', 1.75, 180], bike: ['bike', 'x', 1.15, -90],
  bag: ['bag', 'y', 1.5, 0], gong: ['gong', 'y', 1.6, 0], drum: ['drum', 'x', .7, 0], lantern: ['lantern', 'y', .45, 0], dummy: ['dummy', 'y', 1.6, 0],
  bench: ['benchset', 'y', .47, -90, [2]], 'bench-rack': ['benchset', 'y', 1, -90, [0, 1, 2]]};
const here = fileURLToPath(new URL('.', import.meta.url));
export async function buildGym({cache = at(here, '../../.cache/asset-sources'), out = at(here, '../../../assets/export')} = {}) {
const from = at(cache, 'gym'), to = at(out, 'assets/gym'); mkdirSync(from, {recursive: true}); mkdirSync(to, {recursive: true});
let down = false;
for (const [name, [id, hash]] of Object.entries(SOURCES)) {
  const file = at(from, name + '.glb'), ok = (b) => createHash('sha256').update(b).digest('hex') === hash;
  if (existsSync(file) && ok(readFileSync(file))) continue;
  // A model that cannot be fetched is left out (the page shows nothing in its place); a wrong file still stops the build.
  if (down) continue;
  const res = await download(`${HOST}/${id}.glb`, fetch, [1000, 3000]);
  if (!res.ok) { down = !res.status; console.warn(`Gym model "${name}" not fetched from ${HOST}: built without it.`); continue; }
  const bytes = Buffer.from(await res.arrayBuffer()); if (!ok(bytes)) throw Error('Pinned source hash mismatch for gym ' + name);
  writeFileSync(file, bytes);
}
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const [name, [file, side, long, turn, keep]] of Object.entries(PIECES)) {
  if (!existsSync(at(from, file + '.glb'))) continue;
  const doc = await io.read(at(from, file + '.glb')), root = doc.getRoot(), scene = root.listScenes()[0];
  if (keep) { const all = root.listNodes().filter((n) => n.getMesh()); all.forEach((n, i) => { if (!keep.includes(i)) n.dispose(); }); }
  const top = doc.createNode('gym-' + name); for (const c of scene.listChildren()) { scene.removeChild(c); top.addChild(c); } scene.addChild(top);
  const size = () => { const b = getBounds(scene); return b.max.map((v, k) => v - b.min[k]); };
  const s = long / size()['xyz'.indexOf(side)], half = turn * Math.PI / 360;
  top.setScale([s, s, s]).setRotation([0, Math.sin(half), 0, Math.cos(half)]);
  const b = getBounds(scene); top.setTranslation([-(b.min[0] + b.max[0]) / 2, -b.min[1], -(b.min[2] + b.max[2]) / 2]);
  await doc.transform(flatten(), join({keepNamed: false}), weld(), dedup(), prune(), quantize());
  await io.write(at(to, name + '.glb'), doc);
  console.log(name.padEnd(12), size().map((v) => v.toFixed(2)).join(' x '), (statSync(at(to, name + '.glb')).size / 1024).toFixed(1) + ' kB');
}
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) await buildGym(process.argv[2] ? {out: process.argv[2]} : {});
