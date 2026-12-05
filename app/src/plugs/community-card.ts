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

const str = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const formats = ['online', 'in_world', 'in_person'] as const;

/** Keep only well-formed, published events that have not ended, soonest first. Anything else is dropped. */
export function parsePublishedEvents(data: unknown, now = Date.now()): PublishedEvent[] {
  if (!Array.isArray(data)) throw Error('Unexpected events response');
  return data.slice(0, 50).flatMap((e): PublishedEvent[] => {
    if (!e || typeof e !== 'object') return [];
    const r = e as Record<string, unknown>;
    const id = str(r.id, 64), title = str(r.title, 140), startsAt = str(r.startsAt, 40), endsAt = str(r.endsAt, 40);
    const start = Date.parse(startsAt ?? ''), end = Date.parse(endsAt ?? '');
    if (!id || !title || r.status !== 'published' || !Number.isFinite(start) || !Number.isFinite(end) || end < start || end <= now) return [];
    const format = formats.find(f => f === r.format);
    if (!format) return [];
    const path = str(r.url, 200);
    return [{id, title, summary: str(r.summary, 400) ?? '', startsAt: startsAt!, endsAt: endsAt!, format,
      locationLabel: str(r.locationLabel, 80) ?? (format === 'in_person' ? 'Location shared on Playground' : format === 'online' ? 'Online' : 'In the Lemuria world'),
      url: path && /^\/events\/[A-Za-z0-9_-]+$/.test(path) ? path : null}];
  }).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)).slice(0, 20);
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
