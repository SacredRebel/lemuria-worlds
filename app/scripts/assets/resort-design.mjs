// Lemuria World Resort and International Healing Center: the L66 design. This file IS the editable master: every new
// building is drawn here as rooms, doors, windows, roofs and furniture, in the same frame as the project's own drawings
// (metres, x right, y to the back, front = -Y, z above finished floor). resort-generator.mjs turns it into models.
//
// WHAT IS ORIGINAL AND WHAT IS NEW
//   origin 'original'  recovered from the project's drawings (L59) or recorded concepts (L63). Geometry unchanged.
//   origin 'new'       L66 concept design, made to complete the programme. For founder review.
// CONCEPT ONLY: not surveyed, engineered, approved, placed or entitled. Rest and pleasure; no medical claim is made.

const X0 = 0, Y0 = 1, X1 = 2, Y1 = 3, near = (a, b) => Math.abs(a - b) < 1e-6;
/** Rooms are rectangles. Walls follow from them: a side shared by two rooms is a partition, any other side of an
 * enclosed room is an outside wall, and open rooms (terraces, courts, walks) have none. */
export function plan({id, name, use, rooms, doors, windows, roof, furniture, H = 3.2, wall = 'limestone', inner = 'lime plaster', main, t = 0.35, ...rest}) {
  const R = rooms.map(([rid, rname, kind, x0, y0, x1, y1, floor]) => ({id: rid, name: rname, kind, r: [x0, y0, x1, y1], floor})), segs = new Map();
  const xs = [...new Set(R.flatMap((q) => [q.r[X0], q.r[X1]]))].sort((a, b) => a - b), ys = [...new Set(R.flatMap((q) => [q.r[Y0], q.r[Y1]]))].sort((a, b) => a - b);
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i].r, b = R[j].r; if (a[0] < b[2] - 1e-6 && b[0] < a[2] - 1e-6 && a[1] < b[3] - 1e-6 && b[1] < a[3] - 1e-6) throw Error(`${id}: ${R[i].name} overlaps ${R[j].name}`); }
  const add = (key, q) => segs.set(key, [...(segs.get(key) ?? []), q]);
  for (const q of R) {
    const [x0, y0, x1, y1] = q.r;
    for (let i = 0; i + 1 < xs.length; i++) if (xs[i] >= x0 - 1e-6 && xs[i + 1] <= x1 + 1e-6) { add(`h|${y0}|${xs[i]}|${xs[i + 1]}`, q); add(`h|${y1}|${xs[i]}|${xs[i + 1]}`, q); }
    for (let i = 0; i + 1 < ys.length; i++) if (ys[i] >= y0 - 1e-6 && ys[i + 1] <= y1 + 1e-6) { add(`v|${x0}|${ys[i]}|${ys[i + 1]}`, q); add(`v|${x1}|${ys[i]}|${ys[i + 1]}`, q); }
  }
  const lines = [];
  for (const [key, qs] of segs) { const [o, c, a, b] = key.split('|'), solid = qs.filter((q) => q.kind !== 'open'); if (!solid.length) continue; lines.push({o, c: +c, a: +a, b: +b, ext: solid.length === 1, who: qs.map((q) => q.id).sort().join('+')}); }
  lines.sort((p, q) => (p.o < q.o ? -1 : p.o > q.o ? 1 : p.c - q.c || p.a - q.a));
  const walls = []; let run = null;
  for (const l of [...lines, null]) { if (run && l && l.o === run.o && near(l.c, run.c) && near(l.a, run.b) && l.ext === run.ext && l.who === run.who) { run.b = l.b; continue; } if (run) walls.push(run); run = l && {...l}; }
  const out = walls.map((w) => ({a: w.o === 'h' ? [w.a, w.c] : [w.c, w.a], b: w.o === 'h' ? [w.b, w.c] : [w.c, w.b], z0: 0, z1: H, t: w.ext ? t : 0.14, type: w.ext ? 'exterior' : 'interior', material: w.ext ? wall : inner, who: w.who}));
  const on = (at, w) => { const v = out.find((q) => near(q.a[0], q.b[0]) ? near(q.a[0], at[0]) && at[1] - w / 2 > q.a[1] - 1e-6 && at[1] + w / 2 < q.b[1] + 1e-6 : near(q.a[1], at[1]) && at[0] - w / 2 > q.a[0] - 1e-6 && at[0] + w / 2 < q.b[0] + 1e-6); if (!v) throw Error(`${id}: nothing to cut at ${at} (${w} m)`); return v; };
  const by = Object.fromEntries(R.map((q) => [q.id, q])), openings = [];
  doors.forEach(([a, b, x, y, w = 1.0, leaf = 'hinged', h = 2.2], i) => {
    const v = on([x, y], w), vert = near(v.a[0], v.b[0]), ra = by[a]; if (!ra || !v.who.split('+').includes(a) || (by[b] && !v.who.split('+').includes(b))) throw Error(`${id}: door ${a}-${b} is not on their shared wall`);
    const mid = vert ? (ra.r[0] + ra.r[2]) / 2 - x : (ra.r[1] + ra.r[3]) / 2 - y, n = vert ? [mid > 0 ? -1 : 1, 0] : [0, mid > 0 ? -1 : 1], open = !by[b] || by[b].kind === 'open';
    openings.push({id: 'D' + String(i + 1).padStart(2, '0'), type: 'door', at: [x, y], n, w, z0: 0, z1: h, leaf, between: [a, open ? 'ext:' + b : b]});
  });
  (windows ?? []).forEach(([x, y, w, z0 = 0.9, z1 = 2.4], i) => { const v = on([x, y], w); openings.push({id: 'W' + String(i + 1).padStart(2, '0'), type: 'window', at: [x, y], n: near(v.a[0], v.b[0]) ? [1, 0] : [0, 1], w, z0, z1}); });
  const W = 2 * Math.max(-xs[0], xs.at(-1)), Dp = 2 * Math.max(-ys[0], ys.at(-1)), top = Math.max(...roof.flatMap((f) => f.pts.map((p) => p[2])));
  return {id: 'l66/' + id, as: 'resort-' + id, name, use, envelope: {W, D: Dp, eave: H, top}, twinCandidates: [], gap: 1.2,
    floor: {ceiling: H, rooms: R.map((q) => ({id: q.id, name: q.name, kind: q.kind, floor: q.floor, area: +((q.r[2] - q.r[0]) * (q.r[3] - q.r[1])).toFixed(1), poly: [[q.r[0], q.r[1]], [q.r[2], q.r[1]], [q.r[2], q.r[3]], [q.r[0], q.r[3]]]}))},
    walls: out, openings, skylights: [], roof, materials: {wall, roof: 'standing seam'}, entrances: [{door: 'D01', main: true, canopy: null}], furniture: furniture.map((f) => piece(...f)), source: {production: 'resort-design.mjs'}, origin: 'new', ...rest};
}
/** [kind, x, y, w, d, faces, extra]: w is across the piece, d is front to back, and it faces N, S, E or W. */
export const FACE = {S: 0, N: Math.PI, E: -Math.PI / 2, W: Math.PI / 2};
export const piece = (kind, x, y, w, d, face = 'S', extra = {}) => { const turn = face === 'E' || face === 'W', bw = turn ? d : w, bd = turn ? w : d; return {kind, at: [x, y], w, d, face, bb: [x - bw / 2, y - bd / 2, x + bw / 2, y + bd / 2], ...extra}; };

