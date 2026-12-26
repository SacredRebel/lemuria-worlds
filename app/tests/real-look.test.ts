import {readFileSync} from 'node:fs';import {describe,expect,it} from 'vitest';
import {CARDS} from '../scripts/assets/foliage.mjs';
import {GROUND,PLANTS} from '../scripts/assets/scans.mjs';
import {SURFACES} from '../scripts/assets/surface-maps.mjs';
import {cardOf,LEAF_CARDS} from '../src/worlds/living-earth/render/foliage';
import {BRUSH_OF,TREES_OF,type PlantKind} from '../src/worlds/living-earth/nature/ecology';

describe('photo scans',()=>{
 const pins=JSON.parse(readFileSync(new URL('../scripts/assets/scans.json',import.meta.url),'utf8')) as{licence:string;files:Record<string,{url:string;bytes:number;sha256:string}>};
 it('are pinned by hash, from one CC0 library, and none is in the repository',()=>{
  expect(pins.licence).toMatch(/^CC0 1\.0/);
  for(const f of Object.values(pins.files)){expect(f.url).toMatch(/^https:\/\/dl\.polyhaven\.org\/file\/ph-assets\//);expect(f.sha256).toMatch(/^[0-9a-f]{64}$/);expect(f.bytes).toBeGreaterThan(1000)}
  expect(readFileSync(new URL('../../.gitignore',import.meta.url),'utf8')).toMatch(/\.cache/);
 });
 it('cover every scanned ground and leaf, and are named in the licence list',()=>{
  const names=new Set(Object.keys(pins.files).map(k=>k.split('/')[0])),list=readFileSync(new URL('../../assets/LICENSES.md',import.meta.url),'utf8');
  for(const id of[...Object.values(GROUND).map((g)=>(g as{scan:string}).scan),...Object.values(PLANTS).map((p)=>(p as string[])[0])]){expect(names,String(id)).toContain(id);expect(list).toContain(String(id))}
 });
 it('replace only surfaces the game knows',()=>{const ids=SURFACES.map((s:{id:string})=>s.id);for(const id of Object.keys(GROUND))expect(ids).toContain(id)});
});
describe('leaf sprays',()=>{
 it('are made for every spray the game asks for',()=>{expect(Object.keys(CARDS)).toEqual([...LEAF_CARDS]);const kinds=new Set([...Object.values(TREES_OF),...Object.values(BRUSH_OF)].flatMap(o=>Object.keys(o) as PlantKind[]));expect(kinds.size).toBeGreaterThan(15);for(const k of kinds)expect(LEAF_CARDS).toContain(cardOf(k))});
});
