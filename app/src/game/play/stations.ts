// V17.1 play mode: every interactive thing in the Sanctuary, in the manifest's own metres (+x east, +z toward the
// arrival gateway). Each point is a walkable standing spot checked against the generated manifest in
// tests/play-stations.test.ts (reachable on foot from the spawn). Pure data and functions: no React, no three.js.
import type {Point, SanctuaryManifest} from '../../worlds/sanctuary/sanctuary';

export type InteractKind = 'station' | 'door' | 'portal' | 'sluice' | 'stone' | 'task' | 'discovery' | 'seat' | 'finale';
export type Interactable = Point & {
  id: string;
  kind: InteractKind;
  label: string;
  /** What the prompt says the action does ("Read", "Open", "Turn"). */
  verb: string;
  /** Interaction range in metres from the standing spot. */
  radius: number;
  /** Where the visible object sits when it is not under the explorer's feet (gate, stone, door). */
  object?: Point;
};

export const SAVE_RADIUS = 1.6;

/** Learning stations, each teaching one short lesson (see lessons.ts). */
export const learningStations: Interactable[] = [
  {id: 'welcome', kind: 'station', label: 'Welcome Stone', verb: 'Read', x: 1.6, z: 24.3, radius: 1.6, object: {x: 2.2, z: 24.3}},
  {id: 'circle', kind: 'station', label: 'Circle Stone', verb: 'Read', x: 0, z: 8, radius: 1.8},
  {id: 'water', kind: 'station', label: 'Water Sanctuary lesson', verb: 'Learn', x: 14, z: 0, radius: 1.8},
  {id: 'soil', kind: 'station', label: 'Living Gardens lesson', verb: 'Learn', x: -20, z: 0, radius: 1.8},
  {id: 'wisdom', kind: 'station', label: 'House of Wisdom lesson', verb: 'Learn', x: -19, z: -16, radius: 1.8},
];

/** Cottage doors on Cedar Lane: the home door is the explorer's save point. Door panels sit on the baked doorway. */
export const doors: (Interactable & {home: boolean; door: Point})[] = [
  {id: 'door-home', kind: 'door', label: 'your cottage door', verb: 'Open', x: -15, z: 22.7, radius: 1.5, home: true, door: {x: -15, z: 22.09}},
  {id: 'door-weaver', kind: 'door', label: "the weaver's cottage door", verb: 'Open', x: -21, z: 19.7, radius: 1.5, home: false, door: {x: -21, z: 19.09}},
];

/** Rill puzzle: three sluices on the pond rim (pond centre 20, 0; rim at 5.35 m). */
export const sluices: (Interactable & {gate: 'orchard' | 'market' | 'meadow'})[] = [
  {id: 'sluice-orchard', kind: 'sluice', gate: 'orchard', label: 'Orchard sluice', verb: 'Turn', x: 17, z: -5.1, radius: 1.5, object: {x: 17.5, z: -4.3}},
  {id: 'sluice-market', kind: 'sluice', gate: 'market', label: 'Market sluice', verb: 'Turn', x: 17.1, z: 5.1, radius: 1.5, object: {x: 17.5, z: 4.3}},
  {id: 'sluice-meadow', kind: 'sluice', gate: 'meadow', label: 'Meadow sluice', verb: 'Turn', x: 25.9, z: 0, radius: 1.5, object: {x: 25.2, z: 0}},
];

/** Sun-stone puzzle beside the House of Wisdom. */
export const sunStones: Interactable[] = [
  {id: 'stone-morning', kind: 'stone', label: 'Morning stone', verb: 'Turn', x: -16, z: -19.5, radius: 1.4},
  {id: 'stone-noon', kind: 'stone', label: 'Noon stone', verb: 'Turn', x: -19.5, z: -20.5, radius: 1.4},
  {id: 'stone-evening', kind: 'stone', label: 'Evening stone', verb: 'Turn', x: -22.5, z: -17.5, radius: 1.4},
];

