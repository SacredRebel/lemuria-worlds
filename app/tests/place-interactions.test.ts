import {describe, it, expect, beforeEach, beforeAll} from 'vitest';
// @ts-expect-error plain ES module build script
import {CONCEPTS, writeGlb} from '../scripts/assets/residence-family-generator.mjs';
// @ts-expect-error plain ES module build script
import {parseGlb} from '../scripts/assets/glb-audit.mjs';
import {readInteraction, residenceWorld, restingWalk, roomAt, walkRoute, type ResidenceInteraction, type ResidenceRoom, type WalkState} from '../src/worlds/residences/residence-walk';
import {
  DOOR, closedDoor, decodePlaceProgress, doorAngle, doorDistance, doorMoves, floorAt, nearestPasser, stepDoors, encodePlaceProgress, interiorRooms, isInterior, nextTourStop,
  placeKinds, placeProgressKey, placeSummary, placeVerbs, readPlaceProgress, recordVisit, stepDoor, updatePlaceProgress, validPlaceId, wayfindingLine,
  type DoorLike, type PlaceProgress,
} from '../src/game/place-interactions';

const door: DoorLike = {name: 'front', position: [0, 0, 0], normal: [0, 1], width: 1, level: 0, interaction: 'enter'};
const rooms = (names: [string, string][]): ResidenceRoom[] => names.map(([name, use], i) => ({name, use, level: 0, rect: {x0: i, x1: i + 1, z0: 0, z1: 1}, spot: [i + 0.5, 0, 0.5]}));
const house = rooms([['Hearth', 'living'], ['Kitchen', 'kitchen'], ['Court', 'court']]);

describe('place kinds', () => {
  it('lets every kind be observed and only buildings be entered', () => {
    for (const k of placeKinds) expect(placeVerbs(k)).toContain('observe');
    expect(placeVerbs('barn')).toContain('enter');
    expect(placeVerbs('greenhouse')).toContain('tour');
    expect(placeVerbs('creek')).not.toContain('enter');
    expect(placeVerbs('trail')).toEqual(['follow', 'observe']);
  });
});

describe('doors', () => {
  it('reads all three contract generations as one rule', () => {
    expect(doorMoves(door)).toBe(true);
    expect(doorMoves({...door, interaction: 'outside'})).toBe(false);
    expect(doorMoves({...door, leaf: 'none'})).toBe(false);
    expect(doorMoves({...door, interaction: 'outside', leaf: 'sliding'})).toBe(true);
    expect(doorMoves({...door, dynamic: false})).toBe(false);
    expect(doorMoves({...door, interaction: 'outside', dynamic: true})).toBe(true);
  });

  it('measures distance to the opening, not to its centre', () => {
    expect(doorDistance(door, {x: 0.4, z: 0})).toBeCloseTo(0);
    expect(doorDistance(door, {x: 0.5, z: 2})).toBeCloseTo(2);
    expect(doorDistance(door, {x: 3.5, z: 0})).toBeCloseTo(3);
  });

  it('opens on approach, holds open in the hysteresis band, closes when left or on another floor', () => {
    let s = closedDoor();
    s = stepDoor(door, s, {x: 0, z: 5}, 0, 1);
    expect(s.open).toBe(0);
    for (let i = 0; i < 30; i++) s = stepDoor(door, s, {x: 0, z: 2}, 0, 1 / 30);
    expect(s.open).toBe(1);
    expect(doorAngle(s)).toBeCloseTo(Math.PI * 0.55);
    s = stepDoor(door, s, {x: 0, z: (DOOR.openAt + DOOR.closeAt) / 2}, 0, 0.1);
    expect(s.wantOpen).toBe(true);
    s = stepDoor(door, s, {x: 0, z: 0}, 1, 0.3);
    expect(s.wantOpen).toBe(false);
    expect(s.open).toBeCloseTo(0.5);
    expect(stepDoor(door, s, {x: 0, z: 9}, 0, NaN).open).toBeCloseTo(0.5);
    expect(stepDoor({...door, leaf: 'none'}, closedDoor(), {x: 0, z: 99}, 0, 0).open).toBe(1);
  });
});

