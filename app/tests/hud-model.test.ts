import {describe, expect, it} from 'vitest';
import {bearing, decodeJourneyState, hasSavedJourney, joystickVector, journeyKey, markNoticesRead, pushNotice, readJourneyState, searchHud, stepToward, unreadCount, validPosition, writeJourneyState} from '../src/game/hud/hud-model';
import {campaignKey} from '../src/game/sanctuary-campaign';

function memory(): Storage {
  const m = new Map<string, string>();
  return {getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: k => void m.delete(k), clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size; }};
}

describe('saved journey state', () => {
  it('round-trips a valid courtyard position per scope', () => {
    const s = memory();
    expect(writeJourneyState(s, 'a', {world: 'sanctuary-courtyard', position: {x: -4, z: -1}, hud: 'minimal'}, 5)).toBe(true);
    expect(readJourneyState(s, 'a')).toEqual({version: 1, world: 'sanctuary-courtyard', position: {x: -4, z: -1}, hud: 'minimal', savedAt: 5});
    expect(readJourneyState(s, 'b')).toBeNull();
    expect(journeyKey('a')).not.toBe(journeyKey('b'));
  });
  it('rejects positions out of bounds, in the basin, non-finite or tampered state', () => {
    expect(validPosition({x: 9, z: 0})).toBe(false);
    expect(validPosition({x: 0, z: 2.8})).toBe(false);
    expect(validPosition({x: NaN, z: 0})).toBe(false);
    expect(validPosition({x: 0, z: 0})).toBe(true);
    const s = memory();
    expect(writeJourneyState(s, 'a', {world: 'sanctuary-courtyard', position: {x: 0, z: 2.8}, hud: 'full'})).toBe(false);
    expect(decodeJourneyState(JSON.stringify({version: 1, world: 'elsewhere', position: {x: 0, z: 0}, hud: 'full', savedAt: 1}))).toBeNull();
    expect(decodeJourneyState(JSON.stringify({version: 2, world: 'sanctuary-courtyard', position: {x: 0, z: 0}, hud: 'full', savedAt: 1}))).toBeNull();
    expect(decodeJourneyState(JSON.stringify({version: 1, world: 'sanctuary-courtyard', position: {x: 0, z: 0}, hud: 'loud', savedAt: 1}))).toBeNull();
    expect(decodeJourneyState('{not json')).toBeNull();
    expect(decodeJourneyState('x'.repeat(600))).toBeNull();
  });
  it('treats a saved campaign or a saved position as a resumable journey', () => {
    const s = memory();
    expect(hasSavedJourney(s, 'guest')).toBe(false);
    s.setItem(campaignKey('guest'), '{}');
    expect(hasSavedJourney(s, 'guest')).toBe(true);
    expect(hasSavedJourney({getItem: () => { throw Error('blocked'); }}, 'guest')).toBe(false);
  });
});

describe('HUD search and notices', () => {
  const items = [
    {id: 'water', label: 'Water sanctuary', kind: 'destination' as const, keywords: 'watershed'},
    {id: 'fe', label: 'Future Earth', kind: 'experience' as const},
    {id: 'garden', label: 'Living gardens', kind: 'destination' as const, keywords: 'soil'},
  ];
  it('matches every token across label, kind and keywords', () => {
    expect(searchHud('water', items).map(i => i.id)).toEqual(['water']);
    expect(searchHud('SOIL dest', items).map(i => i.id)).toEqual(['garden']);
    expect(searchHud('   ', items)).toEqual([]);
    expect(searchHud('<future> "earth"', items).map(i => i.id)).toEqual(['fe']);
  });
  it('records each real event once and counts unread', () => {
    let list = pushNotice([], 'p1', 'Discovered', 1);
    list = pushNotice(list, 'p1', 'Discovered again', 2);
    list = pushNotice(list, 'p2', 'Plot restored', 3);
    expect(list.map(n => n.id)).toEqual(['p2', 'p1']);
    expect(unreadCount(list)).toBe(2);
    expect(unreadCount(markNoticesRead(list))).toBe(0);
    let many: ReturnType<typeof pushNotice> = [];
    for (let i = 0; i < 30; i++) many = pushNotice(many, 'n' + i, 't', i);
    expect(many).toHaveLength(20);
  });
});

describe('joystick and auto-walk', () => {
  it('maps screen offsets to bounded world directions with a dead zone', () => {
    expect(joystickVector(2, 2, 50)).toEqual({x: 0, z: 0, magnitude: 0});
    const up = joystickVector(0, -50, 50);
    expect(up.z).toBeCloseTo(-1); expect(up.magnitude).toBe(1);
    const far = joystickVector(300, 0, 50);
    expect(far.x).toBeCloseTo(1); expect(far.magnitude).toBe(1);
    expect(joystickVector(NaN, 0, 50).magnitude).toBe(0);
    expect(joystickVector(10, 0, 0).magnitude).toBe(0);
  });
  it('steps toward a target in bounded strides and stops on arrival', () => {
    const step = stepToward({x: 0, z: 0}, {x: 5, z: 0}, 0.35)!;
    expect(step.x).toBeCloseTo(0.35); expect(step.z).toBe(0);
    expect(stepToward({x: 4.5, z: 0}, {x: 5, z: 0})).toBeNull();
    expect(stepToward({x: 0, z: 0}, {x: NaN, z: 0})).toBeNull();
  });
  it('labels destinations with compass bearings', () => {
    expect(bearing({x: 0, z: 0}, {x: 0, z: -5}).label).toBe('North');
    expect(bearing({x: 0, z: 0}, {x: 5, z: 5}).label).toBe('South-east');
    expect(bearing({x: 0, z: 0}, {x: 0.5, z: 0}).label).toBe('Here');
  });
});
