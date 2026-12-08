// Save points and recovery for the play mode. One slot per account (or 'guest') on this device, plus the previous
// good save. A corrupt or tampered save never crashes the game: each field is checked on its own, and if the slot
// cannot be read at all the previous save is used, then a fresh start. Practice data only; nothing is sent anywhere.
import type {Point} from '../../worlds/sanctuary/sanctuary';
import type {Stones} from './puzzles';
import {knownStationIds, newPlayState, type PlayState} from './quest';
import {discoveries, doors, learningStations, sluices, sunStones} from './stations';
import {milestones} from './quest';

type Read = Pick<Storage, 'getItem'>;
type Write = Pick<Storage, 'setItem'>;
export const playSaveKey = (scope: string) => 'lemuria:play:v1:' + scope;
export const previousSaveKey = (scope: string) => playSaveKey(scope) + ':prev';
const MAX_BYTES = 16384;

/** Named save points with a safe standing spot each (arrival, the home door, stations). */
export function savePoints(spawn: Point): Record<string, Point> {
  const points: Record<string, Point> = {arrival: {...spawn}};
  for (const s of learningStations) points[s.id] = {x: s.x, z: s.z};
  for (const d of doors) points[d.id] = {x: d.x, z: d.z};
  points['portal-technology'] = {x: 20, z: -14.6};
  return points;
}

const isNum = (v: unknown, lo = -Infinity, hi = Infinity): v is number => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const ids = (v: unknown, allowed: readonly string[]) => Array.isArray(v) ? allowed.filter(id => v.includes(id)) : [];

/** Decodes one stored slot, or null if it is not a usable save at all. `walkable` keeps the explorer out of walls. */
export function decodeSave(raw: string | null, spawn: Point, walkable: (p: Point) => boolean): PlayState | null {
  if (!raw || raw.length > MAX_BYTES) return null;
  let o: any;
  try { o = JSON.parse(raw); } catch { return null; }
  if (!o || typeof o !== 'object' || o.v !== 1) return null;
  const s = newPlayState(spawn);
  s.stations = ids(o.stations, knownStationIds);
  for (const id of ['water', 'soil', 'wisdom']) if (isNum(o.scores?.[id], 0, 3) && Number.isInteger(o.scores[id])) s.scores[id] = o.scores[id];
  s.doorsOpened = ids(o.doorsOpened, doors.map(d => d.id));
  for (const g of sluices) if (typeof o.rill?.[g.gate] === 'boolean') s.rill[g.gate] = o.rill[g.gate];
  if (Array.isArray(o.stones) && o.stones.length === sunStones.length && o.stones.every((v: unknown) => isNum(v, 0, 7) && Number.isInteger(v))) s.stones = [...o.stones] as Stones;
  s.discoveries = ids(o.discoveries, discoveries.map(d => d.id));
  s.milestones = ids(o.milestones, milestones.map(m => m.id));
  for (const f of ['lookedAround', 'ran', 'rested', 'travelled'] as const) s.flags[f] = o.flags?.[f] === true;
  const points = savePoints(spawn);
  s.savePoint = typeof o.savePoint === 'string' && points[o.savePoint] ? o.savePoint : 'arrival';
  const pos = o.position;
  s.position = isNum(pos?.x) && isNum(pos?.z) && walkable({x: pos.x, z: pos.z}) ? {x: pos.x, z: pos.z} : {...points[s.savePoint]};
  if (!walkable(s.position)) s.position = {...spawn};
  s.yaw = isNum(o.yaw, -1e6, 1e6) ? ((o.yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) : 0;
  s.playSeconds = isNum(o.playSeconds, 0, 3.6e6) ? o.playSeconds : 0;
  s.completedAt = typeof o.completedAt === 'string' && !Number.isNaN(Date.parse(o.completedAt)) ? o.completedAt : null;
  return s;
}

export type LoadResult = {state: PlayState; source: 'save' | 'previous' | 'new'; notice: string};

/** Loads the latest usable save. Unreadable storage behaves like a first visit. */
export function loadPlay(storage: Read, scope: string, spawn: Point, walkable: (p: Point) => boolean): LoadResult {
  let raw: string | null = null, prev: string | null = null;
  try { raw = storage.getItem(playSaveKey(scope)); prev = storage.getItem(previousSaveKey(scope)); } catch { /* storage blocked */ }
  const main = decodeSave(raw, spawn, walkable);
  if (main) return {state: main, source: 'save', notice: ''};
  const back = decodeSave(prev, spawn, walkable);
  if (back) return {state: back, source: 'previous', notice: 'Your latest save could not be read, so the previous save was restored.'};
  return {state: newPlayState(spawn), source: 'new', notice: raw ? 'Your save could not be read, so a new session has started.' : ''};
}

/** Writes the save, keeping the last good one as a fallback. False when the browser refuses storage. */
export function writePlay(storage: Read & Write, scope: string, s: PlayState): boolean {
  try {
    const current = storage.getItem(playSaveKey(scope));
    const encoded = JSON.stringify({...s, position: {x: round(s.position.x), z: round(s.position.z)}, yaw: round(s.yaw), playSeconds: Math.round(s.playSeconds)});
    if (current && current !== encoded) storage.setItem(previousSaveKey(scope), current);
    storage.setItem(playSaveKey(scope), encoded);
    return true;
  } catch { return false; }
}
const round = (n: number) => Math.round(n * 100) / 100;
