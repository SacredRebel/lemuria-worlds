// Walking, keeping apart, turning from walls, fleeing, coming back, following, being herded. Pure: state and wish in, new
// state or a refusal with its reason out. x east, y north; heading as the map's yaw (0 looks north, a quarter turn looks west).
//
// world: {
//   free(x, y, kind)  false inside buildings, walls and water (a swimming kind may be let into water)
//   time              seconds, the same for everybody
//   threats?          [{x, y, speed, radius?, drive?}] players and dogs; `drive` herds towards the animal's place
//   trust?(id)        0 shy, 1 curious, 2 friend
//   follow?           {id: {x, y}} animals that walk with somebody
//   seen?(x, y)       false: nobody is looking, so it may already be where its day wants it
// }
import {KINDS} from './kinds.mjs';
import {chance, planOf} from './day.mjs';

const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const headingTo = (dx, dy) => Math.atan2(-dx, dy);
export const forward = (h) => [-Math.sin(h), Math.cos(h)];

/** The animals of a list, not yet anywhere (hidden until the first step finds each a free spot). */
export function createHerd(list, small = false) {
  const animals = [];
  for (const entry of list?.who ?? []) {
    if (!KINDS[entry.kind]) continue;
    const n = Array.isArray(entry.n) ? entry.n[small ? 1 : 0] : entry.n ?? 1;
    for (let i = 0; i < n; i++) animals.push({id: `${entry.id}:${entry.names?.[i] ?? i}`, name: entry.names?.[i], entry, kind: entry.kind, radius: KINDS[entry.kind].radius, x: entry.home[0], y: entry.home[1], heading: 0, speed: 0, doing: 'hidden', hidden: true, fright: 0, from: null});
  }
  return {animals, places: list?.places ?? {}};
}

/** May this animal stand at x, y? -> {ok: true, state} or {ok: false, why: 'blocked' | 'occupied' | 'outside'}. */
export function tryMove(a, x, y, world, others = [], bound = null) {
  const r = a.radius, free = (px, py) => world.free(px, py, a.kind);
  if (!(free(x, y) && free(x + r, y) && free(x - r, y) && free(x, y + r) && free(x, y - r))) return {ok: false, why: 'blocked'};
  for (const o of others) {
    if (o === a || o.id === a.id || o.hidden) continue;
    const d = dist(x, y, o.x, o.y);
    // two that already touch may part, never press closer
    if (d < r + (o.radius ?? .35) && (a.hidden || d < dist(a.x, a.y, o.x, o.y))) return {ok: false, why: 'occupied'};
  }
  if (bound && !a.hidden && dist(x, y, bound.at[0], bound.at[1]) > bound.r && dist(a.x, a.y, bound.at[0], bound.at[1]) <= bound.r) return {ok: false, why: 'outside'};
  return {ok: true, state: {...a, x, y}};
}

// the first free place in the circle, the wished one first
function settle(a, wish, plan, world, others) {
  for (let i = 0; i < 40; i++) {
    const turn = chance(a.id, 'spot', i) * 2 * Math.PI, far = Math.sqrt(chance(a.id, 'far', i)) * plan.r;
    const [x, y] = i ? [plan.at[0] + Math.cos(turn) * far, plan.at[1] + Math.sin(turn) * far] : wish;
    const got = tryMove({...a, hidden: true}, x, y, world, others);
    if (got.ok) return {...got.state, hidden: false};
  }
  return null;
}
// where it likes to stand now: a new spot every half minute or so; asleep or lying it keeps one
function spotOf(a, plan, time) {
  const still = plan.doing === 'sleep' || plan.doing === 'lie', slot = still ? plan.part : Math.floor(time / (20 + chance(a.id, 'beat') * 25) + chance(a.id, 'phase'));
  const turn = chance(a.id, slot, 'turn') * 2 * Math.PI, far = Math.sqrt(chance(a.id, slot, 'far')) * Math.max(0, plan.r - a.radius);
  return [plan.at[0] + Math.cos(turn) * far, plan.at[1] + Math.sin(turn) * far];
}
const TURNS = [0, .6, -.6, 1.2, -1.2, 1.75, -1.75];
// one short step towards (dx, dy), turning aside from whatever is in the way.
// shortcut: no path finding, so a long wall can hold an animal until nobody looks; give world a way point when a place needs it.
function walk(a, dx, dy, speed, dt, world, others, bound) {
  const want = headingTo(dx, dy), side = chance(a.id, 'side') < .5 ? -1 : 1;
  for (const t of TURNS) {
    const h = want + t * side, [fx, fy] = forward(h), got = tryMove(a, a.x + fx * speed * dt, a.y + fy * speed * dt, world, others, bound);
    if (!got.ok) continue;
    const turn = Math.atan2(Math.sin(h - a.heading), Math.cos(h - a.heading));
    return {...got.state, heading: a.heading + Math.max(-5 * dt, Math.min(5 * dt, turn)), speed};
  }
  return {...a, speed: 0};
}

