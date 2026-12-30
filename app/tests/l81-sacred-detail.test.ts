import {describe,it,expect} from 'vitest';
import {modelUrl} from '../src/worlds/masterworks/spaces';
import {buildTemple,interaction,writeGlb} from '../scripts/assets/resonance-temple-generator.mjs';
import {cushionSurface,stoneCourses,isMeditationCushion} from '../scripts/assets/resonance/cushion-detail.mjs';
describe('L81 physical detail',()=>{
 it('preserves seat envelope with reduced far triangles',()=>{for(const n of [16,32]){const q=cushionSurface(n);expect(q.position.length/9).toBe(22*n);expect(Math.max(...q.position.filter((_,i)=>i%3===1))).toBeCloseTo(.1);expect(Math.min(...q.position.filter((_,i)=>i%3===1))).toBeCloseTo(-.1);for(let i=0;i<q.position.length;i+=3){expect(Math.hypot(q.position[i],q.position[i+2])).toBeLessThanOrEqual(.490001);expect(Math.hypot(...q.normal.slice(i,i+3))).toBeCloseTo(1)}}});
 it('uses only original meditation cushion dimensions',()=>{expect(isMeditationCushion({kind:'cyl',mat:'cloth',size:[.46,.49,.2,16]})).toBe(true);expect(isMeditationCushion({kind:'cyl',mat:'cloth',size:[.303,.303,.025,32]})).toBe(false)});
 it('keeps recessed masonry inside the original envelope',()=>{const a=stoneCourses(3,6,.12);expect(a.length).toBeGreaterThan(0);for(const b of a)for(let i=0;i<3;i++)expect(Math.abs(b.p[i])+b.size[i]/2).toBeLessThanOrEqual([1.5,3,.06][i]+1e-9)});
 it('gives phones the lighter Temple, with the same rooms and walk',()=>{
  expect(modelUrl('temple-of-resonance')).toBe('/worlds/masterworks/temple-of-resonance.glb');expect(modelUrl('temple-of-resonance',false)).toBe('/worlds/masterworks/temple-of-resonance-lod1.glb');
  expect(modelUrl('water-garden',false)).toBe('/worlds/masterworks/water-garden.glb');
  const near=buildTemple(),far=buildTemple({far:true});expect(interaction(far.campus)).toEqual(interaction(near.campus));expect([...far.walk]).toEqual([...near.walk]);
  expect(writeGlb(far).bytes.length).toBeLessThan(5.5e6);
 });
});
