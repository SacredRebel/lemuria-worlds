import {calledIn} from '../src/worlds/living-earth/render/library';
import {flags} from '../src/worlds/living-earth/masterplan/models';
import {Kit} from '../src/worlds/living-earth/ways-models';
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
 it('never loop without an end, and never ask for a mip level the branch cannot work out',()=>{expect(DEPTH_GLSL).toMatch(/for\(int i=0;i<18;i\+\+\)/);expect(DEPTH_GLSL).not.toMatch(/texture2D|texture\(/)});
});
describe('sunbeams',()=>{
 it('are drawn on computers and never on phones or in headsets',()=>{expect(PROFILES.mobile.shafts).toBe(0);expect(PROFILES.xr.shafts).toBe(0);for(const k of['desktop','ultra','cinematic'] as const)expect(PROFILES[k].shafts).toBeGreaterThanOrEqual(20)});
 it('begin with no hall, so nothing outside the temple pays for the march',()=>{expect(newSun().hall.value.w).toBe(0);expect(read('src/worlds/living-earth/render/Finish.tsx')).toMatch(/if\(uHall\.w>0\./)});
 it('go out when the visitor leaves',()=>{expect(read('src/worlds/living-earth/craft/CraftView.tsx')).toMatch(/hall\.value\.setW\(0\)/)});
 it('knows one surface by the names different models give it, and lays no joints on a boulder',()=>{
  expect(calledIn('metal_bronze')).toBe('bronze');expect(calledIn('MASSING_Smoked oak')).toBe('timber');expect(calledIn('Weathered boulder')).toBe('weathered_boulder');expect(calledIn('limestone')).toBe('limestone');expect(calledIn('dark')).toBe('dark')});
 it('lays the plaza in separate flags with open joints',()=>{
  const k=new Kit();flags(k,5,8,.045);const g=k.group().children[0] as unknown as{geometry:{getAttribute(n:string):{count:number;getX(i:number):number;getZ(i:number):number}}},p=g.geometry.getAttribute('position');let area=0;
  for(let i=0;i<p.count;i+=3){const x=(q:number)=>p.getX(i+q),z=(q:number)=>p.getZ(i+q);area+=Math.abs((x(1)-x(0))*(z(2)-z(0))-(x(2)-x(0))*(z(1)-z(0)))/2}
  const whole=Math.PI*(64-25);expect(area/whole).toBeGreaterThan(.93);expect(area/whole).toBeLessThan(.985);expect(p.count/6).toBeGreaterThan(80)});
});