// ---- Roofs: planes seen from above, counter-clockwise -------------------------------------------------------------
export const flat = (x0, y0, x1, y1, z, sod = true) => [{kind: 'roof', sod, pts: [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]}];
export function gable(x0, y0, x1, y1, axis, eave, ridge, o = 1.1, g = 0.9, back = o) {
  if (axis === 'x') { const m = (y0 + y1) / 2, s = (ridge - eave) / (m - y0), z = eave - s * o; return [{kind: 'roof', pts: [[x0 - g, y0 - o, z], [x1 + g, y0 - o, z], [x1 + g, m, ridge], [x0 - g, m, ridge]]}, {kind: 'roof', pts: [[x0 - g, m, ridge], [x1 + g, m, ridge], [x1 + g, y1 + back, eave - s * back], [x0 - g, y1 + back, eave - s * back]]}]; }
  const m = (x0 + x1) / 2, s = (ridge - eave) / (m - x0), z = eave - s * o; return [{kind: 'roof', pts: [[x0 - o, y0 - g, z], [m, y0 - g, ridge], [m, y1 + g, ridge], [x0 - o, y1 + g, z]]}, {kind: 'roof', pts: [[m, y0 - g, ridge], [x1 + o, y0 - g, z], [x1 + o, y1 + g, z], [m, y1 + g, ridge]]}];
}
export function hip(x0, y0, x1, y1, eave, ridge, o = 1.2) {
  const h = Math.min(x1 - x0, y1 - y0) / 2, s = (ridge - eave) / h, z = eave - s * o, a = [x0 - o, y0 - o, z], b = [x1 + o, y0 - o, z], c = [x1 + o, y1 + o, z], d = [x0 - o, y1 + o, z], wide = x1 - x0 >= y1 - y0;
  const p = wide ? [x0 + h, (y0 + y1) / 2, ridge] : [(x0 + x1) / 2, y0 + h, ridge], q = wide ? [x1 - h, (y0 + y1) / 2, ridge] : [(x0 + x1) / 2, y1 - h, ridge];
  return (wide ? [[a, b, q, p], [c, d, p, q], [b, c, q], [d, a, p]] : [[a, b, p], [b, c, q, p], [c, d, q], [d, a, p, q]]).map((pts) => ({kind: 'roof', pts}));
}
const row = (n, a, b) => Array.from({length: n}, (_, i) => (n === 1 ? (a + b) / 2 : a + (b - a) * i / (n - 1)));
const cols = (list, h, w = 0.24, extra = {}) => list.map(([x, y]) => ['column', x, y, w, w, 'S', {h, ...extra}]);
const lights = (list, z, w = 0.7) => list.map(([x, y]) => ['pendant', x, y, w, w, 'S', {z}]);

// ---- 1. Arrival House ---------------------------------------------------------------------------------------------
const arrival = plan({id: 'arrival-house', name: 'Arrival House', use: 'where every stay begins: a covered drop-off, a reception hall that looks straight through to water, a fireside lounge and a library', H: 4.0,
  rooms: [['DROP', 'Covered drop-off', 'open', -9, -14, 9, -5, 'gravel'], ['TW', 'West terrace', 'open', -20, -14, -9, -5, 'travertine'], ['TE', 'East terrace', 'open', 9, -14, 20, -5, 'travertine'],
    ['REC', 'Reception hall', 'room', -9, -5, 9, 4], ['LNG', 'Fireside lounge', 'room', -20, -5, -9, 4], ['LIB', 'Library and concierge', 'room', 9, -5, 20, 4],
    ['CRT', 'Water court', 'open', -9, 4, 9, 14, 'travertine'], ['LUG', 'Luggage and bell desk', 'service', -20, 4, -9, 8.5], ['WC', 'Restrooms', 'wet', -20, 8.5, -9, 14], ['APO', 'Garden shop', 'room', 9, 4, 20, 9], ['MGR', 'Guest relations office', 'room', 9, 9, 20, 14]],
  doors: [['REC', 'DROP', 0, -5, 3.0, 'none', 3.0], ['REC', 'CRT', 0, 4, 3.6, 'none', 3.0], ['REC', 'LNG', -9, -1, 2.4, 'none', 2.6], ['REC', 'LIB', 9, -1, 2.4, 'none', 2.6], ['LNG', 'LUG', -17, 4, 1.1], ['LNG', 'TW', -14.5, -5, 2.4, 'sliding'], ['LIB', 'TE', 14.5, -5, 2.4, 'sliding'], ['WC', 'CRT', -9, 11, 1.1], ['LIB', 'APO', 17, 4, 1.2], ['APO', 'CRT', 9, 6.5, 1.6, 'sliding'], ['MGR', 'CRT', 9, 11.5, 1.1]],
  windows: [[-5.5, -5, 4.6, 0, 3.2], [5.5, -5, 4.6, 0, 3.2], [-5.5, 4, 5, 0, 3.2], [5.5, 4, 5, 0, 3.2], [-18, -5, 2.4, 0.4, 3], [-11, -5, 2.4, 0.4, 3], [-20, -0.5, 5, 0.4, 3], [18, -5, 2.4, 0.4, 3], [11, -5, 2.4, 0.4, 3], [20, -0.5, 5, 0.4, 3], [20, 6.5, 2.4], [20, 11.5, 3], [14.5, 14, 3], [-20, 11, 1.8, 1.6, 2.6]],
  roof: [...gable(-9, -14, 9, 4, 'y', 4.0, 7.4, 1.4, 1.2), ...hip(-20, -5, -9, 14, 4.0, 5.9), ...hip(9, -5, 20, 14, 4.0, 5.9)],
  furniture: [...cols([[-8.6, -13.6], [-8.6, -9.3], [8.6, -13.6], [8.6, -9.3], [-3.2, -13.6], [3.2, -13.6]], 4.0, 0.42), ['reception', -5.4, 1.4, 4.2, 1.0, 'S'], ['bench', 5.6, 3.2, 3.4, 0.5, 'S'], ['rug', 5.2, -1.2, 4.4, 3.2], ['sofa', 5.2, 0.6, 2.6, 0.95, 'S'], ['armchair', 3.4, -2.6, 0.8, 0.8, 'N'], ['armchair', 6.6, -2.6, 0.8, 0.8, 'N'], ['lowtable', 5.2, -1.1, 1.3, 0.7],
    ['pot', -2.9, -4.2, 0.7, 0.7], ['pot', 2.9, -4.2, 0.7, 0.7], ['pot', -8.2, 3.2, 0.7, 0.7], ...lights([[-5.4, 0.6], [0, -0.5], [5.2, -1]], 3.6, 1.1),
    ['hearth', -14.5, 3.3, 3.0, 1.0, 'S'], ['rug', -14.5, 0, 5, 3.6], ['sofa', -17.2, 0, 2.6, 0.95, 'E'], ['sofa', -11.8, 0.4, 2.2, 0.95, 'W'], ['armchair', -15.4, -2.4, 0.8, 0.8, 'N'], ['armchair', -13.6, -2.4, 0.8, 0.8, 'N'], ['lowtable', -14.5, 0, 1.5, 0.9], ...lights([[-14.5, -0.6]], 3.4, 1.0), ['pot', -19.2, -4.2, 0.6, 0.6],
    ['shelving', 11.4, 3.7, 3.8, 0.36, 'S'], ['shelving', 14.6, 3.7, 2.2, 0.36, 'S'], ['desk', 17.8, -0.6, 1.8, 0.8, 'W'], ['armchair', 18.9, -0.6, 0.75, 0.75, 'W'], ['rug', 13.2, -0.4, 3.8, 3.2], ['armchair', 12, -1.6, 0.8, 0.8, 'E'], ['armchair', 14.6, 0.6, 0.8, 0.8, 'W'], ['lowtable', 13.3, -0.5, 0.9, 0.9], ...lights([[13.3, -0.5]], 3.4, 1.0),
    ['shelving', -19.6, 6.2, 3.2, 0.5, 'E'], ['bench', -13, 8, 2.4, 0.45], ['wc', -19.4, 9.6, 0.5, 0.75, 'E'], ['wc', -19.4, 11.2, 0.5, 0.75, 'E'], ['wc', -19.4, 12.8, 0.5, 0.75, 'E'], ['lavatory', -14, 13.7, 0.9, 0.5, 'S'], ['lavatory', -12.4, 13.7, 0.9, 0.5, 'S'], ['screen', -17.8, 11.2, 0.08, 4.4],
    ['shelving', 19.7, 4.9, 1.2, 0.36, 'W'], ['shelving', 13, 8.7, 4, 0.36, 'S'], ['island', 14.5, 6.4, 2.2, 0.8], ['desk', 14.5, 11.8, 1.8, 0.8, 'W'], ['armchair', 15.7, 11.8, 0.75, 0.75, 'W'], ['armchair', 12.6, 11.4, 0.75, 0.75, 'E'], ['shelving', 14.5, 9.3, 3, 0.36, 'N'],
    ['pool', 0, 10.4, 6, 6.2], ['bench', -6, 10, 0.5, 3], ['bench', 6, 9.4, 0.5, 2.6], ['pot', -8.2, 13.2, 0.8, 0.8], ['pot', 8.2, 13.2, 0.8, 0.8], ...[[-3.4, 7], [3.4, 7], [-3.4, 13.7], [3.4, 13.7], [-3.4, -5.7], [3.4, -5.7]].map(([x, y]) => ['lantern', x, y, 0.25, 0.25]),
    ['planter', -14.5, -13.4, 9, 0.8], ['planter', 14.5, -13.4, 9, 0.8], ['armchair', -16.5, -9, 0.8, 0.8, 'S'], ['armchair', -14.5, -9, 0.8, 0.8, 'S'], ['armchair', 14.5, -9, 0.8, 0.8, 'S'], ['armchair', 16.5, -9, 0.8, 0.8, 'S']]});

