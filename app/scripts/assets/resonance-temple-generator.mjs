// Temple of Resonance (L71-01): Mark's walkable campus (resonance/campus.mjs), written as one more space of the Masterworks.
// His geometry is kept as he drew it. Added here: real floors in every room, ground that is cut open where rooms and the
// sunken court lie, material names the library of surfaces knows, a walk mesh, a tour, and a plan and section.
// It has no place on the land and makes no claim about healing.
//   node scripts/assets/resonance-temple-generator.mjs
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {buildCampus} from './resonance/campus.mjs';
import {cushionSurface,isMeditationCushion,stoneCourses} from './resonance/cushion-detail.mjs';

export const SLUG = 'temple-of-resonance', PAD = 104, FLOOR = .02, DEEP = -6;
/** The sunken court and the ramp down to it, as [x0, z0, x1, z1]: here open ground is not at 0. */
export const PITS = [[-56, 30, -32, 54], [-47, 54, -41, 84]];
/** Mark's palette, by the names the surface library reads (src/worlds/living-earth/render/library.ts). */
const MADE = {
  sand: ['limestone', '#cbb089', .86], ivory: ['travertine', '#e6d8bf', .62], dark: ['fieldstone', '#a08a6c', .9], bronze: ['bronze', '#b98848', .42, .4], wood: ['timber', '#7a4e31', .7],
  water: ['water', '#3f8791', .08, .1], grass: ['grass', '#75894f', 1], leaf: ['leaf', '#4f6a3b', .95], leaf2: ['sage', '#839452', .95], earth: ['path', '#b89a77', .95], glow: ['glow', '#ffc98a', .6], cloth: ['sand_wool', '#b7a184', 1], night: ['fieldstone', '#444b70', .8],
  // Floors
  honed: ['honed_sandstone', '#dccbad', .5], slate: ['compacted_limestone', '#77766f', .7], clay: ['rammed_earth', '#b98a62', .8], boards: ['oak_floor', '#a9794c', .55], gravel: ['gravel', '#c2b59a', .95], inlay: ['bronze', '#b98848', .42, .4],
};
const V = (x, y, z) => new T.Vector3(x, y, z), TAU = Math.PI * 2;

/**
 * What each room stands on: rings from the middle out as [reach (share of the radius), paint(sector)], 72 sectors to a ring.
 * A ring can also be cut along a line instead of along tiles: [reach, {f, inside, outside, steps, sectors}] lays `inside` where f(reach, angle) > 0
 * and cuts the stone exactly where f is 0, so a star has straight edges and a wave has round ones.
 */
const FLOORS = {
  // An eight-pointed star of honed stone in a field of travertine, bound with bronze.
  grand: [[.2, () => 'honed'], [.212, () => 'inlay'], star(.212, .7, 8, 'honed', 'sand'), [.712, () => 'inlay'], [.86, (s) => (s % 3 ? 'ivory' : 'sand')], [1, () => 'dark']],
  earth: [[.3, () => 'clay'], [.36, () => 'gravel'], [.7, () => 'clay'], [.74, () => 'dark'], [1, (s) => (s % 6 ? 'clay' : 'dark')]],
  // Rings that widen, as from one drop.
  water: [[.06, () => 'inlay'], [.14, () => 'slate'], [.24, () => 'honed'], [.36, () => 'slate'], [.5, () => 'honed'], [.66, () => 'slate'], [.84, () => 'honed'], [1, () => 'slate']],
  solar: [[.16, () => 'inlay'], star(.16, .82, 12, 'honed', 'clay'), [.86, () => 'inlay'], [1, () => 'sand']],
  air: [[.18, () => 'honed'], [.2, () => 'inlay'], [.52, () => 'boards'], [.54, () => 'inlay'], [1, () => 'boards']],
  // A still wave: stone changes where the standing pattern of a plate crosses zero.
  resonance: [[.05, () => 'inlay'], [.97, {f: (u, a) => Math.sin(u * 13) * Math.cos(a * 6) + .35 * Math.cos(u * 9), inside: 'honed', outside: 'slate', steps: 30, sectors: 144}], [1, () => 'inlay']],
  celestial: [[.1, () => 'inlay'], [.78, () => 'slate'], [.8, () => 'inlay'], [1, (s) => (s % 6 ? 'slate' : 'honed')]],
  silence: [[.34, () => 'cloth'], [.36, () => 'inlay'], [1, () => 'honed']],
  underground: [[.22, () => 'gravel'], [.26, () => 'dark'], [.62, (s) => ((s >> 1) % 2 ? 'dark' : 'sand')], [.66, () => 'inlay'], [1, () => 'dark']],
  observatory: [[.12, () => 'inlay'], [.8, (s) => (Math.floor(s / 6) % 2 ? 'slate' : 'honed')], [.83, () => 'inlay'], [1, () => 'slate']],
  garden: [[.12, () => 'dark'], [1, () => 'gravel']],
  arrival: [[.2, () => 'inlay'], star(.2, .8, 8, 'honed', 'sand'), [1, () => 'ivory']],
};
/** A star between two reaches: each point starts as wide as its share of the ring and closes to a tip. */
function star(from, to, points, inside, outside) {
  return [to, {f: (u, a) => { const k = (a / TAU * points) % 1; return 1 - (u - from) / (to - from) - Math.abs(k - .5) * 2; }, inside, outside, steps: 8, sectors: points * 12}];
}

