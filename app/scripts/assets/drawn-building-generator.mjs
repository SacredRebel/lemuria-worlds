// Walkable buildings compiled from the L59 architectural drawings of the Black Mountain Ranch proposal.
// Walls, openings, roof planes, rooms, canopies and furniture are the drawings' own coordinates; nothing is laid out
// here. Source: assets/source/l59/drawn-buildings.json (written by import-l59-drawings.mjs, pinned by commit and hash).
// DESIGN DRAWINGS ONLY: not surveyed, engineered, approved or entitled, and no building is placed on the land.
//
// Output matches the founding-residence kit (same materials, GLB writer and `interaction` node), so the existing
// explorer walks these buildings unchanged. Drawing frame (x, y, z up, front = -Y) becomes glTF (x, z + floor, -y).
// Usage: node scripts/assets/drawn-building-generator.mjs [--check]
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {FLOOR, MATERIAL_NAMES, Mesh, PALETTE, writeGlb} from './residence-family-generator.mjs';

const SOURCE = JSON.parse(readFileSync(new URL('../../../assets/source/l59/drawn-buildings.json', import.meta.url), 'utf8'));
export const DRAWN = SOURCE.buildings, NOT_COVERED = SOURCE.skipped, DRAWING_SOURCE = SOURCE.source;
const family = {generator: 'Lemuria drawn buildings v1', provenance: 'compiled from the project\'s own L59 drawings (drawn-building-generator.mjs)'};
const BUDGET = {lod0: {triangles: 14000, drawCalls: 14, bytes: 1_400_000}, lod1: {triangles: 1600, drawCalls: 2, bytes: 140_000}};
const r2 = (q) => +q.toFixed(2), r3 = (q) => +q.toFixed(3);

/** 'bm-program/l-arrival/visitor' → 'drawn-l-arrival-visitor'. */
export const drawnId = (id) => 'drawn-' + id.split('/').slice(1).join('-');

const WALLS = [[/polycarbonate|hoop/i, 'glass'], [/rammed/i, 'rammed_earth'], [/limestone|concrete/i, 'limestone'], [/stone/i, 'fieldstone'], [/oak|glulam|cedar/i, 'timber_light'], [/plaster/i, 'plaster'], [/steel/i, 'roof_metal'], [/timber/i, 'timber_light']];
export const surface = (name) => (WALLS.find(([re]) => re.test(name)) ?? [0, 'plaster'])[1];

// Furniture as simple solids: [base material, height, top material, top thickness]. Plan sizes are the drawings'.
export const PIECES = {bed: ['timber', 0.3, 'linen', 0.25], sofa: ['timber', 0.25, 'linen', 0.5], armchair: ['timber', 0.25, 'linen', 0.5], seat: ['timber_light', 0.45], cushion: ['linen', 0.14], bench: ['timber', 0.45],
  desk: ['timber', 0.74], table6: ['timber', 0.74], island: ['limestone', 0.86, 'timber', 0.05], counter: ['timber_light', 0.86, 'limestone', 0.05], wardrobe: ['timber', 2.1], shelving: ['timber', 1.9], nightstand: ['timber', 0.5],
  wc: ['plaster', 0.42], lavatory: ['plaster', 0.82], shower: ['limestone', 0.03], 'treatment-table': ['timber', 0.55, 'linen', 0.15], planter: ['fieldstone', 0.45, 'chaparral', 0.4], rug: ['linen', 0.015],
  'rest-lounger': ['timber', 0.3, 'linen', 0.12], steam: ['limestone', 0.45]};
/** Water set into the terrace: a stone kerb and a surface. Nobody walks into it. */
const BASINS = new Set(['pool', 'plunge']);

