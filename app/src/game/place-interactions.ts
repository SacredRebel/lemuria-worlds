// Reusable place interactions for any building or landscape the existing walk system can enter: doors that
// open as the traveller approaches, room discovery, a guided tour through undiscovered rooms, and
// on-device destination progress. Pure functions over the existing residence contract (residence-walk.ts):
// no React, no three.js and no new asset format, so every future Codex package that carries the same
// `interaction` node gets this behaviour without new code.
//
// Practice state only. Discovery is kept on this device per account scope (or 'guest'); nothing here is
// verified, rewarded, sent anywhere or converted to XP. Place ids come from the asset manifest, never from
// a mapping invented here.
import type {ResidenceDoor, ResidenceInteraction, ResidenceRoom, Vec3} from '../worlds/residences/residence-walk';

/** Generic kinds of place the ranch may hold. Behaviour defaults only; which building is which kind comes
 * from an approved package's manifest, not from this file. */
export const placeKinds = ['house', 'farmhouse', 'barn', 'greenhouse', 'stable', 'farm-stand', 'market', 'orchard', 'garden', 'creek', 'trail', 'bridge', 'retreat', 'studio', 'community', 'visitor'] as const;
export type PlaceKind = typeof placeKinds[number];
export type PlaceVerb = 'enter' | 'tour' | 'observe' | 'follow';
const OPEN_AIR: readonly PlaceKind[] = ['orchard', 'garden', 'creek', 'trail', 'bridge'];
/** What a traveller can do at a kind of place. Open-air places are observed or followed, never entered. */
export function placeVerbs(kind: PlaceKind): PlaceVerb[] {
  if (kind === 'trail' || kind === 'bridge') return ['follow', 'observe'];
  if (OPEN_AIR.includes(kind)) return ['observe'];
  return ['enter', 'tour', 'observe'];
}

// ---- Doors ----------------------------------------------------------------------------------------------
/** A door as any of the three contract generations describe it: V34 (`interaction`), the v43 proposal
 * (`leaf`) and the v44 proposal (`dynamic`). Until Paul and Codex settle one rule, all three are read and
 * reduced to one question: does a leaf move? An open threshold never animates and never blocks. */
export type DoorLike = Pick<ResidenceDoor, 'position' | 'normal' | 'width' | 'level'> & Partial<Pick<ResidenceDoor, 'name' | 'interaction'>> & {leaf?: string; dynamic?: boolean};
export function doorMoves(d: DoorLike): boolean {
  if (d.dynamic === false || d.leaf === 'none') return false;
  if (d.leaf === 'hinged' || d.leaf === 'sliding' || d.leaf === 'pocket' || d.dynamic === true) return true;
  return d.interaction === 'enter' || d.interaction === 'pass';
}
/** Opens within OPEN_AT m of the doorway, closes beyond CLOSE_AT (hysteresis, so standing on the line never
 * flickers). Takes DOOR_SECONDS to swing fully. */
export const DOOR = {openAt: 2.2, closeAt: 3.0, seconds: 0.6} as const;
export type DoorState = {open: number; wantOpen: boolean};
export const closedDoor = (): DoorState => ({open: 0, wantOpen: false});
/** Distance from a point to the door's opening (a segment of the door's width across its normal). */
export function doorDistance(d: DoorLike, p: {x: number; z: number}) {
  const tx = -d.normal[1], tz = d.normal[0], half = d.width / 2;
  const dx = p.x - d.position[0], dz = p.z - d.position[2];
  const along = Math.max(-half, Math.min(half, dx * tx + dz * tz));
  return Math.hypot(dx - along * tx, dz - along * tz);
}
/** Advances one door by dt seconds for a traveller at p on `level`. Doors on another floor close.
 * `open` is 0 closed … 1 fully open; a door that does not move is always fully open. */
export function stepDoor(d: DoorLike, s: DoorState, p: {x: number; z: number}, level: number, dt: number): DoorState {
  if (!doorMoves(d)) return {open: 1, wantOpen: true};
  const t = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 1) : 0;
  const dist = level === d.level ? doorDistance(d, p) : Infinity;
  const wantOpen = dist <= DOOR.openAt || (s.wantOpen && dist <= DOOR.closeAt);
  const delta = t / DOOR.seconds;
  return {open: wantOpen ? Math.min(1, s.open + delta) : Math.max(0, s.open - delta), wantOpen};
}
/** Smooth swing angle for a hinged leaf, in radians (ease in-out), for whatever renders the leaf. */
export const doorAngle = (s: DoorState, max = Math.PI * 0.55) => max * (0.5 - 0.5 * Math.cos(Math.PI * s.open));

// ---- Rooms, tours and progress ---------------------------------------------------------------------------
/** Courts and terraces are part of a place but are not "inside". */
export const isInterior = (r: Pick<ResidenceRoom, 'use'>) => !['court', 'terrace'].includes(r.use);
export type PlaceRecord = {entered: boolean; rooms: string[]};
export type PlaceProgress = Record<string, PlaceRecord>;
export type VisitEvent = {kind: 'entered'} | {kind: 'room'; room: string} | {kind: 'complete'; rooms: number};

