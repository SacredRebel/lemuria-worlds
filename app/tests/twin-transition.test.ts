import {describe, expect, it} from 'vitest';
// @ts-expect-error plain ES module build script
import {VILLAGE} from '../scripts/assets/village-family-generator.mjs';
import {
  clearTwinEntry, crosswalk, entryType, lessonChapter, lessonFor, masterplanPhase, onTwinPage, parseTwinEntry, phaseMismatch,
  readTwinEntry, saveTwinEntry, TWIN_ENTRY_KEY, TWIN_MAP_URL, TWIN_PHASES, TWIN_TYPES, twinEntryQuery, twinReturnUrl, USE_LESSONS,
  type TwinEntry,
} from '../src/game/twin-transition';
import {fieldNoteTopics} from '../src/game/game-start';

// The village as the runtime manifest carries it: the generator's own `twin` record per building.
const village = (VILLAGE as {id: string; name: string; twin: {type: string; ids: string[]; phase: string}}[]).map((c) => ({id: c.id, name: c.name, twin: c.twin}));
const memory = () => { const m = new Map<string, string>(); return {getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), m}; };

describe('twin entry link', () => {
  it('reads a building, phase, type and context', () => {
    expect(parseTwinEntry('?twin=b001&phase=phase1&type=estate_home&from=walk')).toEqual({building: 'b001', phase: 'phase1', type: 'estate_home', from: 'walk'});
    expect(parseTwinEntry('twin=b105&phase=phase2')).toEqual({building: 'b105', phase: 'phase2', type: null, from: 'inspect'});
  });
  it('rejects anything off: no id, bad id, unknown phase, repeated keys, oversize', () => {
    for (const bad of ['', '?phase=phase1', '?twin=b001', '?twin=b1&phase=phase1', '?twin=B001&phase=phase1', '?twin=b001x&phase=phase1',
      '?twin=b001&phase=phase4', '?twin=b001&phase=PHASE1', '?twin=b001&twin=b002&phase=phase1', '?twin=b001&phase=phase1&phase=phase2',
      '?twin=../b001&phase=phase1', '?twin=b001&phase=phase1&x=' + 'a'.repeat(600)]) expect(parseTwinEntry(bad), bad).toBeNull();
  });
  it('drops an unknown or hostile type and context but keeps the building', () => {
    for (const t of ['castle', '__proto__', 'constructor', 'toString', '<script>', 'estate_home ']) expect(parseTwinEntry('?twin=b001&phase=phase1&type=' + encodeURIComponent(t))?.type).toBeNull();
    expect(parseTwinEntry('?twin=b001&phase=phase1&from=javascript:alert(1)')?.from).toBe('inspect');
  });
  it('round-trips through its own query form', () => {
    const e: TwinEntry = {building: 'b029', phase: 'existing', type: 'farm_stand', from: 'inside'};
    expect(parseTwinEntry(twinEntryQuery(e))).toEqual(e);
  });
  it('opens the matching masterplan phase', () => {
    expect(masterplanPhase('?twin=b001&phase=phase3')).toBe(3);
    expect(masterplanPhase('?twin=b001&phase=existing')).toBe(1);
    expect(masterplanPhase('?region=north-america')).toBeNull();
  });
});

describe('the way back to the map', () => {
  it('goes to the same building and phase on the fixed twin origin', () => {
    expect(twinReturnUrl({building: 'b001', phase: 'phase2', type: null, from: 'inspect'})).toBe(TWIN_MAP_URL + '?building=b001&scenario=phase2');
    expect(twinReturnUrl({building: 'b105', phase: 'phase3', type: 'visitor', from: 'inside'})).toBe(TWIN_MAP_URL + '?building=b105&scenario=phase3&enter=1');
  });
  it('can never point anywhere else, whatever the link carried', () => {
    for (const q of ['?twin=b001&phase=phase1&return=https://evil.example', '?twin=b001&phase=phase1&from=//evil.example']) {
      const url = new URL(twinReturnUrl(parseTwinEntry(q)!));
      expect(url.origin + url.pathname).toBe(TWIN_MAP_URL);
      expect([...url.searchParams.keys()].sort()).toEqual(['building', 'scenario']);
    }
  });
});