const inside = (poly, x, y) => { let hit = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit; } return hit; };
/** Height of the roof's underside over a plan point, or null outside every roof plane. */
export function roofAt(b, x, y) {
  let top = null;
  for (const f of b.roof) {
    const [p, q, s] = f.pts, u = q.map((v, i) => v - p[i]), v = s.map((w, i) => w - p[i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (Math.abs(n[2]) < 1e-6) continue;
    // Nudge toward the plane's centre so a point on a shared edge always belongs to a plane.
    const cx = f.pts.reduce((a, k) => a + k[0], 0) / f.pts.length, cy = f.pts.reduce((a, k) => a + k[1], 0) / f.pts.length;
    if (!inside(f.pts, x + (cx - x) * 1e-4, y + (cy - y) * 1e-4)) continue;
    const z = p[2] - (n[0] * (x - p[0]) + n[1] * (y - p[1])) / n[2];
    if (top === null || z > top) top = z;
  }
  return top;
}

/** Triangles of a flat outline in space, gables and saw-teeth included (ear clipping on its two widest axes). */
export function outline(points) {
  const p = points.filter((q, i) => { const n = points[(i + 1) % points.length]; return Math.hypot(q[0] - n[0], q[1] - n[1], q[2] - n[2]) > 1e-3; }), N = [0, 0, 0];
  p.forEach((q, i) => { const n = p[(i + 1) % p.length]; N[0] += (q[1] - n[1]) * (q[2] + n[2]); N[1] += (q[2] - n[2]) * (q[0] + n[0]); N[2] += (q[0] - n[0]) * (q[1] + n[1]); });
  const drop = N.map(Math.abs).indexOf(Math.max(...N.map(Math.abs))), [u, v] = [[1, 2], [2, 0], [0, 1]][drop], sign = Math.sign(N[drop]), left = p.map((_, i) => i), out = [];
  const turn = (a, b, c) => sign * ((p[b][u] - p[a][u]) * (p[c][v] - p[a][v]) - (p[b][v] - p[a][v]) * (p[c][u] - p[a][u]));
  for (let guard = 0; left.length > 2 && guard < 999; guard++) {
    const i = left.findIndex((b, k) => { const a = left[(k + left.length - 1) % left.length], c = left[(k + 1) % left.length]; return turn(a, b, c) > 1e-9 && left.every((q) => q === a || q === b || q === c || !(turn(a, b, q) >= 0 && turn(b, c, q) >= 0 && turn(c, a, q) >= 0)); });
    if (i < 0) { const flat = left.findIndex((b, k) => Math.abs(turn(left[(k + left.length - 1) % left.length], b, left[(k + 1) % left.length])) <= 1e-9); if (flat < 0) break; left.splice(flat, 1); continue; }
    out.push([p[left[(i + left.length - 1) % left.length]], p[left[i]], p[left[(i + 1) % left.length]]]); left.splice(i, 1);
  }
  return out;
}

/** A wall as a line in plan: length, direction, and the openings that fall on it (clipped to its ends). */
function wallLine(b, w) {
  const dx = w.b[0] - w.a[0], dy = w.b[1] - w.a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  const at = (s) => [w.a[0] + ux * s, w.a[1] + uy * s], cuts = [];
  for (const o of b.openings) {
    const px = o.at[0] - w.a[0], py = o.at[1] - w.a[1], s = px * ux + py * uy, off = Math.abs(px * -uy + py * ux);
    if (off > 0.2 || Math.abs(o.n[0] * ux + o.n[1] * uy) > 0.1) continue;
    const s0 = Math.max(0, s - o.w / 2), s1 = Math.min(L, s + o.w / 2);
    if (s1 - s0 > 0.02) cuts.push({o, s0, s1});
  }
  return {L, ux, uy, at, cuts};
}

export function buildDrawn(b, lod) {
  const m = new Mesh(), lo = !!lod, colliders = [], obstacles = [], {W, D} = b.envelope;
  const ends = b.walls.filter((w) => w.type === 'exterior');
  const box = (k, x, y, z, w, h, d) => m.box(k, x, z, -y, w, h, d); // drawing plan (x, y) with an absolute height z
  const block = (list, kind, x0, y0, x1, y1, z0, z1) => list.push({min: [r3(Math.min(x0, x1)), r2(z0), r3(Math.min(-y0, -y1))], max: [r3(Math.max(x0, x1)), r2(z1), r3(Math.max(-y0, -y1))], kind});

  // Floors, one slab per room, on the +0.30 m plinth every Lemuria building shares.
  for (const r of b.floor.rooms) {
    const xs = r.poly.map((p) => p[0]), ys = r.poly.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    r.box = {x0, x1, y0, y1};
    if (!lo) box(r.kind === 'open' ? 'fieldstone' : ['room', 'circulation'].includes(r.kind) ? 'timber_light' : 'limestone', (x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, FLOOR, y1 - y0);
  }
  box('fieldstone', 0, 0, 0, W + 0.5, lo ? FLOOR : FLOOR - 0.06, D + 0.5);

  for (const w of b.walls) {
    if (lo && w.type !== 'exterior') continue;
    const line = wallLine(b, w), k = w.type === 'guard' ? 'timber' : surface(w.material), z0 = w.z0 + FLOOR, z1 = w.z1 + FLOOR, alongX = Math.abs(line.ux) > 0.5;
    // Fill the corner notch an exterior centreline leaves, unless a straight run of wall simply continues there.
    const runs = (p) => ends.some((e) => e !== w && [e.a, e.b].some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.01) && (Math.abs(e.b[0] - e.a[0]) > 0.01) === alongX);
    const pad = w.type === 'exterior' ? [runs(w.a) ? 0 : w.t / 2, runs(w.b) ? 0 : w.t / 2] : [0, 0];
    const cuts = lo ? line.cuts.filter((c) => c.o.type === 'door') : line.cuts;
    const stops = [...new Set([-pad[0], line.L + pad[1], ...cuts.flatMap((c) => [c.s0, c.s1])])].sort((p, q) => p - q);
    const piece = (s0, s1, a, z, kk = k, t = w.t) => {
      if (s1 - s0 < 0.005 || z - a < 0.005) return;
      const [cx, cy] = line.at((s0 + s1) / 2); box(kk, cx, cy, a, alongX ? s1 - s0 : t, z - a, alongX ? t : s1 - s0);
    };
    for (let i = 0; i + 1 < stops.length; i++) {
      const s0 = stops[i], s1 = stops[i + 1], mid = (s0 + s1) / 2, here = cuts.filter((c) => c.s0 < mid && c.s1 > mid).sort((p, q) => p.o.z0 - q.o.z0);
      let z = z0;
      for (const {o} of here) { const a = o.z0 + FLOOR, c = Math.min(z1, o.z1 + FLOOR); if (a > z) piece(s0, s1, z, a); z = Math.max(z, c); }
      piece(s0, s1, z, z1);
    }
    if (!lo) for (const {o, s0, s1} of cuts) {
      const a = o.z0 + FLOOR, c = Math.min(z1, o.z1 + FLOOR), n = Math.max(1, Math.round((s1 - s0) / 1.4));
      if (o.type === 'window') {
        piece(s0, s1, a, c, 'glass', 0.03); piece(s0 - 0.04, s1 + 0.04, a - 0.05, a, 'timber', w.t + 0.08); piece(s0, s1, c - 0.05, c, 'timber', 0.12);
        for (let q = 0; q <= n; q++) { const s = s0 + 0.03 + q * (s1 - s0 - 0.06) / n; piece(s - 0.03, s + 0.03, a, c, 'timber', 0.1); }
      } else { // door frame outside the clear opening, so the drawn width is the walked width
        piece(s0 - 0.06, s0, a, c + 0.06, 'timber', w.t + 0.04); piece(s1, s1 + 0.06, a, c + 0.06, 'timber', w.t + 0.04); piece(s0, s1, c, c + 0.06, 'timber', w.t + 0.04);
      }
    }
    // Colliders: solid except at doors; the wall over a door only matters if it is lower than a head.
    const doors = line.cuts.filter((c) => c.o.type === 'door').sort((p, q) => p.s0 - q.s0);
    let s = -pad[0];
    const solid = (p, q) => { if (q - p < 0.005) return; const [ax, ay] = line.at(p), [bx, by] = line.at(q), h = w.t / 2; alongX ? block(colliders, 'wall', ax, ay - h, bx, by + h, z0, z1) : block(colliders, 'wall', ax - h, ay, bx + h, by, z0, z1); };
    // `gap`: the L61 drawings leave at least this much collision-free width at a door; the drawn width stays in doors[].width.
    for (const c of doors) { const more = Math.max(0, ((b.gap ?? 0) - (c.s1 - c.s0)) / 2); solid(s, c.s0 - more); s = Math.max(s, c.s1 + more); }
    solid(s, line.L + pad[1]);

    // Gable ends: carry the exterior wall up to the underside of the roof planes.
    if (w.type === 'exterior' && !b.closures) {
      const marks = new Set([0, line.L]);
      for (const f of b.roof) f.pts.forEach((p, i) => { const q = f.pts[(i + 1) % f.pts.length], c = alongX ? 1 : 0, o = 1 - c, wall = w.a[c]; if ((p[c] - wall) * (q[c] - wall) < 0) { const t = (wall - p[c]) / (q[c] - p[c]), v = p[o] + (q[o] - p[o]) * t, sv = (v - w.a[o]) * (alongX ? line.ux : line.uy); if (sv > 0.01 && sv < line.L - 0.01) marks.add(+sv.toFixed(3)); } else if (Math.abs(p[c] - q[c]) > 0.01 && Math.abs(p[c] - wall) < 1e-6) { const sv = (p[o] - w.a[o]) * (alongX ? line.ux : line.uy); if (sv > 0.01 && sv < line.L - 0.01) marks.add(+sv.toFixed(3)); } });
      const list = [...marks].sort((p, q) => p - q);
      for (let i = 0; i + 1 < list.length; i++) {
        const e = 0.002, pa = line.at(list[i] + e), pb = line.at(list[i + 1] - e), ha = roofAt(b, ...pa), hb = roofAt(b, ...pb);
        if (ha === null || hb === null || Math.max(ha, hb) < w.z1 + 0.05) continue;
        for (const o of lo ? [0] : [-w.t / 2 + 0.01, w.t / 2 - 0.01]) {
          const off = alongX ? [0, o] : [o, 0], P = (p, h) => [p[0] + off[0], h + FLOOR, -(p[1] + off[1])];
          const q = [P(pa, w.z1), P(pb, w.z1), P(pb, Math.max(hb, w.z1)), P(pa, Math.max(ha, w.z1))];
          m.quad(k, ...q); if (!lo) m.quad(k, q[3], q[2], q[1], q[0]); // the distant material is double-sided
        }
      }
    }
  }

  // Drawings that say how the shell closes above the walls are followed, not guessed at.
  const sheet = (k, pts, dx = 0, dy = 0) => { for (const t of outline(pts)) { const [p, q, s] = t.map(([x, y, z]) => [x + dx, z + FLOOR, -(y + dy)]); m.tri(k, p, q, s); if (!lo) m.tri(k, s, q, p); } };
  for (const c of b.closures ?? []) {
    if (lo && c.type !== 'exterior') continue;
    const w = b.walls[c.wall], x = Math.abs(w.a[1] - w.b[1]) < 0.01, k = surface(w.material), h = c.t / 2 - 0.004;
    for (const o of lo ? [0] : [-h, h]) sheet(k, c.pts, x ? 0 : o, x ? o : 0);
  }
  for (const f of b.faces ?? []) sheet(f.kind === 'glass' ? 'glass' : f.kind === 'post' ? 'timber' : f.role === 'fascia' ? 'roof_metal' : surface(b.materials.wall), f.pts);

  // Roof planes with thickness, both faces and a fascia. Skylights sit just proud of the surface.
  const roofK = /hoop|polycarbonate/i.test(b.materials.roof) ? 'glass' : 'roof_metal', T = 0.2;
  for (const f of b.roof) {
    const p = f.pts.map(([x, y, z]) => [x, z + FLOOR, -y]), up = p.map((q) => [q[0], q[1] + (roofK === 'glass' ? 0.03 : T), q[2]]);
    const area = f.pts.reduce((a, q, i) => { const n = f.pts[(i + 1) % f.pts.length]; return a + q[0] * n[1] - n[0] * q[1]; }, 0);
    const top = area > 0 ? up : [...up].reverse(), under = area > 0 ? [...p].reverse() : p;
    for (let i = 1; i + 1 < p.length; i++) { m.tri(f.sod ? 'roof_sod' : roofK, top[0], top[i], top[i + 1]); if (!lo) m.tri(roofK === 'glass' ? 'glass' : 'timber_light', under[0], under[i], under[i + 1]); }
    if (!lo && roofK !== 'glass') for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; area > 0 ? m.quad('timber', p[i], p[j], up[j], up[i]) : m.quad('timber', p[j], p[i], up[i], up[j]); }
  }
  if (!lo) for (const s of b.skylights) {
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const x = s.at[0] + i * s.size[0] / 2, y = s.at[1] + j * s.size[1] / 2, z = roofAt(b, x, y); return z === null ? null : [x, z + FLOOR + T + 0.03, -y]; });
    if (!c.includes(null)) m.quad('glass', ...c);
  }

  // Doors. The drawings' main entrance comes first and is the one front door; an opening without a leaf stays open.
  const mains = b.entrances.filter((e) => e.main), firstExt = b.openings.find((o) => o.type === 'door' && o.between?.[1]?.startsWith('ext:'));
  const frontId = mains[0]?.door ?? b.entrances[0]?.door ?? firstExt?.id;
  const doors = b.openings.filter((o) => o.type === 'door').map((o) => {
    const ext = !!o.between?.[1]?.startsWith('ext:'), leaf = o.leaf === 'none' || o.leaf === 'strip curtain' || o.w > 2.6 ? 'none' : ['sliding', 'pocket'].includes(o.leaf) ? o.leaf : 'hinged';
    return {name: `${b.as ?? drawnId(b.id)}-${o.id}`.toLowerCase(), id: o.id, position: [r3(o.at[0]), FLOOR, r3(-o.at[1])], normal: [o.n[0], o.n[1] === 0 ? 0 : -o.n[1]], width: o.w, height: r2(o.z1 - o.z0), opens: 'inward', leaf, interaction: o.id === frontId ? 'enter' : ext ? 'outside' : 'pass', level: 0};
  }).sort((p, q) => (q.interaction === 'enter') - (p.interaction === 'enter'));
  const front = doors.find((d) => d.interaction === 'enter');
  if (!front) throw Error(b.id + ' has no exterior door');

  // Entrance landings and canopies, each on its own door.
  const raised = [{x0: r2(-W / 2 - 0.25), x1: r2(W / 2 + 0.25), z0: r2(-D / 2 - 0.25), z1: r2(D / 2 + 0.25), y: FLOOR}];
  for (const e of b.entrances) {
    const d = doors.find((q) => q.id === e.door); if (!d) continue;
    const [nx, nz] = d.normal, [px, , pz] = d.position, reach = 1.7, lw = Math.max(1.5, d.width + 0.4), L = {x: px + nx * reach / 2, z: pz + nz * reach / 2, w: nx ? reach : lw, d: nz ? reach : lw};
    if (!lo) m.box('limestone', L.x, 0, L.z, L.w, FLOOR - 0.01, L.d);
    raised.push({x0: r2(L.x - L.w / 2), x1: r2(L.x + L.w / 2), z0: r2(L.z - L.d / 2), z1: r2(L.z + L.d / 2), y: FLOOR});
    if (!e.canopy) continue;
    const {w: cw, d: cd, z} = e.canopy, along = [nz ? 1 : 0, nx ? 1 : 0];
    if (!lo) m.box('roof_metal', px + nx * (cd / 2 + 0.17), z + FLOOR, pz + nz * (cd / 2 + 0.17), nx ? cd : cw, 0.12, nz ? cd : cw);
    for (const s of [-1, 1]) { const x = px + nx * cd + along[0] * s * (cw / 2 - 0.09), q = pz + nz * cd + along[1] * s * (cw / 2 - 0.09); if (!lo) m.box('timber', x, 0, q, 0.14, z + FLOOR, 0.14); block(obstacles, 'post', x - 0.07, -q - 0.07, x + 0.07, -q + 0.07, 0, z + FLOOR); }
  }

  for (const f of b.furniture) {
    if (BASINS.has(f.kind)) {
      const [x0, y0, x1, y1] = f.bb, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = x1 - x0, d = y1 - y0, k = 0.3;
      if (!lo) { box('water', cx, cy, FLOOR, w - k * 2, 0.05, d - k * 2); for (const i of [-1, 1]) { box('limestone', cx, cy + i * (d - k) / 2, FLOOR, w, 0.07, k); box('limestone', cx + i * (w - k) / 2, cy, FLOOR, k, 0.07, d - k * 2); } }
      block(obstacles, 'water', x0 + k, y0 + k, x1 - k, y1 - k, FLOOR, FLOOR + 0.5); continue; // the kerb itself can be walked on
    }
    const piece = PIECES[f.kind]; if (!piece) throw Error('No shape for furniture kind ' + f.kind);
    const [x0, y0, x1, y1] = f.bb, [k, h, k2, h2 = 0] = piece, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = x1 - x0, d = y1 - y0;
    if (!lo) {
      if (['desk', 'table6'].includes(f.kind)) { box(k, cx, cy, FLOOR + h - 0.04, w, 0.04, d); for (const i of [-1, 1]) for (const j of [-1, 1]) box(k, cx + i * (w / 2 - 0.05), cy + j * (d / 2 - 0.05), FLOOR, 0.06, h - 0.04, 0.06); }
      else { box(k, cx, cy, FLOOR, w, h, d); if (k2) box(k2, cx, cy, FLOOR + h, w - 0.04, h2, d - 0.04); }
    }
    if (h + h2 > 0.2) block(obstacles, 'furniture', x0, y0, x1, y1, FLOOR, FLOOR + h + h2);
  }

  // Rooms: the drawn rectangles, each with a clear standing spot on the walk's 0.25 m grid, nearest its centre.
  const solids = [...colliders, ...obstacles].filter((s) => s.max[1] > FLOOR + 0.25 && s.min[1] < FLOOR + 1.9);
  const clear = (x, z) => solids.every((s) => Math.hypot(Math.max(s.min[0] - x, 0, x - s.max[0]), Math.max(s.min[2] - z, 0, z - s.max[2])) > 0.42);
  // Floor the body can reach from the front door, on a 0.125 m grid: a spot sealed off by furniture is never offered.
  const G = 8, free = (i, k) => solids.every((q) => Math.hypot(Math.max(q.min[0] - i / G, 0, i / G - q.max[0]), Math.max(q.min[2] - k / G, 0, k / G - q.max[2])) > 0.385);
  const reach = new Set(), [dx, , dz] = front.position, sx = Math.round((dx + front.normal[0] * 2.5) * G), sz = Math.round((dz + front.normal[1] * 2.5) * G), queue = [[sx, sz]], lim = [(W / 2 + 4) * G, (D / 2 + 4) * G];
  reach.add(sx + ',' + sz);
  for (let q = 0; q < queue.length; q++) for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = queue[q][0] + i, c = queue[q][1] + k, id = a + ',' + c; if (reach.has(id) || Math.abs(a) > lim[0] || Math.abs(c) > lim[1] || !free(a, c)) continue; reach.add(id); queue.push([a, c]); }
  const USES = [[/bed|sleep/i, 'bed'], [/kitchen|pantry|refreshment/i, 'kitchen'], [/living|lounge|hearth|great/i, 'living'], [/office|study|library|learning/i, 'study'], [/porch|veranda|terrace|deck/i, 'terrace'], [/exhibition|gallery/i, 'gallery'], [/welcome/i, 'visitor']];
  const rooms = b.floor.rooms.map((r) => {
    const {x0, x1, y0, y1} = r.box, cx = (x0 + x1) / 2, cz = -(y0 + y1) / 2; let spot = null, best = Infinity;
    for (let i = Math.ceil((x0 + 0.3) * 4); i <= (x1 - 0.3) * 4; i++) for (let k = Math.ceil((-y1 + 0.3) * 4); k <= (-y0 - 0.3) * 4; k++) { const d = Math.hypot(i / 4 - cx, k / 4 - cz); if (d < best && reach.has(i * 2 + ',' + k * 2) && clear(i / 4, k / 4)) { best = d; spot = [i / 4, FLOOR, k / 4]; } }
    // Too shallow to stand in the middle of (a closet): just inside its own door, as the L61 interaction files do.
    if (!spot && b.gap) for (const o of b.openings.filter((q) => q.type === 'door' && q.between?.includes(r.id))) for (const deep of [0.38, 0.32, 0.26]) { if (spot) break; const side = (o.at[0] - cx) * o.n[0] + (-o.at[1] - cz) * -o.n[1] > 0 ? -1 : 1, p = [r3(o.at[0] + o.n[0] * side * deep), FLOOR, r3(-o.at[1] - o.n[1] * side * deep)]; if (solids.every((q) => Math.hypot(Math.max(q.min[0] - p[0], 0, p[0] - q.max[0]), Math.max(q.min[2] - p[2], 0, p[2] - q.max[2])) > 0.385)) spot = p; }
    return {name: r.name, use: r.kind === 'open' ? 'terrace' : (USES.find(([re]) => re.test(r.name)) ?? [0, r.kind])[1], level: 0, rect: {x0: r2(x0), x1: r2(x1), z0: r2(-y1), z1: r2(-y0)}, spot, code: r.id, area: r.area};
  });
  const seen = {}; for (const r of rooms) seen[r.name] = (seen[r.name] ?? 0) + 1; // the walk and the save know rooms by name
  const nth = {}; for (const r of rooms) if (seen[r.name] > 1) { const base = r.name; nth[base] = (nth[base] ?? 0) + 1; r.name = `${base} ${nth[base]}`; }

  const [nx, nz] = front.normal, [fx, , fz] = front.position, entry = [r2(fx + nx * 4), FLOOR, r2(fz + nz * 4)], pad = 8;
  const site = {x0: -W / 2 - pad, x1: W / 2 + pad, z0: -D / 2 - pad, z1: D / 2 + pad};
  const inRoom = rooms.find((r) => r.spot && fx - nx > r.rect.x0 && fx - nx < r.rect.x1 && fz - nz > r.rect.z0 && fz - nz < r.rect.z1) ?? rooms.find((r) => r.spot);
  return {mesh: m, colliders, obstacles, doors: doors.map(({id, ...d}) => d), rooms, stairs: [], raised, site, levels: [{index: 0, y: 0, name: 'ground'}],
    markers: {entry, exit: [r2(fx + nx * 6.5), 0, r2(fz + nz * 6.5)], insideSpawn: inRoom?.spot ?? [fx - nx, FLOOR, fz - nz]}};
}

