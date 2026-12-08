import {describe, expect, it} from 'vitest';
import {catalog, designActivities, designActivity, flowOf, briefFor} from '../src/game/living-earth/activities';
import {evaluate, finish, hint, landmarkCell, newDesign, observe, place, refusal, remove, setTitle, undo, type DesignActivity, type DesignState} from '../src/game/living-earth/design';
import {at, n4} from '../src/game/living-earth/grid';
import {cardIds, cards, CARDS_GOAL, landmarkIds} from '../src/game/living-earth/knowledge';
import {decodeSave, emptySave, encodeSave, livingEarthKey, MAX_SAVE, readSave, record, resume, writeSave, type LivingEarthSave} from '../src/game/living-earth/progress';
import {entries, entryStatus, gardenStatus} from '../src/game/living-earth/hub';
import {decodeCampaign} from '../src/game/sanctuary-campaign';
import {fieldChecks} from '../src/game/field-missions';

/** Play like a player who follows every hint: act when asked, place or clear what is suggested. */
function play(a: DesignActivity, s: DesignState, steps = 80, onStep?: (s: DesignState) => void) {
  for (let k = 0; k < steps; k++) {
    const h = hint(a, catalog, s);
    if (!h) break;
    if (h.kind === 'action') {
      const goal = a.objectives.find(o => !o.check(s.board, {flags: new Set(s.flags), title: s.title, seed: s.seed}).met)!;
      s = goal.action === 'observe' ? observe(a, catalog, s, 0).state : setTitle(a, catalog, s, 'Practice land');
    } else if (h.kind === 'place') s = place(a, catalog, s, h.cell!, h.item!).state;
    else if (h.kind === 'remove') s = remove(a, catalog, s, h.cell!).state;
    else throw Error(a.id + ' stuck: ' + h.text);
    onStep?.(s);
  }
  return s;
}
const memory = () => { const m = new Map<string, string>(); return {getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m}; };
const keysDeep = (v: unknown): string[] => (v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => [k, ...keysDeep(x)]) : []);

