// Roads, trails and footpaths of the land. Two kinds, never mixed:
// - `recorded`: the roads and tracks the map records (OpenStreetMap through Overture). They are shown on the ground as they are.
//   The land under them is not touched, and nothing says who may use them: legal access is unknown.
// - `concept`: our own footpaths. Each is the easiest walk over the real elevation data between two places the game already
//   has: no steeper than GRADE where the land allows it, round every map footprint and clearing, and away from the ceremonial
//   proposal. Bridges stand where a path crosses a drainage line that has a real dip, and walls where the slope beside it needs one.
import {insideBy, levelSpot} from './living-earth-pack.mjs';

/** A comfortable walking grade, 1 in 9. Steeper ground costs the route so much that it goes round if it can. */
export const GRADE = .11;
/** Metres kept from the ceremonial proposal. The recorded lake bank is the nearest place a path may reach. */
export const AWAY = 200;
const STEP = 3, TURN = 14, r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;

/** The smallest first, with the key beside it. */
class Heap {
  k = []; v = [];
  push(key, val) { const {k, v} = this; let i = k.length; k.push(key); v.push(val); while (i) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; } k[i] = key; v[i] = val; }
  pop() { const {k, v} = this, key = k[0], val = v[0], lk = k.pop(), lv = v.pop(), n = k.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= lk) break; k[i] = k[c]; v[i] = v[c]; i = c; } k[i] = lk; v[i] = lv; } return [key, val]; }
  get size() { return this.k.length; }
}
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
const MOVES = []; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if ((a || b) && gcd(a, b) === 1) MOVES.push([a, b]);

/** Easiest walk from `from` to the first point where `goal(x, z)` holds, as [x, z] points; null when there is none in the box. */
export function easiest({height, blocked, wet, from, goal, box, cell}) {
  const nx = Math.ceil((box.x1 - box.x0) / cell), nz = Math.ceil((box.z1 - box.z0) / cell), n = nx * nz, h = new Float32Array(n).fill(NaN), stop = new Uint8Array(n), best = new Float32Array(n).fill(Infinity), back = new Int32Array(n).fill(-1);
  const X = (i) => box.x0 + i * cell, Z = (k) => box.z0 + k * cell, seen = new Uint8Array(n);
  const look = (q, i, k) => { if (seen[q]) return; seen[q] = 1; h[q] = height(X(i), Z(k)); stop[q] = !Number.isFinite(h[q]) || blocked(X(i), Z(k)) ? 1 : wet(X(i), Z(k)) ? 2 : 0; };
  const s = Math.round((from.z - box.z0) / cell) * nx + Math.round((from.x - box.x0) / cell), heap = new Heap(); look(s, s % nx, Math.floor(s / nx)); best[s] = 0; heap.push(0, s);
  while (heap.size) {
    const [f, q] = heap.pop(), i = q % nx, k = (q - i) / nx; if (f > best[q] + 1e-3) continue;
    if (goal(X(i), Z(k))) { const out = []; for (let c = q; c >= 0; c = back[c]) out.push([X(c % nx), Z(Math.floor(c / nx))]); return out.reverse(); }
    // Turning costs a few metres, so a climb takes a few long legs with real bends instead of a zigzag that would be smoothed away.
    const o = back[q], di = o < 0 ? 0 : i - o % nx, dk = o < 0 ? 0 : k - Math.floor(o / nx), dl = Math.hypot(di, dk) || 1;
    for (const [a, b] of MOVES) {
      const bend = o < 0 ? 0 : 1 - (a * di + b * dk) / (Math.hypot(a, b) * dl), u = i + a, w = k + b; if (u < 1 || w < 1 || u >= nx - 1 || w >= nz - 1) continue; const p = w * nx + u; look(p, u, w); if (stop[p] === 1) continue;
      const l = Math.hypot(a, b) * cell, g = Math.abs(h[p] - h[q]) / l; look(p - 1, u - 1, w); look(p + 1, u + 1, w); look(p - nx, u, w - 1); look(p + nx, u, w + 1);
      const lean = Math.hypot(h[p + 1] - h[p - 1], h[p + nx] - h[p - nx]) / (2 * cell) || 0;
      const c = best[q] + l * (1 + 1.5 * (g / GRADE) ** 2 + 180 * Math.max(0, g - GRADE) + 2 * lean + (stop[p] === 2 ? 5 : 0)) + TURN * bend; if (c < best[p]) { best[p] = c; back[p] = q; heap.push(c, p); }
    }
  }
  return null;
}
/** Evenly spaced points along a line. */
export function spaced(line, step) {
  const at = [0]; for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const l = at.at(-1), n = Math.max(1, Math.round(l / step)), out = []; let j = 0;
  for (let i = 0; i <= n; i++) { const s = l * i / n; while (j < line.length - 2 && at[j + 1] < s) j++; const t = (s - at[j]) / ((at[j + 1] - at[j]) || 1); out.push([line[j][0] + (line[j + 1][0] - line[j][0]) * t, line[j][1] + (line[j + 1][1] - line[j][1]) * t]); }
  return out;
}
/** Rounds the corners of a grid route without moving its ends, and never into what it went round. */
function eased(line, blocked) {
  let p = spaced(line, STEP);
  for (let turn = 0; turn < 5; turn++) p = p.map((q, i) => { if (!i || i === p.length - 1) return q; const a = Math.max(0, i - 2), b = Math.min(p.length - 1, i + 2), m = [(p[a][0] + p[i - 1][0] + 2 * q[0] + p[i + 1][0] + p[b][0]) / 6, (p[a][1] + p[i - 1][1] + 2 * q[1] + p[i + 1][1] + p[b][1]) / 6]; return blocked(m[0], m[1]) && !blocked(q[0], q[1]) ? q : m; });
  return spaced(p, STEP);
}
const cross = (ax, az, bx, bz, cx, cz, dx, dz) => { const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (Math.abs(d) < 1e-9) return null; const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null; };