/** `physicalDetail: false` is the plain campus, for before and after; `far` is the lighter model for a distance. */
export function buildTemple({physicalDetail = true, far = false} = {}) {
  const c = buildCampus(), parts = new Map(), out = (mat) => { if (!parts.has(mat)) parts.set(mat, {p: [], n: []}); return parts.get(mat); };
  const put = (mat, g, m) => { const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(m); const to = out(mat); to.p.push(q.getAttribute('position').array); to.n.push(q.getAttribute('normal').array); };
  const up = V(0, 1, 0), at = new T.Matrix4(), turn = new T.Quaternion(), shapes = [];
  for (const s of c.shapes) {
    if (s.mat === 'grass' || s.mat === 'earth') continue; // the ground is laid below, cut to the rooms
    let g; turn.setFromEuler(new T.Euler(...(s.rot ?? [0, 0, 0]))); let pos = V(...s.p);
    // The lines Mark draws in a floor lie flush in the stone, not on it.
    if (s.kind === 'box' && s.size[1] < .036 && s.size[2] < .07) { const y = s.p[1] < -1 ? DEEP : 0; if (pos.y - y < .04) pos.y = y + FLOOR + .003 - s.size[1] / 2; }
    if (s.kind === 'box' && s.mat === 'sand' && s.size[2] === .12 && physicalDetail && !far) {
      g=new T.BoxGeometry(s.size[0],s.size[1],.08);const parent=new T.Matrix4().compose(pos,turn,V(1,1,1));
      for(const q of stoneCourses(...s.size))put('sand',new T.BoxGeometry(...q.size),parent.clone().multiply(new T.Matrix4().makeTranslation(...q.p)));
    } else if (s.kind === 'box') g = new T.BoxGeometry(...s.size);
    else if (s.kind === 'cyl' && s.size[0] === s.size[1] && s.size[0] > 5 && s.mat === 'ivory') g = new T.CylinderGeometry(s.size[0], s.size[1], s.size[2], 64, 1, true).toNonIndexed(); // a room's slab: only its rim, the floor lies on top
    else if (s.kind === 'cyl' && s.mat === 'bronze' && s.size[0] === .32 && s.size[1] === .23 && s.size[2] === .27) { // closed base and hollow bronze wall; same exterior envelope
      g = new T.LatheGeometry([[0,-.135],[.23,-.135],[.27,-.09],[.32,.125],[.32,.135],[.309,.135],[.305,.115],[.257,-.08],[.218,-.12],[0,-.12]].map(p=>new T.Vector2(...p)),32);
    }
    else if (physicalDetail && isMeditationCushion(s)) { const q = cushionSurface(far ? 16 : 32); g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(q.position, 3)); g.setAttribute('normal', new T.BufferAttribute(q.normal, 3)); }
    else if (s.kind === 'cyl') { const [rt, rb, h, n] = s.size; g = rb < .06 ? new T.CylinderGeometry(rt, rb, h, 5, 1, true) : new T.CylinderGeometry(rt, rb, h, n); }
    else if (s.kind === 'sphere') { g = new T.SphereGeometry(1, 12, 8); g.scale(...s.size); }
    else if (s.kind === 'rod') { const a = V(...s.p), b = V(...s.b), d = b.clone().sub(a); g = new T.CylinderGeometry(s.size[0], s.size[0], d.length(), 6, 1, true); turn.setFromUnitVectors(up, d.normalize()); pos = a.add(b).multiplyScalar(.5); }
    else if (s.kind === 'gong') { g = new T.CylinderGeometry(s.size[0], s.size[0], s.size[1], 40); turn.setFromEuler(new T.Euler(Math.PI / 2, 0, 0)); }
    else if (s.kind === 'shell') g = new T.LatheGeometry(s.profile.map((p) => new T.Vector2(...p)), far?32:64);
    else throw Error('Unknown shape ' + s.kind);
    put(s.mat, g, at.compose(pos, turn, V(1, 1, 1))); shapes.push({s, box: new T.Box3().setFromBufferAttribute(g.getAttribute('position')).applyMatrix4(at)});
  }
  // Floors: thin polar tiles, a finger above Mark's disc and under his bronze lines.
  const tile = (mat, x, y, z, r0, r1, a0, a1) => { const P = (r, a) => [x + r * Math.cos(a), y, z + r * Math.sin(a)], to = out(mat), q = r0 > .001 ? [P(r0, a0), P(r1, a1), P(r1, a0), P(r0, a0), P(r0, a1), P(r1, a1)] : [[x, y, z], P(r1, a1), P(r1, a0)]; to.p.push(new Float32Array(q.flat())); to.n.push(new Float32Array(q.length * 3).map((_, i) => (i % 3 === 1 ? 1 : 0))); };
  /** A ring cut along f = 0: every small triangle goes to one stone, or is parted between the two. */
  const cut = ({f, inside, outside, steps, sectors}, room, R, from, to) => {
    const at = (i, j) => { const u = from + (to - from) * i / steps, a = j / sectors * TAU; return {x: room.x + u * R * Math.cos(a), z: room.z + u * R * Math.sin(a), f: f(u, a) || 1e-9}; }, mid = (p, q) => { const t = p.f / (p.f - q.f); return {x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t}; };
    const lay = (mat, ...l) => { const to = out(mat); to.p.push(new Float32Array(l.flatMap((q) => [q.x, room.y + FLOOR, q.z]))); to.n.push(new Float32Array(l.length * 3).map((_, i) => (i % 3 === 1 ? 1 : 0))); };
    const tri = (a, b, c) => { const up = [a, b, c].filter((q) => q.f > 0).length; if (up === 3 || !up) return lay(up ? inside : outside, a, b, c); const lone = up === 1; while ((a.f > 0) !== lone) [a, b, c] = [b, c, a]; const p = mid(a, b), q = mid(a, c), one = lone ? inside : outside, two = lone ? outside : inside; lay(one, a, p, q); lay(two, p, b, c, p, c, q); };
    for (let i = 0; i < steps; i++) for (let j = 0; j < sectors; j++) { const a = at(i, j), b = at(i + 1, j + 1), c = at(i + 1, j), d = at(i, j + 1); tri(a, b, c); tri(a, d, b); }
  };
  const wide = {grand: 14.6, earth: 6.7, water: 6.7, solar: 6.7, air: 8, resonance: 8.7, celestial: 7.7, silence: 5.7, underground: 8.7, observatory: 6, garden: 9.6, arrival: 5.4};
  const floors = [];
  /** The innermost disc has no corner in its middle: somebody standing exactly there would have it at no distance at all, which some graphics drivers draw wrongly. */
  const disc = (mat, r, R) => { const P = (k) => [r.x + R * Math.cos(k / 72 * TAU), r.y + FLOOR, r.z + R * Math.sin(k / 72 * TAU)], to = out(mat), q = []; for (let a = 0, b = 71; b - a > 1;) { q.push(P(a), P(b), P(a + 1)); a++; if (b - a > 1) { q.push(P(a), P(b), P(b - 1)); b--; } } to.p.push(new Float32Array(q.flat())); to.n.push(new Float32Array(q.length * 3).map((_, i) => (i % 3 === 1 ? 1 : 0))); };
  for (const r of c.rooms) { const rings = FLOORS[r.id]; if (!rings) continue; const R = wide[r.id]; floors.push({...r, R}); const slab = c.shapes.find((q) => q.kind === 'cyl' && q.mat === 'ivory' && q.size[2] === .15 && q.p[0] === r.x && q.p[2] === r.z)?.size[0] ?? 0; if (slab > R + .01) for (let s = 0; s < 72; s++) tile('ivory', r.x, r.y + .014, r.z, R - .02, slab, s / 72 * TAU, (s + 1) / 72 * TAU); /* the step round the room */ let from = 0; for (const [reach, paint] of rings) { if (paint.f) cut(paint, r, R, from, reach); else if (!from) disc(paint(0), r, reach * R); else for (let s = 0; s < 72; s++) tile(paint(s), r.x, r.y + FLOOR, r.z, from * R, reach * R, s / 72 * TAU, (s + 1) / 72 * TAU); from = reach; } }
  // Ground: one lawn with the rooms, the court and the ramp left out; the court's own floor is trodden gravel.
  const lawn = new T.Shape().absarc(0, 0, PAD - .4, 0, TAU), hole = (pts) => lawn.holes.push(new T.Path(pts.map(([x, z]) => new T.Vector2(x, -z))));
  hole([[-56, 30], [-32, 30], [-32, 54], [-41, 54], [-41, 84], [-47, 84], [-47, 54], [-56, 54]]);
  for (const r of floors) if (r.y === 0) hole(Array.from({length: 48}, (_, i) => [r.x + r.R * Math.cos(i / 48 * TAU), r.z + r.R * Math.sin(i / 48 * TAU)]));
  const lie = new T.Matrix4().makeRotationX(-Math.PI / 2); put('grass', new T.ShapeGeometry(lawn, 96), lie);
  put('earth', new T.PlaneGeometry(24, 24), new T.Matrix4().makeTranslation(-44, DEEP, 42).multiply(lie));

  // The walk mesh: Mark's own solids, the ramp, the court. Low things reach knee height so nobody wades through them.
  const walk = []; const add = (g, m) => { const q = g.index ? g.toNonIndexed() : g; q.applyMatrix4(m); walk.push(q.getAttribute('position').array); };
  for (const b of c.solid) { const max = b.max - b.min < 1.2 && b.max < 1 && b.max > .32 ? Math.max(b.max, .7) : b.max, h = max - b.min; add(new T.BoxGeometry(b.w, h, b.d), new T.Matrix4().makeRotationY(b.yaw).setPosition(b.x, b.min + h / 2, b.z)); }
  add(new T.PlaneGeometry(24, 24), new T.Matrix4().makeTranslation(-44, DEEP, 42).multiply(lie));
  { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-47, DEEP, 54, -41, 0, 84, -41, DEEP, 54, -47, DEEP, 54, -47, 0, 84, -41, 0, 84]), 3)); add(g, new T.Matrix4()); }

  const flat = (l) => { const o = new Float32Array(l.reduce((t, a) => t + a.length, 0)); let n = 0; for (const a of l) { o.set(a, n); n += a.length; } return o; };
  return {campus: c, floors, shapes, parts: new Map([...parts].map(([k, v]) => [k, {p: flat(v.p), n: flat(v.n)}])), walk: flat(walk)};
}

