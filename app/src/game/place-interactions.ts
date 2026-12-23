// Reusable place interactions for any building or landscape the existing walk system can enter: doors that
// open as the traveller approaches, room discovery, a guided tour through undiscovered rooms, and
// on-device destination progress. Pure functions over the existing residence contract (residence-walk.ts):
// no React, no three.js and no new asset format, so every future Codex package that carries the same
// `interaction` node gets this behaviour without new code.
//
// Practice state only. Discovery is kept on this device per account scope (or 'guest'); nothing here is
// verified, rewarded, sent anywhere or converted to XP. Place ids come from the asset manifest, never from
// a mapping invented here.
import {roomAt, type ResidenceDoor, type ResidenceInteraction, type ResidenceRoom, type Vec3} from '../worlds/residences/residence-walk';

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
/** Someone who can open a door: the player, or another traveller in the same place. */
export type Passer = {level: number; x: number; z: number};
/** Advances one door by dt seconds for a traveller at p on `level`. Doors on another floor close. `others` open doors
 * too, by the same rule, so everyone who sees the same people sees the same doors open.
 * `open` is 0 closed … 1 fully open; a door that does not move is always fully open. */
export function stepDoor(d: DoorLike, s: DoorState, p: {x: number; z: number}, level: number, dt: number, others: readonly Passer[] = []): DoorState {
  if (!doorMoves(d)) return {open: 1, wantOpen: true};
  const t = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 1) : 0;
  const reach = (q: {x: number; z: number}, on: number) => on === d.level ? doorDistance(d, q) : Infinity;
  const dist = Math.min(reach(p, level), ...others.map((q) => reach(q, q.level)));
  const wantOpen = dist <= DOOR.openAt || (s.wantOpen && dist <= DOOR.closeAt);
  const delta = t / DOOR.seconds;
  return {open: wantOpen ? Math.min(1, s.open + delta) : Math.max(0, s.open - delta), wantOpen};
}
/** Smooth swing angle for a hinged leaf, in radians (ease in-out), for whatever renders the leaf. */
export const doorAngle = (s: DoorState, max = Math.PI * 0.55) => max * (0.5 - 0.5 * Math.cos(Math.PI * s.open));
/** Advances every door of a place at once (by name). With `instant` (reduced motion) a leaf snaps open or shut
 * instead of swinging; the open/close rule is the same. Unknown names in `states` are dropped. */
export function stepDoors(doors: readonly DoorLike[], states: Readonly<Record<string, DoorState>>, p: {x: number; z: number}, level: number, dt: number, instant = false, others: readonly Passer[] = []): Record<string, DoorState> {
  const out: Record<string, DoorState> = {};
  doors.forEach((d, i) => {
    const key = d.name ?? 'door-' + i, s = stepDoor(d, states[key] ?? closedDoor(), p, level, instant ? DOOR.seconds : dt, others);
    out[key] = instant ? {open: s.wantOpen ? 1 : 0, wantOpen: s.wantOpen} : s;
  });
  return out;
}

/** Who a door swings away from: the nearest person on its floor. */
export function nearestPasser(d: DoorLike, people: readonly Passer[]): Passer | null {
  let best: Passer | null = null, least = Infinity;
  for (const q of people) { const far = q.level === d.level ? doorDistance(d, q) : Infinity; if (far < least) { least = far; best = q; } }
  return best;
}
/** The floor a height belongs to. */
export const floorAt = (levels: readonly {y: number}[], y: number) => levels.reduce((best, l, i) => (Math.abs(l.y - y) < Math.abs(levels[best].y - y) ? i : best), 0);

// ---- Entrances, exits and doorway names -------------------------------------------------------------------
/** What lies on each side of a doorway, read from the place's own rooms half a metre either side of the opening.
 * `out` is the side the door's normal points to; null means open ground (outside the building). */
export function doorwaySides(ix: Pick<ResidenceInteraction, 'rooms'>, d: DoorLike): {in: ResidenceRoom | null; out: ResidenceRoom | null} {
  const at = (s: number) => roomAt(ix as ResidenceInteraction, d.level, {x: d.position[0] + d.normal[0] * s, z: d.position[2] + d.normal[1] * s});
  return {in: at(-0.5), out: at(0.5)};
}
export type Doorway = {name: string; label: string; kind: 'entrance' | 'between' | 'to-outside'; level: number; moves: boolean; position: Vec3; normal: [number, number];
  /** A standing place 1.3 m beyond the opening, on the side away from the building's rooms. */
  outside: Vec3};
