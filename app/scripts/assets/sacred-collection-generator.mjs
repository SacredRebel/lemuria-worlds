// Sacred Collection: walkable concept buildings from the L63 sacred architecture collection (Black Mountain Ranch
// proposal), starting with L63-SG-01 Octave Hearth House. Project-original procedural code; deterministic; no
// third-party assets; no network. CONCEPT ONLY: design studies, not approved drawings; not surveyed, engineered or
// entitled (AGENTS.md hard rule 2).
//
// Source: scripts/assets/sacred/<id>.json is the parametric building record exported by the L63-06 architecture lane
// (SacredRebel/black-mountain-spatial docs/master-plan/l63/sg01_full_l63.py): room polygons, every wall with its
// openings, roof facets, the lantern dome, the furniture schedule, the pool and the trees. This file turns it into
// meshes, so the GLBs are generated at build time and never committed (AGENTS.md rule 6, W-01).
//
// Conventions (docs/design/asset-canon.md): metres, +Y up, +Z = entry side, origin at grade under the centre of the
// architecture, finished floor +0.30 m. Same shared palette and the same `interaction` node as the founding residences,
// so the Founders Collection card, explorer, walk and camera serve this collection unchanged. Walls that are not
// axis-aligned (octagonal plans) become chains of small box colliders along the wall line.
// Usage: node scripts/assets/sacred-collection-generator.mjs [--check]
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {PALETTE, MATERIAL_NAMES} from './residence-family-generator.mjs';

export const IDS = ['l63-sg-01-octave-hearth-house',
  // L66-05: twelve civic, farm and lake concepts; sources from black-mountain-spatial docs/master-plan/l66-05/worlds-source.
  // The thirteenth, L63-WR-06, is already built in the resort family (resort-generator.mjs).
  'l63-ag-01-seed-vault-and-seed-library',
  'l63-ag-03-sunken-earth-greenhouse',
  'l63-ag-04-fibonacci-propagation-range',
  'l63-ag-05-food-forest-field-station',
  'l63-ag-06-soil-and-compost-lab',
  'l63-ce-01-lemuria-headquarters',
  'l63-ce-02-learning-commons',
  'l63-ce-03-gathering-hall',
  'l63-ce-04-makers-barn',
  'l63-ce-05-library-rotunda',
  'l63-ce-06-community-kitchen-and-food-hall',
  'l63-lp-06-pond-bird-hide',
];
export const BUDGET = {lod0: {triangles: 14000, drawCalls: 14, bytes: 1_400_000}, lod1: {triangles: 3800, drawCalls: 2, bytes: 500_000}};   // far view: the ring-shaped headquarters and rotunda need the room, most are near 100 kB
/** The route grid is 0.25 m: a doorway's collider gap is at least this wide (0.45 m more in a diagonal wall, whose
 * collider is a chain of small boxes) so a guided route always finds it. The door's true clear width is kept in
 * `doors[].width`. */
export const DOOR_GAP = 1.25;
export const family = {generator: 'Lemuria sacred collection v1', provenance: 'project-original procedural geometry (sacred-collection-generator.mjs) from the L63 parametric source'};

export const loadSource = (id) => JSON.parse(readFileSync(new URL(`./sacred/${id}.json`, import.meta.url), 'utf8'));

