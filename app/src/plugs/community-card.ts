// Plug 2 — Lemuria's community card (the door Playground's globe opens).
import card from '../../../community/lemuria.card.json';
import {playground} from './playground-auth';

export type CommunityCard = typeof card;
export const lemuriaCard: CommunityCard = card;
/** The card's website and onboarding stay on lemuria.life. */
export function cardLinks(c: CommunityCard = lemuriaCard) {
  return {website: /^https:\/\//.test(c.url) ? c.url : 'https://lemuria.life', status: c.status};
}


/** An event Playground has published for Lemuria's node. Playground owns every field. */
export type PublishedEvent = {id: string; title: string; summary: string; startsAt: string; endsAt: string; format: 'online' | 'in_world' | 'in_person'; locationLabel: string; url: string | null};
export type EventsResult = {state: 'unconfigured'} | {state: 'unavailable'} | {state: 'ready'; events: PublishedEvent[]};

/** True when `s` has no lone UTF-16 surrogate (ES2020 has no String#isWellFormed). */
function wellFormed(s: string) {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) { const n = s.charCodeAt(i + 1); if (!(n >= 0xdc00 && n <= 0xdfff)) return false; i++; }
    else if (c >= 0xdc00 && c <= 0xdfff) return false;
  }
  return true;
}
/** Code points, the unit PostgreSQL's char_length counts, so a valid 140-emoji title is not cut to 70. */
const codePoints = (s: string) => { let n = 0; for (const _ of s) n++; return n; };

/** 'missing' for absent or blank text; 'invalid' for anything malformed or over the contract limit. Never truncates. */
function text(v: unknown, max: number): string | 'missing' | 'invalid' {
  if (v === undefined || v === null) return 'missing';
  if (typeof v !== 'string' || !wellFormed(v)) return 'invalid';
  const t = v.trim();
  if (!t) return 'missing';
  return codePoints(t) > max ? 'invalid' : t;
}
const formats = ['online', 'in_world', 'in_person'] as const;
const ID = /^[A-Za-z0-9_-]{1,64}$/;
/** ISO-8601 with an explicit zone (Z or ±hh:mm). A timestamp without one is read as local time, so it is refused. */
const ISO = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(?:Z|[+-](\d{2}):?(\d{2}))$/;
const leap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
/**
 * Sortable instant with sub-millisecond digits kept, since PostgreSQL sends microseconds and Date drops them.
 * Calendar fields are range-checked first: Date.parse rolls 2026-02-30 over to 2 March and T24:00 to the next day,
 * and PostgreSQL never sends either, so they are refused rather than shown as a different time.
 */
function instant(s: string): [number, number] | null {
  const m = ISO.exec(s);
  if (!m) return null;
  const [y, mo, d, h, mi, se = 0, oh = 0, om = 0] = [m[1], m[2], m[3], m[4], m[5], m[6], m[8], m[9]].map(v => (v === undefined ? undefined : Number(v)));
  const days = [31, leap(y!) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo! - 1];
  if (!days || d! < 1 || d! > days || h! > 23 || mi! > 59 || se! > 59 || oh! > 15 || om! > 59) return null;
  const ms = Date.parse(s);
  if (!Number.isFinite(ms)) return null;
  const frac = m[7] ?? '';
  return [ms, Number((frac.slice(3) + '000000').slice(0, 6))];
}
const cmp = (a: [number, number], b: [number, number]) => a[0] - b[0] || a[1] - b[1];

/**
 * Keep only well-formed, published events that have not ended, soonest first (ties by id). Anything else is dropped:
 * malformed or duplicated ids, over-limit or broken text, zone-less or zero-length times, unknown formats.
 * A link is kept only when it is exactly `/events/<the same id>`.
 */
export function parsePublishedEvents(data: unknown, now = Date.now()): PublishedEvent[] {
  if (!Array.isArray(data)) throw Error('Unexpected events response');
  const rows = data.slice(0, 50).flatMap((e): {ev: PublishedEvent; start: [number, number]}[] => {
    if (!e || typeof e !== 'object' || Array.isArray(e)) return [];
    const r = e as Record<string, unknown>;
    if (r.status !== 'published' || typeof r.id !== 'string' || !ID.test(r.id)) return [];
    const title = text(r.title, 140), summary = text(r.summary, 400), location = text(r.locationLabel, 80);
    if (title === 'missing' || title === 'invalid' || summary === 'invalid' || location === 'invalid') return [];
    if (typeof r.startsAt !== 'string' || typeof r.endsAt !== 'string') return [];
    const start = instant(r.startsAt), end = instant(r.endsAt);
    if (!start || !end || cmp(end, start) <= 0 || end[0] <= now) return [];
    const format = formats.find(f => f === r.format);
    if (!format) return [];
    return [{start, ev: {id: r.id, title, summary: summary === 'missing' ? '' : summary, startsAt: r.startsAt, endsAt: r.endsAt, format,
      locationLabel: location !== 'missing' ? location : format === 'in_person' ? 'Location shared on Playground' : format === 'online' ? 'Online' : 'In the Lemuria world',
      url: r.url === `/events/${r.id}` ? r.url : null}}];
  });
  // An id sent twice is ambiguous (which copy is true?), so neither copy is shown.
  const seen = new Map<string, number>();
  for (const e of data.slice(0, 50)) {
    const id = e && typeof e === 'object' ? (e as Record<string, unknown>).id : undefined;
    if (typeof id === 'string') seen.set(id, (seen.get(id) ?? 0) + 1);
  }
  return rows.filter(({ev}) => seen.get(ev.id) === 1)
    .sort((a, b) => cmp(a.start, b.start) || (a.ev.id < b.ev.id ? -1 : a.ev.id > b.ev.id ? 1 : 0))
    .slice(0, 20).map(r => r.ev);
}

/** Events Playground publishes for Lemuria. "unavailable" until Playground ships `community_events`. */
export async function fetchPublishedEvents(node = 'lemuria'): Promise<EventsResult> {
  if (!playground) return {state: 'unconfigured'};
  const {data, error} = await playground.rpc('community_events', {p_node: node});
  if (error) {
    if (error.code === 'PGRST202' || error.code === '42883') return {state: 'unavailable'};
    throw Error('Playground events are unavailable right now');
  }
  return {state: 'ready', events: parsePublishedEvents(data)};
}
