import {describe,expect,it} from 'vitest';
import {progressTotals} from '../src/game/dashboard/HomeCards';

describe('dashboard progress',()=>{
 it('is zero when nothing is recorded',()=>expect(progressTotals({})).toEqual({places:0,rooms:0}));
 it('counts only what was recorded',()=>expect(progressTotals({a:{entered:true,rooms:['Hall','Kitchen']},b:{entered:false,rooms:[]},c:{entered:true,rooms:[]}})).toEqual({places:2,rooms:2}));
});
