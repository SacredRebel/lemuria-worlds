// Packs Lyra's built pieces for the game: one city file, one file per being, tiling surfaces, the walk grid and a manifest
// with the hash of every file. Run after assets/source/lyra/{build,citygrid,pack,people,textures}.py; see that folder's README.
//   node scripts/assets/pack-lyra.mjs <raw folder> <people folder> <texture folder> <out folder>
import {createHash} from 'node:crypto';
import {copyFileSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {Document, Logger, NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization} from '@gltf-transform/extensions';
import {dedup, mergeDocuments, meshopt, prune, reorder, quantize, unpartition, weld} from '@gltf-transform/functions';
import {MeshoptDecoder, MeshoptEncoder} from 'meshoptimizer';
const [raw, people, tex, out] = process.argv.slice(2).map((p) => resolve(p));
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const quiet = new Logger(Logger.Verbosity.ERROR);
const io = new NodeIO().setLogger(quiet).registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder});
mkdirSync(out, {recursive: true});
const city = new Document().setLogger(quiet); city.createScene('city');
for (const f of readdirSync(raw).filter((f) => f.endsWith('.glb') && f !== 'ground.glb').sort()) {
  const d = await io.read(join(raw, f)), name = f.slice(0, -4), node = d.getRoot().listNodes().find((n) => n.getMesh()); node.setName(name); node.getMesh().setName(name); mergeDocuments(city, d);
}
{ const [first, ...rest] = city.getRoot().listScenes(); for (const s of rest) { for (const n of s.listChildren()) first.addChild(n); s.dispose(); } }
// Surface coordinates are metres / 4 and run far past 1. Whole turns are taken off and the rest is divided by 64, so they
// can be stored in 16 bits; the game's materials multiply them back.
for (const a of new Set(city.getRoot().listMeshes().flatMap((m) => m.listPrimitives().map((p) => p.getAttribute('TEXCOORD_0'))))) {
  const v = a.getArray(), lo = [Infinity, Infinity], hi = [-Infinity, -Infinity]; for (let i = 0; i < v.length; i++) { lo[i % 2] = Math.min(lo[i % 2], v[i]); hi[i % 2] = Math.max(hi[i % 2], v[i]); }
  const o = lo.map(Math.floor); if (hi[0] - o[0] > 64 || hi[1] - o[1] > 64) throw Error('surface coordinates too wide'); a.setArray(Float32Array.from(v, (x, i) => (x - o[i % 2]) / 64));
}
await city.transform(unpartition(), dedup(), weld(), prune({keepAttributes: true}), meshopt({encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeTexcoord: 16, quantizeNormal: 10}));
await io.write(join(out, 'city.glb'), city);
const ground = await io.read(join(raw, 'ground.glb')); await ground.transform(meshopt({encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16})); await io.write(join(out, 'ground.glb'), ground);
for (const f of readdirSync(people).filter((f) => f.endsWith('.glb'))) {
  const d = await io.read(join(people, f)); await d.transform(meshopt({encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 9, quantizeTexcoord: 12, quantizeWeight: 8})); await io.write(join(out, 'being-' + f), d);
}
for (const f of readdirSync(tex)) copyFileSync(join(tex, f), join(out, f));
for (const f of ['walk.bin', 'plan.json', 'land.webp']) copyFileSync(join(raw, f), join(out, f));
const files = Object.fromEntries(readdirSync(out).filter((f) => f !== 'manifest.json').sort().map((f) => { const b = readFileSync(join(out, f)); return [f, {bytes: b.length, sha256: createHash('sha256').update(b).digest('hex')}]; }));
writeFileSync(join(out, 'manifest.json'), JSON.stringify({world: 'lyra', version: 1, status: 'fictional world; nothing here is a real place, plan or record', licence: 'original work for Lemuria Worlds', files}, null, 1) + '\n');
console.log(Object.entries(files).map(([f, v]) => `${f} ${(v.bytes / 1024).toFixed(0)}K`).join(', '), 'total', (Object.values(files).reduce((a, v) => a + v.bytes, 0) / 1048576).toFixed(1), 'MB');