/** Every doorway of a place with a plain-language label ("Front door", "Living hall ↔ Kitchen", "To the Oak
 * courtyard"), for wayfinding and screen readers. Labels come only from the place's own room names. */
export function doorways(ix: Pick<ResidenceInteraction, 'rooms' | 'doors'>): Doorway[] {
  return ix.doors.map((d, i) => {
    const side = doorwaySides(ix, d), inner = side.in && isInterior(side.in) ? side.in : side.out && isInterior(side.out) ? side.out : side.in ?? side.out;
    const other = inner === side.in ? side.out : side.in, sign = inner === side.out ? -1 : 1;
    const kind: Doorway['kind'] = d.interaction === 'enter' ? 'entrance' : d.interaction === 'pass' ? 'between' : 'to-outside';
    const label = kind === 'entrance' ? (i === 0 ? 'Front door' : 'Entrance') + (inner ? ' to the ' + inner.name : '')
      : kind === 'between' ? (side.in && side.out ? side.in.name + ' ↔ ' + side.out.name : inner ? 'Doorway to the ' + inner.name : 'Inner doorway')
        : 'To the ' + (other && !isInterior(other) ? other.name : 'outside') + (inner ? ' from the ' + inner.name : '');
    return {name: d.name ?? 'door-' + i, label, kind, level: d.level, moves: doorMoves(d), position: d.position, normal: d.normal,
      outside: [d.position[0] + d.normal[0] * 1.3 * sign, d.position[1], d.position[2] + d.normal[1] * 1.3 * sign]};
  });
}
/** Ways out of the building, nearest first: the front door and every door onto a court or terrace on the
 * traveller's floor (other floors cost a stair, so they come last). */
export function waysOut(ix: Pick<ResidenceInteraction, 'rooms' | 'doors'>, from: {level: number; x: number; z: number}): Doorway[] {
  const cost = (w: Doorway) => Math.hypot(w.position[0] - from.x, w.position[2] - from.z) + (w.level === from.level ? 0 : 1000);
  return doorways(ix).filter((w) => w.kind !== 'between').sort((a, b) => cost(a) - cost(b) || a.label.localeCompare(b.label));
}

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

/** A place's own record. Inherited names (`constructor`) are never mistaken for a saved place. */
export const placeRecord = (p: PlaceProgress, id: string): PlaceRecord | undefined => (Object.prototype.hasOwnProperty.call(p, id) ? p[id] : undefined);
/** Records where the traveller stands. Only rooms the place actually has count, so progress cannot be
 * forged by a status naming a room that does not exist. Returns the new progress and what happened. */
export function recordVisit(progress: PlaceProgress, placeId: string, here: {room: string | null; inside: boolean}, rooms: readonly Pick<ResidenceRoom, 'name' | 'use'>[]): {progress: PlaceProgress; events: VisitEvent[]} {
  if (!validPlaceId(placeId)) return {progress, events: []};
  const interior = rooms.filter(isInterior).map((r) => r.name).filter(validRoom).slice(0, MAX_ROOMS);
  const prev = placeRecord(progress, placeId) ?? {entered: false, rooms: []}, events: VisitEvent[] = [];
  let next = prev;
  if (here.inside && !prev.entered) { next = {...next, entered: true}; events.push({kind: 'entered'}); }
  if (here.room && interior.includes(here.room) && !next.rooms.includes(here.room)) {
    next = {...next, entered: true, rooms: [...next.rooms, here.room]};
    if (!prev.entered && !events.length) events.push({kind: 'entered'});
    events.push({kind: 'room', room: here.room});
    if (interior.length && interior.every((r) => next.rooms.includes(r))) events.push({kind: 'complete', rooms: interior.length});
  }
  if (next === prev) return {progress, events};
  if (!placeRecord(progress, placeId) && Object.keys(progress).length >= MAX_PLACES) return {progress, events: []};
  return {progress: {...progress, [placeId]: next}, events};
}
/** Discovered and total interior rooms of a place. */
export function placeSummary(progress: PlaceProgress, placeId: string, rooms: readonly Pick<ResidenceRoom, 'name' | 'use'>[]) {
  const interior = rooms.filter(isInterior).map((r) => r.name);
  const record = placeRecord(progress, placeId);
  const found = (record?.rooms ?? []).filter((r) => interior.includes(r)).length;
  return {found, total: interior.length, entered: record?.entered === true, complete: interior.length > 0 && found === interior.length};
}
/** The next stop of a guided tour: the nearest undiscovered interior room that has a standing spot, preferring
 * the traveller's floor. Null when every room has been found (or none has a spot). */