const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const ROOM = /^[\p{L}\p{N}][\p{L}\p{N} '’&,.()/-]{0,63}$/u;
const MAX_PLACES = 64, MAX_ROOMS = 32, MAX_BYTES = 16384;
export const validPlaceId = (id: unknown): id is string => typeof id === 'string' && ID.test(id);
const validRoom = (r: unknown): r is string => typeof r === 'string' && ROOM.test(r);

/** Records where the traveller stands. Only rooms the place actually has count, so progress cannot be
 * forged by a status naming a room that does not exist. Returns the new progress and what happened. */
export function recordVisit(progress: PlaceProgress, placeId: string, here: {room: string | null; inside: boolean}, rooms: readonly Pick<ResidenceRoom, 'name' | 'use'>[]): {progress: PlaceProgress; events: VisitEvent[]} {
  if (!validPlaceId(placeId)) return {progress, events: []};
  const interior = rooms.filter(isInterior).map((r) => r.name).filter(validRoom).slice(0, MAX_ROOMS);
  const prev = progress[placeId] ?? {entered: false, rooms: []}, events: VisitEvent[] = [];
  let next = prev;
  if (here.inside && !prev.entered) { next = {...next, entered: true}; events.push({kind: 'entered'}); }
  if (here.room && interior.includes(here.room) && !next.rooms.includes(here.room)) {
    next = {...next, entered: true, rooms: [...next.rooms, here.room]};
    if (!prev.entered && !events.length) events.push({kind: 'entered'});
    events.push({kind: 'room', room: here.room});
    if (interior.length && interior.every((r) => next.rooms.includes(r))) events.push({kind: 'complete', rooms: interior.length});
  }
  if (next === prev) return {progress, events};
  if (!(placeId in progress) && Object.keys(progress).length >= MAX_PLACES) return {progress, events: []};
  return {progress: {...progress, [placeId]: next}, events};
}
/** Discovered and total interior rooms of a place. */
export function placeSummary(progress: PlaceProgress, placeId: string, rooms: readonly Pick<ResidenceRoom, 'name' | 'use'>[]) {
  const interior = rooms.filter(isInterior).map((r) => r.name);
  const found = (progress[placeId]?.rooms ?? []).filter((r) => interior.includes(r)).length;
  return {found, total: interior.length, entered: progress[placeId]?.entered === true, complete: interior.length > 0 && found === interior.length};
}
/** The next stop of a guided tour: the nearest undiscovered interior room that has a standing spot, preferring
 * the traveller's floor. Null when every room has been found (or none has a spot). */
export function nextTourStop(rooms: readonly ResidenceRoom[], discovered: readonly string[], from: {level: number; x: number; z: number}): ResidenceRoom | null {
  const todo = rooms.filter((r) => isInterior(r) && r.spot && !discovered.includes(r.name));
  const cost = (r: ResidenceRoom) => Math.hypot((r.spot as Vec3)[0] - from.x, (r.spot as Vec3)[2] - from.z) + (r.level === from.level ? 0 : 1000);
  return todo.sort((a, b) => cost(a) - cost(b) || a.name.localeCompare(b.name))[0] ?? null;
}
/** One wayfinding line for an accessible live region or a prompt. */
export function wayfindingLine(placeName: string, summary: ReturnType<typeof placeSummary>, next: ResidenceRoom | null) {
  if (!summary.total) return placeName;
  if (summary.complete) return `${placeName}: all ${summary.total} rooms discovered`;
  return `${placeName}: ${summary.found} of ${summary.total} rooms discovered` + (next ? ` · next: ${next.name}` : '');
}
/** Every interior room of a parsed interaction node, for callers holding only the node. */
export const interiorRooms = (ix: Pick<ResidenceInteraction, 'rooms'>) => ix.rooms.filter(isInterior);

// ---- Saving on this device ---------------------------------------------------------------------------------
/** Separate from the campaign key, so the campaign save format is untouched and older builds ignore it. */
export const placeProgressKey = (scope: string) => 'playground:place-progress:v1:' + scope;
export function decodePlaceProgress(raw: string | null): PlaceProgress {
  const out: PlaceProgress = Object.create(null);
  if (!raw || raw.length > MAX_BYTES) return out;
  try {
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return out;
    for (const [id, rec] of Object.entries(saved).slice(0, MAX_PLACES)) {
      if (!validPlaceId(id) || !rec || typeof rec !== 'object') continue;
      const r = rec as {entered?: unknown; rooms?: unknown};
      const rooms = Array.isArray(r.rooms) ? [...new Set(r.rooms.filter(validRoom))].slice(0, MAX_ROOMS) : [];
      out[id] = {entered: r.entered === true || rooms.length > 0, rooms};
    }
  } catch { /* corrupt save: start fresh */ }
  return out;
}
export const encodePlaceProgress = (p: PlaceProgress) => JSON.stringify(p);
export function readPlaceProgress(scope: string): PlaceProgress {
  try { return decodePlaceProgress(localStorage.getItem(placeProgressKey(scope))); } catch { return decodePlaceProgress(null); }
}
/** Read the latest save, change it and write it back. Returns false if storage is unavailable. */
export function updatePlaceProgress(scope: string, change: (p: PlaceProgress) => PlaceProgress): boolean {
  try {
    const key = placeProgressKey(scope);
    localStorage.setItem(key, encodePlaceProgress(change(decodePlaceProgress(localStorage.getItem(key)))));
    return true;
  } catch { return false; }
}
