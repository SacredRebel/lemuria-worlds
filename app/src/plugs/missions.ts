// Plug 3 — Missions and contribution run on Playground's engine.
// Lemuria never accepts, reviews or scores missions itself; it links to Playground's mission pages.
import {plugConfig, playground} from './playground-auth';

import {canonicalMissionUrl} from './community';
/** Playground's address: the configured origin, else the public deployment. */
export const playgroundHome = plugConfig?.playgroundOrigin ?? 'https://playground-app-kappa-orpin.vercel.app';

const missionId = /^[a-z]+-\d{2}$/;
export function missionUrl(id: string, version = 1, origin: string | null = plugConfig?.playgroundOrigin ?? null): string | null {
  return canonicalMissionUrl(id, version, origin);
}
export const missionsNotice = 'Missions, evidence, steward review and verified XP happen on Playground. Nothing in Lemuria Worlds counts as verified contribution.';

/** Lemuria's node on Playground (community card id). */
export const lemuriaNode = 'lemuria';

/** A mission Playground has published and linked to Lemuria. Read-only; Playground owns every field. */
export type AuthorizedMission = {
  id: string; version: number; title: string; category: string;
  steps: string[]; evidenceRequirements: string[]; safetyNotes: string[];
  requiredPermissions: string; expectedMinutes: number | null; capacity: number | null; endsAt: string | null;
};

const text = (v: unknown, max = 400) => typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null;
const list = (v: unknown) => (Array.isArray(v) ? v : typeof v === 'string' ? [v] : [])
  .map(x => text(typeof x === 'object' && x ? (x as Record<string, unknown>).text ?? (x as Record<string, unknown>).title : x)).filter((x): x is string => Boolean(x)).slice(0, 12);

/** Keep only well-formed rows that Playground itself marks published. Anything else is dropped, never shown. */
export function parseAuthorizedMissions(data: unknown, now = Date.now()): AuthorizedMission[] {
  if (!Array.isArray(data)) throw Error('Unexpected mission response');
  return data.slice(0, 50).flatMap((m): AuthorizedMission[] => {
    if (!m || typeof m !== 'object') return [];
    const r = m as Record<string, unknown>;
    const id = text(r.id, 40), title = text(r.title, 160);
    if (!id || !missionId.test(id) || !title || r.status !== 'published' || !Number.isInteger(r.version) || (r.version as number) < 1) return [];
    if (typeof r.endsAt !== 'string' || !(Date.parse(r.endsAt) > now)) return [];
    const num = (v: unknown) => Number.isFinite(v) && (v as number) >= 0 ? v as number : null;
    return [{id, version: r.version as number, title, category: text(r.category, 40) ?? '',
      steps: list(r.steps), evidenceRequirements: list(r.evidenceRequirements), safetyNotes: list(r.safetyNotes),
      requiredPermissions: text(r.requiredPermissions) ?? 'Follow the permissions stated on Playground.',
      expectedMinutes: num(r.expectedMinutes), capacity: num(r.capacity), endsAt: text(r.endsAt, 40)}];
  });
}

/** Published, unexpired missions Playground links to Lemuria's verified node. Empty until a steward publishes and links one. */
export async function fetchAuthorizedMissions(): Promise<AuthorizedMission[] | null> {
  if (!playground) return null;
  const {data, error} = await playground.rpc('community_missions', {p_node: lemuriaNode});
  if (error) throw Error('Playground missions are unavailable right now');
  return parseAuthorizedMissions(data);
}
