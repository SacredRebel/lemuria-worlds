import {expect,test} from 'vitest';
import {PixelShare} from '../src/shared/spatial/pixel-share';
/** A machine that needs `full` ms for every pixel and 6 ms for the rest. */
const play=(s:PixelShare,full:number,seconds:number)=>{let t=0,ms=0;while(t<seconds*1000){ms=Math.max(16.7,6+full*s.k*s.k);s.tick(ms);t+=ms}return ms};
test('a wide screen starts with fewer pixels, a small one with all of them',()=>{
 expect(new PixelShare(3440,1440,1).k).toBeCloseTo(.68,1);expect(new PixelShare(1280,720,1).k).toBe(1);
});
test('a slow picture is quick again within three seconds, and does not swing afterwards',()=>{
 const s=new PixelShare(1280,720,1);expect(play(s,90,3)).toBeLessThan(34);play(s,90,20);
 let turns=0;for(let i=0;i<20;i++){const k=s.k;play(s,90,1);if(Math.abs(s.k-k)>.02)turns++}expect(turns).toBeLessThan(4);
});
test('the next world starts where the last one settled, and room gives the sharpness back',()=>{
 const s=new PixelShare(1280,720,1);expect(s.k).toBeLessThan(.8);play(s,2,40);expect(s.k).toBe(1);
});
test('a load or a sleeping tab is not a slow picture',()=>{const s=new PixelShare(1280,720,1);for(let i=0;i<40;i++)s.tick(900);expect(s.k).toBe(1)});
test('one stuck picture changes nothing; a machine that stays slow does',()=>{const s=new PixelShare(1280,720,1);for(let i=0;i<400;i++)s.tick(i%40?16:400);expect(s.k).toBe(1);for(let i=0;i<20;i++)s.tick(220);expect(s.k).toBeLessThan(.8)});
