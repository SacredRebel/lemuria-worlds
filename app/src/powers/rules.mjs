// Who may do what, where, how often and what it costs. Pure: state, wish, place, time go in; the new state or a refusal comes out.
// It never looks at a clock or at chance by itself, so a server can ask the same file later. Nothing here touches a person or an animal.
import {POWERS} from './powers.mjs';

export const MOST=100;
/** The powers that are built, with what each costs. The others of the 78 are data only. */
export const COST={'earth-shape':5,'plant-grow':12,'water-move':8,'telekinesis':5};
/** Where a power works at all. A world that is not named here (Mark's worlds among them) is left exactly as it is. */
export const WORLDS={sanctuary:Object.keys(COST)};
/** Energy back each second; holding something costs. */
export const PACE={stand:4,walk:1,sit:10,hold:-1};
export const powerOf=id=>POWERS.find(p=>p.id===id);

export const newSelf=()=>({energy:MOST,at:0,last:{},learned:[]});
/** An old or broken record is a rested person who has learned nothing. */
export function readSelf(raw){const s=raw&&typeof raw==='object'?raw:{};return{energy:Number.isFinite(s.energy)?Math.max(0,Math.min(MOST,s.energy)):MOST,at:Number.isFinite(s.at)?s.at:0,last:s.last&&typeof s.last==='object'?{...s.last}:{},learned:Array.isArray(s.learned)?s.learned.filter(x=>typeof x==='string'):[]}}
/** Energy after the time up to `now` (seconds), spent that way. */
export function rested(self,now,doing='stand'){const dt=Math.max(0,self.at?now-self.at:0);return{...self,at:now,energy:Math.max(0,Math.min(MOST,self.energy+dt*(PACE[doing]??PACE.stand)))}}

/** May this be done now? wish: {power, now, world, target, distance, lent?, doing?}. `lent`: a practice place gives the power for as long
 *  as one is there. The answer is {self} with the energy paid, or {no} with a plain sentence. */
export function use(self,{power,now,world,target,distance=0,lent=[],doing='stand'}){
 const p=powerOf(power);if(!p)return{no:'There is no such power'};
 if(!(power in COST))return{no:p.name+' is not here yet'};
 if(!WORLDS[world]?.includes(power))return{no:'This place stays as it is'};
 if(!self.learned.includes(power)&&!lent.includes(power))return{no:'You have not learned '+p.name+' yet'};
 if(!p.touches.includes(target))return{no:p.name+' does nothing to that'};
 if(distance>p.reach)return{no:'That is too far'};
 const s=rested(self,now,doing);
 if(power in s.last&&now-s.last[power]<p.rest)return{no:'One moment'};
 if(s.energy<COST[power])return{no:'Rest a moment: your glow is low'};
 return{self:{...s,energy:s.energy-COST[power],last:{...s.last,[power]:now}}};
}