// ---- 2. International Healing Center ------------------------------------------------------------------------------
const wingRooms = (x0, x1, ids, names, kind) => ids.map((q, i) => [q, names[i], kind, x0, -11 + i * 7, x1, -4 + i * 7]);
const healing = plan({id: 'international-healing-center', name: 'International Healing Center', use: 'a cloister around a herb garden for conversation, quiet rest, learning and gathering; wellbeing only, no medical use or claim', H: 3.6, wall: 'rammed earth',
  rooms: [['TEA', 'Tea room', 'room', -22, -19, -6, -11], ['WEL', 'Welcome hall', 'room', -6, -19, 6, -11], ['LIB', 'Library of world practices', 'room', 6, -19, 22, -11],
    ...wingRooms(-22, -13, ['CO1', 'CO2', 'CO3'], ['Conversation room 1', 'Conversation room 2', 'Conversation room 3'], 'room'), ...wingRooms(13, 22, ['QR1', 'QR2', 'QR3'], ['Quiet room 1', 'Quiet room 2', 'Quiet room 3'], 'room'),
    ['CLS', 'Cloister, south walk', 'open', -13, -11, 13, -7.5, 'travertine'], ['CLN', 'Cloister, north walk', 'open', -13, 6.5, 13, 10, 'travertine'], ['CLW', 'Cloister, west walk', 'open', -13, -7.5, -9.5, 6.5, 'travertine'], ['CLE', 'Cloister, east walk', 'open', 9.5, -7.5, 13, 6.5, 'travertine'], ['GDN', 'Herb garden court', 'open', -9.5, -7.5, 9.5, 6.5, 'gravel'],
    ['RST', 'Restrooms', 'wet', -22, 10, -13, 19], ['GAT', 'Gathering hall', 'room', -13, 10, 13, 19], ['STF', 'Practitioners\' room', 'room', 13, 10, 22, 19]],
  doors: [['WEL', 'out', 0, -19, 2.4, 'none', 2.8], ['WEL', 'CLS', 0, -11, 2.8, 'none', 2.8], ['WEL', 'TEA', -6, -15, 1.8, 'none', 2.4], ['WEL', 'LIB', 6, -15, 1.8, 'none', 2.4], ['CO1', 'CLS', -13, -9.2, 1.1], ['CO2', 'CLW', -13, -0.5, 1.1], ['CO3', 'CLN', -13, 8.2, 1.1], ['QR1', 'CLS', 13, -9.2, 1.1], ['QR2', 'CLE', 13, -0.5, 1.1], ['QR3', 'CLN', 13, 8.2, 1.1], ['GAT', 'CLN', 0, 10, 2.8, 'none', 2.6], ['GAT', 'CLN', -8, 10, 1.4, 'sliding'], ['GAT', 'CLN', 8, 10, 1.4, 'sliding'], ['RST', 'GAT', -13, 14.5, 1.1], ['STF', 'GAT', 13, 14.5, 1.1]],
  windows: [[-18.5, -19, 3.6, 0.4, 2.9], [-13, -19, 3.6, 0.4, 2.9], [-3.8, -19, 2.4, 0, 2.9], [3.8, -19, 2.4, 0, 2.9], [10, -19, 2.4, 0.9, 2.9], [18, -19, 2.4, 0.9, 2.9], [-22, -15, 4, 0.4, 2.9], [22, -15, 4, 0.9, 2.9], ...[-7.5, -0.5, 6.5].flatMap((y) => [[-22, y, 3.2, 0.4, 2.8], [22, y, 3.2, 0.4, 2.8]]), [-9, 19, 5, 0, 2.9], [0, 19, 7, 0, 2.9], [9, 19, 5, 0, 2.9], [17.5, 19, 3], [-17.5, 19, 1.8, 1.7, 2.6]],
  roof: [...gable(-22, -19, 22, -11, 'x', 3.6, 6.0, 1.2, 1.0), ...gable(-22, 10, 22, 19, 'x', 3.6, 6.9, 1.2, 1.0), ...flat(-22.9, -9.8, -13.2, 8.8, 3.6), ...flat(13.2, -9.8, 22.9, 8.8, 3.6), ...flat(-13.2, -9.8, 13.2, -7.2, 3.3), ...flat(-13.2, 6.2, 13.2, 8.8, 3.3), ...flat(-13.2, -7.2, -9.2, 6.2, 3.3), ...flat(9.2, -7.2, 13.2, 6.2, 3.3)],
  furniture: [...cols([...row(6, -9.5, 9.5).flatMap((x) => [[x, -7.5], [x, 6.5]]), ...row(4, -4, 3).flatMap((y) => [[-9.5, y], [9.5, y]])], 3.3, 0.22),
    ['reception', -3.4, -12.4, 3.2, 1.0, 'S'], ['bench', 4.6, -12.2, 2.0, 0.5], ['pot', -5.2, -18.2, 0.7, 0.7], ['pot', 5.2, -18.2, 0.7, 0.7], ['rug', 0, -15.4, 4, 3], ...lights([[0, -15]], 3.6, 1.2),
    ...[-19, -15.4, -11.4].map((x) => ['roundtable', x, -16.6, 1.1, 1.1]), ['counter', -17.6, -11.5, 4.4, 0.66, 'S'], ['island', -17.6, -13.2, 3.2, 0.8], ['sofa', -9.6, -12, 2.4, 0.9, 'S'], ['lowtable', -9.6, -13.3, 1.1, 0.6], ...lights([[-19, -16.6], [-15.4, -16.6], [-11.4, -16.6]], 2.7, 0.6),
    ...[8.6, 13, 17.4].map((x) => ['shelving', x, -11.35, 3.8, 0.36, 'S']), ['shelving', 14, -18.65, 4.6, 0.36, 'N'], ['table6', 12.4, -15.4, 3.0, 1.1], ['armchair', 18.4, -14, 0.85, 0.85, 'W'], ['armchair', 18.4, -16.4, 0.85, 0.85, 'W'], ['lowtable', 17, -15.2, 0.7, 0.7], ...lights([[12.4, -15.4], [18, -15.2]], 3.0, 0.8),
    ...[-7.5, -0.5, 6.5].flatMap((y, i) => [['rug', -17.4, y, 3.8, 3], ['armchair', -18.9, y - 0.8, 0.85, 0.85, 'E'], ['armchair', -18.9, y + 0.8, 0.85, 0.85, 'E', {cloth: 'white_linen'}], ['sofa', -15.7, y, 1.9, 0.9, 'W'], ['lowtable', -17.3, y, 0.8, 0.8], ['shelving', -18, y + (i === 2 ? -3.2 : 3.2), 3, 0.34, i === 2 ? 'N' : 'S'], ['pendant', -17.3, y, 0.8, 0.8, 'S', {z: 2.8}],
      ['treatment-table', 17.6, y, 0.8, 2.0, 'W'], ['counter', 18.6, y + (i === 2 ? -3.1 : 3.1), 2.8, 0.6, i === 2 ? 'N' : 'S'], ['armchair', 20.9, y - 2.2, 0.8, 0.8, 'W'], ['rug', 17.6, y, 2.6, 3.6], ['pot', 21.3, y + 2.1, 0.5, 0.5], ['sconce', 13.12, y + 2.4, 0.1, 0.1, 'E', {z: 1.6}]]),
    ...row(6, -10, 10).flatMap((x) => [['cushion', x, 13.4, 0.7, 0.7], ['cushion', x * 0.9, 15.2, 0.7, 0.7]]), ['rug', 0, 17.2, 4, 2], ['cushion', 0, 17.3, 0.8, 0.8], ['pot', -11.6, 18, 0.8, 0.8], ['pot', 11.6, 18, 0.8, 0.8], ...lights([[-7, 14.4], [0, 14.4], [7, 14.4]], 3.8, 1.1),
    ['wc', -21.4, 11.5, 0.5, 0.75, 'E'], ['wc', -21.4, 13.3, 0.5, 0.75, 'E'], ['wc', -21.4, 15.1, 0.5, 0.75, 'E'], ['screen', -19.8, 13.3, 0.08, 5], ['lavatory', -17.4, 10.5, 0.9, 0.5, 'N'], ['lavatory', -15.8, 10.5, 0.9, 0.5, 'N'], ['shower', -20.8, 18.2, 1.4, 1.1, 'E'],
    ['table6', 17.6, 14.8, 2.4, 1.0], ['counter', 17.6, 18.4, 3.6, 0.62, 'S'], ['wardrobe', 14.6, 10.4, 2, 0.6, 'N'], ...lights([[17.6, 14.8]], 2.8, 0.7),
    ['pool', 0, -0.5, 3, 3], ...[-1, 1].flatMap((i) => [-1, 1].map((j) => ['herbs', i * 5.4, -0.5 + j * 4.1, 6.2, 4.0])), ...[-1, 1].map((i) => ['stonebench', i * 4, -0.5, 0.5, 2]), ...[[-9, -6.9], [9, -6.9], [-9, 5.9], [9, 5.9]].map(([x, y]) => ['lantern', x, y, 0.25, 0.25]), ...[-11.4, 11.4].map((x) => ['bench', x + Math.sign(x) * 1.2, 3.6, 0.45, 2.4])]});