describe('doors shared by several people', () => {
  const far = {x: 0, z: 20}, run = (others: {level: number; x: number; z: number}[], s = closedDoor()) => { for (let i = 0; i < 30; i++) s = stepDoor(door, s, far, 0, 1 / 30, others); return s; };
  it('opens for someone else while the player is far away, and closes when they have gone', () => {
    const open = run([{level: 0, x: 0, z: 1}]);
    expect(open.open).toBe(1);
    expect(run([{level: 0, x: 0, z: 9}], open).open).toBe(0);
    expect(run([], open).open).toBe(0);
  });
  it('opens fully and shuts again for someone who walks through, however slowly the pictures come', () => {
    const through = (frame: number, told = frame) => { let s = closedDoor(), most = 0; for (let t = 0; t < 14; t += frame) { s = stepDoors([{...door, name: 'd'}], {d: s}, far, 0, told, false, [{level: 0, x: 0, z: -6 + 1.7 * t}]).d; most = Math.max(most, s.open); } return [most, s.open]; };
    for (const frame of [1 / 30, .25, .5, 1, 1.5, 2]) expect(through(frame), frame + ' s').toEqual([1, 0]);
    expect(through(1.5, .25)[0]).toBeLessThan(1); // what a door saw when it was told of a quarter second at most
  });
  it('stays shut for someone on another floor', () => expect(run([{level: 1, x: 0, z: 0}]).open).toBe(0));
  it('two screens agree: whoever is "me", the same people give the same door', () => {
    const a = {level: 0, x: 0, z: 1.5}, b = {level: 0, x: 0, z: 12}, step = (me: typeof a, other: typeof a) => stepDoors([door], {}, me, me.level, 0.2, false, [other]);
    expect(step(a, b)).toEqual(step(b, a));
  });
  it('swings away from the nearest person on the door\'s own floor', () => {
    const near = {level: 0, x: 0, z: -1};
    expect(nearestPasser(door, [{level: 0, x: 0, z: 5}, near, {level: 1, x: 0, z: 0}])).toBe(near);
    expect(nearestPasser(door, [{level: 1, x: 0, z: 0}])).toBeNull();
  });
  it('finds the floor from a height', () => { const levels = [{y: 0}, {y: 3.2}]; expect([0.2, 1.5, 1.7, 3.3].map((y) => floorAt(levels, y))).toEqual([0, 0, 1, 1]); });
});

describe('room discovery', () => {
  it('records entry, each interior room once, and completion', () => {
    let p: PlaceProgress = {};
    let r = recordVisit(p, 'oak-court', {room: null, inside: false}, house);
    expect(r.events).toEqual([]);
    expect(r.progress).toBe(p);
    r = recordVisit(p, 'oak-court', {room: 'Hearth', inside: true}, house); p = r.progress;
    expect(r.events).toEqual([{kind: 'entered'}, {kind: 'room', room: 'Hearth'}]);
    expect(recordVisit(p, 'oak-court', {room: 'Hearth', inside: true}, house).events).toEqual([]);
    expect(recordVisit(p, 'oak-court', {room: 'Court', inside: false}, house).events).toEqual([]);
    r = recordVisit(p, 'oak-court', {room: 'Kitchen', inside: true}, house); p = r.progress;
    expect(r.events).toEqual([{kind: 'room', room: 'Kitchen'}, {kind: 'complete', rooms: 2}]);
    expect(placeSummary(p, 'oak-court', house)).toEqual({found: 2, total: 2, entered: true, complete: true});
  });

  it('ignores rooms a place does not have and invalid place ids', () => {
    const p = recordVisit({}, 'oak-court', {room: 'Vault', inside: false}, house).progress;
    expect(p).toEqual({});
    expect(recordVisit({}, '../evil', {room: 'Hearth', inside: true}, house).progress).toEqual({});
    expect(recordVisit({}, '__proto__', {room: 'Hearth', inside: true}, house).progress).toEqual({});
    expect(validPlaceId('long-bench')).toBe(true);
  });

  it('plans the tour to the nearest undiscovered room on the same floor and words the wayfinding', () => {
    const upper: ResidenceRoom = {name: 'Loft', use: 'bedroom', level: 1, rect: {x0: 0, x1: 1, z0: 0, z1: 1}, spot: [0.1, 3, 0.1]};
    const all = [...house, upper];
    expect(nextTourStop(all, [], {level: 0, x: 1.6, z: 0.5})?.name).toBe('Kitchen');
    expect(nextTourStop(all, ['Hearth', 'Kitchen'], {level: 0, x: 0, z: 0})?.name).toBe('Loft');
    expect(nextTourStop(all, ['Hearth', 'Kitchen', 'Loft'], {level: 0, x: 0, z: 0})).toBeNull();
    const p = recordVisit({}, 'oak-court', {room: 'Hearth', inside: true}, all).progress;
    expect(wayfindingLine('Oak Court', placeSummary(p, 'oak-court', all), nextTourStop(all, p['oak-court'].rooms, {level: 0, x: 0, z: 0})))
      .toBe('Oak Court: 1 of 3 rooms discovered · next: Kitchen');
  });
});

