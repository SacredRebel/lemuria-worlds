// Everyday life in the settlement of Living Earth (L79-02): what stands by the doors, along the walls and at the resting places, so
// that every building reads as used. Each family of buildings has its own things, set in the building's own frame (its front is
// +z), never in the way of a door, a path, a spot of the story or another thing. The same land always gives the same village.
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
const hash = (a, b, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
/** Room each thing needs round its middle, and its order in world.json. The same names as src/worlds/living-earth/craft/pieces.ts. */
export const ROOM = {bench: 1.1, slab: 1.2, cafe: 1.25, table: 1.95, planter: 1.25, pots: .7, loggia: 2.95, fountain: 1.15, tools: 1.25, cart: 1.75, firewood: 1.05, board: 1, washing: 2.15, railing: 1.55, basket: .3};
/** What each family has: [thing, wall, how many]. Walls: front, side, back. */
const LIFE = {
  shop: [['cafe', 'front', 2], ['pots', 'front', 1], ['planter', 'front', 1], ['bench', 'front', 1], ['basket', 'front', 1], ['cart', 'side', 1]],
  farm: [['tools', 'front', 1], ['basket', 'front', 2], ['cart', 'side', 1], ['bench', 'front', 1], ['firewood', 'side', 1]],
  home: [['pots', 'front', 2], ['bench', 'front', 1], ['firewood', 'side', 1], ['tools', 'side', 1], ['washing', 'back', 1], ['table', 'back', 1]],
  hall: [['planter', 'front', 2], ['bench', 'front', 2], ['board', 'front', 1], ['fountain', 'side', 1], ['table', 'side', 1]],
  guest: [['planter', 'front', 2], ['slab', 'front', 1], ['pots', 'front', 1]],
};
export const familyOf = (b) => b.folder === 'village' ? b.model.includes('visitor') ? 'hall' : b.model.includes('farm') ? 'farm' : 'shop' : /barn|greenhouse|-gh\d|-ag-|shed|arena|market/.test(b.model) ? 'farm' : b.folder === 'residences' || /home|cabin|pod|-sg-/.test(b.model) ? 'home' : /-ce-|hall|kitchen|lodge/.test(b.model) ? 'hall' : 'guest';
/** Low in front, high behind: what grows at the foot of a wall. */
const LOW = ['buckwheat', 'monkeyflower', 'sage', 'wildrye', 'needlegrass', 'mugwort'], HIGH = ['toyon', 'ceanothus', 'black-sage', 'coyote'];

/**
 * `buildings` carry `doors` in their own frame. `free(x, z, r)`: whether the land keeps a circle clear of paths, places, the story and
 * drainage. `height`: the recorded land; within 4 m of a building the ground is levelled and needs no question.
 */
export function daily({buildings, paths, height, free, spots, away}) {
  const pieces = [], beds = [], cells = new Map(), key = (x, z) => Math.floor(x / 8) + ',' + Math.floor(z / 8);
  const taken = (x, z, r) => { const i = Math.floor(x / 8), k = Math.floor(z / 8); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of cells.get((i + a) + ',' + (k + b)) ?? []) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + r) return true; return false; };
  const hold = (x, z, r) => { const k = key(x, z), l = cells.get(k); if (l) l.push([x, z, r]); else cells.set(k, [[x, z, r]]); }; for (const s of spots) hold(s.x, s.z, s.r);
  const level = (x, z, r, most) => { const h = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => height(x + a, z + b)); return Math.max(...h) - Math.min(...h) < most; };
  const put = (kind, x, z, yaw, r = ROOM[kind]) => { pieces.push([kind, r1(x), r1(z), r2(Math.atan2(Math.sin(yaw), Math.cos(yaw)))]); hold(x, z, r); };
  buildings.forEach((b, n) => {
    if (Math.hypot(b.x - away.x, b.z - away.z) < 260) return; const c = Math.cos(b.yaw), s = Math.sin(b.yaw), hx = b.w / 2, hz = b.d / 2, to = (x, z) => [b.x + c * x + s * z, b.z - s * x + c * z];
    // A straight way out of every door stays open, 1.3 m to each side of it.
    const way = (x, z, r) => (b.doors ?? []).some((d) => { const [u, v] = d.normal, a = (x - d.position[0]) * u + (z - d.position[2]) * v, o = Math.abs((x - d.position[0]) * v - (z - d.position[2]) * u); return a > -.5 && o < (d.width ?? 1.2) / 2 + 1 + r; });
    const wall = (side, t, out) => side === 'front' ? [t * hx, hz + out, 0] : side === 'back' ? [t * hx, -hz - out, Math.PI] : side === 'left' ? [-hx - out, t * hz, -Math.PI / 2] : [hx + out, t * hz, Math.PI / 2];
    const ok = (x, z, r) => { if (way(x, z, r)) return null; const [u, v] = to(x, z); return !taken(u, v, r + .25) && free(u, v, r, b.id) ? [u, v] : null; };
    for (const [i, [kind, where, many]] of LIFE[familyOf(b)].entries()) {
      let left = many; const r = ROOM[kind];
      for (let k = 0; k < 60 && left; k++) { const side = where === 'side' ? (hash(n, i, 701) + k & 1 ? 'left' : 'right') : where, t = (hash(n, i * 31 + k, 702) * 2 - 1) * .92, [x, z, yaw] = wall(side, t, r + .35 + 1.4 * hash(n, k, 703)); if (Math.max(Math.abs(x) - hx, Math.abs(z) - hz) + r > (where === 'side' ? 4.4 : 5.4)) continue; const p = ok(x, z, r); if (p) { put(kind, ...p, b.yaw + yaw + (kind === 'cafe' || kind === 'basket' ? 6 * hash(n, k, 704) : .08 * (hash(n, k, 705) - .5))); left--; } }
    }
    // Planting at the foot of the walls: drifts with gaps, shrubs against the wall and low plants before them.
    for (const side of ['front', 'left', 'right', 'back']) { const long = side === 'front' || side === 'back' ? hx : hz, m = Math.floor(long * 2 / .9);
      for (let i = 0; i < m; i++) { const drift = hash(n * 7 + side.length, Math.floor(i / 4), 710); if (drift < (side === 'front' ? .5 : .35)) continue; for (const [row, out, size, kinds] of [[0, .75, 1, HIGH], [1, 1.5, .62, LOW]]) { if (row === 0 && side === 'front' || hash(n * 13 + i, row, 711 + side.length) < .3) continue;
        const [x, z] = wall(side, (i + .5) / m * 2 - 1 + .5 / m * (hash(i, n, 712) - .5), out + .35 * hash(i, n, 713)), p = ok(x, z, .35); if (p) { beds.push([kinds[Math.floor((drift * 97 + (row ? i >> 1 : 0)) % kinds.length)], r1(p[0]), r1(p[1]), r2(size * (.7 + .5 * hash(i, n, 714)))]); hold(...p, .3); } } } }
  });
  // Resting places on the long walks: a seat that looks at the open land every 110 m, and a roof with water about every 400 m where the ground is level enough.
  const REST = new Set(['arrival-avenue', 'garden-walk', 'lake-trail', 'valley-trail', 'estate-lane', 'portal-walk', 'campus-walk', 'lake-terrace', 'resonance-walk', 'hill-green', 'sanctuary-walk']);
  for (const p of paths) {
    if (!REST.has(p.id)) continue; let run = 70, n = 0, dry = 300;
    for (let i = 1; i + 1 < p.points.length; i++) {
      const [x, z, y, f] = p.points[i], [ax, az] = p.points[i - 1], [bx, bz] = p.points[i + 1]; const on = Math.hypot(x - ax, z - az); run += on; dry += on; if (run < 40 || f || run < 110 && dry < 380) continue; const l = Math.hypot(bx - ax, bz - az) || 1;
      for (const kind of [...(dry >= 380 ? ['loggia'] : []), ...(run >= 110 ? [n % 2 ? 'slab' : 'bench'] : [])]) { let done = false; const r = ROOM[kind];
        // The seat stands on the higher side with its back to the hill.
        const up = [1, -1].map((s) => ({s, h: height(x + (bz - az) / l * 6 * s, z - (bx - ax) / l * 6 * s)})).sort((a, b) => b.h - a.h);
        for (const {s} of up) { const o = p.half + 1 + r, u = x + (bz - az) / l * o * s, v = z - (bx - ax) / l * o * s; if (Math.abs(height(u, v) - y) > .7 || !level(u, v, r * .75, kind === 'loggia' ? .6 : .45) || taken(u, v, r + .4) || !free(u, v, r)) continue; const yaw = Math.atan2(x - u, z - v); put(kind, u, v, yaw); done = true;
          if (kind === 'loggia') { const e = {x: u + Math.cos(yaw) * 4.6, z: v - Math.sin(yaw) * 4.6}; if (level(e.x, e.z, .8, .4) && !taken(e.x, e.z, 1.3) && free(e.x, e.z, 1.15)) put('fountain', e.x, e.z, yaw); } break; }
        if (done) { run = 0; n++; if (kind === 'loggia') dry = 0; break; } }
    }
  }
  return {pieces, beds};
}
/** Rails where a walk has a wall below it and the land falls away: x, z, turn, height of the walk. */
export function rails({paths, height, only}) {
  const out = [];
  for (const p of paths) { if (!only.has(p.id)) continue; let run = 9;
    for (let i = 1; i + 1 < p.points.length; i++) { const [x, z, y, f] = p.points[i], [ax, az] = p.points[i - 1], [bx, bz] = p.points[i + 1]; run += Math.hypot(x - ax, z - az); if (f & 4 || run < 3.1) continue; const l = Math.hypot(bx - ax, bz - az) || 1; let put = false;
      for (const [bit, s] of [[1, 1], [2, -1]]) { if (!(f & bit)) continue; const nx = (bz - az) / l * s, nz = -(bx - ax) / l * s; if (y - height(x + nx * (p.half + 2.4), z + nz * (p.half + 2.4)) < 1) continue; const u = x + nx * (p.half + .3), v = z + nz * (p.half + .3); if (paths.some((q) => q !== p && q.points.some(([a, b]) => Math.hypot(a - u, b - v) < q.half + 2))) continue; out.push([r1(u), r1(v), r2(Math.atan2(nx, nz)), r2(y)]); put = true; } if (put) run = 0; } }
  return out;
}
