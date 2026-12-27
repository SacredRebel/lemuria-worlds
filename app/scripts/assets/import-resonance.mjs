// The Temple of Resonance as the project's own map shows it (L72-06, black-mountain-spatial): its hall, the lighter model for a
// distance, its walls for walkers and its candidate site, each from one pinned commit and checked by hash. The map calls the site
// a candidate: not surveyed, not approved, and its height breaks a mapped rule. Those words travel with it into the game.
// Changed on the way in: every surface gets a name the material library dresses, and its picture is left out, but for the carved
// plates, whose picture is their relief. Stone, windows and joinery are the carved ones of L83-02. Its shrubs are drawn leaf by leaf,
// and the land grows its own plants from the simple ones of L72-06 (nature/replant.ts), so the planting still comes from there.
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {download} from './download.mjs';
import {floorCushion} from './resonance/floor-cushion.mjs';

const COMMIT = '80a5995beb4d9541eeaf837a1d9ebe5eab49dc9e', PLANTED = '1811c890a2b060c198f429af7a62e6778b28fab0', L72 = 'docs/master-plan/l72-06/';
const FILES = {
  near: [L72 + 'concepts/grand-temple/grand-temple.glb', 'a1dd722092ffcc737bea5e652c595b3acf2b641f85e906dcef530d3ee1be9a4f'],
  green: [L72 + 'concepts/grand-temple/grand-temple.glb', 'be493383847071053c555f4d2cdf49e913f5b01c293bc8ae876fcfb8ffa2f92a', PLANTED],
  far: [L72 + 'concepts/grand-temple/grand-temple-lod1.glb', 'a375a1a2589800d1164038ed22d2aaf9a8de069a4969cf0015eaad9f2a2b0488'],
  walls: [L72 + 'walk-l72.json', '5d6f0e48c708a889b9800c1869ce4b537195d91c6090d5399bfe417973041b87'],
  sites: ['twin/data/placements.json', '419c91363a35ad00e797ded0ac338a1c2f70e5a108b410bf1646f321fea38e36'],
};
/** Surface of the drawing: name in the library (src/worlds/living-earth/render/library.ts), colour, roughness, metal. */
const MADE = {
  sandstone: ['limestone', '#cfb48c', .85], limestone: ['travertine', '#e0d5be', .7], paving: ['travertine', '#cdc0a6', .8], dark: ['fieldstone', '#6d675f', .7], plaster: ['plaster', '#e0d2b9', .9], roofstone: ['terracotta', '#b98f6c', .85], rammed: ['rammed_earth', '#bf9067', .92], /* the warm points of the floor's star */ rammed2: ['terracotta', '#a87449', .8],
  timber: ['timber', '#86583a', .6], timber2: ['cedar', '#a57b52', .65], felt: ['sage_cloth', '#a3a794', 1], wool: ['sand_wool', '#b9a184', 1], gravel: ['gravel', '#c0b291', .95], bronze: ['bronze', '#a67a3c', .4, .8], tactile: ['bronze', '#a0805a', .6, .2], soil: ['soil', '#5a4030', 1], bark: ['bark', '#6b5038', .9], leaf2: ['leaf', '#6d8048', 1],
};
const sha = (b) => createHash('sha256').update(b).digest('hex'), linear = (h) => [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });

const PLANTS = /^(leaf2?|sage|lavender|bark|soil)$/, CARVED = 'relief';
/** The hall's wall ends 17.2 m out. The older model had planters above the doors on its inside too; the carved wall has no shelf there, and
 * what grows from a planter just outside would reach through it. */
