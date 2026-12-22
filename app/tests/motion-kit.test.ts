import {describe, expect, it} from 'vitest';
import manifest from '../src/avatar-pack/data/motion-kit.v1.json';
import {CHILD, kitBoneName, kitMoves} from '../src/avatar-pack/motion-kit';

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
  it('has a pinned, hashed manifest for all 20 moves', () => {
    expect(manifest.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(kitMoves).toHaveLength(20);
    for (const m of Object.values(manifest.moves) as any[]) for (const s of ['masculine', 'feminine']) {
      expect(m[s].sha256).toMatch(/^[0-9a-f]{64}$/); expect(m[s].size).toBeGreaterThan(1000);
    }
    expect(manifest.quaternius.commit).toMatch(/^[0-9a-f]{40}$/);
    for (const m of kitMoves) expect(['rpm', 'quaternius']).toContain((manifest.moves[m] as any).rig);
    for (const m of ['punch', 'jumpLand', 'block', 'hit', 'sit', 'talk']) expect((manifest.moves[m] as any).rig).toBe('quaternius');
    expect(manifest.rest.masculine.sha256).toMatch(/^[0-9a-f]{64}$/);
  });
});
