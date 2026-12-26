import {describe,expect,it} from 'vitest';
import {BIOMES,biomesAt,BRUSH_OF,mainBiome,moistureAt,pick,readSite,soilAt,SOURCES,suits,TREES_OF,type Site} from '../src/worlds/living-earth/nature/ecology';
import {FLOOR_MOST,litterAt} from '../src/worlds/living-earth/nature/floor';
import {newLooks,stepLooks} from '../src/worlds/living-earth/nature/look';
import {isTree,PLANTS,SPECIES_OF} from '../src/worlds/living-earth/nature/species';
import type {Plant} from '../src/worlds/living-earth/scatter';

const site=(q:Partial<Site>={}):Site=>({steep:.05,heat:0,hollow:0,height:40,channel:200,shore:99,...q} as Site);
const steps=[0,.1,.2,.35,.5,.7,1],all=steps.flatMap(steep=>[-1,-.4,0,.4,1].flatMap(heat=>[-1,0,1].flatMap(hollow=>[0,10,30,200].map(channel=>site({steep,heat,hollow,channel})))));

describe('plant communities',()=>{
 it('fills every site exactly once, with nothing negative',()=>{for(const s of all){const m=biomesAt(s);expect(BIOMES.reduce((a,b)=>a+m[b],0)).toBeCloseTo(1,5);for(const b of BIOMES)expect(m[b]).toBeGreaterThanOrEqual(0);const w=moistureAt(s);expect(w).toBeGreaterThanOrEqual(0);expect(w).toBeLessThanOrEqual(1)}});
 it('puts each community where the sources say it grows',()=>{
  expect(mainBiome(biomesAt(site({channel:3,hollow:.8})))).toBe('riparian');
  expect(['chaparral','scrub']).toContain(mainBiome(biomesAt(site({steep:.5,heat:.8,height:160}))));
  const shade=biomesAt(site({steep:.35,heat:-.8,hollow:.4})),sun=biomesAt(site({steep:.35,heat:.8,hollow:.4}));expect(shade.oak).toBeGreaterThan(sun.oak);expect(sun.chaparral+sun.scrub).toBeGreaterThan(shade.chaparral+shade.scrub);
  expect(biomesAt(site({steep:1.1})).rock).toBeGreaterThan(biomesAt(site({steep:.2})).rock);
 });
 it('makes hollows and streams wetter, sunny slopes drier, and steep ground thin',()=>{
  expect(moistureAt(site({hollow:.8}))).toBeGreaterThan(moistureAt(site({hollow:-.8})));expect(moistureAt(site({channel:5}))).toBeGreaterThan(moistureAt(site()));expect(moistureAt(site({steep:.3,heat:.8}))).toBeLessThan(moistureAt(site({steep:.3,heat:-.8})));
  expect(soilAt(site())).toBe('fan');expect(soilAt(site({steep:.8}))).toBe('thin');expect(soilAt(site({channel:4}))).toBe('wash');
 });
 it('keeps water-loving trees by water and off dry slopes',()=>{const wet=site({channel:3,hollow:.8}),dry=site({steep:.5,heat:.8,height:160});for(const k of['willow','cottonwood','mulefat'] as const)expect(suits(k,wet),k).toBeGreaterThan(suits(k,dry));for(const k of['black-sage','sage'] as const)expect(suits(k,dry),k).toBeGreaterThan(suits(k,wet));for(const s of all.slice(0,60))for(const k of PLANTS){const v=suits(k,s);expect(v>=0&&v<=1,k).toBe(true)}});
 it('picks trees only as trees and brush only as brush, the same way each time',()=>{for(const s of all)for(const b of BIOMES)for(const roll of[0,.4,.999]){const w=moistureAt(s),t=pick(TREES_OF[b],s,w,roll),u=pick(BRUSH_OF[b],s,w,roll);if(t)expect(isTree(t)).toBe(true);if(u)expect(isTree(u)).toBe(false);expect(pick(BRUSH_OF[b],s,w,roll)).toBe(u)}});
 it('explains itself and cites public sources',()=>{for(const s of all)expect(readSite(s).why.length).toBeGreaterThan(0);expect(SOURCES.length).toBeGreaterThanOrEqual(3);for(const s of SOURCES)expect(s.url).toMatch(/^https:/)});
});
describe('seasons and the woodland floor',()=>{
 it('has four seasons for every plant, and only deciduous trees go bare',()=>{for(const k of PLANTS){const p=SPECIES_OF[k];expect(p.tint,k).toHaveLength(4);expect(p.full,k).toHaveLength(4);for(const f of p.full)expect(f>=0&&f<=1,k).toBe(true)}expect(SPECIES_OF.oak.full[3]).toBeGreaterThan(.9);for(const k of['valley-oak','sycamore','cottonwood','walnut'] as const)expect(SPECIES_OF[k].full[3],k).toBeLessThan(.2)});
 it('glides from season to season without a jump',()=>{const l=newLooks('autumn');let last=l.of.sycamore.full.value;for(let i=0;i<200;i++){stepLooks(l,'winter',.03);expect(Math.abs(l.of.sycamore.full.value-last)).toBeLessThan(.05);last=l.of.sycamore.full.value}expect(last).toBeCloseTo(SPECIES_OF.sycamore.full[3],1)});
 it('lays litter under trees and nowhere else',()=>{const t:Plant={kind:'oak',x:0,y:0,z:0,size:8,yaw:0,tone:.5};expect(litterAt([t],1,0)).toBeGreaterThan(.4);expect(litterAt([t],30,0)).toBe(0);expect(litterAt([{...t,kind:'sage'}],1,0)).toBe(0);for(const k of['litter','twig','log','stone'] as const)expect(FLOOR_MOST.light[k]).toBeLessThan(FLOOR_MOST.rich[k])});
});
