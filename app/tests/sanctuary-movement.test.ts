import { describe, expect, it } from 'vitest';
import { moveInSanctuary, sanctuaryBasin } from '../src/worlds/sanctuary/sanctuary-movement';

describe('sanctuary movement', () => {
  it('keeps the existing cardinal steps and running stride', () => {
    expect(moveInSanctuary({ x: 0, z: 0 }, 0, -1)).toEqual({ x: 0, z: -1 });
    expect(moveInSanctuary({ x: 0, z: 0 }, 0, -1, 1.65)).toEqual({ x: 0, z: -1.65 });
  });

  it('cannot run through the basin and can turn away', () => {
    const blocked = moveInSanctuary({ x: 0, z: 1 }, 0, 1, 4);
    expect(blocked.z).toBeLessThanOrEqual(sanctuaryBasin.z - sanctuaryBasin.radius - 0.22);
    expect(moveInSanctuary(blocked, -1, 0).x).toBe(-1);
  });

  it('preserves world bounds and access to the garden', () => {
    expect(moveInSanctuary({ x: -7, z: -1 }, -1, 0, 1.65)).toEqual({ x: -8, z: -1 });
    expect(moveInSanctuary({ x: -7, z: -2 }, 0, 1)).toEqual({ x: -7, z: -1 });
  });
});
