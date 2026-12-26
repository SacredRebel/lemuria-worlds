import {expect,it} from 'vitest';
import {padLook} from '../src/worlds/living-earth/input';
it('the right stick is exact near the middle and quick at the rim',()=>{
 const dt=1/60,rate=(n:number,rim=0)=>padLook({x:n,z:0},dt,rim).x/dt;
 expect(rate(0)).toBe(0);expect(rate(.25)).toBeLessThan(.3);expect(rate(.25)).toBeGreaterThan(.1);expect(rate(1)).toBeCloseTo(3.1,2);expect(rate(1,1)).toBeGreaterThan(4.8);expect(rate(-1)).toBeCloseTo(-3.1,2);
 let rim=0;for(let i=0;i<30;i++)rim=padLook({x:1,z:0},dt,rim).rim;expect(rim).toBeCloseTo(.5,1);expect(padLook({x:.4,z:0},dt,rim).rim).toBe(0);
 const d=padLook({x:.7,z:.7},dt);expect(d.x/d.y).toBeCloseTo(3.1/2.1,5);
});
