import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {placeFor} from '../src/game/dashboard/places';
import {CYCLE,EDGE,FINDS,FIRST_LIGHT,HIGH,Land,PLACES,SPIRE,SPOTS,START,freshSave,gait,highTide,hoof,meadow,pearlHeight,plantTrees,podAngle,readSave,shapeLand,spireFloor,words} from '../src/worlds/skysea/plan';

const land=new Land();
describe('Skysea plan',()=>{
 it('hides twelve things, each told in under twelve words',()=>{
  expect(FINDS).toHaveLength(12);expect(new Set(FINDS.map(f=>f.id)).size).toBe(12);
  for(const f of FINDS)expect(words(f.text),f.id).toBeLessThan(12);
 });
 it('opens from the World gallery address inside the game screen',()=>expect(placeFor('/worlds/skysea')?.id).toBe('skysea'));
 it('never promises a reward, a price or a real place',()=>expect(FINDS.map(f=>f.text+f.verb).join(' ')).not.toMatch(/\bXP\b|token|reward|earn|\$|Black Mountain/i));
 it('ships no picture, model or sound file and calls nothing outside',()=>{
  for(const f of['game','land','places','sky','stag','shape','sound','plan','calls','days','callscene','company','crowd','door','tide-doors','live-company'])expect(readFileSync(new URL(`../src/worlds/skysea/${f}.ts`,import.meta.url),'utf8'),f).not.toMatch(/\.(png|jpe?g|webp|glb|gltf|mp3|ogg|wav)\b|https?:\/\/(?!www\.w3\.org)|fetch\(|TextureLoader/);
 });
});
describe('Skysea tide',()=>{
 it('is high once a cycle, for about a minute, with the pearl overhead',()=>{
  let open=0,starts=0,was=false;for(let i=0;i<CYCLE;i++){const h=highTide(i/CYCLE);if(h)open++;if(h&&!was)starts++;was=h}
  expect(starts).toBe(1);expect(open).toBeGreaterThan(45);expect(open).toBeLessThan(65);expect(pearlHeight(HIGH)).toBeCloseTo(1);
 });
 it('starts in daylight with the gate shut, and has a night',()=>{expect(highTide(FIRST_LIGHT)).toBe(false);expect(pearlHeight(FIRST_LIGHT)).toBeGreaterThan(.4);expect(pearlHeight(.9)).toBeLessThan(0)});
});
describe('Skysea ground',()=>{
 it('is level where places stand and falls away at the edge',()=>{
  for(const p of Object.values(PLACES))if(p!==PLACES.pool)for(let a=0;a<6.2;a+=.7)expect(Math.abs(land.height(p.x+Math.sin(a)*15,p.z+Math.cos(a)*15)-land.height(p.x,p.z)),p.name).toBeLessThan(.6);
  expect(shapeLand(EDGE+25,0)).toBeLessThan(-10);
 });
 it('keeps every place and small thing on the land',()=>{for(const p of[...Object.values(PLACES),...Object.values(SPOTS),START])expect(Math.hypot(p.x,p.z)).toBeLessThan(EDGE-8)});
 it('plants the same forest every time, clear of places and of other trees',()=>{
  const a=plantTrees(),b=plantTrees();expect(a).toEqual(b);expect(a.length).toBeGreaterThan(300);
  for(const t of a)for(const p of Object.values(PLACES))expect(Math.hypot(t.x-p.x,t.z-p.z)).toBeGreaterThan(24);
 });
 it('grows no grass inside places',()=>{for(const p of Object.values(PLACES))expect(meadow(p.x,p.z)).toBe(0)});
});
describe('The Listening Spire',()=>{
 it('climbs without a gap or a jump from the door to the top',()=>{
  let y=0;for(let a=0;a<Math.PI*2*SPIRE.turns-.05;a+=.04){const n=spireFloor(Math.sin(a)*8.7,Math.cos(a)*8.7,y);expect(n-y).toBeGreaterThan(-.6);expect(n-y).toBeLessThan(.65);y=n}
  expect(y).toBeGreaterThan(SPIRE.top-.5);
 });
 it('joins the ramp to each hanging room by a bridge',()=>{for(const p of SPIRE.pods){const a=podAngle(p.y);let y=p.y;for(let r=8.7;r>0;r-=.15){const n=spireFloor(Math.sin(a)*r,Math.cos(a)*r,y);expect(Math.abs(n-y)).toBeLessThan(.6);y=n}expect(y).toBeCloseTo(p.y)}});
});
describe('The stag',()=>{
 it('walks in four beats with at least two hooves down',()=>{
  const g=gait(1.6);expect(new Set(g.offset).size).toBe(4);
  for(let p=0;p<1;p+=.02)expect([0,1,2,3].filter(l=>hoof(p,g,l).down).length).toBeGreaterThanOrEqual(2);
 });
 it('gallops with a moment in the air',()=>{const g=gait(12);let up=0;for(let p=0;p<1;p+=.01)if([0,1,2,3].every(l=>!hoof(p,g,l).down))up++;expect(up).toBeGreaterThan(3)});
 it('does not slide: a planted hoof moves back exactly as fast as he moves forward',()=>{for(const v of[1.6,4,7]){const g=gait(v);if(g.reach<1.5)expect(g.reach/g.duty*g.rate).toBeCloseTo(v,5)}});
});
describe('Skysea save',()=>{
 it('reads back what it wrote',()=>{const s=freshSave();s.found=['bell','stone'];s.settings.volume=.3;const r=readSave(JSON.stringify(s));expect([...r.found].sort()).toEqual(['bell','stone']);expect(r.settings.volume).toBe(.3)});
 it('survives a missing, broken or edited save',()=>{
  for(const raw of[null,'','{','5','[]','null'])expect(readSave(raw)).toEqual(freshSave());
  const r=readSave('{"found":["bell","gold","bell"],"ended":true,"settings":{"volume":99,"look":"x","quality":"ultra","fps":1}}');
  expect(r.found).toEqual(['bell']);expect(r.ended).toBe(false);expect(r.settings).toEqual({...freshSave().settings,volume:1});
 });
});
