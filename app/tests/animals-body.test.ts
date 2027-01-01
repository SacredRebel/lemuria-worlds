import {expect, it} from 'vitest';
import {AnimationClip, Group, Scene, VectorKeyframeTrack} from 'three';
import {KINDS} from '../src/animals/kinds.mjs';
import {clipFor, levelsOf, createBodies} from '../src/animals/body.mjs';
import {createAnimals} from '../src/animals/index.mjs';

it('plays walk and run at speed / pace, and stands in the clip of what it does', () => {
  const extras = {pace: .8, run: 4};
  expect(clipFor('cow', 'walk', .8, extras)).toEqual({clip: 'Walk', rate: 1});
  expect(clipFor('cow', 'run', 2, extras)).toEqual({clip: 'Run', rate: .5});
  expect(clipFor('calf', 'walk', .44, extras).rate).toBeCloseTo(1);
  expect(clipFor('sheep', 'graze', 0).clip).toBe('Eating');
  expect(clipFor('bear', 'graze', 0).clip).toBe('Scratch');
  expect(clipFor('fox', 'walk', .7).rate).toBeCloseTo(1);
  for (const kind in KINDS) expect(clipFor(kind, 'walk', KINDS[kind].walk, KINDS[kind].pace ? {} : {pace: .5, run: 3}).rate, kind).toBeGreaterThan(0);
});

it('steps at 25, 70 and 160 m and keeps only a few moving', () => {
  expect(levelsOf([10, 50, 100, 200])).toEqual([0, 1, 2, 3]);
  expect(levelsOf(Array(30).fill(10)).filter((l) => l === 0)).toHaveLength(8);
  expect(levelsOf(Array(30).fill(10), true).filter((l) => l < 2)).toHaveLength(12);
});

const loaded: string[] = [];
const loader = {loadAsync: async (url: string) => {
  loaded.push(url);
  const scene = new Group(); scene.add(new Group());
  return {scene, asset: {extras: {pace: .5, run: 2}}, animations: ['Idle', 'Walk', 'Run', 'Eating'].map((n) => new AnimationClip(n, 1, [new VectorKeyframeTrack('.position', [0, 1], [0, 0, 0, 0, 0, 0])]))};
}};
const tick = () => new Promise((r) => setTimeout(r));

it('loads the nearest body first, one file at a time, and lays a shadow under each one shown', async () => {
  const scene = new Scene(), bodies = createBodies({scene, base: '/a/', height: () => 3, count: 3, loader});
  const animals = [{id: 'c', kind: 'cow', x: 50, y: 0, heading: 0, speed: 0, doing: 'graze', radius: 1}, {id: 'h', kind: 'hen', x: 5, y: 2, heading: 0, speed: .3, doing: 'walk', radius: .2}, {id: 'g', kind: 'goat', x: 900, y: 0, heading: 0, speed: 0, doing: 'idle', radius: .5}];
  bodies.update(animals, {x: 0, y: 0}, .016); bodies.update(animals, {x: 0, y: 0}, .016);
  expect(loaded).toEqual(['/a/hen.glb']);
  await tick(); bodies.update(animals, {x: 0, y: 0}, .016); await tick(); bodies.update(animals, {x: 0, y: 0}, .016);
  expect(loaded).toEqual(['/a/hen.glb', '/a/cow.glb']);
  const shadows: any = scene.getObjectByName('animal shadows');
  expect(shadows.count).toBe(2);
  expect(scene.children.filter((o) => o !== shadows).map((o) => o.position.toArray())).toEqual([[5, 3, -2], [50, 3, -0]]);
  bodies.dispose();
  expect(scene.children).toHaveLength(0);
});

const land = (over: any = {}) => {
  const said: any[] = [], moves: string[] = [];
  let text = '';
  const w: any = {height: () => 0, open: () => true, solid: () => false, water: () => false, at: {x: 0, y: 0}, h: 8, t: 0, said, moves,
    player: () => w.at, hour: () => w.h, time: () => w.t, prompt: (o: any) => said.push(o), play: (m: string) => moves.push(m), keep: {load: () => text, save: (s: string) => { text = s; }}, ...over};
  return w;
};

it('does nothing with an empty list', () => {
  const kit = createAnimals({list: {who: []}, world: land()});
  kit.step(.1);
  expect(kit.animals).toEqual([]); expect(kit.solid(0, 0)).toBe(false); kit.dispose();
});

it('offers what was not done yet, plays the move, keeps the trust and grows it', () => {
  const world = land(), kit = createAnimals({list: {who: [{id: 'g', kind: 'goat', n: 1, home: [0, 1.5], r: .6, names: ['Dot']}]}, world});
  const go = (s: number) => { for (let i = 0; i < s * 10; i++) { world.t += .1; kit.step(.1); } };
  go(1);
  const first = world.said.at(-1);
  expect(first.name).toBe('Stroke Dot');
  expect(first.more.map((o: any) => o.name)).toEqual(['Feed Dot']);
  first.run(); go(.1);
  expect(world.said.at(-1).name).toBe('Feed Dot');
  world.said.at(-1).run();
  expect(world.moves).toEqual(['pet-animal', 'feed-hand']);
  expect(world.keep.load()).toContain('g:Dot');
  go(65);
  expect(world.said.at(-1).name).toBe('Stroke Dot');
  expect(kit.solid(kit.animals[0].x, kit.animals[0].y)).toBe(true);
});

// the counts of section 4 of the plan, PC
it('steps the full count in well under a frame', () => {
  const who = [['hen', 9], ['rooster', 1], ['chick', 5], ['cow', 4], ['calf', 1], ['pig', 3], ['sheep', 9], ['lamb', 2], ['goat', 4], ['kid', 1], ['duck', 5], ['goose', 3], ['horse', 3], ['donkey', 2], ['dog', 1], ['deer', 9], ['fawn', 3], ['bear', 1], ['cub', 1], ['fox', 2]]
    .map(([kind, n], i) => ({id: 'p' + i, kind, n, home: [(i % 5) * 60, Math.floor(i / 5) * 60], r: 20}));
  const world = land({h: 8}), kit = createAnimals({list: {who}, world});
  expect(kit.animals).toHaveLength(69);
  for (let i = 0; i < 60; i++) { world.t += .016; kit.step(.016); }
  const from = performance.now();
  for (let i = 0; i < 600; i++) { world.t += .016; world.at = {x: (i / 10) % 200, y: 0}; kit.step(.016); }
  const ms = (performance.now() - from) / 600;
  console.log(`one step, ${kit.animals.length} animals, without drawing and with a flat test ground: ${ms.toFixed(3)} ms`);
  expect(ms).toBeLessThan(8);
});
