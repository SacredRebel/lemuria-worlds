import {describe,expect,it} from 'vitest';
import {quarterStep,runs,thumb} from '../src/game/walk-thumb';
import {newArm,armRoom} from '../src/worlds/seven-worlds/gallery-camera';

describe('the walking thumb',()=>{
 it('rests in the middle, walks on the way out, runs past the ring',()=>{
  expect(thumb(3,2)).toEqual({x:0,z:0});
  const slow=thumb(0,-20),brisk=thumb(0,-50),run=thumb(0,-70);
  expect(Math.hypot(slow.x,slow.z)).toBeLessThan(.5);expect(brisk.z).toBeCloseTo(-.95);expect(runs(brisk)).toBe(false);expect(runs(run)).toBe(true);
 });
 it('gives whole steps the nearest way',()=>{expect(quarterStep({x:.8,z:-.3})).toEqual([1,0]);expect(quarterStep({x:.1,z:-.3})).toEqual([0,-1])});
});
describe('the camera arm',()=>{
 it('is out of a wall within a tenth of a second and starts before it gets there',()=>{
  const wall=[{kind:'box' as const,x:3,z:3,w:2,d:.4}],arm=newArm(),off={x:0,z:5};let x=0,hidden=0,before=1;
  for(let i=0;i<120;i++){x+=2.2/60;const free=armRoom(arm,{x,z:0},off,wall,1/60);const inside=x>1.8&&x<4.2;if(!inside&&x<1.8)before=Math.min(before,free);if(inside&&free*5>2.8)hidden++}
  expect(before).toBeLessThan(.95);expect(hidden).toBeLessThan(6);
 });
});
