// Lemuria Signature Estate 1.2.0 (L69-B; furniture, cabinets and curtains remade in L83-02): the house, its walk mesh and its rooms, taken from the review package and written
// as the same file as before (estate-lemuria-signature-estate.glb), so its name, card and address stay.
// Every file must match its hash. What changes on the way in: 379 small draws become a few, one for each kind of surface,
// with the colours kept on the corners; numbers are stored smaller (2.5 mm); the door leaves stay separate and swing.
//   node scripts/assets/import-signature.mjs            (SIGNATURE_DIR=<folder> reads the files from there)
// To go back to 1.1.0: revert the commit that added this file. founding-estate-generator.mjs still builds it.
import {download} from './download.mjs';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Color, Matrix4, Vector3} from 'three';
import {parseGlb} from './glb-audit.mjs';

const here = fileURLToPath(new URL('.', import.meta.url)), sha = (b) => createHash('sha256').update(b).digest('hex');
export const ID = 'estate-lemuria-signature-estate';
/** Surfaces by name. First hit wins; the first word is a name the surface library reads. */
const KINDS = [
  [/^glass$/, 'glass'], [/^water$/, 'water'], [/^glow/, 'glow'], [/^mirror$/, 'mirror'], [/bronze|steel|seam|corten/, 'metal_bronze'],
  [/^leaf|^flower|^blade|thyme|sedum/, 'oak_leaf'], [/^bark$/, 'timber'], [/oak|book/, 'timber'], [/linen|wool|rug|leather/, 'linen'], [/soil/, 'soil'], [/^dg$|setts|paving/, 'gravel'],
  [/basalt/i, 'fieldstone'], [/travertine|limecrete|concrete|mosaic|ceramic|charcoal|produce|terracotta/, 'travertine'], [/plaster|limewash/i, 'plaster'], [/limestone|stone/i, 'limestone'],
];
const LOOK = {glass: {rough: .04, alpha: .22}, water: {rough: .05, alpha: .8}, glow: {rough: .6, glow: 1}, mirror: {rough: .05, metal: 1}, metal_bronze: {rough: .4, metal: .9}, oak_leaf: {rough: .8, both: 1}, timber: {rough: .5}, linen: {rough: .93}, soil: {rough: .95}, gravel: {rough: .88}, fieldstone: {rough: .6}, travertine: {rough: .5}, plaster: {rough: .88}, limestone: {rough: .7}};
const kindOf = (name) => { for (const [re, k] of KINDS) if (re.test(name)) return k; throw Error('No surface for ' + name); };

/** All triangles of a node as flat corners. */
function read({json, bin}) {
  const get = (i) => { const a = json.accessors[i], v = json.bufferViews[a.bufferView], C = {5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array}[a.componentType], n = a.count * (a.type === 'VEC3' ? 3 : 1), at = (v.byteOffset ?? 0) + (a.byteOffset ?? 0); return new C(bin.buffer.slice(bin.byteOffset + at, bin.byteOffset + at + n * C.BYTES_PER_ELEMENT)); };
  return json.nodes.filter((n) => n.mesh !== undefined).map((n) => ({name: n.name, at: n.translation ?? [0, 0, 0], extras: n.extras ?? null, prims: json.meshes[n.mesh].primitives.map((p) => ({material: json.materials[p.material], P: get(p.attributes.POSITION), N: get(p.attributes.NORMAL), I: p.indices === undefined ? null : get(p.indices)}))}));
}
/** Rooms as in 1.1.0, which has the same plan: their outlines come from that file, their standing places from the new one. */
function interaction(old, nav, leaves, tri) {
  const ix = structuredClone(old), spot = (name) => nav.anchors.find((a) => a.name === name)?.position, near = (a, b) => a.map((v, i) => Math.round((i === 1 ? b : v) * 100) / 100);
  for (const r of ix.rooms) { const p = spot(r.name); if (!p) throw Error('The new house has no place for ' + r.name); r.spot = near(p, 0); }
  for (const k of ['entry', 'insideSpawn', 'exit']) ix.markers[k] = [ix.markers[k][0], 0, ix.markers[k][2]];
  // The walk starts on the forecourt and ends there.
  const roof = nav.anchors.find((a) => a.id === 'lookout').position, foot = nav.anchors.find((a) => a.id === 'stair').position, arrival = nav.anchors.find((a) => a.id === 'arrival').position;
  ix.markers.exit = [arrival[0], arrival[1], arrival[2] - 3]; ix.markers.entry = [0, -.06, 33];
  let y0 = Infinity; const box = [Infinity, Infinity, -Infinity, -Infinity]; for (let i = 0; i < tri.length; i += 3) { box[0] = Math.min(box[0], tri[i]); box[1] = Math.min(box[1], tri[i + 2]); box[2] = Math.max(box[2], tri[i]); box[3] = Math.max(box[3], tri[i + 2]); y0 = Math.min(y0, tri[i + 1]); }
  ix.site = {x0: Math.floor(box[0]), z0: Math.floor(box[1]), x1: Math.ceil(box[2]), z1: Math.ceil(Math.max(box[3], arrival[2] + 2))};
  ix.levels = [{index: 0, y: 0, name: 'ground'}, {index: 1, y: roof[1], name: 'roof garden'}]; ix.raised = []; ix.stairs = [];
ix.rooms.push({name: 'Forecourt', use: 'terrace', level: 0, rect: {x0: -12, x1: 12, z0: 30, z1: 54}, spot: arrival}, {name: 'Round stair', use: 'terrace', level: 0, rect: {x0: 7.3, x1: 11.4, z0: 23, z1: 28.4}, spot: foot}, {name: 'Roof garden', use: 'terrace', level: 1, rect: {x0: -7, x1: 7, z0: 24, z1: 29}, spot: roof});
  ix.doors = ix.doors.map((d) => ({...d, position: [d.position[0], 0, d.position[2]], leaf: 'none'})); ix.obstacles = [];
  ix.colliders = ix.colliders.map((c) => ({...c, min: [c.min[0], Math.max(0, c.min[1] - .3), c.min[2]], max: [c.max[0], c.max[1] - .3, c.max[2]]}));
  return {...ix, walk: 'collider', leaves};
}

