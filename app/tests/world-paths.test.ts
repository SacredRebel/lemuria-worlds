import {describe, it, expect} from 'vitest';
import worlds from '../src/worlds/seven-worlds/data/seven-worlds.v1.json';
import titles from '../src/game/mission-titles.v3.json';
import {worldPaths, domains, activityFor, missionModes, pathFor} from '../src/game/world-paths';
import {regenerationActivities} from '../src/game/regeneration-activities';
import {chooseActivity, startActivity} from '../src/game/world-activities';
import {onSiteAllowed} from '../src/shared/land-permissions';
import {lemurianLooks, isLook, avatarClips} from '../src/avatar-pack/wardrobe';

describe('seven-world learning paths', () => {
  it('give each world one path and cover every domain', () => {
    expect(worlds.worlds).toHaveLength(7);
    expect(new Set(worldPaths.map((p) => p.worldId))).toEqual(new Set(worlds.worlds.map((w) => w.id)));
    expect(new Set(worldPaths.map((p) => p.domain))).toEqual(new Set(domains));
  });
  it('link only missions in the titles snapshot and a playable activity', () => {
    for (const p of worldPaths) {
      for (const r of p.missions) expect(titles.missions.some((m) => m.id === r.id), r.id).toBe(true);
      const a = activityFor(p)!;
      expect(a).toBeDefined();
      let s = startActivity();
      for (const round of a.rounds) s = chooseActivity(a, s, round.choices.findIndex((c) => c.correct));
      expect(s.complete).toBe(true);
    }
    expect(regenerationActivities.map((a) => a.id)).toEqual(['restore', 'build', 'design']);
  });
  it('never allow on-site work at Black Mountain Ranch without written permission', () => {
    expect(onSiteAllowed('black-mountain-ranch')).toBe(false);
    expect(missionModes(pathFor('black-mountain-ranch')!).every((m) => m.onWorldSite === false)).toBe(true);
  });
});

describe('avatar pack', () => {
  it('offers two linen looks and the 13 movements', () => {
    expect(lemurianLooks.map((l) => l.id)).toEqual(['feminine', 'masculine']);
    expect(isLook('feminine')).toBe(true);
    expect(isLook('cuff')).toBe(false);
    expect(avatarClips).toHaveLength(13);
  });
});
