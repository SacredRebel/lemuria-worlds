// Sanctuary activities for the masterworks: what can be noticed, a breathing rhythm, and what is remembered. Pure logic:
// no React and no three.js. Nothing here is scored, verified, rewarded or medical; every activity is optional.
import {placeRecord, recordVisit, updatePlaceProgress, type PlaceProgress} from '../../game/place-interactions';
import type {P3} from './walk-grid';

/** The planting the L66-04 generator puts in its models, by material name. General facts only: the beds are generic
 * drawing, not a species survey or a planting plan. */
export const PLANTS = {
  lavender: {name: 'Lavender', text: 'Narrow grey-green leaves and purple flower spikes. The scent is an oil held in tiny glands, mostly on the flowers.'},
  sage: {name: 'Sage', text: 'Many sages of dry hills have pale, finely haired leaves. The hairs reflect strong sun and slow the loss of water.'},
  meadow: {name: 'Meadow grass', text: 'Bunches of grass hold the soil with fine roots. The space between the bunches leaves room for seedlings and insects.'},
  rush: {name: 'Rush', text: 'Rushes stand in wet ground. Air moves down through the soft pith of the stem to roots that sit in water.'},
  leaf: {name: 'Shrubs and vines', text: 'Woody plants that keep their shape all year. They give shade, shelter from wind and cover for birds.'},
} as const;
export type PlantId = keyof typeof PLANTS;
export const isPlant = (v: unknown): v is PlantId => typeof v === 'string' && Object.prototype.hasOwnProperty.call(PLANTS, v);
export type Clump = {id: PlantId; at: P3};
/** Close enough to look at: arm's reach past the edge of a bed. */
export const NOTICE = 2.4;

/** One point per half metre of planting, low enough to look at, from the model's own vertices. */
export function clumps(id: PlantId, xyz: Iterable<P3>): Clump[] {
  const cells = new Map<string, P3>();
  for (const p of xyz) if (p[1] < 2.4) { const k = Math.floor(p[0] * 2) + ',' + Math.floor(p[2] * 2), was = cells.get(k); if (!was || p[1] > was[1]) cells.set(k, p); }
  return [...cells.values()].map((at) => ({id, at}));
}
/** The nearest planting within reach; with `skip`, only kinds not noticed yet. */
export function nearestPlant(all: readonly Clump[], p: P3, reach = NOTICE, skip: readonly PlantId[] = []): Clump | null {
  let best: Clump | null = null, d = reach; for (const c of all) { if (Math.abs(c.at[1] - p[1]) > 2.6 || skip.includes(c.id)) continue; const q = Math.hypot(c.at[0] - p[0], c.at[2] - p[2]); if (q < d) { d = q; best = c; } } return best;
}

// ---- Breathing -------------------------------------------------------------------------------------------
/** Seconds in and out. No breath holding, no target and no claim. */
export const PACES = {short: {label: 'Short', in: 3, out: 4}, even: {label: 'Even', in: 4, out: 6}, long: {label: 'Long', in: 5, out: 7}} as const;
export type Pace = keyof typeof PACES;
export const BREATHS = 12;
export type Breath = {word: 'Breathe in' | 'Breathe out'; /** 0 empty, 1 full. */ fill: number; left: number; count: number};
export function breathAt(seconds: number, pace: Pace): Breath {
  const {in: i, out: o} = PACES[pace], s = Math.max(0, seconds), t = s % (i + o), up = t < i, k = up ? t / i : 1 - (t - i) / o;
  return {word: up ? 'Breathe in' : 'Breathe out', fill: .5 - .5 * Math.cos(Math.PI * k), left: Math.ceil(up ? i - t : i + o - t), count: Math.floor(s / (i + o))};
}
/** Where a rhythm that starts now begins. Breathing together follows the clock, so two people with the same time are in
 * step without anything being sent; alone it starts with a full breath in. */
export const breathStart = (now: number, together: boolean) => { const beat = (PACES.even.in + PACES.even.out) * 1000; return together ? Math.floor(now / beat) * beat : now; };

export const PROMPTS = ['What did you notice first here?', 'What is the quietest sound you can hear?', 'What would you like to remember from this place?'] as const;