describe('Living Earth design activities', () => {
  it('has six design activities with unique ids, goals and a landmark each', () => {
    expect(designActivities.map(a => a.id)).toEqual(['watershed', 'habitat', 'food-forest', 'home', 'gathering', 'creative']);
    for (const a of designActivities) {
      expect(a.objectives.length).toBeGreaterThanOrEqual(3);
      expect(new Set(a.objectives.map(o => o.id)).size).toBe(a.objectives.length);
      for (const id of a.palette) expect(catalog[id]?.id).toBe(id);
    }
    expect(new Set(landmarkIds).size).toBe(6);
  });

  it('rebuilds the same land from a seed and a different land from another seed', () => {
    for (const a of designActivities) expect(a.generate(42)).toEqual(a.generate(42));
    const differs = designActivities.filter(a => JSON.stringify(a.generate(1)) !== JSON.stringify(a.generate(2))).map(a => a.id);
    expect(differs).toEqual(expect.arrayContaining(['watershed', 'habitat', 'food-forest', 'home', 'gathering']));
    expect(briefFor(1).text).not.toBe(briefFor(2).text);
  });

  it('every land can be finished from start to completion by following hints (40 seeds each)', () => {
    for (const a of designActivities) for (let seed = 1; seed <= 40; seed++) {
      const s = play(a, newDesign(a, seed));
      const ev = evaluate(a, catalog, s);
      expect(ev.allMet, a.id + ' seed ' + seed + ': ' + ev.results.filter(r => !r.met).map(r => r.detail).join(' / ')).toBe(true);
      expect(ev.spent).toBeLessThanOrEqual(a.budget);
      const done = finish(a, catalog, s);
      expect(done.error).toBeNull();
      expect(done.state.complete).toBe(true);
    }
  });

  it('records checkpoints in the order goals are first met', () => {
    for (const a of designActivities) {
      const s = play(a, newDesign(a, 7));
      expect([...s.checkpoints].sort()).toEqual(a.objectives.map(o => o.id).sort());
    }
  });

  it('refuses finishing early, over budget, on fixed cells and against element rules — with a reason', () => {
    const w = designActivity('watershed')!;
    let s = newDesign(w, 3);
    expect(finish(w, catalog, s).error).toMatch(/still open/);
    const creek = s.board.cells.findIndex(c => c.base === 'creek');
    expect(place(w, catalog, s, creek, 'grass').error).toMatch(/stays/);
    const high = s.board.cells.findIndex((c, i) => c.base === 'soil' && i < s.board.w);
    expect(place(w, catalog, s, high, 'raingarden').error).toMatch(/low ground/);
    const soil = s.board.cells.map((c, i) => (c.base === 'soil' ? i : -1)).filter(i => i >= 0);
    for (const i of soil) { const m = place(w, catalog, s, i, 'tree'); if (!m.error) s = m.state; }
    expect(evaluate(w, catalog, s).spent).toBeLessThanOrEqual(w.budget);
    const free = s.board.cells.findIndex(c => c.base === 'soil' && !c.item);
    expect(place(w, catalog, s, free, 'tree').error).toMatch(/Not enough materials/);

    const f = designActivity('food-forest')!;
    const forest = newDesign(f, 1);
    const open = forest.board.cells.findIndex(c => c.base === 'soil');
    expect(place(f, catalog, forest, open, 'vine').error).toMatch(/tree right beside/);
    const g = designActivity('gathering')!;
    const circle = newDesign(g, 1);
    const besideEntrance = n4(circle.board, circle.board.cells.findIndex(c => c.base === 'road')).find(j => circle.board.cells[j].base === 'soil' && !circle.board.cells[j].item)!;
    expect(refusal(g, catalog, circle.board, besideEntrance, 'bench')).toMatch(/entrance clear/);
    expect(refusal(g, catalog, circle.board, besideEntrance, 'path')).toBeNull();
  });

  it('undo puts back exactly what was there, including cleared rubble', () => {
    const g = designActivity('gathering')!;
    const s = newDesign(g, 5);
    const rubble = s.board.cells.findIndex(c => c.item === 'rubble');
    const cleared = remove(g, catalog, s, rubble);
    expect(cleared.state.board.cells[rubble].item).toBeNull();
    expect(undo(g, catalog, cleared.state).state.board).toEqual(s.board);
    expect(undo(g, catalog, s).error).toMatch(/Nothing to undo/);
  });

  it('watershed water is conserved: rain = runoff + soaked, and bare land sends it all to the creek', () => {
    const w = designActivity('watershed')!;
    for (let seed = 1; seed <= 10; seed++) {
      const bare = flowOf(w.generate(seed));
      expect(bare.runoff + bare.retained).toBe(bare.rain);
      expect(bare.runoff).toBe(bare.rain);
      const solved = flowOf(play(w, newDesign(w, seed)).board);
      expect(solved.runoff + solved.retained).toBe(solved.rain);
      expect(solved.runoff).toBeLessThanOrEqual(solved.rain / 2);
    }
  });

  it('a landmark is found by looking at its cell or building beside it, and never by chance elsewhere', () => {
    const h = designActivity('habitat')!;
    const s = newDesign(h, 11), mark = landmarkCell(h, 11, s.board);
    expect(mark).toBeGreaterThanOrEqual(0);
    const elsewhere = s.board.cells.findIndex((c, i) => i !== mark && !n4(s.board, mark).includes(i) && c.base === 'soil' && !c.item);
    expect(observe(h, catalog, s, elsewhere).state.landmarkFound).toBe(false);
    const seen = observe(h, catalog, s, mark);
    expect(seen.state.landmarkFound).toBe(true);
    expect(seen.said).toMatch(/You found the heron stone/);
    const near = n4(s.board, mark).find(j => !refusal(h, catalog, s.board, j, 'wildflowers'))!;
    expect(place(h, catalog, s, near, 'wildflowers').state.landmarkFound).toBe(true);
  });

  it('discoveries reveal knowledge cards that exist in the journal', () => {
    const ids = designActivities.flatMap(a => a.discoveries.map(d => d.card));
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual([...cardIds].sort());
    expect(cards.length).toBeGreaterThanOrEqual(CARDS_GOAL);
    const w = designActivity('watershed')!;
    let s = newDesign(w, 1);
    const row = s.board.cells.findIndex((c, i) => c.base === 'soil' && s.board.cells[i + 1]?.base === 'soil' && i % s.board.w < s.board.w - 1);
    s = place(w, catalog, s, row, 'swale').state;
    s = place(w, catalog, s, row + 1, 'swale').state;
    expect(evaluate(w, catalog, s).cards).toContain('contour');
  });
});