const HALL = 18.4;
/** The roofs of the four porches are dressed stone now, no longer beds. */
const onPorch = (x, y, z) => y > 3.2 && Math.min(Math.abs(x), Math.abs(z)) < 4 && Math.hypot(x, z) < 21;
/** Points and triangles of one part, changed: no planting inside the hall, and sewn cushions where the plain ones lay. */
function mend(name, p, n, t) {
  const c = (i, k) => (p[t[i] * 3 + k] + p[t[i + 1] * 3 + k] + p[t[i + 2] * 3 + k]) / 3, keep = [];
  if (PLANTS.test(name)) { for (let i = 0; i < t.length; i += 3) if (Math.hypot(c(i, 0), c(i, 2)) > HALL && !onPorch(c(i, 0), c(i, 1), c(i, 2))) keep.push(t[i], t[i + 1], t[i + 2]); return keep.length === t.length ? null : {p, n, t: keep}; }
  if (name !== 'wool') return null;
  // Twelve of them lie on a ring; what hangs higher is a cord and stays.
  const spots = new Map(); for (let i = 0; i < t.length; i += 3) { if (c(i, 1) > .3) { keep.push(t[i], t[i + 1], t[i + 2]); continue; } const near = [...spots.keys()].find((k) => Math.hypot(k[0] - c(i, 0), k[1] - c(i, 2)) < .9), k = near ?? [c(i, 0), c(i, 2)], b = spots.get(k) ?? [9, 9, 9, -9, -9]; for (let q = 0; q < 3; q++) { const o = t[i + q] * 3; b[0] = Math.min(b[0], p[o]); b[1] = Math.min(b[1], p[o + 1]); b[2] = Math.min(b[2], p[o + 2]); b[3] = Math.max(b[3], p[o]); b[4] = Math.max(b[4], p[o + 2]); } spots.set(k, b); }
  if (spots.size !== 12) throw Error('The hall no longer has twelve cushions but ' + spots.size);
  const one = floorCushion(), P = [...p], N = [...n];
  for (const [x0, y, z0, x1, z1] of spots.values()) { const from = P.length / 3, x = (x0 + x1) / 2, z = (z0 + z1) / 2; for (let i = 0; i < one.position.length; i += 3) P.push(one.position[i] + x, one.position[i + 1] + y, one.position[i + 2] + z); N.push(...one.normal); for (const i of one.index) keep.push(from + i); }
  return {p: P, n: N, t: keep};
}
const parse = (glb) => { const len = glb.readUInt32LE(12); return {j: JSON.parse(glb.toString('utf8', 20, 20 + len)), bin: glb.subarray(28 + len)}; };
/** The model with library names on its surfaces, without pictures except the carved relief; `green` lends its planting. */
export function redress(glb, green) {
  const main = parse(glb), lent = green && parse(green), accessors = [], views = [], out = [], materials = [], images = [], textures = []; let at = 0;
  const put = (v, bin) => { const from = v.byteOffset ?? 0, b = bin.subarray(from, from + v.byteLength); views.push({...v, buffer: 0, byteOffset: at}); out.push(b); at += b.length; const gap = (4 - at % 4) % 4; if (gap) { out.push(Buffer.alloc(gap)); at += gap; } return views.length - 1; };
  const dress = ({j, bin}, wanted) => {
    const keep = new Map(), named = new Map(), shown = new Map();
    const take = (i) => { if (!keep.has(i)) { const a = {...j.accessors[i]}; a.bufferView = put(j.bufferViews[a.bufferView], bin); keep.set(i, accessors.push(a) - 1); } return keep.get(i); };
    const read = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], k = a.type === 'VEC3' ? 3 : 1, T = {5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5122: Int16Array, 5120: Int8Array}[a.componentType], size = T.BYTES_PER_ELEMENT, step = v.byteStride ?? size * k, o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), d = new DataView(bin.buffer, bin.byteOffset), get = {5126: 'getFloat32', 5125: 'getUint32', 5123: 'getUint16', 5122: 'getInt16', 5120: 'getInt8'}[a.componentType], out = [], by = a.normalized ? 2 ** (size * 8 - 1) - 1 : 1; for (let q = 0; q < a.count; q++) for (let c = 0; c < k; c++) out.push(d[get](o + q * step + c * size, true) / by); return out; };
    const write = (list, type) => { const short = type !== 'VEC3' && list.every((v) => v < 65535), T = type === 'VEC3' ? Float32Array : short ? Uint16Array : Uint32Array, d = T.from(list), a = {bufferView: put({byteLength: d.byteLength, target: type === 'VEC3' ? 34962 : 34963}, Buffer.from(d.buffer)), componentType: type === 'VEC3' ? 5126 : short ? 5123 : 5125, count: d.length / (type === 'VEC3' ? 3 : 1), type}; if (type === 'VEC3') { a.min = [9e9, 9e9, 9e9]; a.max = [-9e9, -9e9, -9e9]; d.forEach((v, i) => { a.min[i % 3] = Math.min(a.min[i % 3], v); a.max[i % 3] = Math.max(a.max[i % 3], v); }); } return accessors.push(a) - 1; };
    const picture = (t) => { if (!shown.has(t.index)) { const {bufferView, ...im} = j.images[j.textures[t.index].source]; images.push({...im, bufferView: put(j.bufferViews[bufferView], bin)}); shown.set(t.index, textures.push({source: images.length - 1, sampler: 0}) - 1); } return {...t, index: shown.get(t.index)}; };
    const material = (i) => { if (named.has(i)) return named.get(i); const m = structuredClone(j.materials[i]), carved = m.name === CARVED, q = MADE[m.name], old = m.pbrMetallicRoughness;
      if (carved) { old.baseColorTexture = picture(old.baseColorTexture); m.normalTexture = picture(m.normalTexture); m.name = 'limestone'; } else { delete m.normalTexture; delete old.baseColorTexture; }
      if (q) { m.name = q[0]; m.pbrMetallicRoughness = {baseColorFactor: [...linear(q[1]), 1], roughnessFactor: q[2], metallicFactor: q[3] ?? 0}; }
      named.set(i, materials.push(m) - 1); return named.get(i); };
    return j.meshes.map((m) => ({...m, primitives: m.primitives.filter((p) => wanted(j.materials[p.material].name)).map((p) => {
      const name = j.materials[p.material].name, own = p.indices !== undefined && p.attributes.NORMAL !== undefined && lent && (name === 'wool' || PLANTS.test(name)) ? mend(name, read(p.attributes.POSITION), read(p.attributes.NORMAL), read(p.indices)) : null;
      if (own) { const used = new Map(), P = [], N = [], t = own.t.map((i) => { if (!used.has(i)) { used.set(i, used.size); P.push(own.p[i * 3], own.p[i * 3 + 1], own.p[i * 3 + 2]); N.push(own.n[i * 3], own.n[i * 3 + 1], own.n[i * 3 + 2]); } return used.get(i); }); return {...p, attributes: {POSITION: write(P, 'VEC3'), NORMAL: write(N, 'VEC3')}, indices: write(t, 'SCALAR'), material: material(p.material)}; }
      const carved = name === CARVED, attributes = Object.fromEntries(Object.entries(p.attributes).filter(([k]) => carved || !k.startsWith('TEXCOORD')).map(([k, i]) => [k, take(i)]));
      return {...p, attributes, ...(p.indices === undefined ? {} : {indices: take(p.indices)}), material: material(p.material)}; })}));
  };
  const j = main.j, still = (n) => !n.matrix && !n.translation && !n.rotation && !n.scale, meshes = dress(main, (n) => !lent || !PLANTS.test(n));
  if (lent) { if (![...j.nodes, ...lent.j.nodes].every(still)) throw Error('The temple models no longer share one frame'); }
  const all = [...meshes, ...(lent ? dress(lent, (n) => PLANTS.test(n)) : [])], nodes = [];
  // Meshes left without a part go; every node stands at the origin, so the lent planting simply joins the list.
  j.nodes.forEach((n) => nodes.push(n.mesh !== undefined && !all[n.mesh].primitives.length ? {name: n.name} : {...n}));
  const top = nodes[j.scenes[j.scene ?? 0].nodes[0]]; if (lent) lent.j.nodes.forEach((n) => { if (n.mesh === undefined || !all[meshes.length + n.mesh].primitives.length) return; (top.children ??= []).push(nodes.push({name: 'planting-' + n.mesh, mesh: meshes.length + n.mesh}) - 1); });
  const live = new Map(), kept = all.filter((m, i) => m.primitives.length && live.set(i, live.size)); for (const n of nodes) if (n.mesh !== undefined) n.mesh = live.get(n.mesh);
  Object.assign(j, {nodes, meshes: kept, materials, accessors, bufferViews: views, buffers: [{byteLength: at}]});
  delete j.images; delete j.textures; delete j.samplers; if (images.length) Object.assign(j, {images, textures, samplers: [{magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497}]});
  let text = Buffer.from(JSON.stringify(j)); text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]);
  const head = Buffer.alloc(20), mid = Buffer.alloc(8); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + at, 8); head.writeUInt32LE(text.length, 12); head.write('JSON', 16); mid.writeUInt32LE(at); mid.write('BIN\0', 4);
  return Buffer.concat([head, text, mid, ...out]);
}
/** Writes both models and gives back where the map shows the temple and its walls: x, z, width, depth, turn, bottom, top. */
export async function importResonance({cache, out}) {
  mkdirSync(cache, {recursive: true}); const got = {};
  for (const [name, [path, hash, commit = COMMIT]] of Object.entries(FILES)) {
    const file = join(cache, 'resonance-' + name + '-' + hash.slice(0, 12));
    if (!existsSync(file) || sha(readFileSync(file)) !== hash) { const from = 'https://raw.githubusercontent.com/SacredRebel/black-mountain-spatial/' + commit + '/' + path, res = await download(from); if (!res.ok) throw Error('Download failed: ' + from); const b = Buffer.from(await res.arrayBuffer()); if (sha(b) !== hash) throw Error('Pinned source hash mismatch for ' + path); writeFileSync(file, b); }
    got[name] = readFileSync(file);
  }
  const dir = join(out, 'worlds/resonance'); mkdirSync(dir, {recursive: true});
  writeFileSync(join(dir, 'grand-temple.glb'), redress(got.near, got.green)); writeFileSync(join(dir, 'grand-temple-lod1.glb'), redress(got.far));
  const row = JSON.parse(got.sites.toString('utf8')).placements.find((p) => p.site?.id === 's-l72-grand-temple'); if (!row) throw Error('The map no longer shows the Temple of Resonance');
  return {commit: COMMIT, sha256: FILES.sites[1], site: row.site, size: row.footprint, walls: JSON.parse(got.walls.toString('utf8')).models['grand-temple']};
}
