import {describe, expect, it} from 'vitest';
import manifest from '../src/avatar-pack/data/motion-kit.v1.json';
import {CHILD, KIT_LOCO, closeLoop, kitBoneName, kitMoves, locoWeights} from '../src/avatar-pack/motion-kit';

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
  it('has a pinned, hashed manifest for all 21 moves', () => {
    expect(manifest.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(kitMoves).toHaveLength(21);
    for (const m of Object.values(manifest.moves) as any[]) for (const s of ['masculine', 'feminine']) {
      expect(m[s].sha256).toMatch(/^[0-9a-f]{64}$/); expect(m[s].size).toBeGreaterThan(1000);
    }
    expect(manifest.quaternius.commit).toMatch(/^[0-9a-f]{40}$/);
    for (const m of kitMoves) expect(['rpm', 'quaternius', 'mixamo']).toContain((manifest.moves[m] as any).rig);
    for (const m of ['punch', 'jumpLand', 'hit', 'hitHead', 'crouchIdle', 'sit', 'talk']) expect((manifest.moves[m] as any).rig).toBe('quaternius');
    for (const m of ['kick', 'block']) expect((manifest.moves[m] as any).rig).toBe('mixamo');
    expect(manifest.mixamo.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(manifest.rest.masculine.sha256).toMatch(/^[0-9a-f]{64}$/);
  });
  it('blends locomotion by speed: two neighbours, weights sum to 1', () => {
    const g = KIT_LOCO.ground;
    expect(locoWeights(g, 0).idle).toBe(1);
    expect(locoWeights(g, 99).run).toBe(1);
    const w = locoWeights(g, 2.45); // halfway walk(1.5) -> jog(3.4)... = 1.5 + .5*1.9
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
