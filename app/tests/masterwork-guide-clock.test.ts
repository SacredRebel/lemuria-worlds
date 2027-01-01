import {describe,expect,it} from 'vitest';
import {masterworkFrameSeconds as dt} from '../src/worlds/masterworks/guide-clock';
const guide={xr:false,guided:true,visible:true};
describe('native masterwork guided-walk frame budget',()=>{
 it('keeps normal frame time and lets a slow visible route make bounded progress',()=>{
  expect(dt(1/60,guide)).toBe(1/60);
  expect(dt(1,guide)).toBe(1);
  expect(dt(8,guide)).toBe(2);
  expect(dt(120,guide)*1.7).toBeLessThan(4);
 });
 it('never increases manual or XR movement budgets',()=>{
  expect(dt(8,{...guide,guided:false})).toBe(.5);
  expect(dt(8,{...guide,xr:true})).toBe(.05);
 });
 it('stops hidden guided travel and refuses invalid time',()=>{
  expect(dt(8,{...guide,visible:false})).toBe(0);
  for(const n of [0,-1,NaN,Infinity,-Infinity])expect(dt(n,guide)).toBe(0);
 });
 it('walks the same distance over normal and two-second frames without changing speed',()=>{
  const total=(frame:number,count:number)=>Array.from({length:count},()=>dt(frame,guide)*1.7).reduce((a,b)=>a+b,0);
  expect(total(1/60,600)).toBeCloseTo(total(2,5),8);
 });
});