describe('saving on this device', () => {
  const store = new Map<string, string>();
  (globalThis as {localStorage?: unknown}).localStorage = {getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v)};
  beforeEach(() => store.clear());

  it('round-trips and drops tampered or oversized data', () => {
    const p = recordVisit({}, 'oak-court', {room: 'Hearth', inside: true}, house).progress;
    expect(decodePlaceProgress(encodePlaceProgress(p))).toEqual(p);
    const bad = decodePlaceProgress(JSON.stringify({'oak-court': {entered: 'yes', rooms: ['Hearth', 'Hearth', '<script>', 7]}, 'BAD ID': {entered: true}, __proto__: {x: 1}}));
    expect({...bad}).toEqual({'oak-court': {entered: true, rooms: ['Hearth']}});
    expect(decodePlaceProgress('[1]')).toEqual({});
    expect(decodePlaceProgress('{')).toEqual({});
    expect(decodePlaceProgress('x'.repeat(20000))).toEqual({});
  });

  it('keeps guest and account progress apart', () => {
    expect(updatePlaceProgress('guest', (p) => recordVisit(p, 'oak-court', {room: 'Hearth', inside: true}, house).progress)).toBe(true);
    expect(readPlaceProgress('guest')['oak-court'].rooms).toEqual(['Hearth']);
    expect(readPlaceProgress('user-a')).toEqual({});
    expect(localStorage.getItem(placeProgressKey('guest'))).toContain('Hearth');
    expect(localStorage.getItem('playground:sanctuary-campaign:v1:guest')).toBeNull();
  });
});