const r2 = (q) => +q.toFixed(2), r3 = (q) => +q.toFixed(3);
class Mesh {
  constructor() { this.parts = {}; }
  tri(k, a, b, c) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
    if (!(l > 1e-9)) return;
    const q = this.parts[k] ??= {p: [], n: [], uv: [], c: []};
    const nn = n.map((x) => x / l), ax = Math.abs(nn[0]) > Math.abs(nn[1]) && Math.abs(nn[0]) > Math.abs(nn[2]) ? 0 : Math.abs(nn[1]) > Math.abs(nn[2]) ? 1 : 2;
    const shade = 0.9 + 0.1 * Math.sin((a[0] + b[1] * 1.7 + c[2]) * 3.1) ** 2;
    for (const p of [a, b, c]) { q.p.push(...p); q.n.push(...nn); q.c.push(shade, shade, shade, 1); q.uv.push(ax === 0 ? p[2] : p[0], ax === 1 ? p[2] : -p[1]); }
  }
  quad(k, a, b, c, d) { this.tri(k, a, b, c); this.tri(k, a, c, d); }
  /** Convex polygon (list of [x, y, z]) as a fan, facing the side given by its winding. */
  fan(k, P) { for (let i = 1; i + 1 < P.length; i++) this.tri(k, P[0], P[i], P[i + 1]); }
  /** Prism over a convex plan polygon [[x, z]] from y0 to y1. */
  prism(k, P, y0, y1, sides = k) {
    const ccw = area2(P) > 0 ? P : [...P].reverse();
    this.fan(k, ccw.map(([x, z]) => [x, y1, z]).reverse());   // +Y up: plan CCW seen from above (x right, z toward viewer) is clockwise from +Y
    this.fan(k, ccw.map(([x, z]) => [x, y0, z]));
    for (let i = 0; i < ccw.length; i++) { const [ax, az] = ccw[i], [bx, bz] = ccw[(i + 1) % ccw.length]; this.quad(sides, [ax, y0, az], [ax, y1, az], [bx, y1, bz], [bx, y0, bz]); }
  }
  /** Box of length L along the segment direction (unit d), thickness t, from y0 to y1, centred on point c. */
  seg(k, c, d, L, t, y0, y1) {
    const n = [-d[1], d[0]], P = [[-L / 2, -t / 2], [L / 2, -t / 2], [L / 2, t / 2], [-L / 2, t / 2]].map(([u, v]) => [c[0] + d[0] * u + n[0] * v, c[1] + d[1] * u + n[1] * v]);
    this.prism(k, P, y0, y1);
  }
  lathe(k, x, z, prof, n = 10, y0 = 0) {
    for (let i = 0; i < n; i++) {
      const a = i * 2 * Math.PI / n, b = (i + 1) * 2 * Math.PI / n;
      for (let j = 0; j < prof.length - 1; j++) {
        const [r, y] = prof[j], [s, h] = prof[j + 1], p = (R, Y, t) => [x + R * Math.cos(t), y0 + Y, z + R * Math.sin(t)];
        this.quad(k, p(r, y, a), p(s, h, a), p(s, h, b), p(r, y, b));
      }
    }
  }
}
const inPoly = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
/** The room's standing place: the point of its inscribed rectangle, on the 0.25 m route grid, nearest the source
 * spot with 0.6 m clear of every wall, glass and piece of furniture, so a walk to the room ends inside it. */
function clearSpot(r, boxes, F) {
  const clear = (x, z) => inPoly(r.poly, x, z) && boxes.every((b) => b.max[1] <= F + 0.25 || x < b.min[0] - 0.6 || x > b.max[0] + 0.6 || z < b.min[2] - 0.6 || z > b.max[2] + 0.6);
  let best = null;
  for (let x = Math.ceil(r.rect.x0 * 4) / 4; x <= r.rect.x1; x += 0.25) for (let z = Math.ceil(r.rect.z0 * 4) / 4; z <= r.rect.z1; z += 0.25) {
    if (!clear(x, z)) continue;
    const d = Math.hypot(x - r.spot[0], z - r.spot[2]);
    if (!best || d < best[0] - 1e-9) best = [d, x, z];
  }
  if (!best) throw Error('No clear standing place in ' + r.name);
  return [r2(best[1]), F, r2(best[2])];
}
const area2 = (P) => P.reduce((s, [x, z], i) => { const [x2, z2] = P[(i + 1) % P.length]; return s + x * z2 - x2 * z; }, 0);

/** Solid pieces of a wall: the wall is cut at every opening edge, and each span keeps the solid bands between the
 * openings that cover it (a door under a clerestory leaves the band between the door head and the clerestory sill).
 * Returns [s0, s1, y0, y1, glazed] boxes in wall-local length s and absolute height. */
