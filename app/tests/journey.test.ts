import {describe, it, expect} from 'vitest';
import {campaignActivities, courtyardGates, decodeCampaign, encodeCampaign, galleryWorlds, villageDistricts, type Campaign} from '../src/game/sanctuary-campaign';
import {activitiesAtGate, activityForGate, fieldNotes, gateForActivity, journeyChapters, nextPracticeGoal, practiceAchievements} from '../src/game/game-start';
import {plots} from '../src/game/garden-challenge';
import {parseAuthorizedMissions} from '../src/plugs/missions';
import {canWalk, type SanctuaryManifest} from '../src/worlds/sanctuary/sanctuary';
import {planPath} from '../src/worlds/sanctuary/sanctuary-locomotion';
import manifest from '../src/worlds/sanctuary/data/manifest.json';

const complete = (c: Campaign, id: string): Campaign => {
  const a = campaignActivities.find(x => x.id === id)!;
  return {...c, activities: {...c.activities, [id]: {round: a.rounds.length, attempts: a.rounds.length, feedback: '', complete: true}}};
};

describe('guided journey', () => {
  it('reads old saves without a journey and rejects unknown or malformed journey data', () => {
    const old = decodeCampaign(JSON.stringify({garden: {north: 2, middle: 1, south: 0}, activities: {water: {round: 3, attempts: 4}}}));
    expect(old.garden).toEqual({north: 2, middle: 1, south: 0});
    expect(old.activities.water.complete).toBe(true);
    expect(old.journey).toEqual({moved: false, camera: false, interacted: false, social: false, contribution: false, blackMountain: false, residence: false, village: false, gates: [], districts: [], worlds: []});
    const bad = decodeCampaign(JSON.stringify({journey: {moved: 'yes', camera: 1, gates: ['water-temple', 'evil'], districts: ['orchard', 'orchard', '__proto__']}}));
    expect(bad.journey.moved).toBe(false);
    expect(bad.journey.camera).toBe(false);
    expect(bad.journey.gates).toEqual(['water-temple']);
    expect(bad.journey.districts).toEqual(['orchard']);
    expect(decodeCampaign('x'.repeat(9000)).journey.gates).toEqual([]);
  });

  it('round-trips lessons and journey milestones without feedback text', () => {
    let c = decodeCampaign(null);
    c = complete(c, 'restore');
    c.journey = {...c.journey, moved: true, gates: ['living-gardens'], districts: ['market']};
    const raw = encodeCampaign(c);
    expect(raw).not.toContain('feedback');
    expect(decodeCampaign(raw)).toEqual(c);
  });

  it('walks the eight chapters in order and ends with replay goals', () => {
    let c = decodeCampaign(null);
    const ctx = {createdWorld: false};
    expect(journeyChapters(c, ctx)).toHaveLength(8);
    expect(nextPracticeGoal(c, ctx)).toMatchObject({chapter: 1, id: 'moved'});
    c.journey = {...c.journey, moved: true, camera: true, interacted: true};
    expect(nextPracticeGoal(c, ctx)).toMatchObject({chapter: 2, kind: 'gate', portalId: 'living-gardens'});
    c.journey = {...c.journey, gates: [...courtyardGates], districts: [...villageDistricts]};
    expect(nextPracticeGoal(c, ctx)).toMatchObject({chapter: 3, id: 'worlds', kind: 'link', href: '/worlds', title: 'Explore the seven worlds · 0/7'});
    c.journey = {...c.journey, worlds: [...galleryWorlds]};
    expect(nextPracticeGoal(c, ctx)).toMatchObject({chapter: 3, id: 'black-mountain', href: '/worlds/black-mountain'});
    expect(nextPracticeGoal(c, ctx).detail).toMatch(/not surveyed, not georeferenced, not acquired and not entitled/);
    c.journey = {...c.journey, blackMountain: true};
    expect(nextPracticeGoal(c, ctx)).toMatchObject({chapter: 3, id: 'residence', href: '/worlds/residences'});
    c.journey = {...c.journey, residence: true};
    expect(nextPracticeGoal(c, ctx)).toMatchObject({chapter: 3, id: 'village', href: '/worlds/village'});
    expect(nextPracticeGoal(c, ctx).detail).toMatch(/Concept buildings .* not built or approved/);
    c.journey = {...c.journey, village: true};
    expect(nextPracticeGoal(c, ctx)).toMatchObject({chapter: 4, kind: 'garden', target: {x: plots[0].x, z: plots[0].z}});
    c = {...c, garden: {north: 2, middle: 2, south: 2}};
    expect(nextPracticeGoal(c, ctx)).toMatchObject({chapter: 4, activityId: 'water', portalId: 'water-temple'});
    c = complete(complete(c, 'water'), 'community');
    expect(nextPracticeGoal(c, ctx)).toMatchObject({chapter: 5, activityId: 'restore', portalId: 'wisdom-temple'});
    c = complete(complete(c, 'restore'), 'build');
    expect(nextPracticeGoal(c, ctx)).toMatchObject({chapter: 5, activityId: 'energy', portalId: 'wisdom-temple'});
    c = complete(c, 'energy');
    expect(nextPracticeGoal(c, ctx)).toMatchObject({chapter: 6, kind: 'link', href: '/world-builder?quest=1'});
    expect(nextPracticeGoal(c, {createdWorld: true})).toMatchObject({chapter: 6, activityId: 'studio', portalId: 'community-circle'});
    c = complete(c, 'studio');
    expect(nextPracticeGoal(c, {createdWorld: true})).toMatchObject({chapter: 7, kind: 'social'});
    c.journey = {...c.journey, social: true};
    expect(nextPracticeGoal(c, {createdWorld: true})).toMatchObject({chapter: 8, activityId: 'steward', portalId: 'community-circle'});
    c = complete(c, 'steward');
    expect(nextPracticeGoal(c, {createdWorld: true})).toMatchObject({chapter: 8, kind: 'contribution'});
    c.journey = {...c.journey, contribution: true};
    expect(journeyChapters(c, {createdWorld: true}).every(ch => ch.done)).toBe(true);
    expect(nextPracticeGoal(c, {createdWorld: true})).toMatchObject({kind: 'complete', chapter: 8});
  });

  it('teaches the House of Wisdom lessons first, then its own activity, on the same gate', () => {
    let c = decodeCampaign(null);
    expect(activityForGate('wisdom-temple', c)?.id).toBe('restore');
    c = complete(c, 'restore');
    expect(activityForGate('wisdom-temple', c)?.id).toBe('build');
    c = complete(c, 'build');
    expect(activityForGate('wisdom-temple', c)?.id).toBe('energy');
    c = complete(c, 'energy');
    expect(activityForGate('wisdom-temple', c)?.id).toBe('wisdom');
    expect(activityForGate('water-temple', c)?.id).toBe('water');
    expect(gateForActivity('build')).toBe('wisdom-temple');
    expect(gateForActivity('community')).toBe('community-circle');
    expect(gateForActivity('energy')).toBe('wisdom-temple');
  });

  it('runs the Community circle activity first, then the creative and stewardship lessons, then replays its own', () => {
    let c = decodeCampaign(null);
    expect(activitiesAtGate('community-circle').map(a => a.id)).toEqual(['community', 'studio', 'steward']);
    expect(activitiesAtGate('wisdom-temple').map(a => a.id)).toEqual(['restore', 'build', 'energy', 'wisdom']);
    expect(activitiesAtGate('water-temple').map(a => a.id)).toEqual(['water']);
    expect(activityForGate('community-circle', c)?.id).toBe('community');
    c = complete(c, 'community');
    expect(activityForGate('community-circle', c)?.id).toBe('studio');
    c = complete(c, 'studio');
    expect(activityForGate('community-circle', c)?.id).toBe('steward');
    c = complete(c, 'steward');
    expect(activityForGate('community-circle', c)?.id).toBe('community');
    expect(gateForActivity('studio')).toBe('community-circle');
    expect(gateForActivity('steward')).toBe('community-circle');
  });

  it('unlocks only approved, correct-answer field notes and keeps achievements simulated', () => {
    let c = decodeCampaign(null);
    expect(fieldNotes(c).map(n => n.id)).toEqual(['soil', 'water', 'biodiversity', 'architecture', 'community', 'energy', 'creative', 'stewardship']);
    expect(fieldNotes(c).some(n => n.unlocked)).toBe(false);
    for (const id of ['garden', 'water', 'restore', 'build', 'community']) c = complete(c, id);
    expect(practiceAchievements(c, false).find(b => b.id === 'scholar')?.earned).toBe(false);
    expect(practiceAchievements(c, false).find(b => b.id === 'creative-steward')?.earned).toBe(false);
    for (const id of ['energy', 'studio', 'steward']) c = complete(c, id);
    for (const note of fieldNotes(c)) {
      const a = campaignActivities.find(x => x.id === note.activityId)!;
      expect(note.unlocked).toBe(true);
      expect(note.notes).toEqual(a.rounds.map(r => r.choices.find(x => x.correct)!.feedback));
    }
    const badges = practiceAchievements(c, false);
    expect(badges.find(b => b.id === 'scholar')?.earned).toBe(true);
    expect(badges.find(b => b.id === 'creative-steward')?.earned).toBe(true);
    expect(badges.find(b => b.id === 'orchard')?.earned).toBe(false);
    expect(JSON.stringify(badges)).not.toMatch(/\d+\s*XP|token/i);
  });
});

