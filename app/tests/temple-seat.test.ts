import {describe,it,expect} from 'vitest';
import {chooseSeat,leaveSeat,stepSeat,type SeatRun,type Seat} from '../src/worlds/masterworks/temple-seat';
import {EYE,type P3} from '../src/worlds/masterworks/walk-grid';
import {masterworkFrameSeconds} from '../src/worlds/masterworks/guide-clock';
const seat:Seat={id:'grand-1',room:'grand',at:[0,.2,0],yaw:Math.PI,radius:.46};
const free={stand:()=>0,walk:(p:P3,x:number,z:number):P3=>[p[0]+x,p[1],p[2]+z]};
const body=(p:P3=[1,0,0])=>({p,yaw:0,sit:false,seat:chooseSeat([seat],p,free) as SeatRun|null});
describe('native Temple cushion',()=>{
 it('rejects remote floors and occupied or blocked cushions',()=>{expect(chooseSeat([seat],[2,0,0],free)).toBeNull();expect(chooseSeat([seat],[0,-6,0],free)).toBeNull();expect(chooseSeat([seat],[1,0,0],free,[{x:0,y:0,z:0}])).toBeNull();expect(chooseSeat([seat],[1,0,0],{...free,walk:p=>p})).toBeNull()});
 it('walks, turns, lowers, then rises without moving while seated',()=>{const b=body();const phases=new Set();for(let i=0;i<150;i++){phases.add(b.seat?.phase);stepSeat(b,free,.05,false)}expect([...phases]).toEqual(['approach','turn','lower','seated']);expect(b.sit).toBe(true);expect(Math.hypot(b.p[0],b.p[2])).toBeLessThan(.025);expect(b.seat?.eye).toBeCloseTo(.92);const p=[...b.p];stepSeat(b,free,.05,true);expect(b.seat?.phase).toBe('rise');for(let i=0;i<25;i++)stepSeat(b,free,.05,true);expect(b.seat).toBeNull();expect(b.p).toEqual(p);expect(b.sit).toBe(false)});
 it('cancels approach immediately and reverses partial lowering smoothly',()=>{const b=body();stepSeat(b,free,.05,true);expect(b.seat).toBeNull();const q=body([0,0,0]);for(let i=0;i<50&&q.seat?.phase!=='lower';i++)stepSeat(q,free,.05,false);stepSeat(q,free,.05,false);const before=q.seat!.eye;leaveSeat(q);stepSeat(q,free,.01,false);expect(q.seat!.eye).toBeGreaterThanOrEqual(before);expect(q.seat!.eye).toBeLessThanOrEqual(EYE)});
 it('aborts when a previously clear path becomes blocked',()=>{const b=body();for(let i=0;i<20;i++)stepSeat(b,{...free,walk:p=>p},.05,false);expect(b.seat).toBeNull();expect(b.p).toEqual([1,0,0])});
 it('sits down within a few pictures on a computer that draws one in eight seconds',()=>{
  const pictures=(guided:boolean)=>{const b=body();let n=0;while(!b.sit&&n<99){n++;for(let left=masterworkFrameSeconds(8,{xr:false,guided,visible:true});left>1e-9;left-=.05)stepSeat(b,free,Math.min(left,.05),false)}return n};
  expect(pictures(true)).toBeLessThanOrEqual(3);expect(pictures(false)).toBeGreaterThanOrEqual(6);// as it was: most of a minute for one cushion
 });
});
