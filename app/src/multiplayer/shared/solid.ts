// What stands in the way in the Together Meadow, as circles on the ground: the same things meadow.ts draws, in the same places.
// Pure: it reads the shared state and nothing else. What moves is only solid while it stands still (a stone in two people's
// hands, a frame on its way up and an open gate are not), and a seat is never solid for the person who sits on it.
import type {SharedStore} from './store';
import {BEDS,DOORS,LAMPS,MEADOW,SEATS,STONES} from './spots';
import {plantSize,type Door,type Plant,type Seat,type Stone} from './kinds/simple';
import {BARN,missionOf,type Run} from './kinds/mission';
export type Round={x:number;z:number;r:number};
/** A row of circles so close that nobody fits between them. */
const row=(x:number,z:number,half:number,r:number,along:'x'|'z'='x'):Round[]=>{const n=Math.max(1,Math.ceil(half*2/.5));return Array.from({length:n+1},(_,i)=>{const d=-half+i*half*2/n;return along==='x'?{x:x+d,z,r}:{x,z:z+d,r}})};
const same=([a,b]:readonly string[]):Round=>({x:(SEATS[a].x+SEATS[b].x)/2,z:(SEATS[a].z+SEATS[b].z)/2,r:0});
const keys=missionOf('keys')!,spring=missionOf('buckets')!.stages[0].parts[0].spots[0],bench=same(['bench-1','bench-2']),log=same(['log-1','log-2']);
const FIXED:readonly Round[]=[...Object.values(LAMPS).map(q=>({x:q.x,z:q.z,r:.2})),...Object.values(DOORS).flatMap(q=>[{x:q.x-1.1,z:q.z,r:.2},{x:q.x+1.1,z:q.z,r:.2},...row(q.x-3.3,q.z,2,.1),...row(q.x+3.3,q.z,2,.1)]),
 ...keys.stages[0].parts.map(p=>({x:p.spots[0].x,z:p.spots[0].z-1,r:.5})),...row(keys.at.x,keys.at.z,1.7,.3),{x:spring.x-1.9,z:spring.z,r:1.2}];
export function meadowSolids(s:Pick<SharedStore,'get'>|null,me:string,t:number):Round[]{
 const out:Round[]=[...FIXED],sits=(...k:string[])=>k.some(x=>s?.get<Seat>('seat:'+x)?.who===me);
 if(!sits('bench-1','bench-2'))out.push(...row(bench.x,bench.z+.1,1.2,.25));if(!sits('log-1','log-2'))out.push(...row(log.x+.05,log.z,1.3,.27,'z'));
 if(!s)return out;
 for(const k of Object.keys(STONES)){const o=s.get<Stone>('stone:'+k);if(o&&!o.up&&!o.hold.includes(me))out.push({x:o.at.x,z:o.at.z,r:.5})}
 for(const[k,q]of Object.entries(DOORS))if(s.get<Door>('door:'+k)?.open===false)out.push(...row(q.x,q.z,.9,.1));
 for(const[k,q]of Object.entries(BEDS)){const o=s.get<Plant>('plant:'+k);if(o?.what==='apple'&&plantSize(o,t)>.35)out.push({x:q.x,z:q.z,r:.16})}
 const up=s.get<Run>('mission:barn')?.stage??-1;for(let i=0;i<3&&i<up;i++)for(const x of[-4,4])out.push({x:BARN.x+x,z:BARN.z+2.2-i*2,r:.16});
 return out;
}
/** Only near the meadow is there anything to ask. */
export const nearMeadow=(x:number,z:number)=>Math.hypot(x-MEADOW.x,z-MEADOW.z)<MEADOW.r+12;
