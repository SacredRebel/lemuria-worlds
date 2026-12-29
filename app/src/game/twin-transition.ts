// L60-07: moving between the Black Mountain map (the twin, SacredRebel/black-mountain-spatial /twin/) and Lemuria
// Worlds, building by building, without losing which building, which phase or the way back.
//
// The link contract is additive to the existing one. The twin already links to /worlds/black-mountain; it may add
//   ?twin=<building id>&phase=<scenario id>[&type=<building type>][&from=inspect|walk|inside]
// Every value is untrusted input: it is matched against fixed patterns and lists here, never shown as typed and
// never turned into a link. Older Worlds builds ignore these parameters and open the same page, so the link is
// safe to ship from the twin first. Appearance travels separately in the existing #character= fragment
// (plugs/character-entry.ts), which this module never reads.
//
// The way back is built only from the validated id and phase, on a fixed origin:
//   <the map, game/dashboard/map-address.ts>/?building=<id>&scenario=<phase>[&enter=1]
// A twin build that does not yet read those parameters opens its normal start view, which is a safe fallback.
//
// Crosswalk: a twin building opens a walk-in Worlds experience ONLY where a generator has recorded that building's
// twin id (today: the three Lemuria Village buildings, village-family-generator.mjs `twin.ids`, read at runtime from
// /worlds/village/manifest.json). The ten Founders Collection residences are separate design studies: no twin
// Founders Estates building is matched to any of them until that crosswalk is verified and approved.
//
// Practice only: no XP, rewards, account or network writes. The entry is kept for this browser tab only.
import {fieldNoteTopics, journeyChapters} from './game-start';
import {campaignActivities, decodeCampaign} from './sanctuary-campaign';
import type {FieldTopic} from './place-interactions';
import {bmrMapUrl} from './dashboard/map-address';
import {villageShort, villagePath} from '../worlds/village/village-links';

export const TWIN_MAP_URL = bmrMapUrl;

/** The twin's four scenarios (twin.json `scenarios`), and the Worlds masterplan phase each one opens. */
export const TWIN_PHASES = [
  {id: 'existing', label: 'Today', masterplan: 1},
  {id: 'phase1', label: 'Phase 1 · Foundation', masterplan: 1},
  {id: 'phase2', label: 'Phase 2 · Expansion', masterplan: 2},
  {id: 'phase3', label: 'Phase 3 · Full vision', masterplan: 3},
] as const;
export type TwinPhase = typeof TWIN_PHASES[number]['id'];

export type TwinUse = 'residence' | 'agriculture' | 'energy' | 'water' | 'wellness' | 'hospitality' | 'community' | 'commerce' | 'creative' | 'culture' | 'recreation';
/** The twin's building types and their own labels and uses (twin/data/twin.json, black-mountain-spatial@243b1a5).
 * A vocabulary for naming a type safely, not a building registry: ids, positions and sizes stay in the twin. */
export const TWIN_TYPES: Readonly<Record<string, {label: string; use: TwinUse}>> = {
  adu: {label: 'Accessory dwelling (ADU)', use: 'residence'},
  arena: {label: 'Covered riding arena', use: 'agriculture'},
  backlot: {label: 'Studio backlot (paved)', use: 'creative'},
  barn: {label: 'Farm barn', use: 'agriculture'},
  battery: {label: 'Battery & microgrid hub', use: 'energy'},
  boathouse: {label: 'Swim & boathouse', use: 'recreation'},
  cabin: {label: 'Guest cabin', use: 'hospitality'},
  chalet: {label: 'Ridge chalet', use: 'residence'},
  cluster_home: {label: 'Cluster home', use: 'residence'},
  estate_home: {label: 'Estate residence', use: 'residence'},
  farm_stand: {label: 'Farm stand (≤ 400 sf)', use: 'commerce'},
  farmworker: {label: 'Farmworker dwelling', use: 'residence'},
  field: {label: 'Market-farm field (crop rows)', use: 'agriculture'},
  garden: {label: 'Healing garden (planted beds)', use: 'wellness'},
  greenhouse: {label: 'Greenhouse', use: 'agriculture'},
  hotel_wing: {label: 'Resort hotel wing', use: 'hospitality'},
  kitchen_hall: {label: 'Kitchen & dining hall', use: 'community'},
  lodge: {label: 'Retreat lodge', use: 'hospitality'},
  orchard: {label: 'Orchard / food forest', use: 'agriculture'},
  partner_hall: {label: 'Partner campus hall', use: 'community'},
  pavilion: {label: 'Healing pavilion', use: 'wellness'},
  plaza: {label: 'Village plaza', use: 'community'},
  pod_home: {label: 'Earth-sheltered pod home', use: 'residence'},
  pool: {label: 'Mineral pool', use: 'wellness'},
  research: {label: 'Research shed', use: 'agriculture'},
  retreat_hall: {label: 'Retreat hall', use: 'hospitality'},
  solar: {label: 'Ground-mount solar array', use: 'energy'},
  spa: {label: 'Spa & bathhouse', use: 'wellness'},
  stable: {label: 'Stable', use: 'agriculture'},
  stage: {label: 'Sound stage', use: 'creative'},
  studio_support: {label: 'Studio support', use: 'creative'},
  tank: {label: 'Water storage tank (fire + domestic)', use: 'water'},
  temple: {label: 'Ceremonial dome (concept)', use: 'culture'},
  village_shop: {label: 'Village shop row', use: 'commerce'},
  visitor: {label: 'Visitor centre & commons', use: 'community'},
  wisdom: {label: 'Wisdom & learning centre', use: 'culture'},
};