// ---- 3. Garden suites: one house of eight keys around a planted court ---------------------------------------------
const suiteRooms = [], suiteDoors = [], suiteWins = [], suiteFurn = [];
for (let k = 0; k < 8; k++) {
  const back = k > 3, i = k % 4, x = -17 + i * 8.5, n = k + 1, s = back ? 1 : -1, y = (a) => s * a, r = (a, b) => (back ? [a, b] : [-b, -a]);
  const [e0, e1] = r(3, 6), [b0, b1] = r(6, 11), [m0, m1] = r(3, 11), F = back ? 'N' : 'S', B = back ? 'S' : 'N';
  suiteRooms.push([`S${n}`, `Suite ${n}, bedroom`, 'room', x + 3.2, m0, x + 8.5, m1], [`E${n}`, `Suite ${n}, entry`, 'circulation', x, e0, x + 3.2, e1], [`B${n}`, `Suite ${n}, bathroom`, 'wet', x, b0, x + 3.2, b1]);
  suiteDoors.push([`E${n}`, 'COURT', x + 1.6, y(3), 1.05], [`E${n}`, `S${n}`, x + 3.2, y(4.6), 1.05], [`E${n}`, `B${n}`, x + 1.1, y(6), 0.95], [`S${n}`, 'out', x + 6.4, y(11), 1.8, 'sliding']);
  suiteWins.push([x + 4.5, y(11), 1.5, 0, 2.5], [x + 1.6, y(11), 1.6, 1.2, 2.4], [x + 6, y(3), 1.8, 1.4, 2.4]);
  suiteFurn.push(['bed', x + 7.35, y(6.6), 1.8, 2.1, 'W'], ['nightstand', x + 8.1, y(5.3), 0.46, 0.44, 'W'], ['nightstand', x + 8.1, y(7.9), 0.46, 0.44, 'W'], ['rug', x + 5.9, y(6.6), 2.2, 3], ['armchair', x + 4.2, y(9.4), 0.8, 0.8, 'E'], ['lowtable', x + 4.2, y(8.4), 0.55, 0.55], ['desk', x + 6.4, y(3.5), 1.5, 0.6, F], ['wardrobe', x + 0.42, y(4.7), 1.6, 0.6, 'E'], ['tub', x + 0.75, y(9.6), 0.85, 1.7, B], ['shower', x + 0.75, y(7.2), 1.2, 1.0, 'E'], ['lavatory', x + 2.85, y(8.6), 1.1, 0.5, 'W'], ['wc', x + 2.75, y(10.3), 0.5, 0.72, 'W'], ['pendant', x + 4.4, y(6.6), 0.6, 0.6, 'S', {z: 2.5}], ['lantern', x + 0.5, y(2.5), 0.25, 0.25]);
}
const suites = plan({id: 'garden-suites', name: 'Garden Suites', use: 'eight guest suites, each with its own bath and garden door, facing a shared planted court', keys: 8, H: 3.1, rooms: [...suiteRooms, ['COURT', 'Shared garden court', 'open', -17, -3, 17, 3, 'gravel']], doors: suiteDoors, windows: suiteWins,
  roof: [...gable(-17, -11, 17, -3, 'x', 3.1, 5.3, 1.2, 0.8), ...gable(-17, 3, 17, 11, 'x', 3.1, 5.3, 1.2, 0.8)],
  furniture: [...suiteFurn, ...[-12.75, -4.25, 4.25, 12.75].map((x) => ['herbs', x + 1.6, 0, 3.4, 1.7]), ['pool', 0, 0, 2.2, 2.2], ['pot', -16.2, 0, 0.7, 0.7], ['pot', 16.2, 0, 0.7, 0.7]]});

