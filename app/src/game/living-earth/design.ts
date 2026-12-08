// Living Earth (V17): the shared rules for every design activity — place, remove, observe, undo,
// objectives, checkpoints, mastery, discoveries, hidden landmarks and hints.
// Practice only. Nothing here awards verified XP, tokens, land access or physical impact.
import {cloneBoard, n4, rng, xy, type Base, type Board, type Cell} from './grid';

export type Tag = 'living' | 'water' | 'rest' | 'gathering' | 'food' | 'shelter' | 'energy' | 'access';
export type Item = {
  id: string; label: string; glyph: string; cost: number; tags: Tag[];
  /** Ground it may go on. Default: soil. */
  on?: Base[];
  /** At most this many on the board. */
  max?: number;
  /** Extra placement rule; returns the reason it is refused, or null. */
  needs?: (b: Board, i: number) => string | null;
  /** Water this cover soaks up in one rain (watershed). */
  soak?: number;
  /** A short fact shown when the player looks at it. */
  note: string;
};
export type Ctx = {flags: ReadonlySet<string>; title: string; seed: number};
export type Result = {met: boolean; deficit: number; detail: string};
export type Objective = {
  id: string; label: string; hint: string;
  /** Met by doing something rather than by the layout (observe a cell, title a design). */
  action?: 'observe' | 'title';
  check: (b: Board, c: Ctx) => Result;
};
export type DesignActivity = {
  id: string; title: string; theme: string; minutes: string;
  /** One sentence that sets the scene; varies with the seed where the activity has briefs. */
  brief: (seed: number) => string;
  missionId: string; missionTitle: string;
  w: number; h: number; budget: number; palette: string[];
  /** Placement rules that belong to this activity rather than to the element. */
  rules?: Record<string, (b: Board, i: number) => string | null>;
  generate: (seed: number) => Board;
  objectives: Objective[];
  mastery: {label: string; check: (b: Board, c: Ctx) => boolean};
  discoveries: {card: string; check: (b: Board, c: Ctx) => boolean}[];
  landmark: {id: string; label: string; clue: string};
  /** Plain-language readouts for the side panel (water reaching the creek, cells shaded, …). */
  readouts?: (b: Board) => string[];
};

export const result = (deficit: number, detail: string): Result => ({met: deficit <= 0, deficit: Math.max(0, deficit), detail});

export type DesignState = {
  seed: number; board: Board; flags: string[]; title: string;
  /** Undo stack: cell and what it held before. Not saved; a resumed design starts with an empty stack. */
  undo: {i: number; before: string | null}[];
  /** Objectives in the order first met. Saved, so a returning player sees where they reached. */
  checkpoints: string[];
  landmarkFound: boolean;
  complete: boolean;
};

export function itemOf(catalog: Record<string, Item>, id: string | null) { return id ? catalog[id] : undefined; }

/** The cell a seed hides this activity's landmark under: a plain soil cell, never a fixed one. */
export function landmarkCell(a: DesignActivity, seed: number, b: Board) {
  const open = b.cells.flatMap((c, i) => (c.base === 'soil' && !c.fixed && !c.item ? [i] : []));
  if (!open.length) return -1;
  const r = rng(seed ^ 0x51ed27);
  return open[Math.floor(r() * open.length)];
}

export function newDesign(a: DesignActivity, seed: number): DesignState {
  return {seed, board: a.generate(seed), flags: [], title: '', undo: [], checkpoints: [], landmarkFound: false, complete: false};
}

export const spent = (catalog: Record<string, Item>, b: Board) =>
  b.cells.reduce((sum, c) => sum + (c.item && !c.fixed ? catalog[c.item]?.cost ?? 0 : 0), 0);

/** Why `item` cannot go on cell i, or null when it can. */
export function refusal(a: DesignActivity, catalog: Record<string, Item>, b: Board, i: number, id: string): string | null {
  const item = catalog[id], c = b.cells[i];
  if (!item || !a.palette.includes(id)) return 'That element is not part of this activity.';
  if (!c) return 'That cell is outside the land.';
  if (c.fixed) return 'Something is already here and stays.';
  if (c.item) return 'Clear this cell first.';
  if (!(item.on ?? ['soil']).includes(c.base)) return item.label + ' cannot go on ' + groundName(c.base) + '.';
  if (item.max && b.cells.filter(x => x.item === id).length >= item.max) return 'Only ' + item.max + ' ' + item.label.toLowerCase() + ' fits this design.';
  if (spent(catalog, b) + item.cost > a.budget) return 'Not enough materials left. Remove something to free some up.';
  return item.needs?.(b, i) ?? a.rules?.[id]?.(b, i) ?? null;
}

export function groundName(base: Base) {
  return {soil: 'open soil', rock: 'bare rock', creek: 'the creek', road: 'the road', flood: 'the flood zone', steps: 'the old steps'}[base];
}

const ctxOf = (s: Pick<DesignState, 'flags' | 'title' | 'seed'>): Ctx => ({flags: new Set(s.flags), title: s.title, seed: s.seed});