const FROM = ['inspect', 'walk', 'inside'] as const;
export type TwinEntry = {building: string; phase: TwinPhase; type: string | null; from: typeof FROM[number]};

const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const isPhase = (v: string | null): v is TwinPhase => TWIN_PHASES.some((p) => p.id === v);
const BUILDING = /^b\d{3,4}$/;

/** The twin entry carried by a query string, or null when there is none or anything about it is off. Never throws. */
export function parseTwinEntry(search: string): TwinEntry | null {
  if (typeof search !== 'string' || search.length > 512) return null;
  let q: URLSearchParams;
  try { q = new URLSearchParams(search); } catch { return null; }
  const building = q.get('twin'), phase = q.get('phase'), type = q.get('type'), from = q.get('from');
  if (!building || !BUILDING.test(building) || !isPhase(phase)) return null;
  if (q.getAll('twin').length > 1 || q.getAll('phase').length > 1) return null;
  return {
    building, phase,
    type: type && /^[a-z_]{1,32}$/.test(type) && own(TWIN_TYPES, type) ? type : null,
    from: (FROM as readonly string[]).includes(from ?? '') ? from as TwinEntry['from'] : 'inspect',
  };
}

/** The same entry as query parameters, to carry it onto another Worlds page. */
export function twinEntryQuery(e: TwinEntry): string {
  const q = new URLSearchParams({twin: e.building, phase: e.phase});
  if (e.type) q.set('type', e.type);
  if (e.from !== 'inspect') q.set('from', e.from);
  return q.toString();
}

export const phaseInfo = (p: TwinPhase) => TWIN_PHASES.find((x) => x.id === p)!;
/** The Worlds masterplan phase (1 to 3) an entry opens on. */
export const masterplanPhase = (search: string): number | null => { const e = parseTwinEntry(search); return e ? phaseInfo(e.phase).masterplan : null; };

/** The way back to the map at the same building and phase. Built only from validated parts, on a fixed origin. */
export function twinReturnUrl(e: TwinEntry): string {
  const q = new URLSearchParams({building: e.building, scenario: e.phase});
  if (e.from === 'inside') q.set('enter', '1');
  return TWIN_MAP_URL + '?' + q.toString();
}

/** What a Worlds village asset records about the twin building it was sized from (manifest `twin`). */
export type TwinRecord = {type: string; ids: string[]; phase: string};
export type Crosswalk =
  | {kind: 'walk-in'; name: string; short: string; path: string; buildingPhase: TwinPhase; source: string}
  | {kind: 'design-studies'}
  | {kind: 'twin-only'};

/** Where a twin building can be explored in Worlds. Only a recorded twin id opens a walk-in experience. */
export function crosswalk(e: TwinEntry, village: readonly {id: string; name: string; twin?: TwinRecord}[] | null): Crosswalk {
  const hit = village?.find((a) => Array.isArray(a.twin?.ids) && a.twin!.ids.includes(e.building));
  if (hit && isPhase(hit.twin!.phase)) {
    const short = villageShort(hit.id);
    return {kind: 'walk-in', name: hit.name, short, path: villagePath(short) + '&' + twinEntryQuery({...e, type: hit.twin!.type in TWIN_TYPES ? hit.twin!.type : e.type}), buildingPhase: hit.twin!.phase, source: 'Lemuria Village generator, twin ids ' + hit.twin!.ids.join(', ')};
  }
  if (e.type && TWIN_TYPES[e.type].use === 'residence') return {kind: 'design-studies'};
  return {kind: 'twin-only'};
}

/** The type that names the building: the generator's record wins over the link's `type`. */
export function entryType(e: TwinEntry, walk: Crosswalk, village: readonly {twin?: TwinRecord}[] | null): string | null {
  if (walk.kind === 'walk-in') { const t = village?.find((a) => a.twin?.ids.includes(e.building))?.twin?.type; if (t && own(TWIN_TYPES, t)) return t; }
  return e.type;
}

/** A twin building listed for a later phase than the one being viewed: the map would not show it yet. */
export function phaseMismatch(selected: TwinPhase, building: TwinPhase): boolean {
  const order = TWIN_PHASES.map((p) => p.id) as string[];
  return order.indexOf(building) > order.indexOf(selected);
}