describe('crosswalk between the map and Worlds', () => {
  it('opens a walk-in experience only for a building id a generator recorded', () => {
    const shop = crosswalk({building: 'b118', phase: 'phase3', type: null, from: 'inspect'}, village);
    expect(shop).toMatchObject({kind: 'walk-in', short: 'shop-row', buildingPhase: 'phase3'});
    expect(shop.kind === 'walk-in' && parseTwinEntry(shop.path.split('?')[1])).toMatchObject({building: 'b118', phase: 'phase3', type: 'village_shop'});
    expect(crosswalk({building: 'b029', phase: 'phase1', type: null, from: 'inspect'}, village)).toMatchObject({kind: 'walk-in', short: 'farm-stand'});
    expect(crosswalk({building: 'b105', phase: 'phase2', type: null, from: 'inspect'}, village)).toMatchObject({kind: 'walk-in', short: 'visitor-centre'});
  });
  it('the recorded ids are the twin ids of the right types', () => {
    const ids = village.flatMap((v) => v.twin.ids);
    expect(ids).toEqual(['b029', 'b105', 'b115', 'b116', 'b117', 'b118', 'b119', 'b120', 'b121', 'b122']);
    for (const v of village) expect(Object.keys(TWIN_TYPES)).toContain(v.twin.type);
  });
  it('never presents a founding-estate home as one of the ten residence design studies', () => {
    for (const type of ['estate_home', 'cluster_home', 'adu', 'chalet', 'pod_home', 'farmworker']) {
      const w = crosswalk({building: 'b001', phase: 'phase1', type, from: 'inspect'}, village);
      expect(w.kind).toBe('design-studies');
      expect(JSON.stringify(w)).not.toMatch(/residence-|oak-court|\/worlds\/residences\?/);
    }
  });
  it('the type in the link cannot relabel a recorded building', () => {
    const e: TwinEntry = {building: 'b029', phase: 'phase1', type: 'estate_home', from: 'inspect'};
    const w = crosswalk(e, village);
    expect(w.kind).toBe('walk-in');
    expect(entryType(e, w, village)).toBe('farm_stand');
  });
  it('everything else stays on the map, also when the village did not load', () => {
    expect(crosswalk({building: 'b150', phase: 'phase3', type: 'solar', from: 'inspect'}, village).kind).toBe('twin-only');
    expect(crosswalk({building: 'b029', phase: 'phase1', type: null, from: 'inspect'}, null).kind).toBe('twin-only');
    expect(crosswalk({building: 'b029', phase: 'phase1', type: null, from: 'inspect'}, []).kind).toBe('twin-only');
  });
  it('knows when the chosen phase is earlier than the building', () => {
    expect(phaseMismatch('phase1', 'phase3')).toBe(true);
    expect(phaseMismatch('phase3', 'phase1')).toBe(false);
    expect(phaseMismatch('existing', 'phase1')).toBe(true);
    expect(phaseMismatch('phase2', 'phase2')).toBe(false);
  });
});

describe('contextual education', () => {
  it('every twin type teaches a field-note topic linked to one of the eight chapters', () => {
    const topics = fieldNoteTopics.map(([id]) => id as string);
    for (const type of Object.keys(TWIN_TYPES)) {
      const lesson = lessonFor(type)!;
      expect(lesson.text.length, type).toBeGreaterThan(40);
      expect(topics).toContain(lesson.topic);
      const ch = lessonChapter(lesson.topic)!;
      expect(ch.chapter).toBeGreaterThanOrEqual(1);
      expect(ch.chapter).toBeLessThanOrEqual(8);
      expect(ch.lesson).not.toBe('');
    }
  });
  it('covers houses, agriculture, energy, water, ecology, community and architecture', () => {
    expect(USE_LESSONS.residence.topic).toBe('architecture');
    expect(USE_LESSONS.agriculture.topic).toBe('soil');
    expect(USE_LESSONS.energy.topic).toBe('energy');
    expect(USE_LESSONS.water.topic).toBe('water');
    expect(USE_LESSONS.wellness.topic).toBe('biodiversity');
    expect(USE_LESSONS.community.topic).toBe('community');
    expect(lessonChapter('architecture')).toMatchObject({chapter: 5, chapterTitle: 'Learning'});
    expect(lessonChapter('water')).toMatchObject({chapter: 4, chapterTitle: 'Restoration'});
  });
  it('makes no medical, ceremonial or approval claim', () => {
    for (const l of Object.values(USE_LESSONS)) expect(l.text).not.toMatch(/\b(cure|heals you|sacred ceremony|approved|guaranteed|verified)\b/i);
    expect(lessonFor(null)).toBeNull();
    expect(lessonFor('__proto__')).toBeNull();
  });
});

describe('this tab remembers the visit', () => {
  it('saves, reads back and forgets, tolerating broken storage', () => {
    const s = memory();
    saveTwinEntry({building: 'b105', phase: 'phase2', type: 'visitor', from: 'walk'}, s);
    expect(readTwinEntry(s)).toEqual({building: 'b105', phase: 'phase2', type: 'visitor', from: 'walk'});
    s.m.set(TWIN_ENTRY_KEY, 'twin=evil&phase=phase2');
    expect(readTwinEntry(s)).toBeNull();
    clearTwinEntry(s);
    expect(readTwinEntry(s)).toBeNull();
    const broken = {getItem: () => { throw Error('blocked'); }, setItem: () => { throw Error('full'); }, removeItem: () => { throw Error('blocked'); }};
    expect(() => saveTwinEntry({building: 'b001', phase: 'phase1', type: null, from: 'inspect'}, broken)).not.toThrow();
    expect(readTwinEntry(broken)).toBeNull();
    expect(() => clearTwinEntry(broken)).not.toThrow();
    expect(readTwinEntry(null)).toBeNull();
  });
  it('offers the way back only on the proposal pages', () => {
    for (const p of ['/worlds/black-mountain', '/worlds/village', '/worlds/residences', '/worlds/residences/oak-court']) expect(onTwinPage(p)).toBe(true);
    for (const p of ['/', '/portal', '/worlds', '/worlds/future-earth', '/worlds/villages', '/account']) expect(onTwinPage(p)).toBe(false);
  });
  it('the four phases are the twin scenarios in order', () => expect(TWIN_PHASES.map((p) => p.id)).toEqual(['existing', 'phase1', 'phase2', 'phase3']));
});