export type Evaluation = {results: Result[]; allMet: boolean; mastery: boolean; spent: number; cards: string[]};
export function evaluate(a: DesignActivity, catalog: Record<string, Item>, s: DesignState): Evaluation {
  const c = ctxOf(s);
  const results = a.objectives.map(o => o.check(s.board, c));
  return {
    results, allMet: results.every(r => r.met),
    mastery: results.every(r => r.met) && a.mastery.check(s.board, c),
    spent: spent(catalog, s.board),
    cards: a.discoveries.filter(d => d.check(s.board, c)).map(d => d.card),
  };
}

/** Record first-time objectives and reveal the landmark when something is placed beside it. */
function settle(a: DesignActivity, catalog: Record<string, Item>, s: DesignState, touched: number): DesignState {
  const ev = evaluate(a, catalog, s);
  const checkpoints = [...s.checkpoints];
  a.objectives.forEach((o, k) => { if (ev.results[k].met && !checkpoints.includes(o.id)) checkpoints.push(o.id); });
  const mark = landmarkCell(a, s.seed, a.generate(s.seed));
  const near = touched >= 0 && mark >= 0 && (touched === mark || n4(s.board, mark).includes(touched));
  return {...s, checkpoints, landmarkFound: s.landmarkFound || near};
}

export type Move = {state: DesignState; error: string | null; said: string};

export function place(a: DesignActivity, catalog: Record<string, Item>, s: DesignState, i: number, id: string): Move {
  if (s.complete) return {state: s, error: 'This design is finished. Start a new land or replay it to keep building.', said: ''};
  const why = refusal(a, catalog, s.board, i, id);
  if (why) return {state: s, error: why, said: ''};
  const board = cloneBoard(s.board);
  board.cells[i] = {...board.cells[i], item: id};
  const next = settle(a, catalog, {...s, board, undo: [...s.undo, {i, before: null}].slice(-60)}, i);
  return {state: next, error: null, said: catalog[id].label + ' placed. ' + catalog[id].note};
}

export function remove(a: DesignActivity, catalog: Record<string, Item>, s: DesignState, i: number): Move {
  const c = s.board.cells[i];
  if (s.complete) return {state: s, error: 'This design is finished. Start a new land or replay it to keep building.', said: ''};
  if (!c || !c.item) return {state: s, error: 'Nothing to clear here.', said: ''};
  if (c.fixed) return {state: s, error: 'This stays: it was here before you.', said: ''};
  const board = cloneBoard(s.board);
  board.cells[i] = {...c, item: null};
  const label = catalog[c.item]?.label ?? 'Element';
  return {state: settle(a, catalog, {...s, board, undo: [...s.undo, {i, before: c.item}].slice(-60)}, i), error: null, said: label + ' cleared.'};
}

export function undo(a: DesignActivity, catalog: Record<string, Item>, s: DesignState): Move {
  const last = s.undo[s.undo.length - 1];
  if (!last || s.complete) return {state: s, error: 'Nothing to undo.', said: ''};
  const board = cloneBoard(s.board);
  board.cells[last.i] = {...board.cells[last.i], item: last.before};
  return {state: settle(a, catalog, {...s, board, undo: s.undo.slice(0, -1)}, -1), error: null, said: 'Last change undone.'};
}

/** Look closely at a cell. Counts for "observe" objectives and can uncover the hidden landmark. */
export function observe(a: DesignActivity, catalog: Record<string, Item>, s: DesignState, i: number): Move {
  const c = s.board.cells[i];
  if (!c) return {state: s, error: 'That cell is outside the land.', said: ''};
  const mark = landmarkCell(a, s.seed, a.generate(s.seed));
  const found = !s.landmarkFound && i === mark;
  const flags = s.flags.includes('observed') ? s.flags : [...s.flags, 'observed'];
  const next = settle(a, catalog, {...s, flags, landmarkFound: s.landmarkFound || found}, -1);
  const {x, y} = xy(s.board, i);
  const what = c.item ? catalog[c.item]?.label + ' — ' + catalog[c.item]?.note : 'Nothing placed on ' + groundName(c.base) + '.';
  return {state: next, error: null, said: (found ? 'You found ' + a.landmark.label + '! ' : '') + 'Row ' + (y + 1) + ', column ' + (x + 1) + ', height ' + c.elev + '. ' + what};
}

export function setTitle(a: DesignActivity, catalog: Record<string, Item>, s: DesignState, title: string): DesignState {
  const clean = title.replace(/\s+/g, ' ').trim().slice(0, 60);
  return settle(a, catalog, {...s, title: clean, flags: clean ? (s.flags.includes('titled') ? s.flags : [...s.flags, 'titled']) : s.flags.filter(f => f !== 'titled')}, -1);
}

/** Finish once every objective is met. The player decides when, so they can keep shaping the design first. */
export function finish(a: DesignActivity, catalog: Record<string, Item>, s: DesignState): Move {
  if (s.complete) return {state: s, error: null, said: 'Already complete.'};
  if (!evaluate(a, catalog, s).allMet) return {state: s, error: 'Some goals are still open.', said: ''};
  return {state: {...s, complete: true, undo: []}, error: null, said: 'Design complete.'};
}

