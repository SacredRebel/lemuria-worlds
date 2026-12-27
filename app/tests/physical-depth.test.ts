import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {DEEP,DEEP_REACH,deepOf,DEPTH_GLSL} from '../src/worlds/living-earth/render/depth';
import {PROFILES} from '../src/worlds/living-earth/render/profiles';
import {newSun} from '../src/worlds/living-earth/render/Daylight';
import {known} from '../scripts/visual-dictionary.mjs';
const read=(f:string)=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
describe('joints with depth',()=>{
 it('are a few centimetres deep at most, only on stone and boards that the library knows',()=>{
  const names=known();for(const[k,d]of Object.entries(DEEP)){expect(names.has(k),k).toBe(true);expect(d).toBeGreaterThan(.002);expect(d).toBeLessThanOrEqual(.08)}
  expect(deepOf('limestone')).toBe(DEEP.limestone);expect(deepOf('linen')).toBe(0);
 });
 it('end before they are too small to see, so distant walls cost nothing more',()=>{expect(DEEP_REACH[0]).toBeLessThan(DEEP_REACH[1]);expect(DEEP_REACH[1]).toBeLessThanOrEqual(15)});
 it('never loop without an end, and read with explicit gradients inside the branch',()=>{expect(DEPTH_GLSL).toMatch(/for\(int i=0;i<18;i\+\+\)/);expect(DEPTH_GLSL).not.toMatch(/texture2D|texture\(/)});
});
describe('sunbeams',()=>{
 it('are drawn on computers and never on phones or in headsets',()=>{expect(PROFILES.mobile.shafts).toBe(0);expect(PROFILES.xr.shafts).toBe(0);for(const k of['desktop','ultra','cinematic'] as const)expect(PROFILES[k].shafts).toBeGreaterThanOrEqual(20)});
 it('begin with no hall, so nothing outside the temple pays for the march',()=>{expect(newSun().hall.value.w).toBe(0);expect(read('src/worlds/living-earth/render/Finish.tsx')).toMatch(/if\(uHall\.w>0\./)});
 it('go out when the visitor leaves',()=>{expect(read('src/worlds/living-earth/craft/CraftView.tsx')).toMatch(/hall\.value\.setW\(0\)/)});
});
