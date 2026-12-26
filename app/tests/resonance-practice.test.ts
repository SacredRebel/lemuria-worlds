import {describe,it,expect} from 'vitest';
import {nearestBowl,nextSeal,SEAL,clue} from '../src/worlds/masterworks/resonance-practice';
const audio=[146.8,211.1,327.7,473.2].map((hz,i)=>({kind:'tube',name:'Bowl '+(i+1),hz,at:[-1.8+i*.9,.5,-2.1] as const}));
describe('native resonance practice',()=>{
 for(let i=0;i<4;i++)it('selects bowl '+(i+1),()=>expect(nearestBowl(audio,[-1.8+i*.9,0,-3.1])?.index).toBe(i));
 it('rejects distant, wrong floor and invalid positions',()=>{expect(nearestBowl(audio,[0,0,86])).toBeNull();expect(nearestBowl(audio,[0,-6,-2.1])).toBeNull();expect(nearestBowl(audio,[NaN,0,0])).toBeNull()});
 it('solves in order, resets on error, and remains idempotent',()=>{expect(SEAL.reduce((s,n)=>nextSeal(s,n),0 as number)).toBe(4);expect(nextSeal(1,1)).toBe(0);expect(nextSeal(3,0)).toBe(1);expect(nextSeal(4,0)).toBe(4)});
 it('provides textual clues',()=>expect(clue(1)).toContain('Hexagon'));
});
