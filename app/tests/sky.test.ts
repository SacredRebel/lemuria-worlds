import {describe,expect,it} from 'vitest';
import {BEASTS,floor,fly,start} from '../src/avatar-pack/sky';
const none={x:0,z:0,up:false,down:false,fast:false};
describe('riding through the air',()=>{
 for(const b of BEASTS){
  it(b.id+' takes off, and lands again',()=>{const f=start();for(let i=0;i<60;i++)fly(f,{...none,up:true},b,1/60);expect(f.mode).toBe('air');expect(f.y).toBeGreaterThan(floor(0,18)!+2);
   f.x=0;f.z=20;for(let i=0;i<60*8&&f.mode==='air';i++)fly(f,{...none,x:1,z:1,down:true},b,1/60);expect(f.mode).toBe('ground');expect(f.y).toBeCloseTo(floor(f.x,f.z)!,5)});
  it(b.id+' never sinks into the land or leaves the sky',()=>{let s=7;const r=()=>(s=s*16807%2147483647)/2147483647,f=start();let p=none,jump=0,lands=0,was=f.mode;
   for(let i=0;i<60*600;i++){if(i%50===0)p={x:r()*2-1,z:r()<.8?-1:1,up:r()<.35,down:r()<.4,fast:r()<.4};const y=f.y;fly(f,p,b,1/60);jump=Math.max(jump,Math.abs(f.y-y));if(was==='air'&&f.mode==='ground')lands++;was=f.mode;const g=floor(f.x,f.z);
    expect(Number.isFinite(f.x+f.y+f.z+f.yaw)).toBe(true);if(g!==null)expect(f.y).toBeGreaterThanOrEqual(g-1e-6);expect(f.y).toBeLessThanOrEqual(120);expect(Math.hypot(f.x,f.z+50)).toBeLessThan(420)}
   expect(jump).toBeLessThan(1);expect(lands).toBeGreaterThan(0)})}
});
