import {describe,it,expect} from 'vitest';
import {cameraClearance as c} from '../src/worlds/seven-worlds/gallery-camera';
describe('gallery camera clearance',()=>{
 const p={x:0,z:0},d={x:6,z:0};
 it('leaves unobstructed views intact',()=>{expect(c(p,d,[])).toBe(1);expect(c(p,d,[{kind:'box',x:3,z:4,w:2,d:2}])).toBe(1)});
 it('shortens views before mapped solid objects',()=>{expect(c(p,d,[{kind:'circle',x:3,z:0,r:1}])).toBeLessThan(.32);expect(c(p,d,[{kind:'box',x:3,z:0,w:2,d:2}])).toBeLessThan(.32)});
 it('handles zero offset and invalid inputs',()=>{expect(c(p,{x:0,z:0},[])).toBe(1);expect(c(p,{x:NaN,z:0},[])).toBe(0);expect(c(p,d,[],-1)).toBe(0)});
});