// ---- 4. Retreat villa: one key ------------------------------------------------------------------------------------
const villa = plan({id: 'retreat-villa', name: 'Retreat Villa', use: 'a private villa for two: living pavilion, bedroom, bathing room with a garden shower, and a terrace with a plunge pool', keys: 1, H: 3.2,
  rooms: [['FRT', 'Entry garden terrace', 'open', -9, -8.5, 9, -3.5, 'travertine'], ['ENT', 'Entry hall', 'circulation', -0.5, -3.5, 2.5, 4.5], ['LIV', 'Living pavilion', 'room', -9, -3.5, -0.5, 4.5], ['BED', 'Bedroom', 'room', 2.5, -3.5, 9, 2.5], ['BTH', 'Bathing room', 'wet', 2.5, 2.5, 9, 6], ['OSH', 'Garden shower', 'open', 2.5, 6, 9, 8.5, 'gravel'], ['TER', 'Plunge terrace', 'open', -9, 4.5, 2.5, 8.5, 'travertine']],
  doors: [['ENT', 'FRT', 1, -3.5, 1.3], ['ENT', 'LIV', -0.5, 0.5, 2.2, 'none', 2.6], ['ENT', 'BED', 2.5, -1.2, 1.05], ['BED', 'BTH', 5.2, 2.5, 1.2, 'sliding'], ['LIV', 'TER', -4.75, 4.5, 3.4, 'none', 2.7], ['BTH', 'OSH', 7.2, 6, 1.2, 'sliding'], ['BED', 'FRT', 5.2, -3.5, 2.0, 'sliding']],
  windows: [[-4.75, -3.5, 5, 0.4, 2.8], [-9, 0.5, 6, 0, 2.8], [-7.6, 4.5, 1.8, 0, 2.7], [-1.7, 4.5, 1.8, 0, 2.7], [7.4, -3.5, 1.6, 0, 2.5], [9, -0.5, 3.4, 0.4, 2.6], [4, 6, 1.8, 0.4, 2.4], [1, 4.5, 1.6, 0, 2.6]],
  roof: [...gable(-9, -3.5, -0.5, 4.5, 'y', 3.2, 5.5, 1.3, 1.6), ...flat(-0.35, -4.4, 2.35, 5.1, 3.2), ...gable(2.5, -3.5, 9, 6, 'y', 3.2, 5.0, 1.0, 1.2)],
  furniture: [['rug', -5, 0.2, 4.4, 3.4], ['sofa', -7.6, 0.2, 2.6, 0.95, 'E'], ['armchair', -3.4, 1.4, 0.8, 0.8, 'W'], ['armchair', -3.4, -0.6, 0.8, 0.8, 'W'], ['lowtable', -5.3, 0.3, 1.2, 0.75], ['hearth', -2.6, -2.95, 1.7, 0.8, 'N', {chimney: false}], ['pendant', -5, 0.3, 0.9, 0.9, 'S', {z: 3.0}], ['pot', -8.3, 3.7, 0.6, 0.6],
    ['counter', 1.95, 2.6, 2.6, 0.6, 'W'], ['bench', 0.0, -2.3, 0.4, 1.2], ['bed', 7.85, -0.6, 1.9, 2.15, 'W'], ['nightstand', 8.65, -2.0, 0.46, 0.44, 'W'], ['nightstand', 8.65, 0.8, 0.46, 0.44, 'W'], ['rug', 6.2, -0.6, 2.2, 3.2], ['wardrobe', 3.5, 2.1, 1.7, 0.6, 'S'], ['armchair', 3.3, -2.8, 0.75, 0.75, 'E'], ['pendant', 5, -0.6, 0.7, 0.7, 'S', {z: 2.8}],
    ['tub', 3.7, 4.5, 0.95, 1.8, 'S'], ['lavatory', 8.65, 4.4, 1.2, 0.5, 'W'], ['wc', 8.5, 3.2, 0.5, 0.72, 'W'], ['shower', 5.6, 5.4, 1.2, 1.0, 'S'], ['shower', 8.2, 7.6, 1.2, 1.2, 'W'], ['screen', 5.75, 8.4, 6.4, 0.08], ['screen', 2.6, 7.3, 0.08, 2.3], ['pot', 3.6, 7.6, 0.7, 0.7],
    ['pool', -5.6, 6.7, 5.4, 2.6], ['rest-lounger', -1.6, 6.6, 0.72, 1.9, 'S'], ['rest-lounger', -0.4, 6.6, 0.72, 1.9, 'S'], ['lantern', -2.4, 5.2, 0.25, 0.25], ['lantern', 1.9, 8.1, 0.25, 0.25],
    ['planter', -5.6, -7.9, 6, 0.8], ['planter', 5.6, -7.9, 6, 0.8], ['armchair', -6.6, -5.4, 0.8, 0.8, 'S'], ['armchair', -4.8, -5.4, 0.8, 0.8, 'S'], ['lantern', -0.1, -4.2, 0.25, 0.25], ['lantern', 2.1, -4.2, 0.25, 0.25]]});

