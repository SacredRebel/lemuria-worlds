// Plug 3 — Missions and contribution run on Playground's engine.
// Lemuria never accepts, reviews or scores missions itself; it links to Playground's mission pages.
import {plugConfig} from './playground-auth';
import {canonicalMissionUrl} from './community';

export function missionUrl(id: string, version = 1, origin: string | null = plugConfig?.playgroundOrigin ?? null): string | null {
  return canonicalMissionUrl(id, version, origin);
}
export const missionsNotice = 'Missions, evidence, steward review and verified XP happen on Playground. Nothing in Lemuria Worlds counts as verified contribution.';