/** What stands in the garden: [the leaf it wears, x, y, z, height]. Trunks meet the ground in rings; every leaf belongs to the nearest one. */
export function treesOf(prims) {
  const feet = []; for (const {material, P} of prims) if (material.name === 'bark') for (let i = 0; i < P.length; i += 3) if (P[i + 1] < .05) { const f = feet.find((q) => Math.hypot(q.x - P[i], q.z - P[i + 2]) < .8); if (!f) feet.push({x: P[i], y: P[i + 1], z: P[i + 2], w: 1, top: 0, of: {}}); else { f.x += (P[i] - f.x) / ++f.w; f.z += (P[i + 2] - f.z) / f.w; f.y = Math.min(f.y, P[i + 1]); } }
  for (const {material, P} of prims) if (material.name !== 'bark') for (let i = 0; i < P.length; i += 12) { let best = feet[0], far = 1e9; for (const f of feet) { const d = Math.hypot(f.x - P[i], f.z - P[i + 2]); if (d < far) { far = d; best = f; } } best.top = Math.max(best.top, P[i + 1]); best.of[material.name] = (best.of[material.name] ?? 0) + 1; }
  return feet.filter((f) => f.top > 1).map((f) => [Object.entries(f.of).sort((a, b) => b[1] - a[1])[0][0].replace(/^leaf-/, ''), ...[f.x, f.y, f.z, f.top - f.y].map((v) => Math.round(v * 100) / 100)]);
}
export function buildSignature({model, collision, navigation, before}) {
  const src = read(parseGlb(model)), kinds = new Map(), leaves = [], v = new Vector3(), put = (kind) => { if (!kinds.has(kind)) kinds.set(kind, {P: [], N: [], C: []}); return kinds.get(kind); };
  const add = (to, prim, at) => { const c = prim.material.pbrMetallicRoughness.baseColorFactor.slice(0, 3), n = prim.I ? prim.I.length : prim.P.length / 3; for (let k = 0; k < n; k++) { const i = (prim.I ? prim.I[k] : k) * 3; to.P.push(prim.P[i] + at[0], prim.P[i + 1] + at[1], prim.P[i + 2] + at[2]); to.N.push(prim.N[i], prim.N[i + 1], prim.N[i + 2]); to.C.push(...c); } };
  // The trees stay a part of their own: this house's page draws them, the land grows living ones in the same places.
  const doors = [], grove = new Map(); let trees = null;
  for (const n of src) if (n.extras?.interactive === 'door') { const own = new Map(); for (const p of n.prims) { const k = kindOf(p.material.name); if (!own.has(k)) own.set(k, {P: [], N: [], C: []}); add(own.get(k), p, [0, 0, 0]); } doors.push({name: n.name, at: n.at, own}); } else if (n.name === 'SITE_trees') { trees = treesOf(n.prims); for (const p of n.prims) { const k = kindOf(p.material.name); if (!grove.has(k)) grove.set(k, {P: [], N: [], C: []}); add(grove.get(k), p, n.at); } } else for (const p of n.prims) add(put(kindOf(p.material.name)), p, n.at);
  const walk = []; for (const n of read(parseGlb(collision))) for (const p of n.prims) { const m = p.I ? p.I.length : p.P.length / 3; for (let k = 0; k < m; k++) { const i = (p.I ? p.I[k] : k) * 3; walk.push(p.P[i] + n.at[0], p.P[i + 1] + n.at[1], p.P[i + 2] + n.at[2]); } }
  const old = parseGlb(before).json, was = old.nodes.find((n) => n.extras && 'markers' in n.extras).extras;
  // A leaf drawn along its wall swings a quarter turn as somebody comes; one drawn standing open stays so.
  for (const d of doors) { const all = [...d.own.values()].flatMap((o) => o.P), w = [0, 2].map((k) => { let lo = 1e9, hi = -1e9; for (let i = k; i < all.length; i += 3) { lo = Math.min(lo, all[i]); hi = Math.max(hi, all[i]); } return hi - lo; }), alongX = w[0] > w[1], door = was.doors.reduce((a, b) => (Math.hypot(b.position[0] - d.at[0], b.position[2] - d.at[2]) < Math.hypot(a.position[0] - d.at[0], a.position[2] - d.at[2]) ? b : a)), shut = Math.abs(door.normal[0]) > .5 ? !alongX : alongX; leaves.push({node: d.name, swing: shut ? 1.45 : 0}); }
  const ix = interaction(was, navigation, leaves, walk);

  const views = [], accessors = [], meshes = [], nodes = [], materials = [], bin = []; let size = 0, triangles = 0, draws = 0; const mats = new Map();
  const view = (a, stride) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - (b.length % 4)) % 4; views.push({buffer: 0, byteOffset: size, byteLength: b.length, ...(stride ? {byteStride: stride, target: 34962} : {target: 34963})}); bin.push(b, Buffer.alloc(pad)); size += b.length + pad; return views.length - 1; };
  const material = (k) => { if (!mats.has(k)) { const l = LOOK[k]; mats.set(k, materials.length); materials.push({name: k, pbrMetallicRoughness: {baseColorFactor: [1, 1, 1, l.alpha ?? 1], metallicFactor: l.metal ?? 0, roughnessFactor: l.rough}, ...(l.alpha ? {alphaMode: 'BLEND'} : {}), ...(l.both ? {doubleSided: true} : {}), ...(l.glow ? {emissiveFactor: [1, .82, .58]} : {})}); } return mats.get(k); };
  /** Corners that agree are shared. Positions are whole steps of 2.5 mm (0.2 mm on a door), normals one byte, colours one byte. */
  const primitive = ({P, N, C}, mat, step) => {
    const seen = new Map(), p = [], n = [], c = [], ix = []; for (let i = 0; i < P.length; i += 3) { const q = [0, 1, 2].map((k) => Math.round(P[i + k] / step)), m = [0, 1, 2].map((k) => Math.round(N[i + k] * 127)), u = C ? [0, 1, 2].map((k) => Math.round(Math.min(1, C[i + k]) * 65535)) : null, id = q.join() + '|' + m.join() + (u ? '|' + u.join() : ''); let j = seen.get(id); if (j === undefined) { j = p.length / 4; seen.set(id, j); p.push(...q, 0); n.push(...m, 0); if (u) c.push(...u, 65535); } ix.push(j); }
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i += 4) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[i + k]); hi[k] = Math.max(hi[k], p[i + k]); } if (Math.max(...hi, ...lo.map((x) => -x)) > 32767) throw Error('Too large for its step');
    const count = p.length / 4; accessors.push({bufferView: view(new Int16Array(p), 8), componentType: 5122, count, type: 'VEC3', min: lo, max: hi}); const attributes = {POSITION: accessors.length - 1};
    if (mat !== null) { accessors.push({bufferView: view(new Int8Array(n), 4), componentType: 5120, normalized: true, count, type: 'VEC3'}); attributes.NORMAL = accessors.length - 1; if (C) { accessors.push({bufferView: view(new Uint16Array(c), 8), componentType: 5123, normalized: true, count, type: 'VEC4'}); attributes.COLOR_0 = accessors.length - 1; } }
    const I = count > 65535 ? new Uint32Array(ix) : new Uint16Array(ix); accessors.push({bufferView: view(I), componentType: count > 65535 ? 5125 : 5123, count: I.length, type: 'SCALAR'}); if (mat !== null) { triangles += I.length / 3; draws++; } return {attributes, indices: accessors.length - 1, ...(mat === null ? {} : {material: mat})};
  };
  const node = (name, prims, step, extra = {}) => { meshes.push({name, primitives: prims}); nodes.push({name, mesh: meshes.length - 1, scale: [step, step, step], ...extra}); };
  nodes.push({name: ID, extras: ix, children: []});
  for (const [k, o] of kinds) node(k, [primitive(o, material(k), .0025)], .0025);
  for (const d of doors) { const i = nodes.length; nodes.push({name: d.name, translation: d.at, children: [i + 1]}); node(d.name + '-leaf', [...d.own].map(([k, o]) => primitive(o, material(k), .0002)), .0002); }
  if (!trees?.length) throw Error('The garden lost its trees'); node('trees', [...grove].map(([k, o]) => primitive(o, material(k), .0025)), .0025, {extras: {trees}});
  node('collider', [primitive({P: walk, N: walk.map(() => 0), C: null}, null, .0025)], .0025);
  const inner = new Set(nodes.flatMap((n) => (n.name === ID ? [] : n.children ?? []))); nodes[0].children = nodes.map((_, i) => i).filter((i) => i && !inner.has(i));
  const json = {asset: {version: '2.0', generator: 'Lemuria signature estate import v1', extras: {...old.asset.extras, version: '1.2.0', provenance: 'L69-B review package, compact model'}}, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{nodes: [0]}], nodes, meshes, materials, accessors, bufferViews: views, buffers: [{byteLength: size}]};
  let j = Buffer.from(JSON.stringify(json)); j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 32)]); const head = Buffer.alloc(20), mid = Buffer.alloc(8); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + j.length + size, 8); head.writeUInt32LE(j.length, 12); head.writeUInt32LE(0x4e4f534a, 16); mid.writeUInt32LE(size, 0); mid.writeUInt32LE(0x004e4942, 4);
  return {bytes: Buffer.concat([head, j, mid, ...bin]), triangles, draws, ix};
}