/** Stops of the tour: in by the gate and the pools, through the Grand Temple, round the ring into each room and out again, down to the court. */
export function tour(c) {
  const by = (id) => c.rooms.find((r) => r.id === id), E = 1.7, stops = [], go = (x, z, lx, lz, y = 0, ly = y) => stops.push([[x, y + E, z], [lx, ly + E + .1, lz]]), ring = 24.5;
  go(0, 86, 0, 40); go(0, 56, 0, 10); go(0, 24, 0, 0); go(0, 9, 0, -6); go(-6, 0, 0, -5); go(-18, 0, -30, -4);
  let was = Math.PI; const round = (to) => { let d = to - was; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; const n = Math.max(1, Math.round(Math.abs(d) / .35)); for (let i = 1; i <= n; i++) { const a = was + d * i / n, b = a + Math.sign(d || 1) * .4; go(Math.cos(a) * ring, Math.sin(a) * ring, Math.cos(b) * 34, Math.sin(b) * 34); } was = to; };
  for (const id of ['earth', 'water', 'solar', 'air', 'resonance', 'celestial', 'silence']) { const r = by(id), q = Math.hypot(r.x, r.z), ux = r.x / q, uz = r.z / q, on = (d, l) => go(ux * (q + d), uz * (q + d), ux * (q + l), uz * (q + l)); round(Math.atan2(r.z, r.x)); on(-r.r - 4, 0); on(-r.r * .45, 3); on(-r.r - 4, -r.r - 14); }
  round(Math.PI / 2 - .12); go(0, 60, -20, 80); go(-14, 82, -44, 86); go(-36, 88, -44, 80); go(-44, 85, -44, 60, 0, -3); go(-44, 69, -44, 44, -3, -5); go(-44, 55, -44, 42, DEEP, DEEP); go(-44, 46, -44, 38, DEEP, DEEP);
  return stops;
}