// ---- 5. Water Court: hydrotherapy pools and treatment suites ------------------------------------------------------
const waterCourt = plan({id: 'water-court', name: 'Water Court Bathing House', use: 'warm, cool and foot-bathing pools around an open water court, with four treatment suites; rest and pleasure, no health claim', H: 3.6,
  rooms: [['RLX', 'Relaxation lounge', 'room', -19, -15, -5, -8], ['WEL', 'Spa welcome', 'room', -5, -15, 5, -8], ['CHG', 'Changing rooms', 'wet', 5, -15, 19, -8], ['HYD', 'Hydrotherapy hall', 'wet', -19, -8, -7, 4], ['CRT', 'Water court', 'open', -7, -8, 7, 4, 'travertine'], ['STM', 'Steam room', 'wet', 13, -8, 19, -2], ['SAU', 'Cedar sauna', 'wet', 13, -2, 19, 4], ['FTB', 'Foot baths and showers', 'wet', 7, -8, 13, 4],
    ['GAL', 'Treatment gallery', 'circulation', -19, 4, 19, 7], ['T1', 'Suite for two', 'room', -19, 7, -8, 15], ['T2', 'Treatment suite 1', 'room', -8, 7, -2, 15], ['T3', 'Treatment suite 2', 'room', -2, 7, 4, 15], ['T4', 'Treatment suite 3', 'room', 4, 7, 10, 15], ['QUI', 'Quiet rest room', 'room', 10, 7, 19, 15]],
  doors: [['WEL', 'out', 0, -15, 2.2, 'none', 2.8], ['WEL', 'CRT', 0, -8, 2.6, 'none', 2.7], ['WEL', 'RLX', -5, -11.5, 1.6, 'none', 2.4], ['WEL', 'CHG', 5, -11.5, 1.2], ['RLX', 'HYD', -13, -8, 1.3], ['HYD', 'CRT', -7, -2, 2.4, 'none', 2.6], ['CHG', 'FTB', 10, -8, 1.3], ['FTB', 'CRT', 7, -2, 2.0, 'none', 2.6], ['FTB', 'STM', 13, -5, 1.0], ['FTB', 'SAU', 13, 1, 1.0], ['GAL', 'CRT', 0, 4, 2.8, 'none', 2.6], ['T1', 'GAL', -13.5, 7, 1.2], ['T2', 'GAL', -5, 7, 1.1], ['T3', 'GAL', 1, 7, 1.1], ['T4', 'GAL', 7, 7, 1.1], ['QUI', 'GAL', 14.5, 7, 1.4]],
  windows: [[-15, -15, 4, 0.3, 2.9], [-9, -15, 4, 0.3, 2.9], [-3.4, -15, 2.2, 0, 2.8], [3.4, -15, 2.2, 0, 2.8], [-19, -11.5, 4, 0.3, 2.9], [-19, -2, 7, 0, 2.9], [-4.6, 4, 3.4, 0, 2.7], [4.6, 4, 3.4, 0, 2.7], [-3.2, -8, 2.6, 0, 2.7], [3.2, -8, 2.6, 0, 2.7], [-13.5, 15, 7, 0, 2.8], [-5, 15, 3.6, 0, 2.7], [1, 15, 3.6, 0, 2.7], [7, 15, 3.6, 0, 2.7], [14.5, 15, 6, 0, 2.8], [19, 1, 2.4, 1.2, 2.2]],
  roof: [...gable(-19, -15, 19, -8, 'x', 3.6, 5.7, 1.2, 1.0, 0.1), ...gable(-19, -8, -7, 4, 'y', 3.6, 6.4, 0.9, 0), ...flat(7, -8, 19.8, 4, 3.6), ...flat(-19.8, 4, 19.8, 7.2, 3.6), ...gable(-19, 7, 19, 15, 'x', 3.6, 5.8, 1.2, 1.0)],
  furniture: [['reception', -3.2, -9.4, 2.6, 1.0, 'S'], ['bench', 3.4, -9, 2.2, 0.5], ['pot', -4.3, -14.3, 0.7, 0.7], ['pot', 4.3, -14.3, 0.7, 0.7], ...lights([[0, -12]], 3.4, 1.2),
    ['hearth', -17.9, -9.0, 1.8, 0.9, 'S'], ...[-16.6, -14.6, -10.4, -8.4].map((x) => ['rest-lounger', x, -12.4, 0.75, 1.95, 'S']), ['lowtable', -12.5, -12.4, 0.9, 0.9], ['counter', -8.6, -8.4, 3, 0.6, 'S'], ...lights([[-12.5, -11.8]], 3.0, 1),
    ...[7.4, 9.8, 12.2, 14.6].map((x) => ['wardrobe', x, -14.65, 1.8, 0.5, 'N']), ['bench', 11, -12.6, 5, 0.5], ...[15, 16.6, 18.1].map((x) => ['lavatory', x, -8.4, 1.0, 0.5, 'S']), ['wc', 18.5, -13.6, 0.5, 0.72, 'W'], ['shower', 18.3, -11.6, 1.2, 1.1, 'W'],
    ['pool', -13.4, -3.4, 6.6, 5.6], ['plunge', -10, 2.2, 2.8, 2.4], ...[-0.9, 0.9].map((u) => ['rest-lounger', -16.6 + u * 0.95, 1.9, 0.72, 1.9, 'S']), ...[-6.4, -3.4, -0.4].map((y) => ['sconce', -7.1, y - 0.4, 0.1, 0.1, 'W', {z: 1.7}]), ...lights([[-13.4, -3.4]], 3.8, 1.1),
    ['pool', 0, -1.6, 7, 5.4], ...[[-5.8, -7], [5.8, -7], [-5.8, 3.1], [5.8, 3.1]].map(([x, y]) => ['pot', x, y, 0.8, 0.8]), ...[[-4, 1.9], [4, 1.9], [-4, -5], [4, -5]].map(([x, y]) => ['lantern', x, y, 0.25, 0.25]), ['stonebench', 5.4, -5.4, 0.5, 1.4], ['stonebench', -5.4, -5.4, 0.5, 1.4],
    ['stonebench', 12.6, -1.9, 0.5, 2.0], ['pool', 10.6, 2.6, 3.4, 1.6], ['shower', 8, -6.9, 1.4, 1.3, 'N'], ['shower', 12.2, -6.9, 1.2, 1.3, 'N'], ['steam', 18.3, -5, 5, 1.2, 'W'], ['steam', 16.2, 3.4, 5, 1.1, 'S'], ['stove', 18.3, -1.3, 0.8, 0.8, 'W'],
    ['pot', -18.3, 5.5, 0.6, 0.6], ['pot', 18.3, 5.5, 0.6, 0.6], ...[-9.6, -2, 4, 11].map((x) => ['sconce', x, 6.92, 0.1, 0.1, 'S', {z: 1.6}]),
    ['treatment-table', -15.4, 11.6, 0.8, 2.0], ['treatment-table', -13.2, 11.6, 0.8, 2.0], ['tub', -9.6, 12.4, 1.1, 2.0, 'S'], ['counter', -17.2, 7.45, 2.6, 0.6, 'N'], ['armchair', -10, 9, 0.8, 0.8, 'W'], ['rug', -14.3, 11.6, 4.4, 3.4], ...lights([[-14.3, 9.4]], 3.2, 0.9),
    ...[-5, 1, 7].flatMap((x) => [['treatment-table', x, 11.6, 0.8, 2.0], ['counter', x - 1.9, 7.45, 1.8, 0.6, 'N'], ['armchair', x + 2.3, 9.3, 0.8, 0.8, 'W'], ['rug', x, 11.6, 2.4, 3.4], ['pot', x + 2.4, 14.3, 0.5, 0.5], ['pendant', x, 9.6, 0.6, 0.6, 'S', {z: 3.0}]]),
    ...[12, 13.5, 15.5, 17].map((x) => ['rest-lounger', x, 12.4, 0.75, 1.95, 'N']), ['hearth', 18.3, 8.6, 1.6, 0.9, 'W', {chimney: false}], ['pot', 10.8, 14.2, 0.6, 0.6], ...lights([[14.5, 10.4]], 3.2, 1)]});