describe('Living Earth save and resume', () => {
  it('saves mid-way, resumes the same layout after a reload, and finishes from there', () => {
    for (const a of designActivities) {
      const storage = memory();
      let save = emptySave();
      let s = newDesign(a, 9);
      let k = 0;
      s = play(a, s, 3, step => { save = record(save, a, step, evaluate(a, catalog, step)); k++; });
      expect(writeSave(storage, 'player-1', save)).toBe(true);
      const back = resume(a, readSave(storage, 'player-1'))!;
      expect(back.board).toEqual(s.board);
      expect(back.checkpoints).toEqual(s.checkpoints);
      expect(back.complete).toBe(false);
      const done = finish(a, catalog, play(a, back));
      expect(done.state.complete).toBe(true);
      save = record(save, a, done.state, evaluate(a, catalog, done.state));
      expect(save.designs[a.id].completions).toBe(1);
      // Recording the same finished land again does not count twice.
      expect(record(save, a, done.state, evaluate(a, catalog, done.state)).designs[a.id].completions).toBe(1);
      const reloaded = decodeSave(encodeSave(save));
      expect(reloaded.designs[a.id].complete).toBe(true);
      expect(resume(a, reloaded)!.board).toEqual(done.state.board);
      expect(k).toBeGreaterThan(0);
    }
  });

  it('retry: resetting the land rebuilds the original, and a new land keeps the completion count', () => {
    const a = designActivity('home')!;
    const done = finish(a, catalog, play(a, newDesign(a, 4))).state;
    let save = record(emptySave(), a, done, evaluate(a, catalog, done));
    const fresh = newDesign(a, 4);
    expect(fresh.board).toEqual(a.generate(4));
    expect(fresh.checkpoints).toEqual([]);
    const other = newDesign(a, 5);
    save = record(save, a, other, evaluate(a, catalog, other));
    expect(save.designs.home).toMatchObject({seed: 5, complete: false, completions: 1});
  });

  it('keeps each account apart and ignores tampered, unknown or oversized saves', () => {
    expect(livingEarthKey('a')).not.toBe(livingEarthKey('b'));
    const storage = memory();
    const a = designActivity('habitat')!;
    const s = play(a, newDesign(a, 2), 2);
    writeSave(storage, 'a', record(emptySave(), a, s, evaluate(a, catalog, s)));
    expect(readSave(storage, 'b')).toEqual(emptySave());
    expect(decodeSave('x'.repeat(MAX_SAVE + 1))).toEqual(emptySave());
    expect(decodeSave('{not json')).toEqual(emptySave());
    const forged = decodeSave(JSON.stringify({version: 1, cards: ['contour', 'made-up'], landmarks: ['old-well', 'nope'],
      designs: {habitat: {seed: 2, layout: [[0, 'pond'], [1, 'dragon'], [99, 'shrub'], [0, 'logs']], flags: ['observed', 'xp'], checkpoints: ['variety', 'fake'], complete: true, completions: -4}, unknown: {seed: 1}},
      prep: {mission: 'water-01', checks: fieldChecks.map(() => true), prepared: true}, xp: 999}));
    expect(forged.cards).toEqual(['contour']);
    expect(forged.landmarks).toEqual(['old-well']);
    expect(forged.designs.habitat.layout).toEqual([[0, 'pond']]);
    expect(forged.designs.habitat.flags).toEqual(['observed']);
    expect(forged.designs.habitat.checkpoints).toEqual(['variety']);
    expect(forged.designs.habitat.complete).toBe(false);
    expect(forged.designs.habitat.completions).toBe(0);
    expect(Object.keys(forged.designs)).toEqual(['habitat']);
    expect(forged.prep.prepared).toBe(true);
    expect(decodeSave(JSON.stringify({version: 1, prep: {mission: 'water-01', checks: fieldChecks.map((_, k) => k > 0), prepared: true}})).prep.prepared).toBe(false);
  });

  it('a blocked browser storage never breaks play', () => {
    const blocked = {getItem: () => { throw Error('denied'); }, setItem: () => { throw Error('denied'); }};
    expect(readSave(blocked, 'guest')).toEqual(emptySave());
    expect(writeSave(blocked, 'guest', emptySave())).toBe(false);
    expect(writeSave(null, 'guest', emptySave())).toBe(false);
  });

  it('practice progress carries no XP, score, token or verified field anywhere', () => {
    let save: LivingEarthSave = emptySave();
    for (const a of designActivities) { const s = finish(a, catalog, play(a, newDesign(a, 3))).state; save = record(save, a, s, evaluate(a, catalog, s)); }
    const keys = keysDeep(JSON.parse(encodeSave(save))).map(k => k.toLowerCase());
    for (const banned of ['xp', 'score', 'token', 'tokens', 'verified', 'reward', 'points', 'balance']) expect(keys).not.toContain(banned);
  });
});

