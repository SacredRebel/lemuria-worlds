// The Temple of Resonance campus (L72-06): the eleven concept buildings around the great temple (import-resonance.mjs brings that one) from the public black-mountain-spatial repository, at a
// pinned commit; every file must match its hash. Their shapes, colours and pictures are not touched. What is added is what
// this game needs to walk in: rooms, doorways and walls, in the same form as every other walk-in building (residence-walk.ts).
//   node scripts/assets/import-resonance-campus.mjs      (RESONANCE_DIR=<docs/master-plan/l72-06> reads the files from there)
// To move the pin: change `commit` and the three hashes in resonance-campus.json (sha256sum of models-, walk- and sites-l72.json).
import {download} from './download.mjs';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url)), sha = (b) => createHash('sha256').update(b).digest('hex'), r2 = (v) => Math.round(v * 100) / 100;
export const PIN = JSON.parse(readFileSync(join(here, 'resonance-campus.json'), 'utf8'));
/** How each plan is laid out (buildings.mjs in the source): r the outer floor, l how far the entrance halls reach past it. */
const ROUND = {'earth-chamber': [8, 4.2], 'water-chamber': [8, 4.2], 'solar-chamber': [8, 4.2], 'air-chamber': [8, 4], 'resonance-chamber': [10, 3.7], 'celestial-chamber': [9, 4.2], 'silence-chamber': [7, 5.4]};
const NAMES = {'grand-temple': 'Temple of Resonance', 'earth-chamber': 'Earth Chamber', 'water-chamber': 'Water Chamber', 'solar-chamber': 'Solar Chamber', 'air-chamber': 'Air Chamber', 'resonance-chamber': 'Resonance Chamber', 'celestial-chamber': 'Celestial Chamber', 'silence-chamber': 'Silence Chamber', 'lotus-court': 'Lotus Court', 'thermal-courts': 'Thermal Courts', 'secluded-pavilions': 'Secluded Pavilions', 'botanical-court': 'Botanical Court'};
export const modelId = (slug) => 'l72-06-' + slug;

/** The walls come as boxes at every angle; the walker knows only straight ones. A turned box becomes thin straight slices
 * that cover it, never more than a slice's own slant too wide. Lintels overhead and thresholds underfoot stay as they are. */
export function straighten([x, z, w, d, yaw, bottom, top], slice = .3) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (a, b) => [x + a * c + b * s, z - a * s + b * c];
  const box = (x0, z0, x1, z1) => ({min: [r2(x0), r2(bottom), r2(z0)], max: [r2(x1), r2(top), r2(z1)], kind: 'wall'});
  if (Math.abs(s) < 1e-3 || Math.abs(c) < 1e-3) { const [hx, hz] = Math.abs(s) < 1e-3 ? [w / 2, d / 2] : [d / 2, w / 2]; return [box(x - hx, z - hz, x + hx, z + hz)]; }
  const p = [at(-w / 2, -d / 2), at(w / 2, -d / 2), at(w / 2, d / 2), at(-w / 2, d / 2)], span = (k) => [Math.min(...p.map((q) => q[k])), Math.max(...p.map((q) => q[k]))];
  const k = span(0)[1] - span(0)[0] >= span(1)[1] - span(1)[0] ? 0 : 1, [lo, hi] = span(k), n = Math.max(1, Math.ceil((hi - lo) / slice)), out = [];
  for (let i = 0; i < n; i++) {
    const a = lo + (hi - lo) * i / n, b = lo + (hi - lo) * (i + 1) / n; let u0 = Infinity, u1 = -Infinity;
    const take = (v) => { u0 = Math.min(u0, v); u1 = Math.max(u1, v); };
    for (let e = 0; e < 4; e++) { const f = p[e], g = p[(e + 1) % 4]; if (f[k] >= a && f[k] <= b) take(f[1 - k]);
      for (const cut of [a, b]) if ((f[k] - cut) * (g[k] - cut) < 0) take(f[1 - k] + (g[1 - k] - f[1 - k]) * (cut - f[k]) / (g[k] - f[k])); }
    if (u1 > u0) out.push(k ? box(u0, a, u1, b) : box(a, u0, b, u1));
  }
  return out;
}
const rect = (x0, z0, x1, z1) => ({x0: r2(x0), x1: r2(x1), z0: r2(z0), z1: r2(z1)});
/** A round floor as five strips, so a room's outline does not reach past its wall. */
const disc = (r, x = 0, z = 0) => [-.8, -.4, 0, .4, .8].map((t) => { const h = r * Math.sqrt(1 - Math.min(.96, (Math.abs(t) + .2) ** 2)); return rect(x - Math.max(h, r * .3), z + r * (t - .2), x + Math.max(h, r * .3), z + r * (t + .2)); });
const room = (name, use, spot, parts) => ({name, use, level: 0, rect: {x0: Math.min(...parts.map((p) => p.x0)), x1: Math.max(...parts.map((p) => p.x1)), z0: Math.min(...parts.map((p) => p.z0)), z1: Math.max(...parts.map((p) => p.z1))}, spot: [spot[0], 0, spot[1]], ...(parts.length > 1 ? {parts} : {})});
const door = (name, x, z, normal, width, height = 2.35) => ({name, position: [r2(x), 0, r2(z)], normal, width, height, interaction: 'enter', level: 0, leaf: 'none'});

