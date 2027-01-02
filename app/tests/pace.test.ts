import {expect,test} from 'vitest';
import {Pace} from '../src/shared/spatial/pace';
test('at most two pictures wait for the graphics chip, and a chip that never answers does not stop the game',()=>{
 const done=new Set<object>(),gone:object[]=[],gl={SYNC_GPU_COMMANDS_COMPLETE:1,SYNC_STATUS:2,SIGNALED:3,fenceSync:()=>({}),getSyncParameter:(s:object)=>done.has(s)?3:0,deleteSync:(s:object)=>gone.push(s),flush(){},isContextLost:()=>false};
 const made:object[]=[],p=new Pace({...gl,fenceSync:()=>{const s={};made.push(s);return s}});
 expect(p.ready(0)).toBe(true);p.drawn(0);expect(p.ready(1)).toBe(true);p.drawn(1);expect(p.ready(2)).toBe(false);done.add(made[0]);expect(p.ready(3)).toBe(true);expect(gone).toEqual([made[0]]);
 p.drawn(3);expect(p.ready(4)).toBe(false);expect(p.ready(2500)).toBe(true);expect(new Pace({}).ready()).toBe(true);
});