export function nextTourStop(rooms: readonly ResidenceRoom[], discovered: readonly string[], from: {level: number; x: number; z: number}): ResidenceRoom | null {
  const todo = rooms.filter((r) => isInterior(r) && r.spot && !discovered.includes(r.name));
  const cost = (r: ResidenceRoom) => Math.hypot((r.spot as Vec3)[0] - from.x, (r.spot as Vec3)[2] - from.z) + (r.level === from.level ? 0 : 1000);
  return todo.sort((a, b) => cost(a) - cost(b) || a.name.localeCompare(b.name))[0] ?? null;
}
/** The whole remaining tour in walking order: from where the traveller stands, always the nearest next room
 * (same floor first), as `nextTourStop` would choose it one stop at a time. */
export function tourPlan(rooms: readonly ResidenceRoom[], discovered: readonly string[], from: {level: number; x: number; z: number}): ResidenceRoom[] {
  const seen = [...discovered], plan: ResidenceRoom[] = [];
  let at = from;
  for (let r = nextTourStop(rooms, seen, at); r; r = nextTourStop(rooms, seen, at)) {
    plan.push(r); seen.push(r.name);
    at = {level: r.level, x: (r.spot as Vec3)[0], z: (r.spot as Vec3)[2]};
  }
  return plan;
}
/** One wayfinding line for an accessible live region or a prompt. */
export function wayfindingLine(placeName: string, summary: ReturnType<typeof placeSummary>, next: ResidenceRoom | null) {
  if (!summary.total) return placeName;
  if (summary.complete) return `${placeName}: all ${summary.total} rooms discovered`;
  return `${placeName}: ${summary.found} of ${summary.total} rooms discovered` + (next ? ` · next: ${next.name}` : '');
}
/** Every interior room of a parsed interaction node, for callers holding only the node. */
export const interiorRooms = (ix: Pick<ResidenceInteraction, 'rooms'>) => ix.rooms.filter(isInterior);

// ---- Contextual information ------------------------------------------------------------------------------
/** The campaign's field-note topics (game-start.ts `fieldNoteTopics`) a room can point back to. */
export type FieldTopic = 'soil' | 'water' | 'biodiversity' | 'architecture' | 'community' | 'energy' | 'creative' | 'stewardship';
export type RoomInsight = {theme: string; text: string; topic: FieldTopic};
/** What a kind of room teaches about regenerative design. Keyed by the room `use` the generators write; a use
 * with no entry gets nothing, so no claim is ever invented for an unknown room. These are general design ideas
 * behind the concepts, not measurements or performance claims about any building. */
export const roomInsights: Readonly<Record<string, RoomInsight>> = {
  living: {theme: 'Thermal mass', topic: 'architecture', text: 'Thick rammed-earth and limestone walls soak up daytime warmth and give it back at night, so the shared room stays even in temperature with less heating and cooling.'},
  bed: {theme: 'Night cooling', topic: 'architecture', text: 'Bedrooms sit in the quieter wing. Openings on opposite walls let cool night air flow through and carry away the heat the walls stored during the day.'},
  kitchen: {theme: 'Kitchen to garden', topic: 'soil', text: 'The kitchen sits close to the garden path, so scraps can go straight to compost and back into the soil that grows the next meal.'},
  court: {theme: 'Courtyard climate', topic: 'biodiversity', text: 'Walls around a court block the wind, and a tree in it cools the air with shade and the water its leaves release. It is a sheltered habitat for birds and pollinators.'},
  terrace: {theme: 'Seasonal shade', topic: 'energy', text: 'A pergola with deciduous vines shades the walls in summer. In winter the leaves fall and the low sun warms the house for free.'},
  link: {theme: 'Daylight', topic: 'energy', text: 'A glazed link brings daylight deep into the plan, so fewer lights are needed during the day.'},
  study: {theme: 'Quiet light', topic: 'architecture', text: 'Light from the side and from high windows makes a calm place to work without glare.'},
  stand: {theme: 'Short supply chains', topic: 'community', text: 'Food grown on the land is sold a few steps away, with almost no packaging or transport.'},
  commons: {theme: 'Shared rooms', topic: 'community', text: 'One shared hall replaces many private ones. A community spends less material and energy, and meets more often.'},
  visitor: {theme: 'Arrival and care', topic: 'stewardship', text: 'Visitors arrive here first to learn how to walk the land respectfully and which places are private, before going further.'},
  shop: {theme: 'Local exchange', topic: 'community', text: 'A village shop keeps everyday trade close to home, so value stays with the growers and makers around it.'},
  cafe: {theme: 'Food culture', topic: 'soil', text: 'A café and bakery turn the harvest into daily food. Seasonal menus follow what the soil can give.'},
  gallery: {theme: 'Makers', topic: 'creative', text: 'Work made in the studios upstairs is shown and sold where it was made, so people meet the makers.'},
  entry: {theme: 'Threshold', topic: 'architecture', text: 'A boot room at the door keeps dust, mud and seeds on the way in out of the living rooms, and gives coats and wet gear a place to dry.'},
  bath: {theme: 'Water care', topic: 'water', text: 'Fixtures grouped on one wall keep pipe runs short. Water from basins and showers can be kept apart from the toilet, so a greywater garden is possible later.'},
  studio: {theme: 'Creative production', topic: 'creative', text: 'Studios above the shops let people live near their work. Making and living share one roof, a stair apart.'},
};
export const roomInsight = (room: Pick<ResidenceRoom, 'use'> | null | undefined): RoomInsight | null =>
  room && Object.prototype.hasOwnProperty.call(roomInsights, room.use) ? roomInsights[room.use] : null;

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
/** What one traveller scope (an account id or 'guest') has discovered, and the latest discovery to announce.
 * The scope travels with the progress so state from one account can never be applied to another. */
