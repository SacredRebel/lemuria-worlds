import { describe, expect, it } from 'vitest';
import { BREATHS, breathAt } from '../src/movement/index.mjs';

const KEYS = ['belly', 'chest', 'arms', 'lean', 'mouth'] as const;
describe('breath patterns', () => {
  it('have their own ids, and phases that add up', () => {
    expect(new Set(BREATHS.map(b => b.id)).size).toBe(BREATHS.length);
    for (const b of BREATHS) { expect(b.phases.every(p => p.s > 0)).toBe(true); expect(b.phases.reduce((a, p) => a + p.s, 0)).toBeCloseTo(b.seconds, 6); }
    const long = Object.fromEntries(BREATHS.map(b => [b.id, b.seconds]));
    expect(long.box).toBe(16); expect(long['four-seven-eight']).toBe(19);
  });
  it('stay between 0 and 1 and never jump, the loop included', () => {
    for (const b of BREATHS) {
      let was = breathAt(b, b.seconds - .01);
      for (let t = 0; t <= b.seconds + .5; t += .01) {
        const now = breathAt(b, t);
        for (const k of KEYS) { expect(now[k]).toBeGreaterThanOrEqual(0); expect(now[k]).toBeLessThanOrEqual(1); expect(Math.abs(now[k] - was[k]), `${b.id} ${k} at ${t}`).toBeLessThan(.08); }
        was = now;
      }
    }
  });
});
