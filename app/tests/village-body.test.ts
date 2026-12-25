import {describe,expect,it} from 'vitest';
import {carryBody,moveBody,restingBody} from '../src/worlds/sanctuary/sanctuary-locomotion';
import {relative} from '../src/worlds/sanctuary/explore';

const at=(x:number,z:number,vx=0,vz=0)=>({position:{x,z},velocity:{x:vx,z:vz},gait:'walk' as const});
describe('the body in the village',()=>{
 it('is drawn where the player really stands, so it stops when they stop',()=>{
  const b=restingBody({x:0,z:0});for(let i=1;i<=60;i++)carryBody(b,at(i/60*2.2,0,2.2,0),1/60);
  expect(b.x).toBeCloseTo(2.2,5);expect(b.speed).toBeCloseTo(2.2,5);expect(b.yaw).toBeCloseTo(Math.PI/2,2);
  carryBody(b,at(2.2,0),1/60);expect(b.x).toBeCloseTo(2.2,5);expect(b.speed).toBe(0);
 });
 it('still glides to a place it is sent to',()=>{
  const b=restingBody({x:0,z:0});moveBody(b,{x:0,z:2});carryBody(b,at(0,2),1/60);expect(b.z).toBeGreaterThan(0);expect(b.z).toBeLessThan(.5);
  for(let i=0;i<90;i++)carryBody(b,at(0,2),1/60);expect(b.z).toBeCloseTo(2,2);expect(b.speed).toBe(0);
 });
 it('arrives with its back to the camera, looking where forward leads',()=>{
  for(const yaw of[0,.7,-2.4]){const b=restingBody({x:0,z:0},yaw),ahead=relative(0,-1,yaw);expect(Math.sin(b.yaw)).toBeCloseTo(ahead.x,6);expect(Math.cos(b.yaw)).toBeCloseTo(ahead.z,6)}
 });
});