function pieces(w) {
  const L = Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]);
  const cuts = [...new Set([0, L, ...w.openings.flatMap((o) => [o.s0, o.s1]).map((v) => Math.min(L, Math.max(0, v)))])].sort((a, b) => a - b), out = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2;
    if (b - a < 1e-3) continue;
    const holes = w.openings.filter((o) => o.s0 <= m && m <= o.s1).map((o) => [w.y0 + o.sill, Math.min(w.y1, w.y0 + o.head), o]).sort((x, y) => x[0] - y[0]);
    let y = w.y0;
    for (const [h0, h1, o] of holes) {
      if (h0 > y + 1e-3) out.push([a, b, y, h0, null]);
      out.push([a, b, h0, h1, o]);
      y = Math.max(y, h1);
    }
    if (w.y1 > y + 1e-3) out.push([a, b, y, w.y1, null]);
  }
  return {L, out};
}

/** A room's whole floor for "which room is this": its bounds, and strips along its true outline where it is not a rectangle.
 * The source's own rectangle is only the largest one inside, so the edge of a round room would belong to no room. */
function outline(r) {
  const xs = r.poly.map((p) => p[0]), zs = r.poly.map((p) => p[1]), rect = {x0: r2(Math.min(...xs)), x1: r2(Math.max(...xs)), z0: r2(Math.min(...zs)), z1: r2(Math.max(...zs))};
  if (r.poly.every(([x, z]) => (Math.abs(x - rect.x0) < 0.02 || Math.abs(x - rect.x1) < 0.02) && (Math.abs(z - rect.z0) < 0.02 || Math.abs(z - rect.z1) < 0.02))) return {rect};
  const n = Math.ceil((rect.z1 - rect.z0) / 0.5), step = (rect.z1 - rect.z0) / n, parts = [];
  for (let k = 0; k < n; k++) {
    const z = rect.z0 + (k + 0.5) * step, cuts = [];
    r.poly.forEach((a, i) => { const b = r.poly[(i + 1) % r.poly.length]; if (a[1] > z !== b[1] > z) cuts.push(a[0] + (z - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); });
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) parts.push({x0: r2(cuts[i]), x1: r2(cuts[i + 1]), z0: r2(z - step / 2), z1: r2(z + step / 2)});
  }
  return {rect, parts};
}

/** An opening people walk through; a glass door between two rooms (`link`) is one, a fixed pane is not. */
const way = (o) => o.kind === 'door' || o.kind === 'opening' || (o.kind === 'glass' && !!o.link);

