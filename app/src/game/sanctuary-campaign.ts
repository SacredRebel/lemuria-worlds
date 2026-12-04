import { activities, type PlayState } from './world-activities';
import { emptyGarden, plots, type GardenState } from './garden-challenge';

export type Campaign = { garden: GardenState; activities: Record<string, PlayState> };

export function campaignKey(scope: string) {
  return 'playground:sanctuary-campaign:v1:' + scope;
}

export function decodeCampaign(raw: string | null): Campaign {
  const campaign: Campaign = { garden: emptyGarden(), activities: {} };
  if (!raw || raw.length > 4096) return campaign;

  try {
    const saved = JSON.parse(raw);
    for (const { id } of plots) {
      const stage = saved?.garden?.[id];
      if (stage === 0 || stage === 1 || stage === 2) campaign.garden[id] = stage;
    }
    for (const activity of activities) {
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
  } catch {
    return campaign;
  }
  return campaign;
}

export function readCampaign(key: string): Campaign {
  try {
    return decodeCampaign(localStorage.getItem(key));
  } catch {
    return decodeCampaign(null);
  }
}