function one(a, dt, world, others, places) {
  const s = KINDS[a.kind], trust = world.trust?.(a.id) ?? 0, lead = world.follow?.[a.id];
  const plan = planOf(a.entry, s.life, world.hour, a.id, places);
  if (plan.doing === 'hidden' && !lead) return {...a, hidden: true, doing: 'hidden', speed: 0};
  const spot = spotOf(a, plan, world.time);
  if (a.hidden || (!lead && world.seen && !world.seen(a.x, a.y) && dist(a.x, a.y, plan.at[0], plan.at[1]) > plan.r + 2 && !world.seen(spot[0], spot[1]))) {
    const got = settle(a, spot, plan, world, others);
    return got ? {...got, doing: plan.doing, speed: 0, fright: 0} : {...a, hidden: true, speed: 0};
  }
  let {fright, from} = a, driven = null, running = false;
  fright = Math.max(0, fright - dt);
  for (const t of world.threats ?? []) {
    const reach = s.flee[t.speed > 2.5 ? 0 : t.speed > .8 ? 1 : 2] * [1, .6, 0][trust];
    const near = dist(a.x, a.y, t.x, t.y);
    if (t.drive && near < 7) driven = t;
    else if (near < reach && !lead) { fright = 4 + chance(a.id, 'calm') * 4; from = [t.x, t.y]; if (t.speed > 2.5) running = true; }
  }
  const next = {...a, fright, from, fled: fright > 0 && (running || !!a.fled)};
  if (driven) { // away from whoever drives, and homewards
    const ax = a.x - driven.x, ay = a.y - driven.y, al = Math.hypot(ax, ay) || 1, gx = plan.at[0] - a.x, gy = plan.at[1] - a.y, gl = Math.hypot(gx, gy) || 1;
    return {...walk(next, ax / al + gx / gl, ay / al + gy / gl, s.walk * 1.8, dt, world, others, null), doing: 'walk'};
  }
  if (fright > 0 && from) {
    const got = walk(next, a.x - from[0] || .01, a.y - from[1], next.fled ? s.run : s.walk * 1.6, dt, world, others, plan);
    return {...got, doing: got.speed ? (next.fled ? 'run' : 'walk') : 'idle'};
  }
  const [tx, ty] = lead ? [lead.x, lead.y] : spot, gap = dist(a.x, a.y, tx, ty);
  // a lying or sleeping one does not get up to shuffle about
  const there = lead ? gap < a.radius + 1.2 : gap < .3 || ((a.doing === 'sleep' || a.doing === 'lie') && plan.doing === a.doing && dist(a.x, a.y, plan.at[0], plan.at[1]) <= plan.r);
  if (there) return {...next, speed: 0, doing: lead ? 'idle' : plan.doing};
  const speed = Math.min(lead && gap > 6 ? s.run : s.walk, gap / dt);
  const got = walk(next, tx - a.x, ty - a.y, speed, dt, world, others, lead ? null : plan);
  return {...got, doing: got.speed ? (speed > s.walk ? 'run' : 'walk') : plan.doing === 'walk' ? 'idle' : plan.doing};
}

/** The herd `dt` seconds later. world.hour and world.time say when; nothing else changes by itself. */
export function stepHerd(herd, dt, world) {
  const step = Math.max(1e-4, Math.min(dt, .25)); // a long pause is not a long jump
  const animals = herd.animals.slice(), people = (world.threats ?? []).map((t, i) => ({id: 'threat ' + i, x: t.x, y: t.y, radius: t.radius ?? .35}));
  const all = animals.concat(people);
  for (let i = 0; i < animals.length; i++) all[i] = animals[i] = one(animals[i], step, world, all, herd.places);
  return {animals, places: herd.places};
}