export type DiscoveryState = {scope: string; progress: PlaceProgress; announce: VisitEvent | null; /** The last visit could not be written, so memory holds more than the disk. */ unsaved?: boolean};
export const freshDiscovery = (scope: string, read: (scope: string) => PlaceProgress): DiscoveryState => ({scope, progress: read(scope), announce: null});
/** The saved copy plus any rooms this same scope found while storage was refusing writes. Another scope's memory
 * is never added. */
export function withUnsaved(state: DiscoveryState, scope: string, disk: PlaceProgress): PlaceProgress {
  if (state.scope !== scope || !state.unsaved) return disk;
  const out: PlaceProgress = Object.assign(Object.create(null), disk);
  for (const id of Object.keys(state.progress)) {
    const mine = state.progress[id], theirs = placeRecord(disk, id);
    if (!theirs && Object.keys(out).length >= MAX_PLACES) continue;
    out[id] = {entered: mine.entered || !!theirs?.entered, rooms: [...new Set([...(theirs?.rooms ?? []), ...mine.rooms])].slice(0, MAX_ROOMS)};
  }
  return out;
}
/** Settle one visit for `scope`. `stored` writes the visit to the latest saved copy and returns it with its
 * events, or null when storage is unavailable; then the visit is applied in memory to this scope's progress.
 * If `state` belongs to another scope (an account switch the reset has not caught up with), it is dropped and
 * the scope starts from its own saved copy: earlier progress and announcements never cross accounts. */
export function settleDiscovery(state: DiscoveryState, scope: string, stored: (visit: (p: PlaceProgress) => {progress: PlaceProgress; events: VisitEvent[]}) => {progress: PlaceProgress; events: VisitEvent[]} | null,
  placeId: string, here: {room: string | null; inside: boolean}, rooms: readonly Pick<ResidenceRoom, 'name' | 'use'>[], read: (scope: string) => PlaceProgress): DiscoveryState {
  const base = state.scope === scope ? state : freshDiscovery(scope, read);
  const saved = stored((p) => recordVisit(withUnsaved(base, scope, p), placeId, here, rooms));
  const r = saved ?? recordVisit(base.progress, placeId, here, rooms);
  const announce = r.events.length ? r.events[r.events.length - 1] : base.announce;
  // A successful write returns the latest saved copy, which may hold rooms another tab found: show those too,
  // even when this visit itself found nothing new.
  const news = (p: PlaceProgress) => Object.keys(p).some((id) => { const had = placeRecord(base.progress, id); return !had || (p[id].entered && !had.entered) || p[id].rooms.some((q) => !had.rooms.includes(q)); });
  if (saved) return r.events.length || news(r.progress) ? {scope, progress: r.progress, announce} : base;
  return r.progress === base.progress ? base : {scope, progress: r.progress, announce, unsaved: true};
}
/** Read the latest save, change it and write it back. Returns false if storage is unavailable. */
export function updatePlaceProgress(scope: string, change: (p: PlaceProgress) => PlaceProgress): boolean {
  try {
    const key = placeProgressKey(scope);
    localStorage.setItem(key, encodePlaceProgress(change(decodePlaceProgress(localStorage.getItem(key)))));
    return true;
  } catch { return false; }
}