// ---- 6. Orchard Table -----------------------------------------------------------------------------------------------
const restaurant = plan({id: 'orchard-table', name: 'Orchard Table', use: 'the farm-to-table restaurant: an open hearth kitchen, a long dining hall, a private room and a terrace in the kitchen garden', H: 3.6,
  rooms: [['WEL', 'Welcome and tea bar', 'room', -16, -12, -6, -4], ['DIN', 'Dining hall', 'room', -6, -12, 16, 0], ['PRV', 'Private dining room', 'room', -16, -4, -6, 3], ['KIT', 'Open hearth kitchen', 'service', -6, 0, 8, 7], ['PAN', 'Pantry and cold store', 'service', 8, 0, 16, 7], ['WC', 'Restrooms', 'wet', -16, 3, -6, 7], ['TER', 'Kitchen garden terrace', 'open', -16, 7, 16, 12, 'travertine']],
  doors: [['WEL', 'out', -11, -12, 1.8, 'pair', 2.5], ['WEL', 'DIN', -6, -8, 2.4, 'none', 2.6], ['DIN', 'KIT', 1, 0, 5.4, 'none', 2.6], ['WEL', 'PRV', -11, -4, 1.4], ['PRV', 'WC', -14.6, 3, 1.0], ['KIT', 'PAN', 8, 3.5, 1.2], ['KIT', 'TER', -3, 7, 1.4], ['PAN', 'TER', 13, 7, 1.4], ['DIN', 'out', 5, -12, 3.2, 'sliding', 2.7]],
  windows: [[-14.2, -12, 2, 0.4, 2.8], [-7.8, -12, 2, 0.4, 2.8], [-1.5, -12, 6, 0, 2.9], [11.5, -12, 6.4, 0, 2.9], [16, -6, 8, 0, 2.9], [-16, -8, 4, 0.4, 2.8], [-16, -0.5, 4, 0.4, 2.8], [3.5, 7, 4, 1.0, 2.6], [-16, 5, 1.4, 1.7, 2.6]],
  roof: [...gable(-16, -12, 16, 0, 'x', 3.6, 6.8, 1.6, 1.4), ...flat(-16.8, 0.3, 16.8, 7.8, 3.6)],
  furniture: [['reception', -14.6, -7.6, 3.4, 0.9, 'E'], ['shelving', -15.6, -10.4, 2, 0.36, 'E'], ['sofa', -7.2, -5.0, 1.8, 0.85, 'S'], ['pot', -6.8, -11.2, 0.6, 0.6], ...lights([[-11, -8]], 3.2, 1),
    ...[-3.4, 1.6, 10.6, 14.0].map((x) => ['table6', x, -9.6, 2.0, 0.95]), ...[-3.6, 12.6].map((x) => ['roundtable', x, -5.4, 1.2, 1.2]), ['table6', 4.6, -4.8, 6.2, 1.05], ...lights([[-3.4, -9.6], [1.6, -9.6], [10.6, -9.6], [14, -9.6], [2.8, -4.8], [6.4, -4.8]], 2.7, 0.55), ['pot', 15.2, -11.2, 0.7, 0.7], ['pot', 15.2, -0.8, 0.7, 0.7], ['sofa', 11, -0.65, 3.2, 0.85, 'S'],
    ['table6', -11, 0, 4.2, 1.1], ['shelving', -11, 2.7, 3.4, 0.36, 'S'], ...lights([[-12, 0], [-10, 0]], 2.7, 0.5), ['pot', -15.3, 2.2, 0.6, 0.6],
    ['island', 1, 2.7, 5.2, 0.95], ['range', 1, 6.4, 3.0, 0.9, 'S'], ['counter', 5.4, 6.55, 3.8, 0.66, 'S'], ['counter', -5.55, 3, 3.4, 0.66, 'E'], ...lights([[-0.6, 2.7], [2.6, 2.7]], 2.6, 0.5), ['shelving', 12, 0.35, 5, 0.45, 'N'], ['shelving', 15.65, 3.6, 4, 0.45, 'W'], ['island', 11.6, 3.7, 2.6, 0.8],
    ['wc', -13.0, 6.5, 0.5, 0.75, 'S'], ['wc', -11.2, 6.5, 0.5, 0.75, 'S'], ['screen', -12.1, 6.3, 0.08, 1.2], ['lavatory', -8.6, 6.65, 0.9, 0.5, 'S'], ['lavatory', -7.2, 6.65, 0.9, 0.5, 'S'],
    ...[-11, -6.4, 1.6, 7].map((x) => ['table6', x, 9.6, 2.0, 0.95]), ...cols(row(8, -15.6, 15.6).map((x) => [x, 11.7]), 2.9, 0.16), ['herbs', 13.2, 9.8, 3.6, 2.6], ...[-9, 4.4, 10.2].map((x) => ['lantern', x, 11.2, 0.25, 0.25])], pergola: [-16, 7.3, 16, 12, 2.95]});

// ---- 7. Yoga pavilion, 8. Still Water pavilion ----------------------------------------------------------------------
const yoga = plan({id: 'meadow-yoga-pavilion', name: 'Meadow Yoga Pavilion', use: 'an open cedar deck under one roof for yoga and slow movement outdoors, with a tea room and changing room behind', H: 3.4, wall: 'cedar',
  rooms: [['DCK', 'Practice deck', 'open', -11, -9, 11, 4, 'cedar'], ['TEA', 'Tea and mat room', 'room', -11, 4, -4, 9], ['PRC', 'Back porch', 'open', -4, 4, 4, 9, 'cedar'], ['CHG', 'Changing and showers', 'wet', 4, 4, 11, 9]],
  doors: [['TEA', 'DCK', -7.5, 4, 2.2, 'none', 2.4], ['TEA', 'PRC', -4, 6.8, 1.1], ['CHG', 'PRC', 4, 6.8, 1.1], ['CHG', 'DCK', 7.5, 4, 1.1]], windows: [[-11, 6.5, 2.6, 0.9, 2.5], [-7.5, 9, 3, 0.9, 2.5], [11, 6.5, 1.6, 1.6, 2.5]],
  roof: hip(-11, -9, 11, 9, 3.4, 7.6, 1.6),
  furniture: [...cols([...row(5, -10.7, 10.7).map((x) => [x, -8.7]), ...[-4.4, -0.2].flatMap((y) => [[-10.7, y], [10.7, y]])], 3.4, 0.24), ...[-6.6, -3.3, 0, 3.3, 6.6].flatMap((x) => [['mat', x, -6.2, 0.7, 1.85], ['mat', x, -3.6, 0.7, 1.85]]), ['mat', 0, -0.4, 0.7, 1.85, 'N'], ...lights([[-5, -3], [5, -3], [0, 0.6]], 3.6, 1.0),
    ['shelving', -10.65, 6.6, 3.4, 0.4, 'E'], ['counter', -7.6, 8.6, 3.4, 0.6, 'S'], ['wardrobe', 8.4, 4.4, 1.6, 0.5, 'N'], ['shower', 10.3, 8.3, 1.2, 1.2, 'W'], ['wc', 5, 8.5, 0.5, 0.72, 'S'], ['lavatory', 6.8, 8.7, 0.9, 0.5, 'S'], ['bench', 0, 8.5, 3, 0.45], ['lantern', -2.6, -8.3, 0.25, 0.25], ['lantern', 2.6, -8.3, 0.25, 0.25]]});
