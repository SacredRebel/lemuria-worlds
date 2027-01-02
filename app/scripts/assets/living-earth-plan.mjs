// Puts the masterplan together for build-living-earth.mjs: where the story's own spots are, the walks that join the districts,
// and the twenty districts with what the recorded land says about each. The rules are in living-earth-masterplan.mjs.
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {DISTRICTS, EXPLORERS, harmony, PORTALS, reading, STEEPEST} from './living-earth-masterplan.mjs';

const r1 = (v) => Math.round(v * 10) / 10;
const LETTERS = {A: 'Founders Estates', B: 'Earth Village', C: 'Resort & Wellness', D: 'Healing Campus', E: 'Retreat Center', F: 'Majestic Studios', H: 'Regenerative Farm', I: 'Farm Community', J: 'Partner Campuses', K: 'Energy Hub', L: 'Lemuria Village', M: 'Chalets & Ridge Retreat', N: 'Ranch', O: 'Lakeside', P: 'Healing Gardens', Q: 'Research', R: 'Conservation'};

/** Every spot the story, the doors to Skysea and the gate of Lyra use, read from the game's own files so that they cannot drift apart. */
export async function storySpots() {
  const app = fileURLToPath(new URL('../../', import.meta.url));
  const code = await build({stdin: {contents: "export {PEOPLE,TAKES,SITES,KEEPS,PAD,COMMONS,DESTINATIONS} from './src/worlds/living-earth/tale/places';export {DOORS} from './src/worlds/skysea/tide-doors';export {LYRA_GATE} from './src/worlds/lyra/gate';export {ALL_GATES} from './src/game/multiverse/worlds'", resolveDir: app, loader: 'ts'}, bundle: true, format: 'esm', write: false, platform: 'neutral', logLevel: 'error'});
  const m = await import('data:text/javascript;base64,' + Buffer.from(code.outputFiles[0].text).toString('base64')), at = (list, r) => list.map((q) => ({x: q.x, z: q.z, r}));
  // The first chapter's hosts and doors stand at the masterplan's own gate and temple: they follow those places, and move nothing.
  const guests = ['ilan', 'nerin'], doors = ['arrival', 'temple'];
  return [...at(m.PEOPLE.filter((p) => !guests.includes(p.id)).map((p) => p.at), 3), ...at(m.TAKES, 1.5), ...at(m.SITES, 5), ...at(m.KEEPS, 2), {x: m.PAD.x, z: m.PAD.z, r: m.PAD.r + 2}, ...at(m.DESTINATIONS.filter((d) => !doors.includes(d.line)).map((d) => d.at), 2.5), ...at(m.DOORS, 4.5), {id: 'realm-gate-lyra', x: m.LYRA_GATE.x, z: m.LYRA_GATE.z, r: 5}, ...m.ALL_GATES.map((g) => ({id: 'realm-gate-' + g.id, x: g.x, z: g.z, r: 5}))];
}

