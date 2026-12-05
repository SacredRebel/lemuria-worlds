// Pure state for the World Portal HUD: saved journey, search, session notices, joystick and auto-walk.
// Nothing here talks to Playground; verified progress, missions and events stay Playground-owned.
import {sanctuaryBasin} from '../../worlds/sanctuary/sanctuary-movement';
import {campaignKey} from '../sanctuary-campaign';

export type HudMode = 'full' | 'minimal' | 'cinematic';
export const hudModes: readonly HudMode[] = ['full', 'minimal', 'cinematic'];
export type Point = {x: number; z: number};

/** The courtyard of the World Portal is the only world whose position this device restores. */
export const journeyWorlds = ['sanctuary-courtyard'] as const;
export type JourneyWorld = typeof journeyWorlds[number];
export type JourneyState = {version: 1; world: JourneyWorld; position: Point; hud: HudMode; savedAt: number};

export function journeyKey(scope: string) {
  return 'lemuria:journey:v1:' + scope;
}

/** Courtyard bounds match moveInWorld; the stone basin is not a valid place to stand. */
export function validPosition(p: unknown): p is Point {
  if (!p || typeof p !== 'object') return false;
  const {x, z} = p as Record<string, unknown>;
  if (typeof x !== 'number' || typeof z !== 'number' || !Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (x < -8 || x > 8 || z < -7 || z > 7) return false;
  return Math.hypot(x - sanctuaryBasin.x, z - sanctuaryBasin.z) >= sanctuaryBasin.radius + 0.22;
}

export function decodeJourneyState(raw: string | null): JourneyState | null {
  if (!raw || raw.length > 512) return null;
  try {
    const v = JSON.parse(raw);
    if (!v || v.version !== 1 || !journeyWorlds.includes(v.world) || !hudModes.includes(v.hud)) return null;
    if (!validPosition(v.position) || typeof v.savedAt !== 'number' || !Number.isFinite(v.savedAt)) return null;
    return {version: 1, world: v.world, position: {x: v.position.x, z: v.position.z}, hud: v.hud, savedAt: v.savedAt};
  } catch {
    return null;
  }
}

export function readJourneyState(storage: Pick<Storage, 'getItem'>, scope: string): JourneyState | null {
  try {
    return decodeJourneyState(storage.getItem(journeyKey(scope)));
  } catch {
    return null;
  }
}

export function writeJourneyState(storage: Pick<Storage, 'setItem'>, scope: string, state: Omit<JourneyState, 'version' | 'savedAt'>, now = Date.now()) {
  const next: JourneyState = {version: 1, world: state.world, position: state.position, hud: state.hud, savedAt: now};
  if (!decodeJourneyState(JSON.stringify(next))) return false;
  try {
    storage.setItem(journeyKey(scope), JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

/** A journey can be resumed when this device holds a valid position or a saved Sanctuary campaign. */
export function hasSavedJourney(storage: Pick<Storage, 'getItem'>, scope: string) {
  try {
    return readJourneyState(storage, scope) !== null || storage.getItem(campaignKey(scope)) !== null;
  } catch {
    return false;
  }
}

// ---- Search ----------------------------------------------------------------------------------
export type SearchKind = 'destination' | 'world' | 'experience' | 'panel';
export type SearchItem = {id: string; label: string; kind: SearchKind; keywords?: string};
export function searchHud<T extends SearchItem>(query: string, items: readonly T[], limit = 8): T[] {
  const tokens = query.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean).slice(0, 6);
  if (!tokens.length) return [];
  return items.filter(item => {
    const text = (item.label + ' ' + item.kind + ' ' + (item.keywords ?? '')).toLowerCase().normalize('NFKD');
    return tokens.every(t => text.includes(t));
  }).slice(0, limit);
}

// ---- Session notices (only events that actually happened in this tab) -------------------------
export type Notice = {id: string; text: string; at: number; read: boolean};
export function pushNotice(list: readonly Notice[], id: string, text: string, at = Date.now(), cap = 20): Notice[] {
  if (list.some(n => n.id === id)) return [...list];
  return [{id, text, at, read: false}, ...list].slice(0, cap);
}
export function markNoticesRead(list: readonly Notice[]): Notice[] {
  return list.map(n => n.read ? n : {...n, read: true});
}
export const unreadCount = (list: readonly Notice[]) => list.filter(n => !n.read).length;

// ---- Joystick ---------------------------------------------------------------------------------
/** Screen offset from the joystick centre → world direction (screen up = north = -z). */
export function joystickVector(dx: number, dy: number, radius: number, deadzone = 0.18): Point & {magnitude: number} {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || !(radius > 0)) return {x: 0, z: 0, magnitude: 0};
  const length = Math.hypot(dx, dy) / radius;
  if (length <= deadzone) return {x: 0, z: 0, magnitude: 0};
  const magnitude = Math.min(1, (length - deadzone) / (1 - deadzone));
  const scale = magnitude / (Math.hypot(dx, dy) || 1);
  return {x: dx * scale, z: dy * scale, magnitude};
}

// ---- Auto-walk to a selected destination ------------------------------------------------------
export const arrivalRadius = 1.2;
/** Next bounded step toward a target, or null once arrived. Each step is at most `stride` units. */
export function stepToward(from: Point, to: Point, stride = 0.35): Point | null {
  const dx = to.x - from.x, dz = to.z - from.z, distance = Math.hypot(dx, dz);
  if (![dx, dz].every(Number.isFinite) || distance <= arrivalRadius) return null;
  const s = Math.min(stride, distance) / distance;
  return {x: dx * s, z: dz * s};
}

/** Compass heading and distance for a destination card, in local world units. */
export function bearing(from: Point, to: Point) {
  const dx = to.x - from.x, dz = to.z - from.z, distance = Math.hypot(dx, dz);
  if (!Number.isFinite(distance)) return {distance: NaN, label: 'Unknown'};
  if (distance <= arrivalRadius) return {distance, label: 'Here'};
  const angle = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360;
  const label = ['North', 'North-east', 'East', 'South-east', 'South', 'South-west', 'West', 'North-west'][Math.round(angle / 45) % 8];
  return {distance, label};
}

/** True when keyboard focus is in a text entry, so walking keys must not move the traveler. */
export function isTypingTarget(el: Element | null): boolean {
  if (!el) return false;
  if (el instanceof HTMLElement && el.isContentEditable) return true;
  const tag = el.tagName.toLowerCase();
  if (tag === 'textarea' || tag === 'select') return true;
  if (tag !== 'input') return false;
  const type = (el.getAttribute('type') ?? 'text').toLowerCase();
  return !['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'file'].includes(type);
}
