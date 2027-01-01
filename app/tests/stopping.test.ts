import {describe,expect,it} from 'vitest';
import {stopDrag} from '../src/worlds/living-earth/kit/feel-math';
import {SPEED,standing,stepBody,still,type Land} from '../src/worlds/living-earth/movement';

// scripts/stop-check.mjs measures the same in the built game, with the frame or two between the key and the body.
const flat:Land={height:()=>0,slope:()=>({x:0,z:0}),ready:()=>true,solids:()=>[]};
describe('letting go of the key stops the player',()=>{
 it.each([['jog',SPEED.jog,.2],['sprint',SPEED.sprint,.5]])('land walk, from a %s',(_,v,far)=>{
  for(const fps of [10,30,60]){let b={...standing(0,0,0),vz:-v};for(let i=0;i<fps;i++)b=stepBody(flat,b,still,1/fps);expect(Math.hypot(b.vx,b.vz)).toBe(0);expect(-b.z).toBeLessThanOrEqual(far)}
 });
 it.each([['jog',SPEED.jog,.2],['sprint',SPEED.sprint,.35]])('physics walker, from a %s, about the same at every frame rate',(_,v,far)=>{
  for(const hz of [30,60,120]){let s=v,x=0;for(let i=0;i<hz;i++){s*=1-stopDrag(hz);x+=s/hz}expect(x).toBeLessThanOrEqual(far);expect(s).toBeLessThan(.01)}
 });
 it('a body that arrives inside something solid is moved clear and then stands still',()=>{
  const post:Land={...flat,solids:()=>[{x:0,z:0,r:1}]};
  for(const fps of [10,30,60]){let b=standing(0,0,.5);b=stepBody(post,b,still,1/fps);const clear=b.z;expect(clear).toBeGreaterThan(1);for(let i=0;i<fps*2;i++)b=stepBody(post,b,still,1/fps);expect(b.z-clear).toBeLessThan(.05);expect(Math.hypot(b.vx,b.vz)).toBe(0)}
 });
});
