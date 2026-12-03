// Plug 3 — Missions and contribution run on Playground's engine.
// Lemuria never accepts, reviews or scores missions itself; it links to Playground's mission pages.
import {plugConfig} from './playground-auth';

const missionId = /^[a-z]+-\d{2}$/;
export function missionUrl(id: string, version = 1, origin: string | null = plugConfig?.playgroundOrigin ?? null): string | null {
  if (!missionId.test(id) || !Number.isInteger(version) || version < 1) return null;
  if (!origin) return null;
  return `${origin}/missions/${id}?version=${version}`;
}
export const missionsNotice = 'Missions, evidence, steward review and verified XP happen on Playground. Nothing in Lemuria Worlds counts as verified contribution.';