describe('authorized Playground missions', () => {
  it('shows only well-formed published missions and never drafts', () => {
    const rows = parseAuthorizedMissions([
      {id: 'soil-01', version: 1, title: 'Document a soil baseline', status: 'published', category: 'soil', steps: ['Choose a consented plot.'], evidenceRequirements: ['A dated log.'], safetyNotes: 'Obtain written permission.', requiredPermissions: 'Landholder permission.', expectedMinutes: 30, capacity: null, endsAt: '2027-01-01T00:00:00Z'},
      {id: 'water-01', version: 1, title: 'Observe your watershed', status: 'draft'},
      {id: 'bad id', version: 1, title: 'x', status: 'published'},
      {id: 'soil-02', version: 0, title: 'x', status: 'published'},
      {id:'soil-03',version:1,title:'Expired',category:'soil',status:'published',endsAt:'2020-01-01T00:00:00Z'},
      null,
    ], Date.parse('2026-12-05T00:00:00Z'));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({id: 'soil-01', steps: ['Choose a consented plot.'], safetyNotes: ['Obtain written permission.'], expectedMinutes: 30});
    expect(() => parseAuthorizedMissions({})).toThrow();
    expect(parseAuthorizedMissions([])).toEqual([]);
  });
});

describe('village districts', () => {
  const m = manifest as unknown as SanctuaryManifest;
  it('matches the Sanctuary manifest and every district is reachable on foot from the arrival', () => {
    expect(m.districts?.map(d => d.id).sort()).toEqual([...villageDistricts].sort());
    for (const d of m.districts!) {
      // The same planner the in-world guide walks with.
      const path = planPath(m, m.spawn, d);
      expect(path.length, d.id).toBeGreaterThan(0);
      expect(path.every(p => canWalk(m, p))).toBe(true);
      const end = path.at(-1)!;
      expect(Math.hypot(end.x - d.x, end.z - d.z)).toBeLessThan(2);
    }
  });
});

