import { activities, type Activity, type PlayState } from './world-activities';
import { regenerationActivity } from './regeneration-activities';
import { stewardshipLesson } from './stewardship-lessons';
import { emptyGarden, plots, type GardenState } from './garden-challenge';
import galleryData from '../worlds/seven-worlds/data/seven-worlds.v1.json';

/** Approved lessons taught at the House of Wisdom gate (existing activities, same engine), then renewable energy. */
export const wisdomLessons: Activity[] = [regenerationActivity('restore')!, regenerationActivity('build')!, stewardshipLesson('energy')!];
/** Lessons taught at the Community circle gate after its own activity: creative production and personal stewardship. */
export const circleLessons: Activity[] = [stewardshipLesson('studio')!, stewardshipLesson('steward')!];
/** Every activity whose progress the campaign keeps. */
export const campaignActivities: Activity[] = [...activities, ...wisdomLessons, ...circleLessons];

/** The four courtyard gates of the World Portal and the four village districts of the full Sanctuary. */
export const courtyardGates = ['living-gardens', 'water-temple', 'wisdom-temple', 'community-circle'] as const;
export const villageDistricts = ['homesteads', 'market', 'workshops', 'orchard'] as const;
/** The seven worlds of the gallery, in gallery order (Black Mountain Ranch is one of them, as a proposal). */
export const galleryWorlds: readonly string[] = galleryData.worlds.map(w => w.id);

/** First-time milestones of the guided journey. Practice state only, kept on this device. */
export type JourneyLog = {
  moved: boolean;
  camera: boolean;
  interacted: boolean;
  social: boolean;
  contribution: boolean;
  /** Black Mountain proposal page opened; a residence concept entered on foot. */
  blackMountain: boolean;
  residence: boolean;
  /** Lemuria Village (territory L concept buildings) opened. */
  village: boolean;
  gates: string[];
  districts: string[];
  worlds: string[];
};
export type Campaign = { garden: GardenState; activities: Record<string, PlayState>; journey: JourneyLog };

export const emptyJourney = (): JourneyLog => ({ moved: false, camera: false, interacted: false, social: false, contribution: false, blackMountain: false, residence: false, village: false, gates: [], districts: [], worlds: [] });

export function campaignKey(scope: string) {
  return 'playground:sanctuary-campaign:v1:' + scope;
}

const flags = ['moved', 'camera', 'interacted', 'social', 'contribution', 'blackMountain', 'residence', 'village'] as const;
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
    campaign.journey.worlds = known(galleryWorlds, journey?.worlds);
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
  } catch {
    return false;
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CAMPAIGN_CHANGED));
  return true;
}

/** Sent when a page saves progress. The world stays open behind the pages, so it must take that progress in before it saves again. */
export const CAMPAIGN_CHANGED = 'lemuria:campaign-changed';

/** Everything either copy has discovered. Returns `mine` itself when the other adds nothing. */
export function joinJourney(mine: JourneyLog, other: JourneyLog): JourneyLog {
  const joined = { ...mine };
  for (const f of flags) joined[f] = mine[f] || other[f];
  for (const l of ['gates', 'districts', 'worlds'] as const) joined[l] = other[l].reduce((all, id) => addOnce(all, id), mine[l]);
  return (Object.keys(joined) as (keyof JourneyLog)[]).every(k => joined[k] === mine[k]) ? mine : joined;
}

/** Add an id to a journey list once. */
export function addOnce<T extends string>(list: T[], id: T): T[] {
  return list.includes(id) ? list : [...list, id];
}