export function interaction(c) {
  const area = {grand: 640, garden: 260, arrival: 90, amphitheatre: 120}, note = {
    grand: 'an eight-pointed star of honed stone under an open crown', earth: 'rammed earth, gravel and fieldstone', water: 'rings of stone, as from one drop', solar: 'twelve rays, bound in bronze', air: 'oak boards, open to the wind', resonance: 'the pattern a sounding plate draws in sand', celestial: 'dark stone set with small lights', silence: 'no sound is played here', underground: 'six metres down, reached by a ramp', observatory: 'twelve parts of the year', amphitheatre: 'a timber stage and six rows', garden: 'gravel paths between low beds', arrival: 'the gate and the two pools'};
  const rooms = c.rooms.map((r) => ({name: r.name, area_m2: area[r.id] ?? Math.round(Math.PI * r.r * r.r), at: [r.x, -r.z], note: note[r.id]}));
  const grand=c.rooms.find(r=>r.id==='grand'), bowls=c.shapes.filter(s=>s.kind==='cyl'&&s.mat==='bronze'&&s.size[0]===.32&&s.size[1]===.23&&s.size[2]===.27&&Math.hypot(s.p[0]-grand.x,s.p[2]-grand.z)<grand.r).sort((a,b)=>a.p[0]-b.p[0]);
  if(bowls.length!==5)throw Error('Original Grand Temple bowl geometry changed');
  // Three synthetic decay families, scaled to open-crown chamber design; no engineering prediction.
  const profiles={grand:[2.4,.32],earth:[1.2,.20],water:[1.8,.30],solar:[1.8,.26],air:[1.2,.10],resonance:[2.4,.42],celestial:[2.4,.32],silence:[1.2,0],underground:[1.8,.28],observatory:[1.2,.10]};
  const acousticZones=c.rooms.filter(r=>profiles[r.id]).map(r=>({name:r.name,at:[r.x,r.y,r.z],radius:r.r,seconds:profiles[r.id][0],wet:profiles[r.id][1]}));
  const gongs=c.shapes.filter(s=>s.kind==='gong').map((s,i)=>({kind:'gong',name:i===0?'Grand Temple gong':'Resonance chamber gong',hz:i===0?110:130.8,gain:.45,at:s.p}));
  return {schema: 'lemuria-masterwork/1', acousticZones, seats:c.seats.map(s=>{const room=c.rooms.find(r=>r.id===s.room);return {id:s.id,room:s.room,at:[s.x,s.y+.2,s.z],yaw:Math.atan2(s.x-room.x,s.z-room.z),radius:.46};}), spawn: [0, 0, 86], look: [0, 1.6, 0], pad_m: PAD, pits: PITS, quiet: ['Silence'],
    audio: [...[146.8, 211.1, 327.7, 473.2].map((hz, i) => ({kind: 'tube', name: 'Bowl ' + (i + 1), hz, gain: .5, at: [bowls[i].p[0], bowls[i].p[1]+.135, bowls[i].p[2]]})), ...gongs, ...c.instruments.map(({id,kind,name,hz,at})=>({id,kind,name,hz,at,gain:.45})), {kind: 'water', at: [8, .3, 42], gain: .35}, {kind: 'water', at: [-8, .3, 42], gain: .35}, {kind: 'birds', at: [-68, 4, 19], gain: .3}, {kind: 'wind', at: [20, 5, -58], gain: .5}],
    stations: [], tour: tour(c), rooms, hours: null};
}