describe('published Playground events', () => {
  it('lists only published, unfinished, well-formed events, soonest first', async () => {
    const {parsePublishedEvents} = await import('../src/plugs/community-card');
    const now = Date.parse('2026-12-05T12:00:00Z');
    const rows = parsePublishedEvents([
      {id: 'b', title: 'Seed swap', status: 'published', startsAt: '2026-12-20T18:00:00Z', endsAt: '2026-12-20T20:00:00Z', format: 'in_person', url: '/events/b'},
      {id: 'a', title: 'Circle in the Sanctuary', status: 'published', startsAt: '2026-12-10T18:00:00Z', endsAt: '2026-12-10T19:00:00Z', format: 'in_world', url: 'https://evil.example/x'},
      {id: 'c', title: 'Draft gathering', status: 'draft', startsAt: '2026-12-10T18:00:00Z', endsAt: '2026-12-10T19:00:00Z', format: 'online'},
      {id: 'd', title: 'Past', status: 'published', startsAt: '2026-11-01T18:00:00Z', endsAt: '2026-11-01T19:00:00Z', format: 'online'},
      {id: 'e', title: 'Bad format', status: 'published', startsAt: '2026-12-10T18:00:00Z', endsAt: '2026-12-10T19:00:00Z', format: 'party'},
      {id: 'f', title: 'Backwards', status: 'published', startsAt: '2026-12-10T19:00:00Z', endsAt: '2026-12-10T18:00:00Z', format: 'online'},
    ], now);
    expect(rows.map(r => r.id)).toEqual(['a', 'b']);
    expect(rows[0].url).toBeNull();
    expect(rows[1]).toMatchObject({url: '/events/b', locationLabel: 'Location shared on Playground'});
    expect(() => parsePublishedEvents(null, now)).toThrow();
  });
});
