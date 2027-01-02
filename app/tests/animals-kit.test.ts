import {createHash} from 'node:crypto';
import {readFileSync, readdirSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {KINDS, CLIPS, actsFor} from '../src/animals/kinds.mjs';
import {PARTS, partOf, planOf, chance} from '../src/animals/day.mjs';
import {createHerd, stepHerd, tryMove, headingTo, forward} from '../src/animals/herd.mjs';
import {act, emptyTrust, join, load, save, stepOf} from '../src/animals/trust.mjs';

const dir = new URL('../src/animals/', import.meta.url);
const d = (a: any, x: number, y: number) => Math.hypot(a.x - x, a.y - y);
// a wall (x 6..8) and a pond (round 0,-12) that the ground knows of
const free = (x: number, y: number, kind?: string) => !(x > 6 && x < 8 && y > -5 && y < 5) && (KINDS[kind as string]?.swims || Math.hypot(x, y + 12) > 4);
const LIST = {who: [
  {id: 'sheep', kind: 'sheep', n: [9, 6], home: [0, 0], r: 14},
  {id: 'hens', kind: 'hen', n: 12, home: [2, 2], r: 6, names: ['Biscuit']},
  {id: 'deer', kind: 'deer', n: 4, home: [60, 0], r: 25},
]};
function run(herd: any, seconds: number, world: any, each?: (h: any) => void) {
  for (let i = 0; i < seconds * 10; i++) { world.time += .1; herd = stepHerd(herd, .1, world); each?.(herd); }
  return herd;
}
const shown = (h: any) => h.animals.filter((a: any) => !a.hidden);
function clean(h: any, people: any[] = []) {
  const all = shown(h);
  for (let i = 0; i < all.length; i++) {
    const a = all[i];
    expect(free(a.x, a.y, a.kind), a.id + ' in a wall or the water').toBe(true);
    for (let j = i + 1; j < all.length; j++) expect(d(a, all[j].x, all[j].y), a.id + ' on ' + all[j].id).toBeGreaterThanOrEqual(a.radius + all[j].radius - 1e-9);
    for (const p of people) expect(d(a, p.x, p.y)).toBeGreaterThan(a.radius);
  }
}

it('the pure files import nothing from outside the folder and touch no browser', () => {
  for (const f of ['kinds', 'day', 'herd', 'trust']) {
    const text = readFileSync(new URL(f + '.mjs', dir), 'utf8');
    for (const m of text.matchAll(/from '([^']+)'/g)) expect(m[1], f).toMatch(/^\.\//);
    expect(text, f).not.toMatch(/\b(window|document|localStorage|Date\.now|Math\.random|performance)\b/);
  }
  expect(readdirSync(dir)).toContain('kinds.mjs');
});

it('every kind has a body that the builder makes, and no act hurts', () => {
  const builder = readFileSync(new URL('../scripts/assets/animal-bodies.mjs', import.meta.url), 'utf8');
  for (const [name, s] of Object.entries<any>(KINDS)) {
    expect(builder, name).toMatch(new RegExp(`['\\s]${s.body}'?: \\{`));
    for (const clip of Object.values(s.clips ?? {})) expect([...Object.values(CLIPS), 'Sit', 'Scratch', 'Trot']).toContain(clip);
    for (const a of actsFor(name, 2)) expect(['stroke', 'feed', 'brush', 'call']).toContain(a);
  }
  expect(actsFor('bear', 2)).toEqual([]);
  expect(actsFor('deer', 1)).toEqual(['feed']);
  expect(actsFor('deer', 2)).toContain('stroke');
  expect(actsFor('fox', 2)).not.toContain('stroke');
});

describe('the day', () => {
  it('is the same files in both games', () => {
    const f = JSON.parse(readFileSync(new URL('fingerprint.json', dir), 'utf8')) as {files: string[]; sha256: string};
    expect(f.files).toEqual(readdirSync(dir).filter((n) => n.endsWith('.mjs')).sort());
    expect(createHash('sha256').update(f.files.map((n) => readFileSync(new URL(n, dir), 'utf8')).join('\n')).digest('hex'), 'run node scripts/animals/fingerprint.mjs').toBe(f.sha256);
  });
  it('has the six parts, with the hours of the light picker', () => {
    expect([6, 8, 12.5, 16.2, 18.1, 22].map(partOf)).toEqual(PARTS);
    expect(partOf(2)).toBe('night'); expect(partOf(30)).toBe('first-light');
  });
  it('follows the list, then the life, and never differs for two players', () => {
    const entry = {id: 'h', home: [1, 2], day: {night: ['house', 'sleep']}}, places = {house: {at: [9, 9], r: 3}};
    expect(planOf(entry, 'farm', 23, 'h:0', places)).toEqual({part: 'night', doing: 'sleep', at: [9, 9], r: 3});
    expect(planOf(entry, 'dusk', 13, 'h:0').at).toEqual([1, 2]);
    expect(planOf(entry, 'dusk', 9, 'h:0').doing).toBe('hidden');
    expect(chance('a', 1)).toBe(chance('a', 1));
    // some are early, some late
    expect(new Set(Array.from({length: 20}, (_, i) => planOf(entry, 'farm', 7, 'h:' + i).part)).size).toBe(2);
  });
});

describe('the herd', () => {
  it('heading is the map yaw: 0 north, a quarter turn west', () => {
    expect(headingTo(0, 1)).toBeCloseTo(0); expect(headingTo(-1, 0)).toBeCloseTo(Math.PI / 2);
    expect(forward(Math.PI / 2)[0]).toBeCloseTo(-1);
  });
  it('refuses with a reason', () => {
    const a = {id: 'a', kind: 'sheep', radius: .6, x: 0, y: 0}, world = {free};
    expect(tryMove(a, 7, 0, world)).toEqual({ok: false, why: 'blocked'});
    expect(tryMove(a, 1, 0, world, [{id: 'b', x: 1.5, y: 0, radius: .6}])).toEqual({ok: false, why: 'occupied'});
    expect(tryMove(a, 2, 0, world, [], {at: [0, 0], r: 1})).toEqual({ok: false, why: 'outside'});
    expect(tryMove(a, 1, 0, world).ok).toBe(true);
  });
  it('stays in its places, out of walls and water, never on another, through a whole day and a walking player', () => {
    const world: any = {free, time: 0, hour: 8, threats: [{x: -20, y: 0, speed: 1.2}]};
    let herd = createHerd(LIST);
    expect(herd.animals).toHaveLength(25);
    for (const hour of [8, 12.5, 18.1, 22]) {
      world.hour = hour;
      herd = run(herd, 30, world, (h) => { world.threats[0].x = (world.time * 1.2) % 80 - 20; clean(h); });
    }
    for (const a of shown(herd)) expect(d(a, a.entry.home[0], a.entry.home[1]), a.id).toBeLessThan(a.entry.r + .5);
    expect(shown(herd).length).toBe(25);
    expect(herd.animals.every((a: any) => a.doing === 'sleep' || a.entry.id === 'deer' || a.doing === 'walk')).toBe(true);
  });
  it('is the same for two players given the same time', () => {
    const go = () => JSON.stringify(run(createHerd(LIST), 20, {free, time: 100, hour: 9}).animals);
    expect(go()).toBe(go());
  });
  it('a deer leaves a runner, comes back, and stays by a friend', () => {
    const one = {who: [{id: 'd', kind: 'deer', n: 1, home: [0, 20], r: 60}]}, world: any = {free, time: 0, hour: 6};
    let herd = run(createHerd(one), 5, world);
    const at = herd.animals[0], player = {x: at.x + 20, y: at.y, speed: 4};
    world.threats = [player];
    herd = run(herd, 4, world);
    expect(d(herd.animals[0], player.x, player.y)).toBeGreaterThan(30);
    expect(herd.animals[0].doing).toBe('run');
    world.threats = [];
    herd = run(herd, 40, world);
    expect(herd.animals[0].fright).toBe(0);
    const friend = herd.animals[0];
    world.trust = () => 2; world.threats = [{x: friend.x + 3, y: friend.y, speed: 4}];
    expect(run(herd, .1, world).animals[0].fright).toBe(0);
  });
  it('walks to its new place when seen, is there when not', () => {
    const list = {who: [{id: 'c', kind: 'cow', n: 1, home: [0, 20], r: 3, day: {midday: ['shade', 'lie']}}], places: {shade: {at: [40, 20], r: 3}}};
    const world: any = {free, time: 0, hour: 9};
    const herd = run(createHerd(list), 2, world);
    world.hour = 13;
    expect(d(stepHerd(herd, .1, world).animals[0], 40, 20)).toBeGreaterThan(30);
    expect(d(stepHerd(herd, .1, {...world, seen: () => false}).animals[0], 40, 20)).toBeLessThanOrEqual(3);
  });
  it('follows who leads it and is driven home by a dog', () => {
    const list = {who: [{id: 's', kind: 'sheep', n: 1, home: [0, 20], r: 4}]}, world: any = {free, time: 0, hour: 9};
    let herd = run(createHerd(list), 2, world);
    world.follow = {'s:0': {x: 25, y: 20}};
    herd = run(herd, 30, world);
    expect(d(herd.animals[0], 25, 20)).toBeLessThan(3);
    world.follow = {};
    const dog = {x: 0, y: 0, speed: 1, drive: true};
    world.threats = [dog];
    herd = run(herd, 20, world, (h) => { dog.x = h.animals[0].x + 3; dog.y = h.animals[0].y; });
    expect(d(herd.animals[0], 0, 20)).toBeLessThan(8);
  });
  it('shows none where there is no room, and takes an empty or missing list', () => {
    const herd = stepHerd(createHerd(LIST), .1, {free: () => false, time: 0, hour: 9});
    expect(shown(herd)).toHaveLength(0);
    expect(createHerd({who: []}).animals).toHaveLength(0);
    expect(createHerd(undefined).animals).toHaveLength(0);
    expect(createHerd(LIST, true).animals).toHaveLength(22);
  });
});

describe('trust', () => {
  const grow = (list: [string, string][], record = emptyTrust()) => list.reduce((r: any, [a, p]) => (act(r, 'x', a, p) as any).record ?? r, record);
  it('grows slowly: curious after two kinds, friend after five in two parts of the day', () => {
    expect(stepOf(grow([['feed', 'morning']]), 'x')).toBe(0);
    expect(stepOf(grow([['feed', 'morning'], ['stroke', 'morning']]), 'x')).toBe(1);
    const morning: [string, string][] = [['feed', 'morning'], ['stroke', 'morning'], ['quiet', 'morning'], ['brush', 'morning'], ['good', 'morning']];
    expect(stepOf(grow(morning), 'x')).toBe(1);
    expect(stepOf(grow([...morning.slice(0, 4), ['feed', 'golden']]), 'x')).toBe(2);
    expect(stepOf(grow(['morning', 'midday', 'golden', 'night', 'afternoon'].map((p) => ['feed', p] as [string, string])), 'x')).toBe(0);
  });
  it('counts an act once in each part of the day', () => {
    const r = grow([['feed', 'morning']]);
    expect(act(r, 'x', 'feed', 'morning')).toEqual({ok: false, why: 'already'});
    expect(act(r, 'x', 'kick', 'morning')).toEqual({ok: false, why: 'unknown'});
  });
  it('is kept, joined by adding, under 2 KB, and a newer record is left alone', () => {
    const a = grow([['feed', 'morning']]), b = grow([['stroke', 'midday']]);
    expect(stepOf(join(a, b), 'x')).toBe(1);
    expect(load(save(a) as string)).toEqual(a);
    expect(load('nonsense')).toEqual(emptyTrust());
    expect(load(null as any)).toEqual(emptyTrust());
    const newer = load('{"v":2,"a":{},"more":1}');
    expect(save(newer)).toBe(null);
    expect(act(newer, 'x', 'feed', 'morning')).toEqual({ok: false, why: 'newer'});
    const full = {v: 1, a: Object.fromEntries(Array.from({length: 70}, (_, i) => ['sheep:' + i, 2 ** 30 - 1]))};
    expect((save(full) as string).length).toBeLessThan(2048);
  });
});