// Every founding residence, read back from its exported GLB: a tour walked with the real integrator from the
// entry discovers every reachable interior room, and the front door opens as the traveller passes through it.
type Concept = {id: string};
describe('guided tour through every generated residence', () => {
  for (const c of CONCEPTS as Concept[]) it(c.id, () => {
    const ix = readInteraction(parseGlb(writeGlb(c, 0).bytes).json) as ResidenceInteraction;
    const w = residenceWorld(ix);
    let state: WalkState = restingWalk({level: 0, p: {x: ix.markers.entry[0], z: ix.markers.entry[2]}});
    let progress: PlaceProgress = {}, doorState = closedDoor(), doorOpened = false;
    const front = ix.doors[0];
    const tourable = interiorRooms(ix).filter((r) => r.spot);
    for (let stop = 0; stop < tourable.length + 2; stop++) {
      const p0 = state.loco.position;
      const next = nextTourStop(ix.rooms, progress[c.id]?.rooms ?? [], {level: state.level, x: p0.x, z: p0.z});
      if (!next) break;
      const walk = walkRoute(w, state, {level: next.level, p: {x: next.spot![0], z: next.spot![2]}});
      expect(walk.planned, `${c.id}: route to ${next.name}`).toBe(true);
      for (const f of walk.trace) {
        doorState = stepDoor(front, doorState, f, f.level, 1 / 30);
        if (doorState.open > 0.9) doorOpened = true;
        const room = roomAt(ix, f.level, f);
        progress = recordVisit(progress, c.id, {room: room?.name ?? null, inside: !!room && isInterior(room)}, ix.rooms).progress;
      }
      state = walk.state;
      const here = roomAt(ix, state.level, state.loco.position);
      progress = recordVisit(progress, c.id, {room: here?.name ?? null, inside: !!here && isInterior(here)}, ix.rooms).progress;
      expect(progress[c.id]?.rooms, `${c.id}: standing at ${next.name}'s spot discovers it`).toContain(next.name);
    }
    const s = placeSummary(progress, c.id, ix.rooms);
    expect(s.entered).toBe(true);
    expect(s.found).toBe(s.total);
    if (doorMoves(front)) expect(doorOpened, `${c.id}: front door opened on the way in`).toBe(true);
  });
});

// ---- L59-B: entrances and exits, contextual information, whole tours, every door at once ----------------------
import {doorways, doorwaySides, roomInsight, roomInsights, tourPlan, waysOut} from '../src/game/place-interactions';
import {fieldNoteTopics} from '../src/game/game-start';
// @ts-expect-error plain ES module build script
import {VILLAGE} from '../scripts/assets/village-family-generator.mjs';

