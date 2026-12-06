import {describe,it,expect} from 'vitest';
import {cameraClearance as c} from '../src/worlds/seven-worlds/gallery-camera';
describe('gallery camera clearance',()=>{
 const p={x:0,z:0},d={x:6,z:0};
 it('leaves unobstructed views intact',()=>{expect(c(p,d,[])).toBe(1);expect(c(p,d,[{kind:'box',x:3,z:4,w:2,d:2}])).toBe(1)});
 it('shortens views before mapped solid objects',()=>{expect(c(p,d,[{kind:'circle',x:3,z:0,r:1}])).toBeLessThan(.32);expect(c(p,d,[{kind:'box',x:3,z:0,w:2,d:2}])).toBeLessThan(.32)});
 it('handles zero offset and invalid inputs',()=>{expect(c(p,{x:0,z:0},[])).toBe(1);expect(c(p,{x:NaN,z:0},[])).toBe(0);expect(c(p,d,[],-1)).toBe(0)});
});
describe('Sanctuary arrival camera and the oak canopy ring',()=>{
 // Production screenshots (run 47435024975) showed the arrival camera inside the oak canopies:
 // trunk colliders (r .38) are far smaller than the crowns (about 4 m), so the 2D check missed them.
 it('keeps the arrival sightline outside every canopy footprint, without changing walking',async()=>{
  const {sevenWorlds,xrManifest,canWalk}=await import('../src/worlds/seven-worlds/seven-worlds');
  const w=sevenWorlds.find(v=>v.id==='lemurian-sanctuary')!,m=xrManifest(w),offset={x:7,z:10};
  const canopies=m.cameraOccluders??[];
  // The outer ring draws 38 oaks; the 6 whose trunk is within 3.6 m of a village structure are not
  // emitted (W-04: their canopy would pierce a roof), leaving 32. Village shade trees are smaller (r < 3).
  expect(canopies.filter(o=>o.kind==='circle'&&o.r>=3).length).toBe(32);
  expect(c(m.spawn,offset,m.colliders)).toBe(1);
  const safe=c(m.spawn,offset,[...m.colliders,...canopies]);
  expect(safe).toBeGreaterThan(0);expect(safe).toBeLessThan(1);
  for(let i=0;i<=50;i++){const t=safe*i/50,x=m.spawn.x+offset.x*t,z=m.spawn.z+offset.z*t;
   for(const k of canopies)if(k.kind==='circle')expect(Math.hypot(x-k.x,z-k.z)).toBeGreaterThan(k.r)}
  expect(canWalk(w,m.spawn.x,m.spawn.z)).toBe(true);
  for(const k of canopies)expect(m.colliders).not.toContainEqual(k);
 });
});
