import {describe,expect,it} from 'vitest';
import {separation,steer} from '../src/worlds/living-earth/kit/Life';

describe('Living Earth villagers keep apart',()=>{
 it('pushes away only from bodies that are close',()=>{
  expect(separation(0,0,.4,[{x:5,z:0,r:.4}],1)).toEqual({x:0,z:0});
  const p=separation(0,0,.4,[{x:.5,z:0,r:.4}],1);expect(p.x).toBeLessThan(0);expect(p.z).toBe(0);
 });
 it('walks around someone standing in the way instead of into them',()=>{
  // walk east 10 m with a person standing on the line at x=5; take small steps and track the nearest pass
  let x=0,z=0,closest=Infinity;const other={x:5,z:0,r:.45};
  for(let i=0;i<400&&x<10;i++){const h=steer(10-x,0-z,separation(x,z,.4,[other],1.2));x+=h.x*.05;z+=h.z*.05;closest=Math.min(closest,Math.hypot(x-other.x,z-other.z))}
  expect(x).toBeGreaterThanOrEqual(9.9);expect(closest).toBeGreaterThan(.85);
 });
 it('two walkers meeting head-on pass each other',()=>{
  const a={x:0,z:0},b={x:10,z:0};let closest=Infinity;
  for(let i=0;i<400;i++){
   const ha=steer(10-a.x,-a.z,separation(a.x,a.z,.4,[{...b,r:.4}],1.2)),hb=steer(-b.x,-b.z,separation(b.x,b.z,.4,[{...a,r:.4}],1.2));
   a.x+=ha.x*.05;a.z+=ha.z*.05;b.x+=hb.x*.05;b.z+=hb.z*.05;closest=Math.min(closest,Math.hypot(a.x-b.x,a.z-b.z));
  }
  expect(closest).toBeGreaterThan(.8);expect(a.x).toBeGreaterThan(9);expect(b.x).toBeLessThan(1);
 });
});