export function buildSacred(src, lod = 0) {
  const m = new Mesh(), lo = lod > 0, colliders = [], obstacles = [], doors = [];
  const F = src.finishedFloor;
  // The civic sources name their front door by the rooms it joins; the residences have an entry room ENT.
  const isFront = (link) => src.front ? link.includes(src.front[0]) && link.includes(src.front[1]) : link[1] === 'out' && link[0] === 'ENT';
  // Plinth and floors
  m.prism('limestone', src.plinth, 0, F - 0.02);
  if (!lo) for (const r of src.rooms) m.fan(r.floor, [...(area2(r.poly) > 0 ? r.poly : [...r.poly].reverse())].map(([x, z]) => [x, F, z]).reverse());
  // Walls, glazing and colliders
  for (const w of src.walls) {
    const {L, out} = pieces(w);
    if (L < 0.05) continue;
    if (lo && !w.exterior) continue;
    const d = [(w.q[0] - w.p[0]) / L, (w.q[1] - w.p[1]) / L], at = (s) => [w.p[0] + d[0] * s, w.p[1] + d[1] * s];
    const mid = (a, b) => at((a + b) / 2);
    for (const [a, b, y0, y1, o] of out) {
      const c = mid(a, b), len = b - a;
      if (lo) { if (!o || way(o)) { if (!o) m.seg('massing_' + w.mat, c, d, len, w.t, y0, y1); } else m.seg('glass', c, d, len, 0.03, y0, y1); continue; }
      if (!o) { m.seg(w.mat, c, d, len, w.t, y0, y1); continue; }
      if (!way(o)) {
        m.seg('glass', c, d, len, 0.03, y0, y1);
        if (o.kind !== 'glass') { m.seg('bronze', c, d, len, w.t + 0.02, y0 - 0.04, y0); m.seg('bronze', c, d, len, w.t + 0.02, y1, y1 + 0.04); }
      }
    }
    // Colliders: every solid piece and every glazed opening below head height; doorways keep a DOOR_GAP gap.
    const axis = Math.abs(d[0]) < 1e-3 || Math.abs(d[1]) < 1e-3;
    const cuts = w.openings.filter((o) => ['door', 'glass', 'opening'].includes(o.kind)).map((o) => { const c = (o.s0 + o.s1) / 2, g = Math.max(o.s1 - o.s0, axis ? DOOR_GAP : DOOR_GAP + 0.45) / 2; return [Math.max(0, c - g), Math.min(L, c + g)]; });
    let s = 0; const runs = [];
    for (const [a, b] of cuts.sort((x, y) => x[0] - y[0])) { if (a > s + 0.02) runs.push([s, a]); s = Math.max(s, b); }
    if (s < L - 0.02) runs.push([s, L]);
    const kind = w.openings.some((o) => o.kind === 'glazing') ? 'glass' : 'wall';
    for (const [a, b] of runs) {
      if (axis) { const p0 = at(a), p1 = at(b), h = w.t / 2; colliders.push({min: [r2(Math.min(p0[0], p1[0]) - h), r2(w.y0), r2(Math.min(p0[1], p1[1]) - h)], max: [r2(Math.max(p0[0], p1[0]) + h), r2(w.y1), r2(Math.max(p0[1], p1[1]) + h)], kind}); continue; }
      const step = 0.2, half = w.t / 2 + 0.03, n = Math.max(1, Math.ceil((b - a) / step));
      for (let i = 0; i <= n; i++) { const p = at(a + (b - a) * i / n); colliders.push({min: [r2(p[0] - half), r2(w.y0), r2(p[1] - half)], max: [r2(p[0] + half), r2(w.y1), r2(p[1] + half)], kind}); }
    }
    // Doors
    for (const o of w.openings) if (o.link && ['door', 'glass', 'opening'].includes(o.kind)) {
      const c = mid(o.s0, o.s1), nrm = [-d[1], d[0]], room = src.rooms.find((r) => r.id === (isFront(o.link) ? src.front?.[0] ?? 'ENT' : o.link[0]));
      let normal = nrm;
      if (room) { const cx = room.poly.reduce((q, p) => q + p[0], 0) / room.poly.length, cz = room.poly.reduce((q, p) => q + p[1], 0) / room.poly.length; if ((cx - c[0]) * nrm[0] + (cz - c[1]) * nrm[1] > 0) normal = [-nrm[0], -nrm[1]]; }
      const outside = o.link[1] === 'out';
      doors.push({name: `${src.id}-door-${doors.length}`, position: [r3(c[0]), F, r3(c[1])], normal: normal.map(r3), width: r2(o.s1 - o.s0), height: r2(o.head), opens: 'inward',
        interaction: isFront(o.link) ? 'front' : outside ? 'outside' : 'pass', level: 0, rooms: o.link});
    }
  }
  // One front door: the one nearest the approach (+Z). Another door between the same rooms is a side door.
  const fronts = doors.filter((d) => d.interaction === 'front').sort((a, b) => src.front ? b.position[2] - a.position[2] : 0);
  fronts.forEach((d, i) => { d.interaction = i === 0 ? 'enter' : d.rooms[1] === 'out' ? 'outside' : 'pass'; });
  // Gable ends, screens and other thin infill, seen from both sides
  for (const q of src.sheets ?? []) {
    const k = q.mat === 'glass' ? 'glass' : lo ? 'massing_' + q.mat : q.mat;
    m.fan(k, q.pts); if (!lo && k !== 'glass') m.fan(k, [...q.pts].reverse());
  }
  // Roofs (facet slabs with soffits and edges), lantern dome
  for (const rf of src.roofs) {
    const mat = rf.mat === 'glass' ? 'glass' : lo ? 'massing_' + rf.mat : rf.mat;
    if (rf.kind === 'facets') {
      const edges = new Map();
      for (const f of rf.facets) {
        m.fan(mat, f); if (!lo && mat !== 'glass') m.fan('timber', f.map(([x, y, z]) => [x, y - rf.t, z]).reverse());
        for (let i = 0; i < f.length; i++) { const a = f[i], b = f[(i + 1) % f.length], k = [a, b].map((p) => p.map((v) => v.toFixed(2)).join(',')).sort().join('|'); edges.set(k, [(edges.get(k)?.[0] ?? 0) + 1, a, b]); }
      }
      if (!lo) for (const [cnt, a, b] of edges.values()) if (cnt === 1) { const a1 = [a[0], a[1] - rf.t, a[2]], b1 = [b[0], b[1] - rf.t, b[2]]; m.quad('bronze', a, b, b1, a1); m.quad('bronze', a, a1, b1, b); }
    } else if (rf.kind === 'dome') {
      const [cx, cy, cz] = rf.c, R = rf.r, rise = rf.rise, Rs = (R * R + rise * rise) / (2 * rise), yc = cy + rise - Rs, rings = lo ? 2 : 4, n = lo ? 8 : 16;
      const a0 = Math.asin(Math.min(1, R / Rs)), prof = [];
      for (let i = 0; i <= rings; i++) { const a = a0 * (1 - i / rings); prof.push([Rs * Math.sin(a), yc + Rs * Math.cos(a)]); }
      m.lathe(lo ? 'glass' : rf.mat === 'glass' ? 'glass' : mat, cx, cz, prof, n);
      if (rf.drum) m.lathe(lo ? 'glass' : rf.drumMat === 'glass' ? 'glass' : rf.drumMat, cx, cz, [[R + 0.05, cy - rf.drum], [R + 0.05, cy]], n);
    }
  }
  // Furniture (LOD0 only) and obstacles
  for (const f of src.furniture) {
    const [x, y, z] = f.c;
    if (!lo) {
      if (f.kind === 'cyl') m.lathe(f.mat, x, z, [[0, 0], [f.w / 2, 0], [f.w / 2, f.h], [0, f.h]], 12, y);
      else { const c = Math.cos(f.rot), s = Math.sin(f.rot); m.prism(f.mat, [[-f.w / 2, -f.d / 2], [f.w / 2, -f.d / 2], [f.w / 2, f.d / 2], [-f.w / 2, f.d / 2]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]), y, y + f.h); }
    }
    if (!lo && f.h > 0.05 && y < F + 1.5) {
      // LOD1 is the far view: it carries the walls and doors but not the furniture.
      // A turned piece is entered as a chain of small boxes along its long side, so a diagonal sofa blocks only
      // what it covers and never walls off the corner of a room.
      const c = Math.cos(f.rot), s = Math.sin(f.rot), straight = f.kind === 'cyl' || Math.abs(Math.sin(2 * f.rot)) < 0.05;
      if (straight) {
        const hw = f.kind === 'cyl' ? f.w / 2 : Math.abs(c) * f.w / 2 + Math.abs(s) * f.d / 2, hd = f.kind === 'cyl' ? f.w / 2 : Math.abs(s) * f.w / 2 + Math.abs(c) * f.d / 2;
        obstacles.push({min: [r2(x - hw), r2(y), r2(z - hd)], max: [r2(x + hw), r2(y + f.h), r2(z + hd)], kind: 'furniture'});
      } else {
        const long = f.w >= f.d, L = long ? f.w : f.d, t = (long ? f.d : f.w) / 2, u = long ? [c, s] : [-s, c], n = Math.max(1, Math.round(L / (t * 1.4)));
        for (let i = 0; i < n; i++) { const k = -L / 2 + L * (i + 0.5) / n, px = x + u[0] * k, pz = z + u[1] * k, h = t * 0.85;
          obstacles.push({min: [r2(px - h), r2(y), r2(pz - h)], max: [r2(px + h), r2(y + f.h), r2(pz + h)], kind: 'furniture'}); }
      }
    }
  }
  // Pool (water at the surface; the real pool depth is in the source and the drawings), trees
  for (const p of src.pools) {
    if (!lo) { m.fan('water', p.poly.map(([x, z]) => [x, 0.12, z])); for (let i = 0; i < p.poly.length; i++) { const a = p.poly[i], b = p.poly[(i + 1) % p.poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; m.seg('limestone', [(a[0] + b[0]) / 2 - d[1] * -0.2, (a[1] + b[1]) / 2 + d[0] * -0.2], d, L + 0.4, 0.4, 0, 0.2); } }
    const xs = p.poly.map((q) => q[0]), zs = p.poly.map((q) => q[1]);
    obstacles.push({min: [r2(Math.min(...xs)), 0, r2(Math.min(...zs))], max: [r2(Math.max(...xs)), 0.2, r2(Math.max(...zs))], kind: 'water'});
  }
  for (const t of src.trees) {
    const h = t.h, s = h / 9;
    if (!lo) { m.lathe('timber', t.x, t.z, [[0.32 * s, 0], [0.22 * s, h * 0.45]], 6); m.lathe('oak_leaf', t.x, t.z, [[0, h * 0.38], [h * 0.42, h * 0.5], [h * 0.38, h * 0.78], [0, h]], 9); }
    else m.lathe('oak_leaf', t.x, t.z, [[0, h * 0.4], [h * 0.4, h * 0.6], [0, h]], 5);
    obstacles.push({min: [r2(t.x - 0.45), 0, r2(t.z - 0.45)], max: [r2(t.x + 0.45), r2(h), r2(t.z + 0.45)], kind: 'tree'});
  }
  const P = src.plinth, xs = P.map((p) => p[0]), zs = P.map((p) => p[1]);
  const raised = [{x0: r2(Math.min(...xs)), x1: r2(Math.max(...xs)), z0: r2(Math.min(...zs)), z1: r2(Math.max(...zs)), y: F}];
  const hall = src.rooms[0];
  // Inside spawn: the entry room's standing place (the front door's room), as the founding residences use their
  // first room, so stepping in stops just past the front door and its leaf is seen open.
  const entryRoom = src.rooms.find((r) => r.id === (src.front?.[0] ?? 'ENT')) ?? hall;
  const markers = {entry: [src.entry[0], F, src.entry[1]], exit: [src.entry[0], 0, r2(Math.min(src.site.z1 - 0.5, src.entry[1] + 3.5))], insideSpawn: null};
  const rooms = src.rooms.map((r) => ({name: r.name, use: r.use, level: 0, ...(src.front ? outline(r) : {rect: r.rect}), spot: clearSpot(r, [...colliders, ...obstacles], F)}));
  // Stepping in stops within 3 m of the front door (its leaf closes at 3 m), on the nearest clear 0.25 m point.
  const front = doors.find((d) => d.interaction === 'enter'), boxes = [...colliders, ...obstacles];
  const clear = (x, z) => inPoly(entryRoom.poly, x, z) && free(x, z);
  // A forecourt with seats: someone arriving stands closer to the door instead of on a bench.
  const free = (x, z) => boxes.every((b) => b.max[1] <= F + 0.25 || x < b.min[0] - 0.5 || x > b.max[0] + 0.5 || z < b.min[2] - 0.5 || z > b.max[2] + 0.5);
  for (let z = src.entry[1]; !free(markers.entry[0], markers.entry[2]) && z > front.position[2] + 1; z -= 0.1) markers.entry[2] = r2(z);
  let spawn = null;
  for (let k = 1.5; k <= 2.75 && !spawn; k += 0.25) for (const lat of [0, 0.5, -0.5, 1, -1]) {
    const x = r2(front.position[0] - front.normal[0] * k + front.normal[1] * lat), z = r2(front.position[2] - front.normal[1] * k - front.normal[0] * lat);
    if (Math.hypot(x - front.position[0], z - front.position[2]) < 2.9 && clear(x, z)) { spawn = [x, F, z]; break; }
  }
  markers.insideSpawn = spawn ?? rooms[src.rooms.indexOf(entryRoom)].spot;
  // The front door is named `<id>-door`, as in the residence family (the explorer swings its leaf open on entry).
  for (const d of doors) if (d.interaction === 'enter') d.name = `${src.id}-door`;
  // ...and comes first: the explorer walks "inside the front door" to doors[0].
  doors.sort((a, b) => (b.interaction === 'enter') - (a.interaction === 'enter'));
  return {mesh: m, colliders, obstacles, doors: doors.map(({rooms: _r, ...d}) => d), markers, levels: [{index: 0, y: 0, name: 'ground'}], stairs: [], rooms, raised, site: src.site};
}

