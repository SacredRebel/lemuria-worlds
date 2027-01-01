// Names never cover each other, and nobody is left standing inside somebody else after arriving.
import {describe,expect,it} from 'vitest';
import {aside,patience,rise,under} from '../src/multiplayer/live/apart';
const b=(x:number,y:number,w=80,h=24)=>({x,y,w,h});
describe('names on the screen',()=>{
 it('leaves the nearest where it is and lifts the one behind it',()=>{const up=rise([b(100,100),b(110,105),b(400,100)]);expect(up[0]).toBe(0);expect(up[1]).toBeGreaterThanOrEqual(29);expect(up[2]).toBe(0)});
 it('lifts a whole crowd until none covers another',()=>{const n=Array.from({length:8},(_,i)=>b(100+i*6,100+i*3)),up=rise(n),at=n.map((q,i)=>({...q,y:q.y-up[i]}));for(let i=0;i<8;i++)for(let j=0;j<i;j++)expect(at[i].y+24<=at[j].y||at[j].y+24<=at[i].y).toBe(true)});
 it('stays clear of what a villager says',()=>expect(rise([b(100,100)],[b(60,90,200,60)])[0]).toBeGreaterThanOrEqual(38));
 it('makes a villager’s name step back under a player’s',()=>expect(under([b(90,110),b(300,300)],[b(100,100)])).toEqual([true,false]));
});
describe('two people on the same spot',()=>{
 it('finds a free place beside everybody',()=>{const o=[{x:14,z:-21},{x:14,z:-19.5},{x:15.5,z:-21}];for(let s=0;s<8;s++){const q=aside({x:14,z:-21},o,s)!;expect(Math.min(...o.map(p=>Math.hypot(p.x-q.x,p.z-q.z)))).toBeGreaterThanOrEqual(1.3)}});
 it('moves nobody who has room',()=>expect(aside({x:0,z:0},[{x:1.2,z:0}],0)).toBeNull());
 it('lets only one of the two move',()=>expect(Math.abs(patience('a','b')-patience('b','a'))).toBeGreaterThan(1000));
});
