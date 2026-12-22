import {describe,expect,it} from 'vitest';
import {shade} from '../src/worlds/living-earth/bake';

describe('Light baked into the buildings on Low',()=>{
 it('darkens walls toward the ground, shades undersides and keeps tops open',()=>{
  expect(shade(0,0)).toBeCloseTo(.5,5);expect(shade(3,0)).toBe(1);expect(shade(1.2,0)).toBeGreaterThan(.5);expect(shade(1.2,0)).toBeLessThan(1);
  expect(shade(3,-1)).toBeCloseTo(.7,5);expect(shade(0,1)).toBeGreaterThanOrEqual(.92);expect(shade(-2,0)).toBeCloseTo(.5,5);
 });
});