/** The walks of the masterplan, main streets first; every later one goes to the nearest path that is there. */
export function walks({net, places, estates, placed, resort, yard, front, edge, spawn, recorded}) {
  const P = (id) => places.find((p) => p.id === id), B = (id) => [...placed, ...resort].find((b) => b.id === id), gentle = {steepest: STEEPEST}, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const link = (id, name, half, from, to, more = {}) => net.walk([{id, name, half, x: from.x, z: from.z, to: {x: to.x, z: to.z}, reach: 180, cell: 3, ...gentle, ...more}]);
  const toNet = (id, name, half, g, more = {}) => { const n = net.nearest(g); net.walk([{id, name, half, ...edge(g, n), reach: Math.max(200, n.d * 1.2), cell: n.d > 600 ? 6 : 4, ...gentle, ...more}]); };
  // Arrival: from the recorded road, through the gate, to the plaza, to the square of the village.
  const gate = P('gateway'), plaza = P('plaza'), road = recorded.flatMap((w) => w.line.flatMap((_, i) => i % 2 || i + 3 >= w.line.length ? [] : Array.from({length: 9}, (_, k) => ({x: w.line[i] + (w.line[i + 2] - w.line[i]) * k / 8, z: w.line[i + 1] + (w.line[i + 3] - w.line[i + 1]) * k / 8})))).sort((a, b) => dist(a, gate) - dist(b, gate))[0];
  link('arrival-road', 'Arrival Road', 2.4, road, edge(gate, road)); const out = {x: 2 * gate.x - edge(gate, road).x, z: 2 * gate.z - edge(gate, road).z};
  link('arrival-avenue', 'Arrival Avenue', 2.6, out, edge(plaza, out));
  const square = net.nearest({x: 14, z: 6}, 'garden-walk'); link('plaza-street', 'Plaza Street', 2.2, edge(plaza, square), square);
  // The artisan street joins the shop rows west of the square, door by door.
  const west = net.nearest({x: -30, z: -58}), start = net.nearest({x: 6, z: -8}); if (dist(west, start) > 25) link('artisan-street', 'Artisan Street', 1.9, start, west, {reach: 90});
  // The estates: a lane from the gate to the green, then one short walk to every door.
  const green = P('estate-green'); toNet('estate-lane', 'Estate Lane', 2, green); for (const b of [...estates].sort((p, q) => dist(p, green) - dist(q, green))) { const f = front(b), n = net.nearest(f); if (n.d > 3) net.walk([{id: b.id, name: b.name, half: 1.3, ...f, reach: 220, cell: 2, ...gentle}]); }
  // The sacred walk: sanctuary, quiet court, grand portal.
  toNet('quiet-court', 'Quiet Walk', 1.6, P('quiet-court')); toNet('portal-walk', 'Portal Walk', 2.2, P('portal'));
  for (const id of ['water-court', 'moon-garden', 'rain-garden', 'orchard-rows']) toNet(id, P(id).name, 1.4, P(id));
  // The campus walk closes the long way round: the lake trail and the valley trail meet through the healing campus and the studios.
  toNet('studio-court', 'Studio Walk', 1.8, P('studio-court')); toNet('healing-court', 'Campus Walk', 1.8, P('healing-court'));
  const court = P('healing-court'), trail = net.nearest({x: -110, z: 280}, 'lake-trail'); link('campus-walk', 'Campus Walk to the Lake Trail', 1.6, trail, edge(court, trail), {reach: 260, cell: 5});
  toNet('lake-terrace', 'Waterfront Walk', 1.6, P('lake-terrace'));
  // Hillside homes, then everything else, nearest to the net first, so that each branch grows out of the one before it.
  toNet('hill-green', 'Hillside Lane', 1.8, P('hill-green'));
  let left = [...placed, ...resort, {...yard[0], id: 'yard'}, ...places.filter((p) => !net.paths.some((q) => q.id === p.id || q.id === 'arrival-avenue' && ['gateway', 'plaza'].includes(p.id) || q.id === 'estate-lane' && p.id === 'estate-green' || q.id === 'portal-walk' && p.id === 'portal'))].filter((b) => b.pad !== undefined && b.gates || b.w && !net.onNet(front(b).x, front(b).z));
  const door = (b) => b.gates ? edge(b, net.nearest(b)) : front(b);
  while (left.length) { const next = left.map((b) => ({b, d: net.nearest(door(b)).d})).sort((a, b) => a.d - b.d)[0]; left = left.filter((b) => b !== next.b); if (next.d < 4) continue; if (next.d > 900) { net.missed.push(next.b.id); continue; } net.walk([{id: next.b.id, name: next.b.id === 'yard' ? 'Concept Yard Walk' : next.b.name, half: 1.3, ...door(next.b), reach: Math.max(200, Math.min(1500, next.d * 1.3)), cell: next.d > 1200 ? 8 : next.d > 500 ? 6 : 4, ...gentle}]); }
  const seen = new Set(); for (const m of net.missed.splice(0)) if (!seen.has(m) && !net.paths.some((p) => p.id === m)) { seen.add(m); net.missed.push(m); } void spawn;
}