export async function importSignature({out = join(here, '../../../assets/export/worlds/estates')} = {}) {
  const pin = JSON.parse(readFileSync(join(here, 'signature.json'), 'utf8')), base = `https://raw.githubusercontent.com/${pin.repository}/${pin.commit}/${pin.folder}/`, cache = join(here, '../../.cache/signature'); mkdirSync(cache, {recursive: true});
  const get = async ([file, hash]) => { const local = process.env.SIGNATURE_DIR ? join(process.env.SIGNATURE_DIR, file) : join(cache, file); if (existsSync(local)) { const b = readFileSync(local); if (sha(b) === hash) return b; } const res = await download(base + file); if (!res.ok) throw Error(`Download failed (${res.status}): ${base + file}`); const b = Buffer.from(await res.arrayBuffer()); if (sha(b) !== hash) throw Error('Pinned source hash mismatch for ' + file); writeFileSync(join(cache, file), b); return b; };
  const file = join(out, ID + '.glb'), [model, collision, navigation] = await Promise.all([pin.model, pin.collision, pin.navigation].map(get)), before = readFileSync(file);
  if (parseGlb(before).json.nodes.some((n) => n.name === 'trees')) return null; // already in place
  if (parseGlb(before).json.asset.extras?.version === '1.2.0') throw Error('This is 1.2.0 without its trees apart: run founding-estate-generator.mjs first');
  const r = buildSignature({model, collision, navigation: JSON.parse(navigation.toString()), before}); writeFileSync(file, r.bytes);
  const list = join(out, 'manifest.json'), m = JSON.parse(readFileSync(list, 'utf8')), a = m.assets.find((q) => q.id === ID && q.lod === 0); Object.assign(a, {version: '1.2.0', triangles: r.triangles, drawCalls: r.draws, bytes: r.bytes.length, rooms: r.ix.rooms.length, floors: 2, roomNames: r.ix.rooms.map((q) => q.name)}); writeFileSync(list, JSON.stringify(m, null, 2) + '\n');
  return r;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) { const r = await importSignature(); console.log(r ? `Signature Estate 1.2.0: ${r.triangles} triangles, ${r.draws} draws, ${r.bytes.length} bytes` : 'Signature Estate 1.2.0 is already in place'); }
