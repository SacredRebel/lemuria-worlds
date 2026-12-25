import {expect,it} from 'vitest';
import {Channels} from '../src/worlds/living-earth/scatter';
it('measures the way to the nearest drainage line exactly, within 40 m',()=>{
 let seed=7;const r=()=>(seed=(seed*16807)%2147483647)/2147483647,lines=Array.from({length:14},()=>{let x=r()*600-300,z=r()*600-300;return Array.from({length:9},()=>[x+=r()*70-35,z+=r()*70-35]).flat()}),c=new Channels(lines);
 for(let n=0;n<1500;n++){const x=r()*700-350,z=r()*700-350;let best=40;
  for(const l of lines)for(let i=0;i+3<l.length;i+=2){const dx=l[i+2]-l[i],dz=l[i+3]-l[i+1],t=Math.max(0,Math.min(1,((x-l[i])*dx+(z-l[i+1])*dz)/(dx*dx+dz*dz||1)));best=Math.min(best,Math.hypot(x-l[i]-dx*t,z-l[i+1]-dz*t))}
  expect(c.near(x,z)).toBeCloseTo(best,6)}
});
