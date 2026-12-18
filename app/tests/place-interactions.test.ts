import {describe, it, expect, beforeEach} from 'vitest';
// @ts-expect-error plain ES module build script
import {CONCEPTS, writeGlb} from '../scripts/assets/residence-family-generator.mjs';
// @ts-expect-error plain ES module build script
import {parseGlb} from '../scripts/assets/glb-audit.mjs';
import {readInteraction, residenceWorld, restingWalk, roomAt, walkRoute, type ResidenceInteraction, type ResidenceRoom, type WalkState} from '../src/worlds/residences/residence-walk';
import {
  DOOR, closedDoor, decodePlaceProgress, doorAngle, doorDistance, doorMoves, encodePlaceProgress, interiorRooms, isInterior, nextTourStop,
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
