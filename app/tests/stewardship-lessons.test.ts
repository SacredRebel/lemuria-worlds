import {describe, expect, it} from 'vitest';
import {stewardshipLessons} from '../src/game/stewardship-lessons';
import {campaignActivities, decodeCampaign, encodeCampaign} from '../src/game/sanctuary-campaign';
import {chooseActivity, startActivity} from '../src/game/world-activities';
import {regenerationActivities} from '../src/game/regeneration-activities';
import titles from '../src/game/mission-titles.v3.json';

// The journey's eight educational themes, each taught by one lesson on the shared activity engine.
const THEMES: Record<string, string> = {
  garden: 'regenerative agriculture', build: 'sustainable architecture', water: 'water conservation',
  energy: 'renewable energy', restore: 'native vegetation and habitat', studio: 'creative production',
  community: 'community collaboration', steward: 'personal development and stewardship',
};

describe('stewardship lessons: energy, Majestic Studios and personal stewardship', () => {
  it('covers all eight educational themes with campaign-tracked lessons', () => {
    for (const id of Object.keys(THEMES)) expect(campaignActivities.some(a => a.id === id), id).toBe(true);
    expect(new Set(campaignActivities.map(a => a.id)).size).toBe(campaignActivities.length);
  });

  it('gives every lesson an introduction, three rounds with exactly one correct answer and explanations', () => {
    for (const a of [...stewardshipLessons, ...campaignActivities, ...regenerationActivities]) {
      expect(a.objective, a.id).toMatch(/^Learn /);
      expect(a.rounds.length, a.id).toBe(3);
      for (const r of a.rounds) {
        expect(r.choices.filter(c => c.correct)).toHaveLength(1);
        for (const c of r.choices) expect(c.feedback.length, a.id + ': ' + c.label).toBeGreaterThan(20);
      }
    }
  });

  it('links each new lesson to a real mission in the catalog, never a reward', () => {
    for (const a of stewardshipLessons) {
      const m = titles.missions.find(x => x.id === a.missionId && x.version === 1);
      expect(m?.title, a.id).toBe(a.missionTitle);
      expect(JSON.stringify(a)).not.toMatch(/\btokens?\b|\bpayouts?\b|\bLEMU\b|\$\d/i);
      // The only XP wording allowed is the explicit refusal to award it.
      for (const r of a.rounds) for (const c of r.choices) if (/XP/.test(c.label + c.feedback)) expect(c.correct).toBe(false);
    }
  });

  it('labels Majestic Studios a proposal, never a built studio', () => {
    const studio = stewardshipLessons.find(a => a.id === 'studio')!;
    expect(studio.objective).toMatch(/proposed creative space .* not a built studio/);
  });

  it('completes only after the correct answer in each round and keeps the result across a save', () => {
    const energy = stewardshipLessons.find(a => a.id === 'energy')!;
    let s = startActivity();
    s = chooseActivity(energy, s, energy.rounds[0].choices.findIndex(c => !c.correct));
    expect(s).toMatchObject({round: 0, complete: false, attempts: 1});
    for (const r of energy.rounds) s = chooseActivity(energy, s, r.choices.findIndex(c => c.correct));
    expect(s).toMatchObject({round: 3, complete: true, attempts: 4});
    expect(chooseActivity(energy, s, 0)).toBe(s);
    const saved = decodeCampaign(encodeCampaign({...decodeCampaign(null), activities: {energy: s}}));
    expect(saved.activities.energy).toMatchObject({round: 3, attempts: 4, complete: true});
    const forged = decodeCampaign(JSON.stringify({activities: {energy: {round: 3, attempts: 1}, studio: {round: 9, attempts: 9}}}));
    expect(forged.activities.energy).toBeUndefined();
    expect(forged.activities.studio).toBeUndefined();
  });
});

describe('objective card links', () => {
  it('names the destination of every journey link, never the World Builder for another page', async () => {
    const {linkLabel} = await import('../src/game/GameObjective');
    const {journeyChapters} = await import('../src/game/game-start');
    const links = journeyChapters(decodeCampaign(null)).flatMap(ch => ch.objectives).filter(o => o.href);
    expect(links.map(o => o.href)).toEqual(['/sanctuary?quest=1', '/worlds', '/worlds/black-mountain', '/worlds/residences', '/worlds/village', '/world-builder?quest=1']);
    expect(links.map(o => linkLabel(o.href!))).toEqual(['Open the full Sanctuary', 'Open the Seven Worlds', 'Open the Black Mountain proposal', 'Open the Founders Collection', 'Open Lemuria Village', 'Open the World Builder']);
  });
});