const still = plan({id: 'still-water-pavilion', name: 'Still Water Pavilion', use: 'a small quiet hall with a covered veranda on all four sides, set at the edge of the swimming pond', H: 3.0, wall: 'cedar',
  rooms: [['QUI', 'Quiet hall', 'room', -4.5, -4.5, 4.5, 4.5], ['VS', 'Veranda, south', 'open', -7, -7, 7, -4.5, 'cedar'], ['VN', 'Veranda, north', 'open', -7, 4.5, 7, 7, 'cedar'], ['VW', 'Veranda, west', 'open', -7, -4.5, -4.5, 4.5, 'cedar'], ['VE', 'Veranda, east', 'open', 4.5, -4.5, 7, 4.5, 'cedar']],
  doors: [['QUI', 'VS', 0, -4.5, 2.6, 'none', 2.5], ['QUI', 'VN', 0, 4.5, 2.6, 'none', 2.5]], windows: [[-3, -4.5, 2.4, 0, 2.5], [3, -4.5, 2.4, 0, 2.5], [-3, 4.5, 2.4, 0, 2.5], [3, 4.5, 2.4, 0, 2.5], [-4.5, 0, 6, 0, 2.5], [4.5, 0, 6, 0, 2.5]],
  roof: hip(-7, -7, 7, 7, 3.0, 6.6, 1.0), furniture: [...cols([[-6.7, -6.7], [6.7, -6.7], [-6.7, 6.7], [6.7, 6.7], [-2.2, -6.7], [2.2, -6.7], [-2.2, 6.7], [2.2, 6.7], [-6.7, 0], [6.7, 0]], 3.0, 0.2), ...Array.from({length: 8}, (_, i) => { const t = (i + 0.5) * Math.PI / 4; return ['cushion', 2.9 * Math.cos(t), 2.9 * Math.sin(t), 0.7, 0.7]; }), ['rug', 0, 0, 3, 3], ...lights([[0, 0]], 3.2, 1.3), ['bench', -5.6, 0, 0.45, 2.6], ['bench', 5.6, 0, 0.45, 2.6], ['lantern', -1.9, -5.2, 0.25, 0.25], ['lantern', 1.9, -5.2, 0.25, 0.25]]});

export const NEW = [arrival, healing, suites, villa, waterCourt, restaurant, yoga, still];

// ---- Furniture for the four recovered L63 concepts (their record names pieces but does not place them) -------------
// World frame: x, z (front = +Z), size across, size deep, turn in radians.
const hexRoom = (cx, cz, k) => { // guest room k of a court: the bed's head stands on the outer wall
  const t = [-Math.PI / 6, Math.PI / 6, Math.PI / 2, 5 * Math.PI / 6].map((v) => -v)[k], ux = Math.cos(t), uz = Math.sin(t), out = (r, s) => [cx + ux * r - uz * s, cz + uz * r + ux * s], face = Math.atan2(ux, -uz), P = (kind, r, s, w, d, extra) => { const [x, z] = out(r, s); return {kind, x, z, w, d, a: face, ...extra}; };
  return [P('bed', 6.15, 1.95, 1.5, 2.0), P('nightstand', 6.95, 0.85, 0.44, 0.42), P('wardrobe', 6.95, -2.0, 1.1, 0.5), P('armchair', 6.8, -0.6, 0.72, 0.72), P('pendant', 5.7, -0.4, 0.55, 0.55, {y: 2.3})];
};
const place = (kind, x, z, w, d, a = 0, extra = {}) => ({kind, x, z, w, d, a, ...extra});
export const FITTED = {
  'l63-wr-01-thermal-bath-house': [...[2.6, 4.4, 8.6, 10.4].map((x) => place('rest-lounger', x, 3.6, 0.72, 1.9, 0)), place('lowtable', 6.5, 3.6, 0.8, 0.8), place('hearth', 12.2, 3, 1.6, 0.8, Math.PI / 2, {chimney: false}), place('wardrobe', -11, 0.45, 2.4, 0.5, 0), place('bench', -10.6, 3.4, 2.6, 0.45), place('wardrobe', -4.9, 5.6, 2, 0.5, Math.PI), place('lavatory', -1.6, 5.6, 0.9, 0.5, Math.PI),
    ...[[-10, -7.8], [-3, -7.8], [2.6, -7.8], [5.4, -7.8], [10.5, -7.8]].map(([x, z]) => place('sconce', x, z, 0.1, 0.1, 0, {y: 1.9})), place('pendant', 6.5, 3.4, 0.8, 0.8, 0, {y: 2.7})],
  'l63-wr-02-movement-hall': [...Array.from({length: 10}, (_, i) => { const t = (i + 0.5) * Math.PI / 5; return place('mat', 5.2 * Math.cos(t), 5.2 * Math.sin(t), 0.7, 1.85, Math.atan2(Math.cos(t), -Math.sin(t))); }), ...Array.from({length: 6}, (_, i) => { const t = (i + 0.5) * Math.PI / 3; return place('pendant', 3.0 * Math.cos(t), 3.0 * Math.sin(t), 0.8, 0.8, 0, {y: 3.6}); }), place('shelving', -1.9, -12.3, 0.9, 0.36), place('bench', 1.3, -9.5, 1.2, 0.42), place('wardrobe', 1.4, -12.25, 1.2, 0.5)],
  'l63-wr-05-guest-lodge-of-three-courts': [[0, 0], [22, 0], [11, -19.05]].flatMap(([x, z]) => [0, 1, 2, 3].flatMap((k) => hexRoom(x, z, k))).concat([place('sofa', 9.4, -7.6, 1.9, 0.9, 0.5), place('armchair', 13.1, -7.4, 0.8, 0.8, -0.8), place('lowtable', 11, -6.4, 0.9, 0.9), place('rug', 11, -6.4, 3.2, 3.2), place('pendant', 11, -6.35, 1, 1, 0, {y: 3.2})]),
  'l63-wr-06-sauna-and-plunge-pavilion': [place('steam', -3.0, -1.55, 2.0, 0.9), place('stove', -4.2, 0, 0.6, 0.6, -Math.PI / 2), place('bench', 3.9, -3.2, 2.6, 0.5), place('rest-lounger', 5.6, -1.2, 0.72, 1.9, -0.8), place('rest-lounger', 6.1, 1.0, 0.72, 1.9, -1.6 + 3.2), place('stove', 2.0, -2.6, 0.7, 0.7, 0.5), place('pendant', 3.9, 0, 0.9, 0.9, 0, {y: 3.0})],
};
export const ENTRY = {'l63-wr-01-thermal-bath-house': 'CH1', 'l63-wr-02-movement-hall': 'HALL', 'l63-wr-05-guest-lodge-of-three-courts': 'LNG', 'l63-wr-06-sauna-and-plunge-pavilion': 'WARM'};

// ---- The key count -----------------------------------------------------------------------------------------------
/** The founding proposal says 100 exclusive rooms. The drawings had reached 36. This is how L66 gets to exactly 100. */
export const KEYS = [
  {model: 'resort-retreat-lodge', name: 'Retreat lodge', buildings: 1, keys: 24, origin: 'original', source: 'L59 drawing LG-R1 (V46 design, map record b057)'},
  {model: 'drawn-c-retreat-cabin01', name: 'Retreat cabins', buildings: 12, keys: 12, origin: 'original', source: 'L59 drawing cabin01 (map records b060 to b071)'},
  {model: 'l63-wr-05-guest-lodge-of-three-courts', name: 'Guest Lodge of Three Courts', buildings: 1, keys: 12, origin: 'original', source: 'L63-WR-05 recorded concept'},
  {model: 'resort-garden-suites', name: 'Garden Suites', buildings: 5, keys: 40, origin: 'new', source: 'L66'},
  {model: 'resort-retreat-villa', name: 'Retreat Villas', buildings: 12, keys: 12, origin: 'new', source: 'L66'}];