// ---- What is remembered -----------------------------------------------------------------------------------
/** On this device, per account or guest: rooms found in each space, plants noticed, and one private note per space. */
export type Kept = {found: Record<string, string[]>; plants: PlantId[]; notes: Record<string, string>};
export const NOTE_MAX = 600;
export const keptKey = (scope: string) => 'lemuria:masterworks:v1:' + scope;
/** The one record the account's game save holds for this page. It has room for 64 places in all, and the land's own
 * buildings need most of them, so the collection takes one: spaces fully explored and plants noticed. Notes never go there. */
export const ACCOUNT_PLACE = 'masterworks';
const SLUG = /^[a-z0-9-]{1,64}$/, map = <T>(): Record<string, T> => Object.create(null) as Record<string, T>;
export const freshKept = (): Kept => ({found: map(), plants: [], notes: map()});
export function decodeKept(raw: string | null): Kept {
  const out = freshKept(); if (!raw || raw.length > 65536) return out;
  try {
    const v = JSON.parse(raw) as {found?: unknown; plants?: unknown; notes?: unknown} | null, entries = (o: unknown) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.entries(o).filter(([k]) => SLUG.test(k)).slice(0, 32) : []);
    for (const [k, r] of entries(v?.found)) if (Array.isArray(r)) out.found[k] = [...new Set(r.filter((q): q is string => typeof q === 'string' && q.length > 0 && q.length <= 64))].slice(0, 32);
    for (const [k, n] of entries(v?.notes)) if (typeof n === 'string' && n.trim()) out.notes[k] = n.slice(0, NOTE_MAX);
    if (Array.isArray(v?.plants)) out.plants = [...new Set(v.plants.filter(isPlant))];
  } catch { /* unreadable: start fresh */ }
  return out;
}
type Place = {slug: string; name: string; rooms: readonly {name: string}[]};
const allFound = (k: Kept, s: Place) => s.rooms.length > 0 && s.rooms.every((r) => k.found[s.slug]?.includes(r.name));
/** What the account may hold, in its own words. */
const accountRooms = (spaces: readonly Place[]) => [...spaces.map((s) => s.name), ...Object.values(PLANTS).map((p) => p.name)].map((name) => ({name, use: 'garden'}));
/** Adds what the account knows (another device's progress) to what this device kept. */
export function withAccount(k: Kept, progress: PlaceProgress, spaces: readonly Place[]): Kept {
  const names = placeRecord(progress, ACCOUNT_PLACE)?.rooms ?? []; if (!names.length) return k;
  const found = Object.assign(map<string[]>(), k.found); for (const s of spaces) if (names.includes(s.name)) found[s.slug] = s.rooms.map((r) => r.name);
  return {...k, found, plants: [...new Set([...k.plants, ...(Object.keys(PLANTS) as PlantId[]).filter((p) => names.includes(PLANTS[p].name))])]};
}
export function toAccount(progress: PlaceProgress, k: Kept, spaces: readonly Place[]): PlaceProgress {
  const rooms = accountRooms(spaces), names = [...spaces.filter((s) => allFound(k, s)).map((s) => s.name), ...k.plants.map((p) => PLANTS[p].name)];
  return names.reduce((p, room) => recordVisit(p, ACCOUNT_PLACE, {room, inside: true}, rooms).progress, progress);
}
export type Change = {room: string} | {plant: PlantId} | {note: string};
/** The same object when nothing changed. */
export function change(k: Kept, slug: string, c: Change): Kept {
  if ('room' in c) return k.found[slug]?.includes(c.room) ? k : {...k, found: Object.assign(map<string[]>(), k.found, {[slug]: [...(k.found[slug] ?? []), c.room]})};
  if ('plant' in c) return k.plants.includes(c.plant) ? k : {...k, plants: [...k.plants, c.plant]};
  const notes = Object.assign(map<string>(), k.notes), text = c.note.trim().slice(0, NOTE_MAX); if (text) notes[slug] = text; else delete notes[slug]; return {...k, notes};
}
/** Changes the latest saved copy, so a second tab never loses what the first one found. False when storage is off. */
export function keep(scope: string, slug: string, c: Change, spaces: readonly Place[]): boolean {
  try {
    const was = decodeKept(localStorage.getItem(keptKey(scope))), now = change(was, slug, c); if (now !== was) localStorage.setItem(keptKey(scope), JSON.stringify(now));
    return 'note' in c || now === was || updatePlaceProgress(scope, (p) => toAccount(p, now, spaces));
  } catch { return false; }
}
export const explored = (k: Kept, s: Place) => ({found: s.rooms.filter((r) => k.found[s.slug]?.includes(r.name)).length, of: s.rooms.length});