/** Optional discoveries: short, general ecology notes about this concept village. */
export const discoveries: (Interactable & {fact: string})[] = [
  {id: 'find-mycelium', kind: 'discovery', label: 'Mulch ring', verb: 'Look', x: -9, z: -15.5, radius: 1.3, fact: 'Under the mulch, fungal threads link the fruit trees, carrying water and nutrients between roots.'},
  {id: 'find-beds', kind: 'discovery', label: 'Raised beds', verb: 'Look', x: -15.6, z: -11.2, radius: 1.3, fact: 'Raised beds warm early in spring and drain well. Their edges are within reach, so the soil is never trodden.'},
  {id: 'find-kiln', kind: 'discovery', label: 'Clay kiln', verb: 'Look', x: 24, z: -10.6, radius: 1.4, fact: 'Local clay fired in a small kiln becomes the pots the market uses, so little has to travel far.'},
  {id: 'find-sedge', kind: 'discovery', label: 'Pond edge', verb: 'Look', x: 22.9, z: -5.1, radius: 1.3, fact: 'Reeds and sedges on the pond rim slow the water, hold the bank and shelter insects and birds.'},
  {id: 'find-basins', kind: 'discovery', label: 'Twin basins', verb: 'Look', x: 3, z: 14, radius: 1.4, fact: 'The twin basins hold rain from the roofs, so the gardens can be watered through dry weeks.'},
  {id: 'find-lane', kind: 'discovery', label: 'Lane junction', verb: 'Look', x: -22, z: 14, radius: 1.4, fact: 'Lanes follow the gentle fall of the land, so rain runs along them slowly instead of cutting gullies.'},
  {id: 'find-timber', kind: 'discovery', label: 'Timber store', verb: 'Look', x: 11, z: -19.5, radius: 1.4, fact: 'Timber is stacked under cover to season slowly; dry wood lasts for decades in a building.'},
  {id: 'find-shade', kind: 'discovery', label: 'Shaded crossing', verb: 'Look', x: 6, z: -4, radius: 1.4, fact: 'Trees beside paths cool the ground beneath them by several degrees on a summer afternoon.'},
];

/** The last objective: meditate at the heart of the Sanctuary. */
export const finale: Interactable = {id: 'finale', kind: 'finale', label: 'heart of the Sanctuary', verb: 'Meditate', x: 0, z: -13, radius: 1.6};

/** Village stewardship step markers (the existing six-step orchard route), one per district. */
export const taskSpots: Record<string, Point> = {homesteads: {x: -12, z: 14}, market: {x: 12, z: 15}, workshops: {x: 13, z: -12}, orchard: {x: -11, z: -10}};

/** Portals from the manifest. Future Earth is a scene transition; the others link to real Playground missions. */
export function portalInteractables(m: SanctuaryManifest): (Interactable & {category: string})[] {
  return m.portals.filter(p => p.id !== 'community').map(p => ({id: 'portal-' + p.id, kind: 'portal' as const, label: p.title, verb: p.id === 'technology' ? 'Travel to' : 'Visit', x: p.x, z: p.z, radius: 1.5, category: p.category}));
}

export function seatInteractables(m: SanctuaryManifest): Interactable[] {
  return (m.seats ?? []).map(s => ({id: 'seat-' + s.id, kind: 'seat' as const, label: s.label, verb: s.action === 'Sit' ? 'Sit at' : 'Meditate at', x: s.x, z: s.z, radius: 1.1}));
}

/** Every static interactable (the stewardship task marker is added by the game when a step is open). */
export function allInteractables(m: SanctuaryManifest): Interactable[] {
  return [...learningStations, ...doors, ...sluices, ...sunStones, ...discoveries, finale, ...portalInteractables(m), ...seatInteractables(m)];
}

/** Priority when two are in range: the more specific action wins over a nearby bench. */
const priority: Record<InteractKind, number> = {task: 0, finale: 1, station: 2, sluice: 2, stone: 2, door: 3, portal: 3, discovery: 4, seat: 5};

/** The interactable the explorer can act on now, or null. Nearest within range, ties broken by priority. */
export function nearestInteractable(list: readonly Interactable[], p: Point): Interactable | null {
  let best: Interactable | null = null, bestScore = Infinity;
  for (const it of list) {
    const d = Math.hypot(it.x - p.x, it.z - p.z);
    if (d > it.radius) continue;
    const score = d + priority[it.kind] * 0.35;
    if (score < bestScore) { best = it; bestScore = score; }
  }
  return best;
}

export function byId(list: readonly Interactable[], id: string) { return list.find(i => i.id === id) ?? null; }
