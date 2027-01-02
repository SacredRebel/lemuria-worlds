import {describe,it,expect} from 'vitest';
import {TRADES,taskAt,routinePhase,destinationIndex} from '../src/worlds/living-earth/kit/routines';
describe('L80-05 village schedules',()=>{
 it('keeps original roles and boundaries',()=>{expect(TRADES.slice(0,5)).toEqual(['gardener','maker','greeter','elder','wanderer']);expect(taskAt('gardener',5.99).spot).toBe('indoors');expect(taskAt('gardener',6).spot).toBe('garden');expect(taskAt('gardener',11).spot).toBe('seat')});
 it('staggers existing cast and keeps stable tasks',()=>{const p=Array.from({length:14},(_,i)=>routinePhase(i));expect(new Set(p).size).toBe(14);expect(p.every(q=>Math.abs(q)<=.8)).toBe(true);expect(taskAt('cook',10)).toBe(taskAt('cook',34));expect(taskAt('gardener',NaN).spot).toBe('indoors')});
 it('uses named reachable destinations and existing climate',()=>{expect(destinationIndex(taskAt('cook',10),['Arrival House','Food Hall'])).toBe(1);expect(destinationIndex(taskAt('marketkeeper',10),['Farm Stand'])).toBe(0);expect(destinationIndex(taskAt('musician',16),['House'])).toBe(-1);for(const trade of TRADES){expect(taskAt(trade,10,0,1).doing).toMatch(/shelter/);expect(taskAt(trade,2,0,1).doing).toBe('at home')}});
});