/** Everything the walker needs for one building, in the model's own metres (south entrance at +z). */
export function interactionOf(slug, m, boxes) {
  const doors = [], rooms = [], w = m.w / 2, d = m.d / 2, name = NAMES[slug];
  if (ROUND[slug]) {
    const [r, l] = ROUND[slug], open = slug === 'air-chamber', inner = r - 1.6;
    rooms.push(room(name, 'sacred', [0, 2.2], disc(inner)));
    for (const [side, s] of [['South', 1], ['North', -1]]) {
      rooms.push(room(side + (open ? ' pergola' : ' sound lock'), 'entry', [0, s * (r + l / 2)], [rect(-1.65, s > 0 ? inner : -(r + l), 1.65, s > 0 ? r + l : -inner)]));
      if (!open) doors.push(door(side + ' doors', 0, s * (r + l - .35), [0, s], 2.1), door(side + ' inner doors', 0, s * (r + .25), [0, s], 2.1));
    }
  } else if (slug === 'grand-temple') {
    rooms.push(room(name, 'sacred', [0, 3], disc(14.1)));
    for (const [side, x, z] of [['South', 0, 1], ['North', 0, -1], ['East', 1, 0], ['West', -1, 0]]) {
      const near = 14.1, far = 19.55, h = 2.6; rooms.push(room(side + ' entrance', 'entry', [x * 17, z * 17], [x ? rect(x > 0 ? near : -far, -h, x > 0 ? far : -near, h) : rect(-h, z > 0 ? near : -far, h, z > 0 ? far : -near)]));
      doors.push(door(side + ' doors', x * 19.2, z * 19.2, [x, z], 2.7, 2.5), door(side + ' inner doors', x * 16.25, z * 16.25, [x, z], 2.7, 2.5));
    }
  } else if (slug === 'thermal-courts') {
    for (const [n, x, z] of [['Warm court', -7.2, 7.2], ['Tepid court', 7.2, 7.2], ['Cool court', 7.2, -7.2], ['Changing court', -7.2, -7.2]]) rooms.push(room(n, 'court', [x + (x > 0 ? -4 : 4) * (n === 'Changing court' ? .4 : 0), z - Math.sign(z) * 4], [rect(x - 5.1, z - 5.1, x + 5.1, z + 5.1)]));
    rooms.push(room('Crossing', 'court', [0, 4], [rect(-1.9, -d + .3, 1.9, d - .3), rect(-w + .3, -1.9, w - .3, 1.9)]));
  } else if (slug === 'secluded-pavilions') {
    for (const [n, x, z] of [['Middle pavilion', 0, 0], ['South-west pavilion', -8.6, 8.2], ['South-east pavilion', 8.6, 8.2], ['North-east pavilion', 8.6, -8.4], ['North-west pavilion', -8.6, -8.4]]) rooms.push(room(n, 'terrace', [x, z], [rect(x - 2.6, z - 2.6, x + 2.6, z + 2.6)]));
    rooms.push(room('Pavilion garden', 'court', [0, 11], [rect(-w + .4, -d + .4, w - .4, d - .4)])); // last: the pavilions stand in it, and the first room that fits is the one named
  } else rooms.push(room(name, 'court', slug === 'lotus-court' ? [0, 8] : [0, 5], [rect(-w + .4, -d + .4, w - .4, d - .4)]));
  // Open buildings have no door to push; the way in from the south still counts as one, so arriving works as everywhere else.
  if (!doors.length) doors.push(door('South entrance', 0, d - .4, [0, 1], 2.1));
  return {
    markers: {entry: [0, 0, r2(d + 1.4)], exit: [0, 0, r2(d + 1.4)], insideSpawn: [0, 0, r2(slug === 'grand-temple' ? 5 : ROUND[slug] ? 3 : d - 3)]},
    doors, colliders: boxes.flatMap((b) => straighten(b)), obstacles: [], levels: [{index: 0, y: 0, name}], stairs: [], rooms,
    raised: [{...rect(-w, -d, w, d), y: .03}], site: rect(-w - 4, -d - 4, w + 4, d + 4), round: true,
    concept: 'L72-06 concept design. Not surveyed, engineered, approved, placed or built. No living tradition is depicted.',
  };
}
/** The same file with the walk-in data on its first node; the pictures and shapes stay byte for byte. */
export function withExtras(glb, extras) {
  const n = glb.readUInt32LE(12), json = JSON.parse(glb.toString('utf8', 20, 20 + n)), rest = glb.subarray(20 + n);
  json.nodes[0].extras = {...json.nodes[0].extras, ...extras};
  let text = Buffer.from(JSON.stringify(json)); if (text.length % 4) text = Buffer.concat([text, Buffer.alloc(4 - text.length % 4, 32)]);
  const head = Buffer.alloc(20); glb.copy(head, 0, 0, 20); head.writeUInt32LE(20 + text.length + rest.length, 8); head.writeUInt32LE(text.length, 12);
  return Buffer.concat([head, text, rest]);
}
// Repair the pinned campus export after source verification, before attaching walk data.
// The signed-byte directions include short vectors. Zero vectors on unused paving vertices
// have no face to reconstruct. Fail if any referenced vertex ever has an undefined direction.
export function unitCampusNormals(source) {
  const glb = Buffer.from(source), n = glb.readUInt32LE(12), j = JSON.parse(glb.toString('utf8',20,20+n));
  const at = a => 28 + n + (j.bufferViews[a.bufferView].byteOffset ?? 0) + (a.byteOffset ?? 0);
  for (const mesh of j.meshes) for (const p of mesh.primitives) {
    const a = j.accessors[p.attributes.NORMAL];
    if (!a?.normalized || a.type !== 'VEC3' || a.componentType !== 5120) throw Error('Unexpected campus normals');
    const stride = j.bufferViews[a.bufferView].byteStride ?? 3;
    let used;
    for (let i = 0, off = at(a); i < a.count; i++, off += stride) {
      const xyz = [0,1,2].map(k => glb.readInt8(off+k)), len = Math.hypot(...xyz);
      if (Math.abs(len / 127 - 1) < 0.01) continue;
      if (!len) {
        const ix = j.accessors[p.indices];
        if (ix?.componentType !== 5123 || j.materials[p.material]?.name !== 'paving') throw Error('Missing campus normal');
        used ??= new Set(Array.from({length: ix.count}, (_,k) => glb.readUInt16LE(at(ix)+2*k)));
        if (used.has(i)) throw Error('Missing campus face normal');
        glb.writeInt8(127,off+1);
      } else xyz.forEach((x,k) => glb.writeInt8(Math.round(x * 127 / len),off+k));
    }
  }
  return glb;
}
export async function importResonanceCampus({out = join(here, '../../../assets/export/worlds/resonance'), cache = join(here, '../../.cache/asset-sources/l72-06'), from = process.env.RESONANCE_DIR} = {}) {
  const base = `https://raw.githubusercontent.com/${PIN.repository}/${PIN.commit}/${PIN.folder}/`; mkdirSync(out, {recursive: true}); mkdirSync(cache, {recursive: true});
  const get = async (file, hash) => {
    const at = join(cache, hash.slice(0, 16)); if (existsSync(at)) { const b = readFileSync(at); if (sha(b) === hash) return b; }
    let b; if (from) b = readFileSync(join(from, file)); else { const res = await download(base + file); if (!res.ok) throw Error(`Download failed (${res.status}): ${base + file}`); b = Buffer.from(await res.arrayBuffer()); }
    if (sha(b) !== hash) throw Error('Pinned source hash mismatch for ' + file); writeFileSync(at, b); return b;
  };
  const [models, walk, sites] = (await Promise.all([get('models-l72.json', PIN.models), get('walk-l72.json', PIN.walk), get('sites-l72.json', PIN.sites)])).map((b) => JSON.parse(b.toString()));
  const assets = (await Promise.all(Object.entries(models.models).filter(([slug]) => slug !== 'grand-temple').map(async ([slug, m]) => {
    const id = modelId(slug), ix = interactionOf(slug, m, walk.models[slug]), name = NAMES[slug]; if (!name) throw Error('Unknown building ' + slug);
    const [near, far] = await Promise.all([get(`concepts/${slug}/${slug}.glb`, m.lod0.sha256), get(`concepts/${slug}/${slug}-lod1.glb`, m.lod1.sha256)]), full = withExtras(unitCampusNormals(near), ix);
    writeFileSync(join(out, id + '.glb'), full); writeFileSync(join(out, id + '-lod1.glb'), far);
    const row = {concept: id, name, footprint: {width: m.w, depth: m.d}, height: m.top};
    return [{id, ...row, lod: 0, file: id + '.glb', triangles: m.lod0.triangles, drawCalls: m.lod0.draws, bytes: full.length, colliders: ix.colliders.length, doors: ix.doors.length, rooms: ix.rooms.length, roomNames: ix.rooms.map((r) => r.name), source: m.lod0.sha256},
      {id: id + '-lod1', ...row, lod: 1, file: id + '-lod1.glb', triangles: m.lod1.triangles, drawCalls: m.lod1.draws, bytes: far.length, source: m.lod1.sha256}];
  }))).flat();
  writeFileSync(join(out, 'manifest.json'), JSON.stringify({generator: 'import-resonance-campus.mjs', status: models.status + ' The approved position of the Temple of Resonance is still open.', source: {repository: PIN.repository, commit: PIN.commit, folder: PIN.folder},
    sites: sites.sites.filter((s) => s.asset_id !== 'grand-temple').map((s) => ({model: modelId(s.asset_id), id: 's-l72-' + s.asset_id, x: s.x, y: s.y, rot: 0, territory: s.territory})), assets}, null, 2) + '\n');
  return assets.length / 2;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) console.log(await importResonanceCampus(), 'buildings of the Temple of Resonance');
