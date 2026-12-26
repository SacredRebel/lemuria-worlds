// The Temple of Resonance as the project's own map shows it (L72-06, black-mountain-spatial): its hall, the lighter model for a
// distance, its walls for walkers and its candidate site, each from one pinned commit and checked by hash. The map calls the site
// a candidate: not surveyed, not approved, and its height breaks a mapped rule. Those words travel with it into the game.
// Changed on the way in: the pictures are left out, and every surface gets a name the material library dresses.
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {download} from './download.mjs';

const COMMIT = '1811c890a2b060c198f429af7a62e6778b28fab0', L72 = 'docs/master-plan/l72-06/';
const FILES = {
  near: [L72 + 'concepts/grand-temple/grand-temple.glb', 'be493383847071053c555f4d2cdf49e913f5b01c293bc8ae876fcfb8ffa2f92a'],
  far: [L72 + 'concepts/grand-temple/grand-temple-lod1.glb', 'a375a1a2589800d1164038ed22d2aaf9a8de069a4969cf0015eaad9f2a2b0488'],
  walls: [L72 + 'walk-l72.json', '5d6f0e48c708a889b9800c1869ce4b537195d91c6090d5399bfe417973041b87'],
  sites: ['twin/data/placements.json', '419c91363a35ad00e797ded0ac338a1c2f70e5a108b410bf1646f321fea38e36'],
};
/** Surface of the drawing: name in the library (src/worlds/living-earth/render/library.ts), colour, roughness, metal. */
const MADE = {
  sandstone: ['limestone', '#cfb48c', .85], limestone: ['travertine', '#e0d5be', .7], paving: ['travertine', '#cdc0a6', .8], dark: ['fieldstone', '#6d675f', .7], plaster: ['plaster', '#e0d2b9', .9], roofstone: ['terracotta', '#b98f6c', .85], rammed: ['rammed_earth', '#bf9067', .92],
  timber: ['timber', '#86583a', .6], timber2: ['cedar', '#a57b52', .65], felt: ['sage_cloth', '#a3a794', 1], wool: ['sand_wool', '#b9a184', 1], gravel: ['gravel', '#c0b291', .95], bronze: ['bronze', '#a67a3c', .4, .8], tactile: ['bronze', '#a0805a', .6, .2], soil: ['soil', '#5a4030', 1], bark: ['bark', '#6b5038', .9], leaf2: ['leaf', '#6d8048', 1],
};
const sha = (b) => createHash('sha256').update(b).digest('hex'), linear = (h) => [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });

/** The same model without its pictures and their coordinates, with library names on its surfaces. */
export function redress(glb) {
  const len = glb.readUInt32LE(12), j = JSON.parse(glb.toString('utf8', 20, 20 + len)), bin = glb.subarray(28 + len), keep = new Map(), accessors = [], views = [], out = []; let at = 0;
  const take = (i) => { if (keep.has(i)) return keep.get(i); const a = {...j.accessors[i]}, v = j.bufferViews[a.bufferView], from = v.byteOffset ?? 0, b = bin.subarray(from, from + v.byteLength); views.push({...v, buffer: 0, byteOffset: at}); out.push(b); at += b.length; const gap = (4 - at % 4) % 4; if (gap) { out.push(Buffer.alloc(gap)); at += gap; } a.bufferView = views.length - 1; keep.set(i, accessors.push(a) - 1); return keep.get(i); };
  for (const m of j.meshes) for (const p of m.primitives) { for (const [k, i] of Object.entries(p.attributes)) if (k.startsWith('TEXCOORD')) delete p.attributes[k]; else p.attributes[k] = take(i); if (p.indices !== undefined) p.indices = take(p.indices); }
  for (const m of j.materials) { const q = MADE[m.name], old = m.pbrMetallicRoughness; delete m.normalTexture; delete old.baseColorTexture; if (q) { m.name = q[0]; m.pbrMetallicRoughness = {baseColorFactor: [...linear(q[1]), 1], roughnessFactor: q[2], metallicFactor: q[3] ?? 0}; } }
  delete j.images; delete j.textures; delete j.samplers; j.accessors = accessors; j.bufferViews = views; j.buffers = [{byteLength: at}];
  let text = Buffer.from(JSON.stringify(j)); text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]);
  const head = Buffer.alloc(20), mid = Buffer.alloc(8); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + at, 8); head.writeUInt32LE(text.length, 12); head.write('JSON', 16); mid.writeUInt32LE(at); mid.write('BIN\0', 4);
  return Buffer.concat([head, text, mid, ...out]);
}
/** Writes both models and gives back where the map shows the temple and its walls: x, z, width, depth, turn, bottom, top. */
export async function importResonance({cache, out}) {
  mkdirSync(cache, {recursive: true}); const got = {};
  for (const [name, [path, hash]] of Object.entries(FILES)) {
    const file = join(cache, 'resonance-' + name + '-' + hash.slice(0, 12));
    if (!existsSync(file) || sha(readFileSync(file)) !== hash) { const from = 'https://raw.githubusercontent.com/SacredRebel/black-mountain-spatial/' + COMMIT + '/' + path, res = await download(from); if (!res.ok) throw Error('Download failed: ' + from); const b = Buffer.from(await res.arrayBuffer()); if (sha(b) !== hash) throw Error('Pinned source hash mismatch for ' + path); writeFileSync(file, b); }
    got[name] = readFileSync(file);
  }
  const dir = join(out, 'worlds/resonance'); mkdirSync(dir, {recursive: true});
  writeFileSync(join(dir, 'grand-temple.glb'), redress(got.near)); writeFileSync(join(dir, 'grand-temple-lod1.glb'), redress(got.far));
  const row = JSON.parse(got.sites.toString('utf8')).placements.find((p) => p.site?.id === 's-l72-grand-temple'); if (!row) throw Error('The map no longer shows the Temple of Resonance');
  return {commit: COMMIT, sha256: FILES.sites[1], site: row.site, size: row.footprint, walls: JSON.parse(got.walls.toString('utf8')).models['grand-temple']};
}
