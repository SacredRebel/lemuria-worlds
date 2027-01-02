import {expect,it} from 'vitest';
import {tipTeller} from '../src/worlds/living-earth/patience';
/** A menu line that stands seven seconds, asked every 0.9 s. `wiped` is when a page closes and takes the line away. */
const play=(stays:boolean,seconds:number,wiped=-1)=>{const now=tipTeller(stays,false),said:number[]=[];let until=-1;
 for(let t=0;t<seconds;t+=.9){if(wiped>=t&&wiped<t+.9)until=-1;if(now(true,t<until)){said.push(t);until=t+7}}return said};
it('says every tip once',()=>expect(play(false,120)).toEqual([0]));
it('brings the first step back until it is taken, also after a page wiped it, and never talks without a pause',()=>{
 for(const wiped of[-1,2]){const said=play(true,120,wiped);expect(said.length).toBeGreaterThan(5);for(let i=1;i<said.length;i++){const gap=said[i]-said[i-1];expect(gap).toBeLessThan(15);if(said[i-1]>wiped)expect(gap).toBeGreaterThan(10)}}
});
it('waits while a page is open and while another line stands',()=>{const now=tipTeller(true,false);expect(now(false,false)).toBe(false);expect(now(true,true)).toBe(true);for(let i=0;i<50;i++)expect(now(true,true)).toBe(false)});
