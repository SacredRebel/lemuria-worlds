import {describe, it, expect} from 'vitest';
import type {ResidenceRoom} from '../src/worlds/residences/residence-walk';
import {freshDiscovery, placeSummary, recordVisit, settleDiscovery, type DiscoveryState, type PlaceProgress} from '../src/game/place-interactions';

// L61-03 counterexample: account A finds one of two rooms, the traveller switches to account B while
// standing in the other room, and storage is unavailable. B must start from B's own progress, never A's.
const rooms: ResidenceRoom[] = [['Living hall', 'living'], ['Bedroom wing', 'sleep']].map(([name, use], i) => ({name, use, level: 0, rect: {x0: i, x1: i + 1, z0: 0, z1: 1}, spot: [i + 0.5, 0, 0.5]} as ResidenceRoom));
const place = 'oak-court';
const denied = () => null; // storage unavailable: no saved copy can be written or read
const empty = (): PlaceProgress => Object.create(null);

describe('place discovery is scoped to the signed-in traveller', () => {
  const a: DiscoveryState = settleDiscovery(freshDiscovery('acct-a', empty), 'acct-a', denied, place, {room: 'Living hall', inside: true}, rooms, empty);

  it('records account A as usual', () => {
    expect(placeSummary(a.progress, place, rooms)).toMatchObject({found: 1, total: 2, complete: false});
    expect(a.announce).toEqual({kind: 'room', room: 'Living hall'});
  });

  it('does not carry A\'s rooms into B when storage is denied (switch before the reset settles)', () => {
    // React runs the visit before the scope reset lands: the state passed in is still A's.
    const b = settleDiscovery(a, 'acct-b', denied, place, {room: 'Bedroom wing', inside: true}, rooms, empty);
    expect(b.scope).toBe('acct-b');
    expect(b.progress[place]?.rooms).toEqual(['Bedroom wing']);
    expect(placeSummary(b.progress, place, rooms)).toMatchObject({found: 1, total: 2, complete: false});
    expect(b.announce).toEqual({kind: 'room', room: 'Bedroom wing'});
    // and A's state object is untouched
    expect(a.progress[place]?.rooms).toEqual(['Living hall']);
  });

  it('never announces a stale event from another scope', () => {
    const quiet = settleDiscovery(a, 'guest', denied, place, {room: null, inside: false}, rooms, empty);
    expect(quiet).toMatchObject({scope: 'guest', announce: null});
    expect(placeSummary(quiet.progress, place, rooms).found).toBe(0);
  });

  it('uses the saved copy for the current scope when storage works', () => {
    const saved: PlaceProgress = {[place]: {entered: true, rooms: ['Living hall', 'Bedroom wing']}};
    const b = settleDiscovery(a, 'acct-b', () => ({progress: saved, events: [{kind: 'complete', rooms: 2}]}), place, {room: 'Bedroom wing', inside: true}, rooms, empty);
    expect(b).toMatchObject({scope: 'acct-b', progress: saved, announce: {kind: 'complete', rooms: 2}});
  });

  it('keeps the same state object when nothing changed in the same scope', () => {
    expect(settleDiscovery(a, 'acct-a', denied, place, {room: 'Living hall', inside: true}, rooms, empty)).toBe(a);
    expect(settleDiscovery(a, 'acct-a', () => ({progress: {}, events: []}), place, {room: 'Living hall', inside: true}, rooms, empty)).toBe(a);
  });

  it('freshDiscovery starts a scope with no announcement', () => {
    expect(freshDiscovery('acct-b', empty)).toEqual({scope: 'acct-b', progress: {}, announce: null});
  });
});

// L63-L03-01, -02 and -03: three counterexamples from the independent acceptance lane.
describe('place discovery keeps every room the same traveller found', () => {
  type Visit = (p: PlaceProgress) => {progress: PlaceProgress; events: unknown[]};
  const disk = (start: PlaceProgress) => { let saved = start; const stored = ((visit: Visit) => { const r = visit(saved); saved = r.progress; return r; }) as Parameters<typeof settleDiscovery>[2]; return {stored, read: () => saved}; };
  const go = (s: DiscoveryState, scope: string, stored: Parameters<typeof settleDiscovery>[2], room: string) => settleDiscovery(s, scope, stored, place, {room, inside: true}, rooms, empty);

  it('shows a room another tab saved, even when this visit finds nothing new', () => {
    const one = go(freshDiscovery('acct-a', empty), 'acct-a', disk(empty()).stored, 'Living hall');
    const other = disk({[place]: {entered: true, rooms: ['Living hall', 'Bedroom wing']}});
    expect(placeSummary(go(one, 'acct-a', other.stored, 'Living hall').progress, place, rooms)).toMatchObject({found: 2, complete: true});
  });
  it('writes rooms found while storage was refused as soon as it recovers', () => {
    const a = go(freshDiscovery('acct-a', empty), 'acct-a', denied, 'Living hall'), back = disk(empty());
    const b = go(a, 'acct-a', back.stored, 'Bedroom wing');
    expect(placeSummary(b.progress, place, rooms).found).toBe(2);
    expect(placeSummary(back.read(), place, rooms).found).toBe(2);
    expect(b.announce).toEqual({kind: 'complete', rooms: 2});
  });
  it('never writes one account\'s unsaved rooms into another account', () => {
    const a = go(freshDiscovery('acct-a', empty), 'acct-a', denied, 'Living hall'), b = disk(empty());
    go(a, 'acct-b', b.stored, 'Bedroom wing');
    expect(b.read()[place].rooms).toEqual(['Bedroom wing']);
  });
  it('treats a place named like an object method as a new place', () => {
    const p = recordVisit(empty(), place, {room: 'Living hall', inside: true}, rooms).progress;
    expect(placeSummary(p, 'constructor', rooms)).toMatchObject({found: 0, entered: false});
    expect(recordVisit(p, 'constructor', {room: 'Living hall', inside: true}, rooms).progress.constructor).toEqual({entered: true, rooms: ['Living hall']});
  });
});