/** Flags of a path point: a retaining wall on its left or right (looking along the path), or a bridge deck instead of ground. */
export const LEFT = 1, RIGHT = 2, DECK = 4;
/**
 * The heights a path is laid at: the recorded ground along it, evened out over a few metres; lifted to carry a deck over a dip;
 * and tied to `ends` where it meets another path. Returns points of [x, z, y, flags] and the bridges.
 */
export function lay({line, half, height, channels, quiet, ends = []}) {
  const n = line.length, raw = line.map(([x, z]) => height(x, z)), bridges = [];
  let y = raw.slice(); for (let turn = 0; turn < 10; turn++) y = y.map((v, i) => i && i < n - 1 ? (y[i - 1] + 2 * v + y[i + 1]) / 4 : v);
  const hits = [];
  for (let i = 0; i + 1 < n; i++) for (const c of channels) for (let j = 0; j + 3 < c.length; j += 2) if (cross(...line[i], ...line[i + 1], c[j], c[j + 1], c[j + 2], c[j + 3]) !== null) hits.push(i);
  for (const at of [...new Set(hits)].sort((a, b) => a - b)) {
    if (bridges.some((b) => at <= b.to + 3) || at < 4 || at > n - 6) continue;
    // The dip decides the span: from one shoulder of the drainage line to the other, 9 to 18 metres.
    let best = null; for (let w = 2; w <= 3; w++) for (let m = at - 1; m <= at + 1; m++) { const a = m - w + 1, b = m + w; if (a < 1 || b > n - 2) continue; const chord = (i) => raw[a] + (raw[b] - raw[a]) * (i - a) / (b - a); let dip = 0; for (let i = a; i <= b; i++) dip = Math.max(dip, chord(i) - raw[i]); if (!best || dip > best.dip + .12) best = {from: a, to: b, dip}; }
    if (!best || best.dip < .22 || quiet(...line[at])) continue; bridges.push(best);
  }
  const flags = new Array(n).fill(0);
  for (const b of bridges) {
    // The deck clears the lowest ground under it by at least a metre, and its ends ramp back to the path at 1 in 10.
    let low = Infinity; for (let i = b.from; i <= b.to; i++) low = Math.min(low, raw[i]);
    const a = Math.max(y[b.from], low + 1.15), c = Math.max(y[b.to], low + 1.15);
    for (let i = 0; i < n; i++) { const up = i <= b.from ? a - (b.from - i) * STEP * .1 : i >= b.to ? c - (i - b.to) * STEP * .1 : a + (c - a) * (i - b.from) / (b.to - b.from); if (i > b.from && i < b.to) { y[i] = up; flags[i] |= DECK; } else if (Math.abs(i - (i < b.from ? b.from : b.to)) < 12) y[i] = Math.max(y[i], up); }
  }
  for (const {i, y: to} of ends) { const by = to - y[i]; for (let k = 0; k < n; k++) { const w = Math.max(0, 1 - Math.abs(k - i) / 6); if (w && !(flags[k] & DECK)) y[k] += by * w * w * (3 - 2 * w); } }
  // A wall wherever the land a stride beyond the edge is more than half a metre above or below the path.
  for (let i = 1; i < n - 1; i++) {
    if (flags[i] & DECK || quiet(...line[i])) continue; const dx = line[i + 1][0] - line[i - 1][0], dz = line[i + 1][1] - line[i - 1][1], l = Math.hypot(dx, dz) || 1, o = half + 1.6;
    // Left of travel (x east, z south): (dz, -dx).
    if (Math.abs(height(line[i][0] + dz / l * o, line[i][1] - dx / l * o) - y[i]) > .5) flags[i] |= LEFT; if (Math.abs(height(line[i][0] - dz / l * o, line[i][1] + dx / l * o) - y[i]) > .5) flags[i] |= RIGHT;
  }
  for (const bit of [LEFT, RIGHT]) {   // short gaps are closed, stubs under 9 m are dropped
    for (let i = 1; i < n - 1; i++) if (!(flags[i] & (bit | DECK)) && flags[i - 1] & bit && (flags[i + 1] & bit || flags[i + 2] & bit)) flags[i] |= bit;
    for (let i = 0; i < n;) { if (!(flags[i] & bit)) { i++; continue; } let k = i; while (k < n && flags[k] & bit) k++; if (k - i < 4) for (let q = i; q < k; q++) flags[q] &= ~bit; i = k; }
  }
  return {points: line.map(([x, z], i) => [r1(x), r1(z), r2(y[i]), flags[i]]), bridges: bridges.map((b) => ({from: b.from, to: b.to}))};
}