const srgb = (q) => Math.round(255 * Math.min(1, q <= 0.0031308 ? 12.92 * q : 1.055 * q ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0');
/** `as` lets another set of drawings use the same compiler with its own source line and budget. */
export function compileDrawn(b, lod, as = {family, budget: BUDGET, revision: DRAWING_SOURCE.revision}) {
  const {W, D, top} = b.envelope, height = r2(top + FLOOR + 0.2), built = buildDrawn(b, lod), used = Object.keys(built.mesh.parts);
  const c = {id: b.as ?? drawnId(b.id), name: b.name, family: as.family, budget: as.budget, envelope: {width: W, depth: D, height}, drawing: {id: b.id, revision: as.revision, sha256: b.source.production}};
  const r = writeGlb(c, lod, built, {width: W, depth: D, height, centre: [0, 0]});
  return {...r, id: c.id, summary: {idea: `${b.use ? b.use[0].toUpperCase() + b.use.slice(1) + '. ' : ''}Built from the ${as.revision} drawings: ${b.floor.rooms.length} room${b.floor.rooms.length === 1 ? '' : 's'}, ${Math.round(b.floor.rooms.reduce((a, q) => a + q.area, 0))} m².`,
    drawing: {...c.drawing, twinCandidates: b.twinCandidates}, materials: Object.keys(PALETTE).filter((k) => used.includes(k)).map((k) => ({key: k, name: MATERIAL_NAMES[k], hex: '#' + PALETTE[k][0].map(srgb).join('')})),
    roomNames: built.rooms.map((q) => q.name), floors: 1, doorways: built.doors.length, stair: null, footprint: {width: r2(W), depth: r2(D), height: +height.toFixed(1)}}};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = new URL('../../../assets/export/worlds/drawn/', import.meta.url), check = process.argv.includes('--check');
  mkdirSync(root, {recursive: true});
  const manifest = {generator: 'drawn-building-generator.mjs', status: SOURCE.status, source: DRAWING_SOURCE, notCovered: NOT_COVERED, assets: []};
  for (const b of DRAWN) for (const lod of [0, 1]) {
    const r = compileDrawn(b, lod), id = r.id + (lod ? '-lod1' : ''), file = id + '.glb', path = new URL(file, root);
    if (check) { if (!Buffer.from(r.bytes).equals(readFileSync(path))) throw Error('Non-reproducible drawn building: ' + file); } else writeFileSync(path, r.bytes);
    manifest.assets.push({id, concept: r.id, name: b.name, lod, file, triangles: r.triangles, drawCalls: r.drawCalls, bytes: r.bytes.length, colliders: r.colliders, doors: r.doors, rooms: r.rooms, stairs: 0, ...(lod ? {} : r.summary)});
    console.log(file, r.triangles, r.drawCalls, r.bytes.length);
  }
  if (!check) writeFileSync(new URL('manifest.json', root), JSON.stringify(manifest, null, 2) + '\n');
}
