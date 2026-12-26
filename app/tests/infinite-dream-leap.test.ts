import {describe, expect, it} from 'vitest';
import {JUMP, GRAVITY, bend, leap, standing} from '../src/worlds/infinite-dream/leap';
import {placeOf} from '../src/worlds/infinite-dream/dream';
const fly = (floor: (t: number) => number, dt = 1 / 60, press = 0) => { const l = standing(); let y = floor(0), top = y, air = 0, t = 0; l.want = press; for (; t < 3; t += dt) { y = leap(l, y, floor(t), dt); top = Math.max(top, y); if (l.air) air += dt; } return {l, y, top, air}; };
describe('the leap in The Infinite Dream', () => {
  it('rises and hangs as in Living Earth, at any frame rate', () => { for (const dt of [1 / 120, 1 / 60, 1 / 15]) { const r = fly(() => 0, dt); expect(r.top).toBeGreaterThan(.93); expect(r.top).toBeLessThan(1.08); expect(r.air).toBeCloseTo(2 * JUMP / GRAVITY, 0); expect(r.y).toBe(0); expect(r.l.air).toBe(false); } });
  it('lands on a step and on lower ground', () => { expect(fly((t) => t > .3 ? .5 : 0).y).toBeCloseTo(.5, 2); expect(fly((t) => t > .2 ? -3 : 0).y).toBeCloseTo(-3, 2); });
  it('does not jump twice in the air, but remembers a press just before landing', () => { const l = standing(); let y = 0, top = 0; l.want = 0; for (let i = 0; i < 20; i++) y = leap(l, y, 0, 1 / 60); l.want = 0; for (let i = 0; i < 60; i++) { y = leap(l, y, 0, 1 / 60); top = Math.max(top, y); } expect(top).toBeLessThan(1.1); l.want = 9; for (let i = 0; i < 60; i++) y = leap(l, y, 0, 1 / 60); l.want = 0; for (let i = 0; i < 37; i++) y = leap(l, y, 0, 1 / 60); l.want = 0; let again = false; for (let i = 0; i < 20; i++) { y = leap(l, y, 0, 1 / 60); if (y > .4) again = true; } expect(again).toBe(true); });
  it('bends the knees only after landing', () => { const l = standing(); expect(bend(l)).toBe(0); l.landed = .1; expect(bend(l)).toBeGreaterThan(.5); });
});
it('keeps only a real place', () => { expect(placeOf({realm: 'hub', x: 1, y: 2, z: 3, ry: 0})).toEqual({realm: 'hub', x: 1, y: 2, z: 3, ry: 0}); for (const a of [null, {realm: 'constructor', x: 1, y: 1, z: 1, ry: 1}, {realm: 'hub', x: NaN, y: 1, z: 1, ry: 1}, {realm: 'hub', x: 9e9, y: 1, z: 1, ry: 1}]) expect(placeOf(a)).toBeNull(); });
