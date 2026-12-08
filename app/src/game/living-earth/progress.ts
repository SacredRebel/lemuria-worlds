// Living Earth (V17): practice progress, saved per account on this device (like the Sanctuary campaign).
// It holds layouts, checkpoints, cards, landmarks and preparation checklists — and deliberately nothing else:
// no XP, score, token or verified flag exists here. Verified progress is read from Playground, never written.
import {catalog, designActivities, designActivity} from './activities';
import {layoutOf, rebuild, type DesignActivity, type DesignState, type Evaluation} from './design';
import {cardIds, landmarkIds} from './knowledge';
import {fieldChecks, fieldMissions} from '../field-missions';

export type DesignRecord = {
  seed: number;
  layout: [number, string][];
  flags: string[];
  title: string;
  checkpoints: string[];
  /** The current land is finished (the player can replay it or start a new land). */
  complete: boolean;
  /** Lands finished in this activity, all seeds together. */
  completions: number;
  mastered: boolean;
};
export type Preparation = {mission: string; checks: boolean[]; prepared: boolean};
export type LivingEarthSave = {
  version: 1;
  designs: Record<string, DesignRecord>;
  cards: string[];
  landmarks: string[];
  prep: Preparation;
  /** The player has seen the short how-to-play card. */
  welcomed: boolean;
};

export const PRACTICE_NOTICE = 'Practice on this device only. Nothing here is verified, earns XP or changes anything in the real world.';
export const livingEarthKey = (scope: string) => 'lemuria:living-earth:v1:' + scope;
export const MAX_SAVE = 32768;
const MAX_SEED = 2 ** 31 - 1;

export const emptyPrep = (): Preparation => ({mission: fieldMissions[0].id, checks: fieldChecks.map(() => false), prepared: false});
export const emptySave = (): LivingEarthSave => ({version: 1, designs: {}, cards: [], landmarks: [], prep: emptyPrep(), welcomed: false});

/** Known ids from a saved list, in the saved order (checkpoints and cards keep the order they were reached), once each. */
const known = (allowed: readonly string[], v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((id): id is string => typeof id === 'string' && allowed.includes(id)))] : []);
const count = (v: unknown, max = 9999) => (Number.isSafeInteger(v) && (v as number) >= 0 ? Math.min(v as number, max) : 0);

function decodeRecord(a: DesignActivity, v: unknown): DesignRecord | null {
  const r = v as Partial<DesignRecord> | null;
  if (!r || typeof r !== 'object' || !Number.isSafeInteger(r.seed) || (r.seed as number) < 1 || (r.seed as number) > MAX_SEED) return null;
  const cells = a.w * a.h, seen = new Set<number>();
  const layout = (Array.isArray(r.layout) ? r.layout : []).slice(0, cells * 2).flatMap((e): [number, string][] => {
    if (!Array.isArray(e) || e.length !== 2) return [];
    const [i, id] = e;
    if (!Number.isInteger(i) || i < 0 || i >= cells || typeof id !== 'string') return [];
    if (id !== '-rubble' && !a.palette.includes(id)) return [];
    const k = id === '-rubble' ? -1 - i : i;
    if (seen.has(k)) return [];
    seen.add(k);
    return [[i, id]];
  });
  const title = typeof r.title === 'string' ? r.title.replace(/\s+/g, ' ').trim().slice(0, 60) : '';
  const record: DesignRecord = {
    seed: r.seed as number, layout,
    flags: known(['observed', 'titled'], r.flags).filter(f => f !== 'titled' || title),
    title,
    checkpoints: known(a.objectives.map(o => o.id), r.checkpoints),
    complete: r.complete === true, completions: count(r.completions), mastered: r.mastered === true,
  };
  // A saved "complete" must still hold on the rebuilt layout; otherwise it reopens instead of lying.
  if (record.complete && !a.objectives.every(o => o.check(rebuild(a, catalog, record.seed, layout), {flags: new Set(record.flags), title, seed: record.seed}).met)) record.complete = false;
  return record;
}

export function decodeSave(raw: string | null): LivingEarthSave {
  const save = emptySave();
  if (!raw || raw.length > MAX_SAVE) return save;
  try {
    const v = JSON.parse(raw);
    if (!v || v.version !== 1) return save;
    for (const a of designActivities) {
      const r = decodeRecord(a, v.designs?.[a.id]);
      if (r) save.designs[a.id] = r;
    }
    save.cards = known(cardIds, v.cards);
    save.landmarks = known(landmarkIds, v.landmarks);
    const p = v.prep;
    if (p && fieldMissions.some(m => m.id === p.mission) && Array.isArray(p.checks) && p.checks.length === fieldChecks.length) {
      save.prep = {mission: p.mission, checks: p.checks.map((c: unknown) => c === true), prepared: p.prepared === true && p.checks.every((c: unknown) => c === true)};
    }
    save.welcomed = v.welcomed === true;
  } catch { return emptySave(); }
  return save;
}

export const encodeSave = (s: LivingEarthSave) => JSON.stringify(s);

type Read = Pick<Storage, 'getItem'>;
type Write = Pick<Storage, 'setItem'>;
export function readSave(storage: Read | null, scope: string): LivingEarthSave {
  try { return decodeSave(storage?.getItem(livingEarthKey(scope)) ?? null); } catch { return emptySave(); }
}
/** False when the browser refuses storage: play continues for this visit and the UI says it will not be kept. */
export function writeSave(storage: Write | null, scope: string, save: LivingEarthSave) {
  try { if (!storage) return false; storage.setItem(livingEarthKey(scope), encodeSave(save)); return true; } catch { return false; }
}

/** Resume a saved design, or null when there is none for this activity. */
export function resume(a: DesignActivity, save: LivingEarthSave): DesignState | null {
  const r = save.designs[a.id];
  if (!r) return null;
  return {seed: r.seed, board: rebuild(a, catalog, r.seed, r.layout), flags: r.flags, title: r.title, undo: [],
    checkpoints: r.checkpoints, landmarkFound: save.landmarks.includes(a.landmark.id), complete: r.complete};
}

/** Fold the latest design state into the save: layout, checkpoints, cards, landmark, completion and mastery. */
export function record(save: LivingEarthSave, a: DesignActivity, s: DesignState, ev: Evaluation): LivingEarthSave {
  const prev = save.designs[a.id];
  const finishedNow = s.complete && !(prev?.complete && prev.seed === s.seed);
  const rec: DesignRecord = {
    seed: s.seed, layout: layoutOf(a, s), flags: s.flags, title: s.title, checkpoints: s.checkpoints,
    complete: s.complete, completions: (prev?.completions ?? 0) + (finishedNow ? 1 : 0),
    mastered: (prev?.mastered ?? false) || (s.complete && ev.mastery),
  };
  const cards = [...save.cards, ...ev.cards.filter(c => !save.cards.includes(c))];
  const landmarks = s.landmarkFound && !save.landmarks.includes(a.landmark.id) ? [...save.landmarks, a.landmark.id] : save.landmarks;
  return {...save, designs: {...save.designs, [a.id]: rec}, cards, landmarks};
}

export const designStatus = (save: LivingEarthSave, id: string): 'new' | 'started' | 'complete' => {
  const r = save.designs[id];
  if (!r) return 'new';
  return r.completions > 0 ? 'complete' : 'started';
};

export {designActivity};