/** One GLB: a mesh for each material, the hidden walk mesh, and the walk data on the first node. */
export function writeGlb({campus, parts, walk}) {
  const bin = [], views = [], accessors = [], meshes = [], nodes = [], materials = [], names = [], byName = new Map(); let size = 0;
  const view = (a, target) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - (b.length % 4)) % 4; views.push({buffer: 0, byteOffset: size, byteLength: b.length, ...(target ? {target} : {})}); bin.push(b, Buffer.alloc(pad)); size += b.length + pad; return views.length - 1; };
  const weld = (p, n) => { const seen = new Map(), P = [], N = [], ix = []; for (let i = 0; i < p.length; i += 3) { const v = [p[i], p[i + 1], p[i + 2]].map((q) => Math.round(q * 1000) / 1000), m = n ? [n[i], n[i + 1], n[i + 2]].map((q) => Math.round(q * 127)) : [0, 0, 0], k = v.join() + '|' + m.join(); let j = seen.get(k); if (j === undefined) { j = P.length / 3; seen.set(k, j); P.push(...v); N.push(...m, 0); } ix.push(j); } return {P: new Float32Array(P), N: new Int8Array(N), ix: P.length / 3 > 65535 ? new Uint32Array(ix) : new Uint16Array(ix)}; };
  const mesh = (name, p, n, material) => {
    const w = weld(p, n), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < w.P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], w.P[i]); hi[i % 3] = Math.max(hi[i % 3], w.P[i]); }
    accessors.push({bufferView: view(w.P, 34962), componentType: 5126, count: w.P.length / 3, type: 'VEC3', min: lo.map(Math.fround), max: hi.map(Math.fround)}); const attributes = {POSITION: accessors.length - 1};
    if (n) { views.push({buffer: 0, byteOffset: size, byteLength: w.N.length, byteStride: 4, target: 34962}); bin.push(Buffer.from(w.N.buffer)); size += w.N.length; accessors.push({bufferView: views.length - 1, componentType: 5120, normalized: true, count: w.P.length / 3, type: 'VEC3'}); attributes.NORMAL = accessors.length - 1; }
    accessors.push({bufferView: view(w.ix, 34963), componentType: w.ix instanceof Uint32Array ? 5125 : 5123, count: w.ix.length, type: 'SCALAR'}); meshes.push({name, primitives: [{attributes, indices: accessors.length - 1, ...(material === null ? {} : {material})}]}); nodes.push({name, mesh: meshes.length - 1}); names.push(name); return w.ix.length / 3;
  };
  const linear = (hex) => new T.Color(hex).toArray(); let triangles = 0;
  // Parts that end up in the same material and colour are one mesh, one draw.
  for (const [k, v] of parts) { const m = MADE[k]; if (!m) throw Error('No material for ' + k); const key = m.join(); const was = byName.get(key); if (was) { was.p.push(v.p); was.n.push(v.n); } else byName.set(key, {m, p: [v.p], n: [v.n]}); }
  const cat = (l) => { const o = new Float32Array(l.reduce((t, a) => t + a.length, 0)); let n = 0; for (const a of l) { o.set(a, n); n += a.length; } return o; };
  for (const {m: [name, hex, rough, metal = 0], p, n} of byName.values()) {
    const c = linear(hex); materials.push({name, doubleSided: name === 'limestone' || name === 'travertine', pbrMetallicRoughness: {baseColorFactor: [...c, name === 'water' ? .86 : 1], metallicFactor: metal, roughnessFactor: rough}, ...(name === 'water' ? {alphaMode: 'BLEND'} : {}), ...(name === 'glow' ? {emissiveFactor: c} : {})}); triangles += mesh(name + '-' + materials.length, cat(p), cat(n), materials.length - 1);
  }
  mesh('collider', walk, null, null);
  const root = nodes.length; nodes.push({name: SLUG, children: nodes.map((_, i) => i), extras: {interaction: interaction(campus)}});
  // The walk data is read from the first node, so the root comes first.
  const order = [root, ...Array.from({length: root}, (_, i) => i)], list = order.map((i) => ({...nodes[i], ...(nodes[i].children ? {children: nodes[i].children.map((q) => q + 1)} : {})}));
  const json = {asset: {version: '2.0', generator: 'Lemuria temple of resonance v1', extras: {status: 'Concept, not placed. Not surveyed, engineered, permitted or built.', source: campus.id}}, scene: 0, scenes: [{nodes: [0]}], nodes: list, meshes, materials, accessors, bufferViews: views, buffers: [{byteLength: size}]};
  let j = Buffer.from(JSON.stringify(json)); j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 32)]); const head = Buffer.alloc(20), mid = Buffer.alloc(8);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + j.length + size, 8); head.writeUInt32LE(j.length, 12); head.writeUInt32LE(0x4e4f534a, 16); mid.writeUInt32LE(size, 0); mid.writeUInt32LE(0x004e4942, 4);
  return {bytes: Buffer.concat([head, j, mid, ...bin]), triangles, draws: materials.length};
}