// ---- contextual education: one idea for every twin use, each tied to an existing field-note topic and so to the
// journey lesson and chapter that teach it. General design ideas, not measured results or approvals.
export type TwinLesson = {theme: string; text: string; topic: FieldTopic};
export const USE_LESSONS: Readonly<Record<TwinUse, TwinLesson>> = {
  residence: {theme: 'Homes that hold their warmth', topic: 'architecture', text: 'Thick earth and stone walls, deep eaves and openings on opposite sides let a home stay comfortable with little heating or cooling. Clustering homes leaves more land open for food and habitat.'},
  agriculture: {theme: 'Living soil', topic: 'soil', text: 'Cover crops, compost and fewer passes with machines build the soil’s organic matter, so it holds more water and feeds the crops that grow in it.'},
  energy: {theme: 'Sun, storage and a small grid', topic: 'energy', text: 'Solar arrays make power by day; batteries hold it for the evening; a microgrid shares it between buildings and can keep essential loads running when the wider grid is down.'},
  water: {theme: 'Water kept for when it matters', topic: 'water', text: 'Storage tanks hold water for households and for firefighting. On fire-prone ground, enough stored water and a clear access route are planned before buildings.'},
  wellness: {theme: 'Healing landscapes', topic: 'biodiversity', text: 'Planted gardens with native species give shade, quiet and habitat at once. People recover better near living green space, and pollinators find food there.'},
  hospitality: {theme: 'Guests on the land', topic: 'stewardship', text: 'Guest buildings are grouped near arrival routes, so visitors learn how to walk the land respectfully and private and sensitive places stay quiet.'},
  community: {theme: 'Shared rooms', topic: 'community', text: 'One shared hall, kitchen or plaza replaces many private ones. A community spends less material and energy, and meets more often.'},
  commerce: {theme: 'Short supply chains', topic: 'community', text: 'Food and goods made on the land are sold a few steps away, with little packaging or transport, so value stays with the growers and makers.'},
  creative: {theme: 'Creative production', topic: 'creative', text: 'Studios turn the story of a place into films, music and art. Shared stages and support spaces mean less building for more work.'},
  culture: {theme: 'Learning together', topic: 'stewardship', text: 'A place for learning and gathering. What happens there is for the community and its partners to shape; this concept does not depict or claim any real ceremony or tradition.'},
  recreation: {theme: 'Water and recreation', topic: 'water', text: 'Swimming and boating spaces are planned around clean water and the habitat that depends on it, with the shoreline kept planted.'},
};
/** Ecological context every twin building shares, from the twin's own hazard and habitat layers. */
export const SITE_CONTEXT = 'On the map this building sits in Upper Ojai ground that is mapped as a Very High fire hazard zone, near streams and habitat. The twin shows those layers; nothing here is surveyed or approved.';

export const lessonFor = (type: string | null): TwinLesson | null => (type && own(TWIN_TYPES, type) ? USE_LESSONS[TWIN_TYPES[type].use] : null);

/** The journey chapter and Sanctuary lesson that teach a field-note topic, read from the existing eight chapters. */
export function lessonChapter(topic: FieldTopic): {chapter: number; chapterTitle: string; lesson: string} | null {
  const note = fieldNoteTopics.find(([id]) => id === topic);
  if (!note) return null;
  const activityId = note[2], chapters = journeyChapters(decodeCampaign(null));
  const ch = chapters.find((c) => c.objectives.some((o) => o.activityId === activityId)) ?? chapters.find((c) => c.objectives.some((o) => o.id === activityId));
  const lesson = campaignActivities.find((a) => a.id === activityId)?.title ?? '';
  return ch ? {chapter: ch.number, chapterTitle: ch.title, lesson} : null;
}

// ---- this tab's entry, so the way back survives moving between Worlds pages and a reload.
export const TWIN_ENTRY_KEY = 'lemuria:twin-entry:v1';
export function saveTwinEntry(e: TwinEntry, store: Pick<Storage, 'setItem'> | null = safeSession()) {
  try { store?.setItem(TWIN_ENTRY_KEY, twinEntryQuery(e)); } catch { /* storage full or blocked: the URL still carries it */ }
}
export function readTwinEntry(store: Pick<Storage, 'getItem'> | null = safeSession()): TwinEntry | null {
  try { const raw = store?.getItem(TWIN_ENTRY_KEY); return raw ? parseTwinEntry(raw) : null; } catch { return null; }
}
export function clearTwinEntry(store: Pick<Storage, 'removeItem'> | null = safeSession()) {
  try { store?.removeItem(TWIN_ENTRY_KEY); } catch { /* nothing to clear */ }
}
function safeSession(): Storage | null { try { return typeof sessionStorage === 'undefined' ? null : sessionStorage; } catch { return null; } }

/** Worlds pages that belong to the Black Mountain proposal, where the way back to the map is offered. */
export const TWIN_PAGES = ['/worlds/black-mountain', '/worlds/village', '/worlds/residences'];
export const onTwinPage = (pathname: string) => TWIN_PAGES.some((p) => pathname === p || pathname.startsWith(p + '/'));
