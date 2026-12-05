import { activities, type Activity, type PlayState } from './world-activities';
import { regenerationActivity } from './regeneration-activities';
import { emptyGarden, plots, type GardenState } from './garden-challenge';

/** Approved lessons taught at the House of Wisdom gate (existing activities, same engine). */
export const wisdomLessons: Activity[] = ['restore', 'build'].map(id => regenerationActivity(id)!);
/** Every activity whose progress the campaign keeps. */
export const campaignActivities: Activity[] = [...activities, ...wisdomLessons];

/** The four courtyard gates of the World Portal and the four village districts of the full Sanctuary. */
export const courtyardGates = ['living-gardens', 'water-temple', 'wisdom-temple', 'community-circle'] as const;
export const villageDistricts = ['homesteads', 'market', 'workshops', 'orchard'] as const;

/** First-time milestones of the guided journey. Practice state only, kept on this device. */
export type JourneyLog = {
  moved: boolean;
  camera: boolean;
  interacted: boolean;
  social: boolean;
  contribution: boolean;
  gates: string[];
  districts: string[];
};
export type Campaign = { garden: GardenState; activities: Record<string, PlayState>; journey: JourneyLog };

export const emptyJourney = (): JourneyLog => ({ moved: false, camera: false, interacted: false, social: false, contribution: false, gates: [], districts: [] });

export function campaignKey(scope: string) {
  return 'playground:sanctuary-campaign:v1:' + scope;
}

const flags = ['moved', 'camera', 'interacted', 'social', 'contribution'] as const;
const known = (allowed: readonly string[], value: unknown) =>
  Array.isArray(value) ? allowed.filter(id => value.includes(id)) : [];

export function decodeCampaign(raw: string | null): Campaign {
  const campaign: Campaign = { garden: emptyGarden(), activities: {}, journey: emptyJourney() };
  if (!raw || raw.length > 8192) return campaign;

  try {
    const saved = JSON.parse(raw);
    for (const { id } of plots) {
      const stage = saved?.garden?.[id];
      if (stage === 0 || stage === 1 || stage === 2) campaign.garden[id] = stage;
    }
    for (const activity of campaignActivities) {
      const state = saved?.activities?.[activity.id];
      if (!Number.isSafeInteger(state?.round) || state.round < 0 || state.round > activity.rounds.length) continue;
      if (!Number.isSafeInteger(state.attempts) || state.attempts < state.round) continue;
      campaign.activities[activity.id] = {
        round: state.round,
        attempts: state.attempts,
        feedback: '',
        complete: state.round === activity.rounds.length,
      };
    }
    const journey = saved?.journey;
    for (const flag of flags) campaign.journey[flag] = journey?.[flag] === true;
    campaign.journey.gates = known(courtyardGates, journey?.gates);
    campaign.journey.districts = known(villageDistricts, journey?.districts);
  } catch {
    return campaign;
  }
  return campaign;
}

export function encodeCampaign(c: Campaign) {
  const activities = Object.fromEntries(Object.entries(c.activities).map(([id, s]) => [id, { round: s.round, attempts: s.attempts }]));
  return JSON.stringify({ garden: c.garden, activities, journey: c.journey });
}

export function readCampaign(key: string): Campaign {
  try {
    return decodeCampaign(localStorage.getItem(key));
  } catch {
    return decodeCampaign(null);
  }
}

/** Read the latest saved campaign, change it and write it back. Returns false if storage is unavailable. */
export function updateCampaign(key: string, change: (c: Campaign) => Campaign): boolean {
  try {
    localStorage.setItem(key, encodeCampaign(change(decodeCampaign(localStorage.getItem(key)))));
    return true;
  } catch {
    return false;
  }
}

/** Add an id to a journey list once. */
export function addOnce<T extends string>(list: T[], id: T): T[] {
  return list.includes(id) ? list : [...list, id];
}