describe('doorways, entrances and exits (all ten residences and the three village buildings, from their GLBs)', () => {
  const built: [string, ResidenceInteraction][] = [];
  beforeAll(() => {
    for (const c of [...CONCEPTS, ...VILLAGE]) built.push([c.id, readInteraction(parseGlb(writeGlb(c, 0).bytes).json)!]);
  });

  it('names every doorway from the place\'s own rooms, with exactly one front door', () => {
    expect(built.length).toBe(13);
    for (const [id, ix] of built) {
      const ways = doorways(ix);
      expect(ways.length, id).toBe(ix.doors.length);
      expect(ways.filter((w) => w.label.startsWith('Front door')).length, id).toBe(1);
      const names = new Set(ix.rooms.map((r) => r.name));
      for (const w of ways) {
        expect(w.label, id).not.toMatch(/undefined|null/);
        // Every room a label names is one the place really has.
        for (const part of w.label.replace(/^(Front door|Entrance|To the|Doorway to the)\s*/, '').split(/ ↔ | from the |^to the /)) if (part && part !== 'outside' && !part.startsWith('Inner')) expect(names.has(part.replace(/^to the /, '')), id + ': ' + w.label).toBe(true);
      }
    }
  });

  it('the front door leads from outside into an interior room, and its outside spot is not inside', () => {
    for (const [id, ix] of built) {
      const front = ix.doors.find((d) => d.interaction === 'enter')!, side = doorwaySides(ix, front);
      expect(side.in && isInterior(side.in), id).toBe(true);
      expect(side.out === null || !isInterior(side.out), id).toBe(true);
      const w = doorways(ix).find((x) => x.kind === 'entrance')!;
      const beyond = roomAt(ix, 0, {x: w.outside[0], z: w.outside[2]});
      expect(beyond === null || !isInterior(beyond), id).toBe(true);
    }
  });

  it('every way out is walkable from deep inside, nearest first, and leaves the building', () => {
    for (const [id, ix] of built) {
      const world = residenceWorld(ix), deepest = interiorRooms(ix).filter((r) => r.level === 0 && r.spot).at(-1)!;
      const from = {level: 0, x: deepest.spot![0], z: deepest.spot![2]};
      const out = waysOut(ix, from);
      expect(out.length, id).toBeGreaterThan(0);
      expect(out.every((w) => w.kind !== 'between'), id).toBe(true);
      const d = (w: typeof out[number]) => Math.hypot(w.position[0] - from.x, w.position[2] - from.z) + (w.level ? 1000 : 0);
      for (let i = 1; i < out.length; i++) expect(d(out[i]), id).toBeGreaterThanOrEqual(d(out[i - 1]));
      const nearest = out[0], dest = {level: nearest.level, p: {x: nearest.outside[0], z: nearest.outside[2]}};
      const s: WalkState = restingWalk({level: 0, p: {x: from.x, z: from.z}});
      const route = walkRoute(world, s, dest);
      expect(route, id + ' → ' + nearest.label).not.toBeNull();
      const there = roomAt(ix, nearest.level, dest.p);
      expect(there === null || !isInterior(there), id + ' ends outside').toBe(true);
    }
  });

  it('plans the whole tour in walking order, matching nextTourStop one stop at a time', () => {
    for (const [id, ix] of built) {
      const from = {level: 0, x: ix.markers.entry[0], z: ix.markers.entry[2]};
      const plan = tourPlan(ix.rooms, [], from);
      expect(plan.map((r) => r.name).sort(), id).toEqual(interiorRooms(ix).filter((r) => r.spot).map((r) => r.name).sort());
      expect(plan[0], id).toBe(nextTourStop(ix.rooms, [], from));
      expect(tourPlan(ix.rooms, plan.map((r) => r.name), from), id).toEqual([]);
      // Discovered rooms are never planned again.
      expect(tourPlan(ix.rooms, [plan[0].name], from).map((r) => r.name), id).not.toContain(plan[0].name);
    }
  });

  it('has contextual information for every room use the generators write, each pointing to a real field note', () => {
    const topics = new Set<string>(fieldNoteTopics.map(([id]) => id));
    for (const [id, ix] of built) for (const r of ix.rooms) expect(roomInsight(r), id + ': ' + r.use).not.toBeNull();
    for (const [use, info] of Object.entries(roomInsights)) {
      expect(topics.has(info.topic), use).toBe(true);
      expect(info.text.length, use).toBeLessThan(240);
      // General design ideas only: no numbers that would read as a measured claim, no reward language.
      expect(info.text, use).not.toMatch(/\d|%|XP|token|reward|verified|certified/i);
    }
    expect(roomInsight({use: 'mystery'})).toBeNull();
    expect(roomInsight({use: '__proto__'})).toBeNull();
    expect(roomInsight({use: 'constructor'})).toBeNull();
    expect(roomInsight(null)).toBeNull();
  });
});

describe('every door at once', () => {
  const b: DoorLike = {...door, name: 'inner', position: [10, 0, 0], interaction: 'pass'};
  const terrace: DoorLike = {...door, name: 'terrace', position: [20, 0, 0], interaction: 'outside'};
  it('steps each door by name; open thresholds are always open', () => {
    let s = stepDoors([door, b, terrace], {}, {x: 0, z: 1}, 0, 0.3);
    expect(s.front.open).toBeCloseTo(0.5); expect(s.inner.open).toBe(0); expect(s.terrace.open).toBe(1);
    s = stepDoors([door, b, terrace], {...s, ghost: closedDoor()}, {x: 0, z: 1}, 0, 0.3);
    expect(s.front.open).toBeCloseTo(1); expect('ghost' in s).toBe(false);
  });
  it('snaps instead of swinging under reduced motion, with the same rule', () => {
    let s = stepDoors([door], {}, {x: 0, z: 1}, 0, 0.016, true);
    expect(s.front).toEqual({open: 1, wantOpen: true});
    s = stepDoors([door], s, {x: 0, z: DOOR.closeAt - 0.1}, 0, 0.016, true);
    expect(s.front.open).toBe(1);
    s = stepDoors([door], s, {x: 0, z: DOOR.closeAt + 0.1}, 0, 0.016, true);
    expect(s.front).toEqual({open: 0, wantOpen: false});
  });
});