const INK = {sand: '#cbb089', ivory: '#eadfca', dark: '#a08a6c', bronze: '#a9793a', wood: '#7a4e31', water: '#5d9aa3', leaf: '#5c7746', leaf2: '#839452', glow: '#ffc98a', cloth: '#b7a184', night: '#444b70', honed: '#dccbad', slate: '#8b8a82', clay: '#b98a62', boards: '#a9794c', gravel: '#c9bda4', inlay: '#a9793a'};
const r2 = (v) => Math.round(v * 100) / 100;
/** A ring that is cut along a line, as tiles small enough for the plan. */
const plain = ([reach, paint], i, all) => { if (!paint.f) return [[reach, paint]]; const from = i ? all[i - 1][0] : 0, n = 12; return Array.from({length: n}, (_, k) => [from + (reach - from) * (k + 1) / n, (s) => (paint.f(from + (reach - from) * (k + .5) / n, (s + .5) / 72 * TAU) > 0 ? paint.inside : paint.outside)]); };

/** The plan from above: floors as laid, walls cut at chest height, roofs left out. */
export function plan({campus, floors, shapes}) {
  let s = ''; const P = (r, a, o) => r2(o.x + r * Math.cos(a)) + ' ' + r2(o.z + r * Math.sin(a));
  s += `<circle r="${PAD}" fill="#e4e6d2"/><path d="M-56 30H-32V54H-41V84H-47V54H-56Z" fill="#d8c8a8"/>`;
  for (const f of floors) { let from = 0; for (const [reach, paint] of FLOORS[f.id].flatMap(plain)) { for (let i = 0; i < 72;) { let j = i + 1; while (j < 72 && paint(j) === paint(i)) j++; const a = i / 72 * TAU, b = j / 72 * TAU, r0 = from * f.R, R = reach * f.R; s += j - i === 72 ? `<circle cx="${f.x}" cy="${f.z}" r="${r2((r0 + R) / 2)}" fill="none" stroke="${INK[paint(i)]}" stroke-width="${r2(R - r0)}"/>` : `<path d="M${P(r0, a, f)}L${P(R, a, f)}A${r2(R)} ${r2(R)} 0 ${b - a > Math.PI ? 1 : 0} 1 ${P(R, b, f)}L${P(r0, b, f)}A${r2(r0)} ${r2(r0)} 0 ${b - a > Math.PI ? 1 : 0} 0 ${P(r0, a, f)}" fill="${INK[paint(i)]}"/>`; i = j; } from = reach; } }
  for (const b of campus.solid) { const y = Math.abs(b.x + 44) < 13 && b.z > 29 && b.z < 55 ? DEEP : 0; if (b.min > y + 1.3 || b.max < y + .3) continue; s += `<rect x="${r2(-b.w / 2)}" y="${r2(-b.d / 2)}" width="${r2(b.w)}" height="${r2(b.d)}" transform="translate(${r2(b.x)} ${r2(b.z)}) rotate(${r2(-b.yaw * 180 / Math.PI)})" fill="#4a3f33"/>`; }
  for (const {s: q} of shapes) if (q.kind === 'sphere') s += `<circle cx="${r2(q.p[0])}" cy="${r2(q.p[2])}" r="${r2(q.size[0])}" fill="#8fa06a" opacity=".6"/>`;
  for (const r of campus.rooms) s += `<text x="${r.x}" y="${r2(r.z + Math.max(r.r, 5) + 4.4)}" font-size="3" text-anchor="middle" fill="#3b332a" font-family="Georgia,serif">${r.name}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-PAD - 2} ${-PAD - 2} ${2 * PAD + 4} ${2 * PAD + 4}">${s}</svg>\n`;
}
/** The view from the gate, straight on: far things first and paler. */
export function section({shapes}) {
  let s = ''; const list = shapes.filter(({s: q, box}) => q.kind !== 'rod' && box.max.y > .2 && box.max.y - box.min.y + box.max.x - box.min.x > .7 && box.max.z < 74).sort((a, b) => a.box.max.z - b.box.max.z), haze = (hex, z) => '#' + new T.Color(hex).lerp(new T.Color('#fbf8f1'), Math.min(.72, Math.max(0, .1 + (40 - z) / 190))).getHexString();
  for (const {s: q, box: b} of list) {
    const fill = haze(INK[q.mat] ?? '#ccc', b.max.z);
    if (q.kind === 'shell') { const pts = q.profile.map(([r, y]) => [r, -(q.p[1] + y)]); s += `<path d="M${pts.map(([r, y]) => r2(q.p[0] - r) + ' ' + r2(y)).join('L')}L${[...pts].reverse().map(([r, y]) => r2(q.p[0] + r) + ' ' + r2(y)).join('L')}Z" fill="${fill}" stroke="#6d5a42" stroke-width=".07"/>`; }
    else if (q.kind === 'sphere') s += `<ellipse cx="${r2(q.p[0])}" cy="${r2(-q.p[1])}" rx="${r2(q.size[0])}" ry="${r2(q.size[1])}" fill="${fill}"/>`;
    else s += `<rect x="${r2(b.min.x)}" y="${r2(-b.max.y)}" width="${r2(b.max.x - b.min.x)}" height="${r2(b.max.y - Math.max(b.min.y, 0))}" fill="${fill}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-66 -34 132 38"><rect x="-66" y="-34" width="132" height="38" fill="#fbf8f1"/>${s}<rect x="-66" y="0" width="132" height="4" fill="#cfc4a4"/></svg>\n`;
}

const sha = (b) => createHash('sha256').update(b).digest('hex');
/** Adds the temple to the folder and the list of the Masterworks. Run after import-masterworks.mjs, which writes that list. */
export function buildResonance({out}) {
  mkdirSync(out, {recursive: true}); const file = join(out, 'manifest.json'); if (!existsSync(file)) throw Error('Import the masterworks first.');
  const t = buildTemple(), glb = writeGlb(t), far = writeGlb(buildTemple({far:true})), files = {lod0: [SLUG + '.glb', glb.bytes], lod1: [SLUG+'-lod1.glb',far.bytes], plan: [SLUG + '-plan.svg', Buffer.from(plan(t))], section: [SLUG + '-section.svg', Buffer.from(section(t))]};
  for (const [name, b] of Object.values(files)) writeFileSync(join(out, name), b);
  const m = JSON.parse(readFileSync(file, 'utf8')), entry = {
    id: 'L71-01', slug: SLUG, name: 'Temple of Resonance', placed: false, origin: 'new concept', origin_note: 'L71-01 by Mark, version 0.2: original procedural architecture after the Crown of Harmonics boards. The original procedural layout is retained; L80 gameplay metadata and L81 interior detail and far export added. Full archived craft library is not yet integrated.',
    idea: 'A round hall under an open crown, seven chambers on a ring, and a quiet court six metres down.', geometry: 'Everything turns about one centre. The Grand Temple is sixteen metres in radius; each chamber opens towards it. The floors draw what each room is named for.', arrival: 'Through the gate, along a straight path between two pools.', light: 'Every roof is open at its middle, so the sun moves across the floors.', sound: 'Four original bowls, two bronze gongs, a drum, hanging chimes and flute can be played. Synthetic room decay is illustrative. The Chamber of Silence stays silent.', land: 'No place on the land has been chosen.', materials: 'Limestone, travertine, honed sandstone, rammed earth, fieldstone, oak and bronze.',
    extent_m: [172, 188], top_m: 24.3, seats: t.campus.seats.length, rooms: interaction(t.campus).rooms.map(({name, area_m2, note}) => ({name, area_m2, note})), acoustics: null, site: null, skyline: Array(72).fill(4), triangles: [glb.triangles, far.triangles], draws: [glb.draws, far.draws],
    ...Object.fromEntries(Object.entries(files).map(([k, [name, b]]) => [k, {file: name, sha256: sha(b), bytes: b.length}])),
  };
  m.spaces = [...m.spaces.filter((s) => s.slug !== SLUG), entry]; writeFileSync(file, JSON.stringify(m)); return entry;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) { const e = buildResonance({out: fileURLToPath(new URL('../../../assets/export/worlds/masterworks', import.meta.url))}); console.log(e.name, e.triangles[0], 'triangles', e.draws[0], 'draws', e.lod0.bytes, 'bytes', e.section.bytes, e.plan.bytes); }
