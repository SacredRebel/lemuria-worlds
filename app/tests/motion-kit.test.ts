import {describe, expect, it} from 'vitest';
import manifest from '../src/avatar-pack/data/motion-kit.v1.json';
import {CHILD, KIT_LOCO, KIT_PACE, paceOf, closeLoop, kitBoneName, kitMoves, locoWeights} from '../src/avatar-pack/motion-kit';

type Clip = {sha256: string; size: number};
type Move = {rig: string; masculine: Clip; feminine: Clip};
describe('motion kit', () => {
  it('maps shared body bones and drops face bones', () => {
    expect(kitBoneName('LeftHandIndex2')).toBe('LeftHandIndex2');
    expect(kitBoneName('Hips')).toBe('Hips');
    expect(kitBoneName('Bip01 LEye')).toBeUndefined();
  });
  it('points bones at their children', () => {
    expect(CHILD('LeftArm')).toBe('LeftForeArm');
    expect(CHILD('RightHand')).toBe('RightHandMiddle1');
    expect(CHILD('LeftHandPinky3')).toBeUndefined();
    expect(CHILD('Spine2')).toBe('Neck');
    expect(CHILD('Head')).toBeUndefined();
  });
  it('has a pinned, hashed manifest for all 43 moves', () => {
    expect(manifest.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(kitMoves).toHaveLength(43);
    for (const m of Object.values(manifest.moves) as Move[]) for (const s of ['masculine', 'feminine']) {
      expect(m[s as 'masculine'].sha256).toMatch(/^[0-9a-f]{64}$/); expect(m[s as 'masculine'].size).toBeGreaterThan(1000);
    }
    expect(manifest.quaternius.commit).toMatch(/^[0-9a-f]{40}$/);
    for (const m of kitMoves) expect(['rocketbox', 'quaternius']).toContain((manifest.moves[m] as Move).rig);
    for (const m of ['punch', 'block', 'jumpLand', 'hit', 'hitHead', 'crouchIdle', 'crouchWalk', 'jumpStart', 'jumpAir', 'swim', 'swimIdle']) expect((manifest.moves[m] as Move).rig).toBe('quaternius');
    // Only sources that may be used on any body and passed on: Ready Player Me's library allows neither.
    expect(manifest.license).toMatch(/^MIT/); expect(manifest.quaternius.license).toMatch(/^CC0/); expect(JSON.stringify(manifest)).not.toMatch(/readyplayer|mixamo/i);
    for (const m of ['walk', 'jog', 'run'] as const) for (const s of ['masculine', 'feminine'] as const) expect(Math.abs(manifest.moves[m][s].pace / KIT_PACE[m]! - 1)).toBeLessThan(.06);
    // The two casts stroll at different paces, so each body's clip is timed by its own.
    expect(paceOf('stroll', 'masculine')).toBeCloseTo(.69, 1); expect(paceOf('stroll', 'feminine')).toBeCloseTo(.93, 1); expect(paceOf('wave', 'feminine')).toBeUndefined();
    expect(manifest.rest.masculine.sha256).toMatch(/^[0-9a-f]{64}$/);
  });
  it('blends locomotion by speed: two neighbours, weights sum to 1', () => {
    const g = KIT_LOCO.ground;
    expect(locoWeights(g, 0).idle).toBe(1);
    expect(locoWeights(g, 99).run).toBe(1);
    const w = locoWeights(g, (KIT_PACE.walk! + KIT_PACE.jog!) / 2);
    expect(w.walk! + w.jog!).toBeCloseTo(1); expect(w.jog).toBeCloseTo(.5, 1); expect(w.run).toBe(0);
    expect(locoWeights(KIT_LOCO.crouch, .6).crouchWalk).toBeCloseTo(.5);
  });
  it('closeLoop lands the last key on the first', () => {
    const q = [0, 0, 0, 1, 0, 0, .2, .98, 0, 0, .4, .92, 0, 0, .6, .8, 0, 0, .8, .6];
    const out = closeLoop(q, 4, true, .5);
    expect(out.slice(-4).map((x, i) => +x.toFixed(3))).toEqual([0, 0, 0, 1]);
    expect(out.slice(0, 8)).toEqual(q.slice(0, 8));
  });
});
