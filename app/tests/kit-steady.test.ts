import {describe,expect,it} from 'vitest';
import {Steady} from '../src/worlds/living-earth/kit/steady';
const run=(s:Steady,fps:number,seconds:number,ready=true)=>{for(let i=0;i<fps*seconds;i++)s.frame(1/fps,ready);return s.fast};
describe('which walker carries the body outdoors',()=>{
 it('starts on the land walker and goes over to physics once frames are fast',()=>{const s=new Steady();expect(s.fast).toBe(false);expect(run(s,60,1)).toBe(false);expect(run(s,60,1)).toBe(true)});
 it.each([4,8,12,15])('keeps the land walker at %i frames a second',fps=>expect(run(new Steady(),fps,20)).toBe(false));
 it.each([25,30,60,120])('uses physics at %i frames a second',fps=>expect(run(new Steady(),fps,5)).toBe(true));
 it('one long hitch does not change the legs, a slow second does',()=>{const s=new Steady();run(s,60,3);s.frame(2);expect(s.fast).toBe(true);run(s,60,1);expect(run(s,12,1)).toBe(false)});
 it('does not flicker at a rate between the two limits',()=>{const s=new Steady();expect(run(s,20,20)).toBe(false);run(s,60,3);expect(run(s,20,20)).toBe(true)});
 it('waits for the feet to be on the ground before going over to physics',()=>{const s=new Steady();expect(run(s,60,5,false)).toBe(false);expect(s.frame(1/60,true)).toBe(true)});
});
