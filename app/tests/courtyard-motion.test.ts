import {describe,expect,it} from 'vitest';
import {addStep,advance,armPastLowObjects,BODY,cameraRelative,courtyardGatePlaces,groundHeight,quarterOf,resolve,restingMotion,solidColliders,trailBehind} from '../src/worlds/sanctuary/courtyard-motion';
import {grassTufts,landHeight,trees} from '../src/worlds/sanctuary/courtyard-land';
import {plots} from '../src/game/garden-challenge';

const rest={x:0,z:0,run:false},run=(m:ReturnType<typeof restingMotion>,input:typeof rest,seconds:number,fps=60)=>{for(let i=0;i<Math.round(seconds*fps);i++)advance(m,input,1/fps);return m};

describe('courtyard walking',()=>{
 it('speeds up, runs faster than it walks, and comes to rest',()=>{
  const m=restingMotion({x:7,z:6.5}),north={x:0,z:-1,run:false};
  run(m,north,.05);const early=m.speed;run(m,north,.6);expect(m.speed).toBeGreaterThan(early);
  const walk=m.speed;run(m,{...north,run:true},.6);expect(m.speed).toBeGreaterThan(walk);
  run(m,rest,1);expect(m.speed).toBe(0);
 });
 it('covers the same ground on fast and slow screens, and a stall is no teleport',()=>{
  const at=(fps:number)=>run(restingMotion({x:7,z:6.5}),{x:-1,z:0,run:false},1,fps).x;
  expect(Math.abs(at(10)-at(120))).toBeLessThan(.12);
  const m=restingMotion({x:7,z:6.5});advance(m,{x:-1,z:0,run:true},30);expect(m.x).toBeGreaterThan(6);
 });
 it('lands quick taps on whole steps, several in a row included',()=>{
  const m=restingMotion({x:0,z:0});for(let i=0;i<3;i++)addStep(m,-1,0);run(m,rest,3);
  expect(m.x).toBeCloseTo(-3,5);expect(m.z).toBeCloseTo(0,5);expect(m.path).toHaveLength(0);
 });
 it('never ends inside something solid, and gives up on a step into a wall',()=>{
  for(let a=0;a<6.28;a+=.4){const m=run(restingMotion({x:0,z:0}),{x:Math.sin(a),z:Math.cos(a),run:true},4);
   for(const c of solidColliders)if(c.kind==='circle')expect(Math.hypot(m.x-c.x,m.z-c.z)).toBeGreaterThan(c.r+BODY-.02);
   expect(Math.abs(m.x)).toBeLessThanOrEqual(8);expect(Math.abs(m.z)).toBeLessThanOrEqual(7)}
  const m=restingMotion({x:0,z:1});addStep(m,0,1);addStep(m,0,1);run(m,rest,3);expect(m.path).toHaveLength(0);
 });
 it('keeps every gate and garden plot reachable',()=>{
  for(const p of [...courtyardGatePlaces,...plots]){const q=resolve(p);expect(Math.hypot(q.x-p.x,q.z-p.z)).toBeLessThan(.5)}
 });
});
describe('courtyard camera',()=>{
 it('turns forward into the way the camera looks',()=>{
  expect(cameraRelative(0,-1,0).z).toBeCloseTo(-1);
  const left=cameraRelative(0,-1,Math.PI/2);expect(left.x).toBeCloseTo(-1);expect(left.z).toBeCloseTo(0);
 });
 it('names the nearest quarter without flicker at the corner',()=>{
  expect(quarterOf(Math.PI/4+.02,0)).toBe(0);expect(quarterOf(Math.PI/4+.02,1)).toBe(1);expect(quarterOf(-Math.PI/2,0)).toBe(3);
 });
 it('eases round behind a walker but not when they come towards it',()=>{
  let yaw=0;for(let i=0;i<600;i++)yaw=trailBehind(yaw,{vx:-2,vz:0},1/60);expect(yaw).toBeCloseTo(Math.PI/2,1);
  expect(trailBehind(0,{vx:0,vz:2},1/60)).toBe(0);
 });
});
describe('courtyard land',()=>{
 it('is flat where people walk, and roots every tree and tuft on it',()=>{
  for(let x=-8;x<=8;x+=2)for(let z=-7;z<=7;z+=2)expect(Math.abs(landHeight(x,z))).toBeLessThan(.02);
  for(const p of [...trees,...grassTufts(500)])expect(p.y).toBeCloseTo(landHeight(p.x,p.z),6);
  for(const p of grassTufts(500))expect(groundHeight(p)).toBeLessThan(.05);
 });
 it('keeps the fountain out of the bottom of the picture without coming too close',()=>{
  const basin=[{x:0,z:2.8,r:1.2}],back={x:0,z:4.3};
  expect(armPastLowObjects({x:0,z:0},back,2,basin)*4.3).toBeCloseTo(3.6);
  expect(armPastLowObjects({x:0,z:0},back,3,basin)).toBe(1);
  expect(armPastLowObjects({x:4,z:0},back,2,basin)).toBe(1);
  expect(armPastLowObjects({x:0,z:5},back,2,basin)).toBe(1);
  expect(armPastLowObjects({x:0,z:1.5},back,2,basin)).toBe(1);
 });
});
