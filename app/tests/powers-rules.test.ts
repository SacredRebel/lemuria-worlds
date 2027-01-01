import {describe,expect,it} from 'vitest';
import {POWERS} from '../src/powers/powers.mjs';
import {COST,MOST,newSelf,readSelf,rested,use} from '../src/powers/rules.mjs';
import {LIBRARY} from '../src/movement/library.mjs';

const lent=Object.keys(COST),dig={power:'earth-shape',now:100,world:'sanctuary',target:'soil',distance:1,lent};
describe('powers',()=>{
 it('78 powers, each with a look, a shape and a move',()=>{expect(POWERS.length).toBe(78);expect(new Set(POWERS.map((p:{id:string})=>p.id)).size).toBe(78);for(const p of POWERS as {element:string;shape:string;move:string}[]){expect(['fire','water','earth','air','lightning','ice','plant','light']).toContain(p.element);expect(['throw','ring','ride','ground','tether','touch']).toContain(p.shape);expect(p.move).toBeTruthy()}expect(Object.keys(LIBRARY).length).toBeGreaterThan(0)});
 it('a power that is not learned is refused with a reason, and nothing is paid',()=>{const s=newSelf();expect(use(s,{...dig,lent:[]}).no).toMatch(/not learned/);expect(s.energy).toBe(MOST);expect(use({...s,learned:['earth-shape']},{...dig,lent:[]}).self?.energy).toBe(MOST-COST['earth-shape'])});
 it('refuses Mark\'s worlds, unbuilt powers, people and animals, and what is too far',()=>{const s=newSelf();for(const world of['lyra','infinite-dream','skysea','masterworks','celestial','star-calendar'])expect(use(s,{...dig,world}).no).toBeTruthy();expect(use(s,{...dig,power:'fire-throw'}).no).toMatch(/not here yet/);for(const id of lent)for(const target of['person','animal','player'])expect(use(s,{...dig,power:id,target}).no).toBeTruthy();expect(use(s,{...dig,distance:40}).no).toMatch(/far/)});
 it('rests between two uses, runs out, and comes back',()=>{let s=use(newSelf(),dig).self!;expect(use(s,{...dig,now:100.5}).no).toBe('One moment');expect(use(s,{...dig,now:101.2}).self).toBeTruthy();s={...s,energy:0,last:{}};expect(use(s,{...dig,now:101}).no).toMatch(/glow/);expect(rested(s,110,'hold').energy).toBe(0);expect(rested(s,110).energy).toBe(40);expect(rested(s,110,'sit').energy).toBeGreaterThan(rested(s,110,'walk').energy)});
 it('an old or broken record reads as a rested beginner',()=>{for(const raw of[undefined,null,'x',{},{energy:'a',learned:5}])expect(readSelf(raw)).toMatchObject({energy:MOST,learned:[]})});
});