const srgb = (q) => Math.round(255 * Math.min(1, q <= 0.0031308 ? 12.92 * q : 1.055 * q ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0');
export function footprintOf(src) {
  const xs = src.walls.flatMap((w) => [w.p[0], w.q[0]]), zs = src.walls.flatMap((w) => [w.p[1], w.q[1]]);
  const top = Math.max(...src.roofs.flatMap((r) => r.kind === 'facets' ? r.facets.flat().map((p) => p[1]) : [r.c[1] + r.rise]));
  return {width: r2(Math.max(...xs) - Math.min(...xs)), depth: r2(Math.max(...zs) - Math.min(...zs)), height: r2(top)};
}
export function identity(src) {
  const used = new Set(['limestone', ...src.walls.map((w) => w.mat), ...src.walls.map((w) => w.inner), ...src.roofs.map((r) => r.mat), ...(src.sheets ?? []).map((q) => q.mat), ...src.furniture.map((f) => f.mat), ...src.rooms.map((r) => r.floor), 'glass', 'bronze', 'timber', 'oak_leaf', ...(src.pools.length ? ['water'] : [])]);
  return {materials: Object.keys(PALETTE).filter((k) => used.has(k)).map((k) => ({key: k, name: MATERIAL_NAMES[k], hex: '#' + PALETTE[k][0].map(srgb).join('')})),
    roomNames: src.rooms.map((r) => r.name), floors: 1, doorways: null, stair: null, footprint: footprintOf(src)};
}

export function writeGlb(src, lod) {
  const {mesh, colliders, obstacles, doors, markers, levels, stairs, rooms, raised, site} = buildSacred(src, lod);
  const fp = footprintOf(src);
  const j = {asset: {version: '2.0', generator: family.generator, extras: {concept: src.id, l63: src.concept, name: src.name, lod, status: 'conceptual design study — not approved drawings; not surveyed, engineered or entitled',
    units: 'metre', up: '+Y', front: '+Z', origin: 'grade, footprint centre', finishedFloor: src.finishedFloor, footprint: fp, provenance: family.provenance, geometry: src.geometry}},
  scene: 0, scenes: [{nodes: [0]}], nodes: [{name: src.id + (lod ? '-lod1' : ''), mesh: 0, children: [1], extras: {lod}}, {name: 'interaction', extras: {markers, doors, colliders, obstacles, levels, stairs, rooms, raised, site}}],
  meshes: [{name: src.id, primitives: []}], materials: [], accessors: [], bufferViews: [], buffers: [{byteLength: 0}]};
  const chunks = []; let length = 0, triangles = 0;
  const acc = (arr, type, comps, bounds) => {
    const f = new Float32Array(arr), b = new Uint8Array(f.buffer), view = j.bufferViews.push({buffer: 0, byteOffset: length, byteLength: b.length, target: 34962}) - 1;
    length += b.length; chunks.push(b);
    const a = {bufferView: view, componentType: 5126, count: arr.length / comps, type};
    if (bounds) { a.min = [Infinity, Infinity, Infinity]; a.max = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < f.length; i++) { a.min[i % 3] = Math.min(a.min[i % 3], f[i]); a.max[i % 3] = Math.max(a.max[i % 3], f[i]); } }
    return j.accessors.push(a) - 1;
  };
  let groups;
  if (lod) {
    // LOD1: one vertex-coloured opaque draw (architecture, roofs and foliage) plus glass: two draw calls.
    const massing = {p: [], n: [], uv: [], c: []};
    for (const [k, q] of Object.entries(mesh.parts)) {
      if (k === 'glass') continue;
      const key = k.replace(/^massing_/, ''), col = PALETTE[key in PALETTE ? key : 'limestone'][0];
      massing.p.push(...q.p); massing.n.push(...q.n); massing.uv.push(...q.uv);
      for (let i = 0; i < q.c.length; i += 4) massing.c.push(q.c[i] * col[0], q.c[i + 1] * col[1], q.c[i + 2] * col[2], 1);
    }
    groups = [['massing', massing, [[1, 1, 1], 0, 0.9]], ...(mesh.parts.glass ? [['glass', mesh.parts.glass, PALETTE.glass]] : [])];
  } else groups = Object.keys(PALETTE).filter((k) => mesh.parts[k]).map((k) => [k, mesh.parts[k], PALETTE[k]]);
  for (const [k, q, [col, metal, rough, alpha = 1]] of groups) {
    const mi = j.materials.push({name: k, pbrMetallicRoughness: {baseColorFactor: [...col, alpha], metallicFactor: metal, roughnessFactor: rough}, ...(alpha < 1 ? {alphaMode: 'BLEND'} : {}), doubleSided: k === 'oak_leaf' || k === 'glass' || k === 'massing'}) - 1;
    // LOD1 carries no texture coordinates: its materials are flat colours, and the bytes go to the phone budget.
    j.meshes[0].primitives.push({attributes: {POSITION: acc(q.p, 'VEC3', 3, true), NORMAL: acc(q.n, 'VEC3', 3), ...(lod ? {} : {TEXCOORD_0: acc(q.uv, 'VEC2', 2)}), COLOR_0: acc(q.c, 'VEC4', 4)}, material: mi});
    triangles += q.p.length / 9;
  }
  j.buffers[0].byteLength = length;
  const json = new TextEncoder().encode(JSON.stringify(j)), n = (json.length + 3) & ~3, out = new Uint8Array(28 + n + length), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true); dv.setUint32(12, n, true); dv.setUint32(16, 0x4e4f534a, true);
  out.fill(32, 20, 20 + n); out.set(json, 20);
  dv.setUint32(20 + n, length, true); dv.setUint32(24 + n, 0x004e4942, true);
  let at = 28 + n; for (const ch of chunks) { out.set(ch, at); at += ch.length; }
  const b = lod ? BUDGET.lod1 : BUDGET.lod0;
  if (triangles > b.triangles || j.materials.length > b.drawCalls || out.length > b.bytes) throw Error(`${src.id} lod${lod} over budget: ${triangles} tris, ${j.materials.length} draws, ${out.length} B`);
  return {bytes: out, triangles, drawCalls: j.materials.length, colliders: colliders.length, doors: doors.length, rooms: rooms.length, stairs: stairs.length};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = new URL('../../../assets/export/worlds/sacred/', import.meta.url);
  mkdirSync(root, {recursive: true});
  const manifest = {generator: 'sacred-collection-generator.mjs', status: 'conceptual', area: 'Sacred Collection (L63)', assets: []};
  for (const id of IDS) {
    const src = loadSource(id);
    for (const lod of [0, 1]) {
      const r = writeGlb(src, lod), file = id + (lod ? '-lod1' : '') + '.glb', path = new URL(file, root);
      if (process.argv.includes('--check')) { if (!Buffer.from(r.bytes).equals(readFileSync(path))) throw Error('Non-reproducible sacred building: ' + file); }
      else writeFileSync(path, r.bytes);
      const ident = identity(src);
      manifest.assets.push({id: id + (lod ? '-lod1' : ''), concept: id, name: src.name, lod, file, triangles: r.triangles, drawCalls: r.drawCalls, bytes: r.bytes.length, colliders: r.colliders, doors: r.doors, rooms: r.rooms, stairs: r.stairs,
        ...(lod ? {} : {idea: src.idea, l63: src.concept, ...ident, doorways: r.doors})});
      console.log(file, r.triangles, r.drawCalls, r.bytes.length);
    }
  }
  if (!process.argv.includes('--check')) writeFileSync(new URL('manifest.json', root), JSON.stringify(manifest, null, 2) + '\n');
}
