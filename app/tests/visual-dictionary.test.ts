import {describe,expect,it} from 'vitest';
import {CATEGORIES,dictionary,faults} from '../scripts/visual-dictionary.mjs';
describe('visual dictionary',()=>{
 it('is complete, and every piece of code it names is still there',()=>{expect(faults()).toEqual([])});
 it('speaks for every kind of asset',()=>{const d=dictionary();for(const c of CATEGORIES.filter((c:string)=>c!=='portal'))expect(d.entries.some((e:{categories:string[]})=>e.categories.includes(c)),c).toBe(true)});
 it('notices words without a measure, code that has moved and a claim without numbers',()=>{
  const d=dictionary(),e=d.entries.find((x:{id:string})=>x.id==='fresnel');
  const bad=faults({...d,entries:[{...e,definition:'Looks photorealistic.',parameters:{},code:[{file:'app/package.json',has:'nowhere to be found'}]}]});
  expect(bad).toHaveLength(3);
 });
});