describe('Living Earth hub', () => {
  it('lists the ten activities in order and maps each design entry to an activity', () => {
    expect(entries.map(e => e.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const e of entries.filter(e => e.kind === 'design')) expect(designActivity(e.id)).toBeTruthy();
    expect(entries.filter(e => e.kind === 'design')).toHaveLength(6);
  });

  it('reads the existing courtyard garden for activity 1 without changing it', () => {
    expect(gardenStatus(null)).toBe('new');
    expect(gardenStatus(decodeCampaign(null))).toBe('new');
    expect(gardenStatus(decodeCampaign(JSON.stringify({garden: {north: 1, middle: 0, south: 0}})))).toBe('started');
    const done = decodeCampaign(JSON.stringify({garden: {north: 2, middle: 2, south: 2}, activities: {garden: {round: 3, attempts: 3}}}));
    expect(gardenStatus(done)).toBe('complete');
  });

  it('completes knowledge at the card goal, landmarks at all six and preparation only when every check is done', () => {
    const knowledge = entries.find(e => e.id === 'knowledge')!, marks = entries.find(e => e.id === 'landmarks')!, prep = entries.find(e => e.id === 'prepare')!;
    const save = emptySave();
    expect(entryStatus(knowledge, {...save, cards: cardIds.slice(0, CARDS_GOAL - 1)}, null)).toBe('started');
    expect(entryStatus(knowledge, {...save, cards: cardIds.slice(0, CARDS_GOAL)}, null)).toBe('complete');
    expect(entryStatus(marks, {...save, landmarks: landmarkIds.slice(0, 5)}, null)).toBe('started');
    expect(entryStatus(marks, {...save, landmarks: landmarkIds}, null)).toBe('complete');
    expect(entryStatus(prep, {...save, prep: {...save.prep, checks: fieldChecks.map(() => true)}}, null)).toBe('started');
    expect(entryStatus(prep, {...save, prep: {...save.prep, checks: fieldChecks.map(() => true), prepared: true}}, null)).toBe('complete');
  });
});

void at;