/** The plan as the game reads it. */
export function masterplan({height, channels, recorded, net, places, furniture, buildings, worlds, civic, farm, botanical, bank, ring, areaAt, away}) {
  // The ceremonial proposal is not in the plan; only how far the nearest new thing stays from it is kept.
  const apart = Math.floor(Math.min(...places.map((p) => Math.hypot(p.x - away.x, p.z - away.z) - p.r), ...furniture.map((f) => Math.hypot(f[1] - away.x, f[2] - away.z)), ...net.paths.flatMap((p) => p.points.map((q) => Math.hypot(q[0] - away.x, q[1] - away.z))))); if (apart < 199) throw Error(`the plan comes within ${apart} m of the ceremonial proposal`);
  const lines = recorded.map((w) => w.line), front = (b) => ({x: r1(b.x + Math.sin(b.yaw) * (b.d / 2 + 5)), z: r1(b.z + Math.cos(b.yaw) * (b.d / 2 + 5))});
  const lake = places.find((p) => p.id === 'lake-terrace'), mid = ring.reduce((a, [x, z]) => ({x: a.x + x / ring.length, z: a.z + z / ring.length}), {x: 0, z: 0}); { const a = Math.atan2(mid.x - lake.x, mid.z - lake.z) - lake.yaw; lake.water = Math.round(Math.atan2(Math.sin(a), Math.cos(a)) * 1000) / 1000; }
  const reach = (o, r) => net.paths.flatMap((p) => p.points.map((q) => ({id: p.id, d: Math.hypot(q[0] - o.x, q[1] - o.z)}))).filter((q) => q.d < r);
  // How each building is reached: by a path that ends at its door, or, where the ground is too steep, in the explorer that shows its family.
  const show = {estates: 'signature', resort: 'resort', residences: 'homes', sacred: 'sacred', resonance: 'black-mountain', village: 'black-mountain', drawn: 'black-mountain'};
  const access = buildings.map((b) => { const f = {x: b.x + Math.sin(b.yaw) * (b.d / 2 + 8), z: b.z + Math.cos(b.yaw) * (b.d / 2 + 8)}, near = reach(b.id.startsWith('yard-') ? b : f, b.id.startsWith('yard-') ? 45 : 9).sort((p, q) => p.d - q.d)[0]; return near ? {id: b.id, name: b.name, by: 'path', via: near.id, metres: Math.round(near.d)} : {id: b.id, name: b.name, by: 'explorer', via: show[b.folder], metres: 0}; });
  const districts = DISTRICTS.map((d) => {
    const names = [...(d.letters ?? '')].map((l) => LETTERS[l]), own = buildings.filter((b) => names.includes(b.district) || d.families?.some((f) => b.id.startsWith(f)) || d.extra?.includes(b.id) || b.model === d.model || d.hq && b.name === 'Lemuria Headquarters');
    const mine = (d.places ?? []).flatMap((id) => places.filter((p) => p.id === id)), more = [...worlds.filter((w) => d.worlds?.includes(w.id)), ...civic.filter((c) => d.civic?.includes(c.id)), ...(d.farm ? farm : []), ...(d.botanical ? [{id: 'botanical', ...botanical}] : []), ...(d.lake ? [{id: 'pond', x: bank.x, z: bank.z, r: 20}] : [])];
    const heart = d.botanical ? {...botanical} : d.lake ? {x: bank.x, z: bank.z, r: 2} : d.id === 'village' ? {x: 14, z: 6, r: 8} : mine[0] ?? more[0] ?? {...own[0], r: 12};
    const all = [...own, ...mine, ...more], near = all.map((q) => Math.hypot(q.x - heart.x, q.z - heart.z)).filter((v) => v < 420), way = net.nearest(heart), stand = d.id === 'village' ? {x: 14, z: -21} : d.lake ? {x: bank.x, z: bank.z} : {x: r1(way.x), z: r1(way.z)}, r = reading({height, channels, recorded: lines, x: heart.x, z: heart.z});
    const arrive = new Set(reach(heart, (heart.r ?? 12) + 12).map((q) => q.id)).size;
    return {n: d.n, id: d.id, name: d.name, standing: d.standing, letters: d.letters ?? '', at: {...stand, to: {x: r1(heart.x), z: r1(heart.z)}}, r: Math.round(Math.max(40, ...near) + 18), members: [...mine, ...own, ...more].map((q) => q.id).filter((v, i, l) => l.indexOf(v) === i), reading: r, ways: arrive, harmony: harmony(r, {gates: arrive, ways: arrive})};
  }); void front; void areaAt;
  return {
    note: 'A concept for discussion. Recorded: elevation, drainage lines, roads and tracks, and the pond’s outline. Proposed: the territories and the buildings on them. Game: gates, plaza, courts, gardens, estates and portals, which claim no site. Nothing is approved, surveyed, designed for construction or permitted. Feng shui is used as a way to compose, not as a measurement.',
    acres: {recorded: 3380, brief: 3600}, apart, places, furniture, explorers: EXPLORERS, portals: PORTALS, districts, access,
    walk: ['arrival', 'plaza', 'village', 'botanical', 'lake', 'healing', 'studios', 'orchards', 'wellness', 'meditation', 'temples', 'portal'],
  };
}
