import {describe,expect,it} from 'vitest';
import {walkHands} from '../src/game/walk-hands';
import {advance,cameraRelative,restingMotion,sliding,type Motion} from '../src/worlds/sanctuary/courtyard-motion';

/** One second of a world's frames with what the hands hold. */
const play=(m:Motion,h:ReturnType<typeof walkHands>,seconds:number)=>{for(let i=0;i<seconds*60;i++){let x=0,z=0;for(const d of h.holds.current.values()){x+=d.x;z+=d.z}advance(m,{...cameraRelative(x,z,m.view??0),run:h.run.current},1/60)}};
const start=()=>{const m=restingMotion({x:0,z:0},(_,to)=>to);return{m,h:walkHands({current:m})}};
const key=(code:string,timeStamp:number,more={})=>({code,timeStamp,repeat:false,altKey:false,ctrlKey:false,metaKey:false,shiftKey:false,target:null,defaultPrevented:false,preventDefault(){},...more});

describe('hands of a walking world',()=>{
 it('letters and arrows walk along the view while they are held, and Shift runs',()=>{
  const{m,h}=start();m.view=Math.PI/2;expect(h.down(key('KeyW',0))).toBe(true);play(m,h,1);h.up(key('KeyW',1000));play(m,h,1);
  expect(m.x).toBeLessThan(-1.8);expect(m.z).toBeCloseTo(0,5);expect(m.speed).toBe(0);
  const from=m.x;h.down(key('ShiftLeft',2000));h.down(key('ArrowUp',2000));play(m,h,1);h.up(key('ArrowUp',3000));h.up(key('ShiftLeft',3000));play(m,h,1);expect(from-m.x).toBeGreaterThan(3.6);
 });
 it('a tap is one whole step, by key and by button; a button pressed without a finger too',()=>{
  const{m,h}=start();h.down(key('KeyD',0));play(m,h,.05);h.up(key('KeyD',50));play(m,h,2);expect(m.x).toBeCloseTo(1,5);
  const b=h.pad(0,1);b.onPointerDown({timeStamp:100});play(m,h,.05);b.onPointerUp({timeStamp:150});b.onClick();play(m,h,2);expect(m.z).toBeCloseTo(1,5);
  b.onClick();play(m,h,2);expect(m.z).toBeCloseTo(2,5);
 });
 it('a held button adds no step when it is let go, though the page was drawn again meanwhile',()=>{
  const{m,h}=start();h.pad(0,-1).onPointerDown({timeStamp:0});play(m,h,1);h.pad(0,-1).onPointerUp({timeStamp:1000});h.pad(0,-1).onClick();play(m,h,1);const z=m.z;
  expect(z).toBeGreaterThan(-2.4);play(m,h,1);expect(m.z).toBe(z);
 });
 it('leaves other keys, key repeat and shortcuts alone, and lets go of everything at once',()=>{
  const{h}=start();expect(h.down(key('KeyE',0))).toBe(false);expect(h.down(key('KeyW',0,{ctrlKey:true}))).toBe(false);h.down(key('KeyW',0,{repeat:true}));expect(h.holds.current.size).toBe(0);
  h.down(key('KeyW',0));h.stick(1,0);h.clear();expect(h.holds.current.size).toBe(0);
 });
});

describe('the jump key',()=>{
 it('asks the kit for one jump, and the body comes up and down again',async()=>{
  const{advanceKit}=await import('../src/game/kit-walk'),{m,h}=start();expect(h.down(key('Space',0))).toBe(true);h.down(key('Space',20,{repeat:true}));let top=0;
  for(let i=0;i<90;i++){advanceKit(m,{x:0,z:0},1/60);top=Math.max(top,m.y)}expect(top).toBeGreaterThan(.7);expect(top).toBeLessThan(.8);expect(m.y).toBe(0);
 });
});

describe('a wall in a world of its own',()=>{
 it('is slid along, not stuck to',()=>{
  const wall=(p:{x:number;z:number},x:number,z:number)=>p.x+x>1?p:{x:p.x+x,z:p.z+z};
  const go=sliding(wall);expect(go({x:1,z:0},{x:1.2,z:.3})).toEqual({x:1,z:.3});expect(go({x:0,z:0},{x:.2,z:.3})).toEqual({x:.2,z:.3});expect(go({x:1,z:0},{x:1.2,z:0})).toEqual({x:1,z:0});
 });
});
