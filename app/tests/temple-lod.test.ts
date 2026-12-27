import {describe,it,expect} from 'vitest';
import {templeLevel} from '../src/worlds/living-earth/masterplan/temple-lod.mjs';
describe('sacred landmark camera LOD',()=>{
 it('retains the original fine range and hysteresis',()=>{expect(templeLevel('grand-temple',0,71)).toBe(2);expect(templeLevel('grand-temple',2,84)).toBe(2);expect(templeLevel('grand-temple',2,85)).toBe(1)});
 it('keeps the grand temple available for valley scale cameras without extending the other eleven',()=>{expect(templeLevel('grand-temple',0,3000)).toBe(1);expect(templeLevel('grand-temple',1,4600)).toBe(1);expect(templeLevel('grand-temple',1,4800)).toBe(0);expect(templeLevel('lotus-court',0,439)).toBe(1);expect(templeLevel('lotus-court',1,460)).toBe(1);expect(templeLevel('lotus-court',1,481)).toBe(0)});
 it('rejects invalid distances',()=>{expect(templeLevel('grand-temple',1,NaN)).toBe(0);expect(templeLevel('grand-temple',1,-1)).toBe(0)});
});
