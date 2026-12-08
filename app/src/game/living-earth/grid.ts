// Living Earth (V17): the small grid every design activity is played on.
// Pure and deterministic, so each activity can be tested from start to completion without a browser.
// Simulation only: nothing here describes a surveyed site or counts as a real contribution.

export type Base = 'soil' | 'rock' | 'creek' | 'road' | 'flood' | 'steps';
export type Cell = {base: Base; elev: number; item: string | null; fixed: boolean};
export type Board = {w: number; h: number; cells: Cell[]};

/** mulberry32: a tiny seeded generator, so a seed always rebuilds the same land. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const xy = (b: Board, i: number) => ({x: i % b.w, y: Math.floor(i / b.w)});
export const at = (b: Board, x: number, y: number) => (x < 0 || y < 0 || x >= b.w || y >= b.h ? -1 : y * b.w + x);

/** Up, right, down, left. */
export function n4(b: Board, i: number) {
  const {x, y} = xy(b, i);
  return [at(b, x, y - 1), at(b, x + 1, y), at(b, x, y + 1), at(b, x - 1, y)].filter(j => j >= 0);
}
/** The eight cells around i. */
export function n8(b: Board, i: number) {
  const {x, y} = xy(b, i), out: number[] = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if (!dx && !dy) continue;
    const j = at(b, x + dx, y + dy);
    if (j >= 0) out.push(j);
  }
  return out;
}

export const cloneBoard = (b: Board): Board => ({w: b.w, h: b.h, cells: b.cells.map(c => ({...c}))});
export const cellsWith = (b: Board, items: readonly string[]) => b.cells.flatMap((c, i) => (c.item && items.includes(c.item) ? [i] : []));
export const count = (b: Board, items: readonly string[]) => cellsWith(b, items).length;
export const kinds = (b: Board, items: readonly string[]) => new Set(b.cells.map(c => c.item).filter((v): v is string => !!v && items.includes(v))).size;

/**
 * Fewest cells that still need `fill` to join `from` to any cell in `to`, moving in four directions.
 * Cells that already pass cost 0, empty fillable cells cost 1, anything else blocks.
 * Infinity when no route exists. Used for corridors, paths and access, so each correct placement lowers it by one.
 */
export function missingLink(b: Board, from: number[], to: Set<number>, passes: (c: Cell, i: number) => boolean, fillable: (c: Cell, i: number) => boolean) {
  const dist = new Array(b.cells.length).fill(Infinity);
  const queue: number[] = [];
  for (const i of from) {
    const c = b.cells[i];
    const cost = passes(c, i) ? 0 : fillable(c, i) ? 1 : Infinity;
    if (cost < dist[i]) { dist[i] = cost; cost ? queue.push(i) : queue.unshift(i); }
  }
  while (queue.length) {
    const i = queue.shift()!;
    if (to.has(i)) return dist[i];
    for (const j of n4(b, i)) {
      const c = b.cells[j];
      const step = passes(c, j) ? 0 : fillable(c, j) ? 1 : Infinity;
      const d = dist[i] + step;
      if (d < dist[j]) { dist[j] = d; step ? queue.push(j) : queue.unshift(j); }
    }
  }
  return Infinity;
}

export type Flow = {
  /** Water leaving each cell downhill. */
  passing: number[];
  /** Index of the downhill neighbour, or -1 for the creek and for hollows that hold water. */
  next: number[];
  /** Water that reached the creek. */
  runoff: number;
  /** Water soaked in or held on the land. */
  retained: number;
  /** Rain that fell on the land. */
  rain: number;
};

/**
 * One rain event: every land cell gets `rain`, keeps what its cover can soak up, and passes the rest
 * to its lowest lower neighbour. Water that reaches a creek cell leaves the site as runoff.
 */
export function simulateFlow(b: Board, soak: (c: Cell, i: number) => number, rain = 1): Flow {
  const n = b.cells.length;
  const water = new Array(n).fill(0), passing = new Array(n).fill(0), next = new Array(n).fill(-1);
  let runoff = 0, retained = 0, fell = 0;
  const order = b.cells.map((_, i) => i).sort((p, q) => b.cells[q].elev - b.cells[p].elev || p - q);
  for (const i of order) {
    const c = b.cells[i];
    if (c.base === 'creek') { runoff += water[i]; continue; }
    water[i] += rain; fell += rain;
    const keep = Math.min(water[i], Math.max(0, soak(c, i)));
    retained += keep;
    const out = water[i] - keep;
    let low = -1;
    for (const j of n4(b, i)) if (b.cells[j].elev < c.elev && (low < 0 || b.cells[j].elev < b.cells[low].elev)) low = j;
    next[i] = low;
    if (low < 0) { retained += out; continue; }
    passing[i] = out;
    water[low] += out;
  }
  return {passing, next, runoff, retained, rain: fell};
}