export type Hint = {kind: 'action' | 'place' | 'remove' | 'text'; text: string; cell?: number; item?: string};

const cap = (d: number) => (Number.isFinite(d) ? d : 999);
function beats(p: number[], q: number[]) {
  for (let k = 0; k < p.length; k++) if (p[k] !== q[k]) return p[k] < q[k];
  return false;
}

/**
 * A next step that makes progress, for players who are stuck (and for tests that prove each land can be finished).
 * Goals are weighed in order, so a move that advances an earlier goal wins even if a later one has more to do.
 */
export function hint(a: DesignActivity, catalog: Record<string, Item>, s: DesignState): Hint | null {
  const c = ctxOf(s);
  const results = a.objectives.map(o => o.check(s.board, c));
  const open = a.objectives.findIndex((_, k) => !results[k].met);
  if (open < 0) return null;
  const goal = a.objectives[open];
  if (goal.action) return {kind: 'action', text: goal.hint};
  const layoutGoals = a.objectives.filter(o => !o.action);
  const score = (b: Board) => layoutGoals.map(o => cap(o.check(b, c).deficit));
  const base = score(s.board);
  const cx = (s.board.w - 1) / 2, cy = (s.board.h - 1) / 2;
  let best: {score: number[]; cost: number; d: number; h: Hint} | null = null;
  const consider = (b: Board, cost: number, i: number, h: Hint) => {
    const sc = score(b);
    if (!beats(sc, base)) return;
    const {x, y} = xy(b, i), d = Math.abs(x - cx) + Math.abs(y - cy);
    if (!best || beats(sc, best.score) || (!beats(best.score, sc) && (cost < best.cost || (cost === best.cost && d < best.d)))) best = {score: sc, cost, d, h};
  };
  s.board.cells.forEach((cell, i) => {
    if (cell.item && !cell.fixed) {
      const b = cloneBoard(s.board); b.cells[i] = {...cell, item: null};
      consider(b, -1, i, {kind: 'remove', cell: i, text: 'Try clearing the ' + (catalog[cell.item]?.label ?? 'element').toLowerCase() + ' at ' + where(s.board, i) + '.'});
    }
    for (const id of a.palette) {
      if (refusal(a, catalog, s.board, i, id)) continue;
      const b = cloneBoard(s.board); b.cells[i] = {...cell, item: id};
      consider(b, catalog[id].cost, i, {kind: 'place', cell: i, item: id, text: 'Try ' + catalog[id].label.toLowerCase() + ' at ' + where(s.board, i) + '.'});
    }
  });
  if (best) return (best as {h: Hint}).h;
  // Boxed in: no single placement helps. Look one step further — clear something so a placement can.
  for (let i = 0; i < s.board.cells.length; i++) {
    const cell = s.board.cells[i];
    if (!cell.item || cell.fixed) continue;
    const b = cloneBoard(s.board); b.cells[i] = {...cell, item: null};
    const opens = b.cells.some((_, j) => a.palette.some(id => {
      if (j === i || refusal(a, catalog, b, j, id)) return false;
      const t = cloneBoard(b); t.cells[j] = {...t.cells[j], item: id};
      return beats(score(t), base);
    }));
    if (opens) return {kind: 'remove', cell: i, text: 'Try clearing the ' + (catalog[cell.item]?.label ?? 'element').toLowerCase() + ' at ' + where(s.board, i) + ' to open up room.'};
  }
  return {kind: 'text', text: goal.hint};
}

export function where(b: Board, i: number) { const {x, y} = xy(b, i); return 'row ' + (y + 1) + ', column ' + (x + 1); }

/** The board a save describes: the seed's land with the saved elements put back where the rules still allow. */
export function rebuild(a: DesignActivity, catalog: Record<string, Item>, seed: number, items: [number, string][]): Board {
  const b = a.generate(seed);
  // Rubble the player has not cleared yet comes back from the seed; cleared rubble stays cleared.
  const cleared = new Set(items.filter(([, id]) => id === '-rubble').map(([i]) => i));
  b.cells.forEach((cell, i) => { if (cell.item === 'rubble' && !cell.fixed && cleared.has(i)) b.cells[i] = {...cell, item: null}; });
  for (const [i, id] of items) {
    if (id.startsWith('-') || !Number.isInteger(i)) continue;
    if (refusal(a, catalog, b, i, id)) continue;
    b.cells[i] = {...b.cells[i], item: id};
  }
  return b;
}

/** Everything a save needs to rebuild the layout: placed elements plus cleared rubble. */
export function layoutOf(a: DesignActivity, s: DesignState): [number, string][] {
  const start = a.generate(s.seed).cells;
  const out: [number, string][] = [];
  s.board.cells.forEach((c, i) => {
    if (c.fixed) return;
    if (start[i].item === 'rubble' && c.item !== 'rubble') out.push([i, '-rubble']);
    if (c.item && c.item !== 'rubble') out.push([i, c.item]);
  });
  return out;
}

export type {Board, Cell};
