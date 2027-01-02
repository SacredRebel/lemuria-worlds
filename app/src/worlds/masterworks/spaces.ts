// The L66-04 collection: types of its manifest (black-mountain-spatial docs/master-plan/l66-04) and its links.
import {SOFTWARE_GPU} from '../living-earth/kit/quality';
import {EYE, type P3, type WalkGrid} from './walk-grid';
export type Held = {id: string; name: string; status: 'held'; why: string};
export type Space = {id: string; slug: string; name: string; origin: string; origin_note: string; idea: string; geometry: string; arrival: string; light: string; sound: string; land: string; materials: string;
  extent_m: [number, number]; top_m: number; seats: number | null; rooms: {name: string; area_m2: number; note?: string}[]; acoustics: null | {volume_m3: number; rt60_500hz_s_empty: number; rt60_500hz_s_occupied: number; occupied_people: number; status: string};
  /** False for a concept that has no place on the land; then `site` is null. */ placed?: boolean;
  site: {territory: string; slope_pct: number; archaeology_sensitive: boolean} | null; skyline: number[]; triangles: [number, number]};
export type Manifest = {schema: 'l66-04-manifest/1'; status: string; held: Held[]; spaces: Space[]};
export type AcousticZone = {name: string; at: P3; radius: number; seconds: number; wet: number};
export type Emitter = {kind: 'gong' | 'drum' | 'instrument-chime' | 'flute' | 'tube' | 'wind' | 'birds' | 'chime' | 'voice' | 'drip' | 'bees' | 'crickets' | 'water' | 'fire'; at: P3; gain?: number; hz?: number; name?: string};
export type Interaction = {schema: string; spawn: P3; look: P3; pad_m: number; /** Sunken courts, [x0, z0, x1, z1]: open ground is not at 0 there. */ pits?: [number, number, number, number][]; /** Rooms where no sound is played. */ quiet?: string[]; acousticZones?: AcousticZone[]; seats?: {id:string;room:string;at:P3;yaw:number;radius:number}[]; audio: Emitter[]; stations: {title: string; text: string; at: P3}[]; tour: [P3, P3][]; rooms: {name: string; area_m2: number; at: [number, number]; note?: string}[]; hours: {h: number; at: P3}[] | null};
export const ROOT = '/worlds/masterworks/';
/** Phones walk in the Temple of Resonance's lighter model: the same rooms and walls without the cut stone. For every other space the light model is only a shape for far away. */
export const modelUrl = (slug: string, roomy = true) => ROOT + slug + (!roomy && slug === 'temple-of-resonance' ? '-lod1' : '') + '.glb';
/** Whether this machine gets the full model and its surface pictures. `full` asks for them on a machine without a graphics chip, as the checks of the full Temple do. */
export const roomFor = (m: {coarse: boolean; saveData?: boolean; gpu: string; full?: boolean}) => !m.coarse && !m.saveData && (m.full === true || !SOFTWARE_GPU.test(m.gpu));
/** Accepts a slug or an id (l66-mw-04, mw-04) in any case; null when unknown. */
export function resolveSpace(raw: string | null | undefined, spaces: readonly {id: string; slug: string}[]): string | null {
  const v = (raw ?? '').trim().toLowerCase(); if (!/^[a-z0-9-]{1,64}$/.test(v)) return null;
  return spaces.find((s) => v === s.slug || v === s.id.toLowerCase() || v === s.id.toLowerCase().replace('l66-', ''))?.slug ?? null;
}
/** Smooth path through the tour stops, paced by distance; u runs 0 to 1. */
export function tourAt(T: readonly [P3, P3][], u: number): [P3, P3] {
  const P = T.map(([a, b]) => [...a, ...b]), d = [0]; for (let i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]) + .6);
  const want = Math.max(0, Math.min(1, u)) * d[d.length - 1]; let i = 0; while (i < P.length - 2 && d[i + 1] < want) i++;
  const f = (want - d[i]) / (d[i + 1] - d[i]), ext = (a: number[], b: number[]) => a.map((v, k) => 2 * v - b[k]), a = P[i - 1] ?? ext(P[0], P[1]), b = P[i], c = P[i + 1], e = P[i + 2] ?? ext(c, b);
  const q = b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * f ** 3));
  return [[q[0], q[1], q[2]], [q[3], q[4], q[5]]];
}
/** The room whose centre is nearest among those close enough to be in or right beside, by its own area. */
export function roomAt(rooms: Interaction['rooms'], x: number, z: number) {
  let best: Interaction['rooms'][number] | null = null, k = 1.25; for (const r of rooms) { const q = Math.hypot(x - r.at[0], z + r.at[1]) / Math.max(1.8, Math.sqrt(r.area_m2 / Math.PI)); if (q < k) { k = q; best = r; } } return best;
}
/** Where to stand on going to a room: free ground that counts as that room, by a tour stop if it has one, looking where the tour looks from there. */
export function arrive(grid: Pick<WalkGrid, 'floor' | 'blocked'>, info: Pick<Interaction, 'rooms' | 'tour'>, room: Interaction['rooms'][number]): {p: P3; yaw: number; pitch: number} | null {
  const x = room.at[0], z = -room.at[1], size = Math.sqrt(room.area_m2 / Math.PI), off = (t: [P3, P3]) => Math.hypot(t[0][0] - x, t[0][2] - z), top = Math.max(size < 3 ? .35 : .9, ...info.tour.filter((t) => off(t) < size).map((t) => t[0][1] - .7));
  const stops = info.tour.filter((t) => off(t) < size && roomAt(info.rooms, t[0][0], t[0][2]) === room).sort((a, b) => off(a) - off(b));
  const walk = info.tour.length > 1 ? Array.from({length: 201}, (_, i) => tourAt(info.tour, i / 200)[0]).reduce((m, p) => (Math.hypot(p[0] - x, p[2] - z) < Math.hypot(m[0] - x, m[2] - z) ? p : m)) : [x, 0, z];
  const near = Math.hypot(walk[0] - x, walk[2] - z) < size * 1.6 && size < 4 ? [[walk[0], walk[2], null] as const] : [];     // a sculpture is met from the path, not from inside it
  for (const same of [true, false]) for (const [cx, cz, look] of [...stops.map(([p, l]) => [p[0], p[2], l] as const), ...near, [x, z, null] as const]) for (let r = 0; r < Math.max(6, size); r += .3) for (let a = 0; a < 16; a++) {
    const px = cx + Math.sin(a / 8 * Math.PI) * r, pz = cz + Math.cos(a / 8 * Math.PI) * r, f = grid.floor(px, pz, top); if (!Number.isFinite(f) || grid.floor(px, pz, f + 1) > f + .05 || grid.blocked(px, pz, f, .45) || (same && roomAt(info.rooms, px, pz) !== room)) continue;
    const to = look ?? (Math.hypot(px - x, pz - z) > 1 ? [x, f + EYE, z] : [0, f + EYE, 0]), flat = Math.hypot(to[0] - px, to[2] - pz);
    return {p: [px, f, pz], yaw: flat > .5 ? Math.atan2(px - to[0], pz - to[2]) : 0, pitch: Math.max(-.3, Math.min(.35, Math.atan2(to[1] - f - EYE, Math.max(flat, 1))))};
  }
  return null;
}