/** The recorded roads and tracks inside the mapped land, in local metres. */
export function recordedWays({geojson, X, Z, frame, inside}) {
  const out = [];
  for (const f of geojson.features) {
    // The map does not say what a road is made of. Everything but a highway or local road is shown as worn earth, never as a paved road.
    const earth = !['highway', 'local road'].includes(f.properties.kind), g = f.geometry, lines = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
    for (const l of lines) {
      let run = []; const end = () => { if (run.length > 1) out.push({kind: earth ? 'track' : 'road', half: f.properties.kind === 'service road' ? 1.8 : earth ? 1.5 : f.properties.kind === 'highway' ? 4.5 : 2.6, line: run}); run = []; };
      for (const [x, z] of spaced(l.map(([a, b]) => [X((a - frame.origin_lng) * frame.metres_per_deg_lng), Z((b - frame.origin_lat) * frame.metres_per_deg_lat)]), 8)) if (inside(x, z)) run.push([r1(x), r1(z)]); else end();
      end();
    }
  }
  // Straight stretches need no points of their own.
  return out.map(({line, ...w}) => { const keep = [line[0]]; for (let i = 1; i < line.length - 1; i++) { const a = keep.at(-1), b = line[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (Math.abs((b[0] - a[0]) * (a[1] - line[i][1]) - (a[0] - line[i][0]) * (b[1] - a[1])) / l > .35 || Math.hypot(line[i][0] - a[0], line[i][1] - a[1]) > 90) keep.push(line[i]); } keep.push(line.at(-1)); return {...w, line: keep.flat()}; });
}

/**
 * The whole network, built a few walks at a time. `boxes`: turned rectangles to go round. `rounds`: circles to go round. `ring`:
 * the lake. `walk(stops)` lays more paths and never moves one that is already there; `block(kind, thing)` puts something new in
 * the way of the walks that follow. A stop is {id, name, x, z, half, to?, reach?, cell?, steepest?}: with `to` it is a path between two
 * points, without it a walk to the nearest path. One steeper than its `steepest` is not laid at all, and is listed in `missed`.
 */
export function network({height, boxes = [], rounds = [], ring, channels, away}) {
  const within = (b, x, z, by) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z; return Math.abs(c * dx - s * dz) < b.w / 2 + by && Math.abs(s * dx + c * dz) < b.d / 2 + by; };
  const near = new Map(), CELL = 60, put = (kind, o, r) => { for (let i = Math.floor((o.x - r) / CELL); i <= Math.floor((o.x + r) / CELL); i++) for (let k = Math.floor((o.z - r) / CELL); k <= Math.floor((o.z + r) / CELL); k++) { const key = i + ',' + k, at = near.get(key) ?? {boxes: [], rounds: []}; at[kind].push(o); near.set(key, at); } };
  const block = (kind, o) => put(kind, o, kind === 'boxes' ? Math.hypot(o.w, o.d) / 2 + 20 : o.r + 5);
  for (const b of boxes) block('boxes', b); for (const r of rounds) block('rounds', r);
  const none = {boxes: [], rounds: []}, at = (x, z) => near.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) ?? none, wetBy = lineCells(channels);
  const shore = (x, z) => insideBy(ring, x, z) > -4;
  const blockedFor = (own) => (x, z) => Math.hypot(x - away.x, z - away.z) < AWAY || shore(x, z) || at(x, z).boxes.some((b) => within(b, x, z, 2.6)) || at(x, z).rounds.some((r) => r.id !== own && Math.hypot(r.x - x, r.z - z) < r.r + 2);
  const quiet = (x, z) => at(x, z).boxes.some((b) => within(b, x, z, 12)) || at(x, z).rounds.some((r) => Math.hypot(r.x - x, r.z - z) < r.r + 4);
  const paths = [], bridges = [], cells = new Map(), key = (x, z) => Math.floor(x / 6) + ',' + Math.floor(z / 6), missed = [];
  const onNet = (x, z) => { let best = null; const i = Math.floor(x / 6), k = Math.floor(z / 6); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of cells.get((i + a) + ',' + (k + b)) ?? []) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < 4.5 && !(p[3] & DECK) && (!best || d < best.d)) best = {d, p}; } return best; };
  /** The point of the network nearest to a place, on one path or on any; never on a bridge. */
  const nearest = (o, only = null) => { let best = null; for (const p of paths) if (!only || p.id === only) for (const q of p.points) { if (q[3] & DECK) continue; const d = Math.hypot(q[0] - o.x, q[1] - o.z); if (!best || d < best.d) best = {x: q[0], z: q[1], d, path: p.id}; } return best; };
  const walk = (stops) => {
    for (const s of stops) {
      const blocked = blockedFor(s.id), to = s.to, goal = to ? (x, z) => Math.hypot(x - to.x, z - to.z) < 5 : (x, z) => Boolean(onNet(x, z));
      if (!to && !paths.length) throw Error('The first path needs two ends'); if (!to && onNet(s.x, s.z)) continue;
      const far = s.reach ?? 260, box = to ? {x0: Math.min(s.x, to.x) - far, x1: Math.max(s.x, to.x) + far, z0: Math.min(s.z, to.z) - far, z1: Math.max(s.z, to.z) + far} : {x0: s.x - far, x1: s.x + far, z0: s.z - far, z1: s.z + far};
      const found = easiest({height, blocked, wet: (x, z) => wetBy(x, z), from: s, goal, box, cell: s.cell ?? 4}); if (!found || found.length < 2) { missed.push(s.id); continue; }
      found[0] = [s.x, s.z]; const ends = [], meet = to ? null : onNet(...found.at(-1)), start = to && onNet(s.x, s.z), stop = to && onNet(to.x, to.z); if (meet) found.push([meet.p[0], meet.p[1]]); else if (to) found.push([to.x, to.z]);
      // Where a link leaves or joins a path that is already there, both lie at the same height.
      const line = eased(found, blocked); if (start) ends.push({i: 0, y: start.p[2]}); if (meet ?? stop) ends.push({i: line.length - 1, y: (meet ?? stop).p[2]});
      const done = lay({line, half: s.half, height, channels, quiet, ends}), k = paths.length;
      if (s.steepest && done.points.some((p, i) => { const o = done.points[i - 1], l = o && Math.hypot(p[0] - o[0], p[1] - o[1]); return l > 1.5 && Math.abs(p[2] - o[2]) / l > s.steepest; })) { missed.push(s.id); continue; }
      paths.push({id: s.id, name: s.name, half: s.half, points: done.points}); bridges.push(...done.bridges.map((b) => ({path: k, ...b})));
      for (const p of done.points) { const q = key(p[0], p[1]), l = cells.get(q); if (l) l.push(p); else cells.set(q, [p]); }
    }
    return missed;
  };
  return {paths, bridges, missed, onNet, quiet, nearest, walk, block, blocked: blockedFor(null)};
}
/** Whether a point is within 5 m of a drainage line, looked up by cell. */
function lineCells(channels) {
  const set = new Set(); for (const c of channels) for (let i = 0; i + 3 < c.length; i += 2) { const l = Math.hypot(c[i + 2] - c[i], c[i + 3] - c[i + 1]), n = Math.ceil(l / 2) || 1; for (let k = 0; k <= n; k++) { const x = c[i] + (c[i + 2] - c[i]) * k / n, z = c[i + 1] + (c[i + 3] - c[i + 1]) * k / n; for (const [a, b] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) set.add(Math.floor((x + a) / 4) + ',' + Math.floor((z + b) / 4)); } }
  return (x, z) => set.has(Math.floor(x / 4) + ',' + Math.floor(z / 4));
}
/** A flat place for the teaching garden beside the lake trail, clear of everything that already stands. */
export const botanicalSpot = (o) => levelSpot({...o, min: 40, max: 260, clear: 5, radius: BOTANICAL});
export const BOTANICAL = 21;
