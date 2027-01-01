// What the Lost Star Calendar's finished missions and field notes are called in the account's practice save.
import type {Passport} from '../../game/multiverse/passport';
import {MISSIONS,readMine,readShared,stepKey,type Mission} from './missions';
import {NOTE_IDS} from './records';
const mission=(id:string)=>'Mission '+id,note=(id:string)=>'Note '+id,WALKS=['caves','summit'] as const,walk=(k:string)=>'Walk '+k;
const facts=(m:Mission)=>m.steps.flatMap(s=>[...(s.kind==='touch'?s.at.map(a=>stepKey(m,s)+':'+a):[]),stepKey(m,s)]);
const open=(raw:string|null)=>{let o:Record<string,unknown>={};try{const v=JSON.parse(raw??'');if(v&&typeof v==='object'&&!Array.isArray(v))o=v}catch{/* a damaged save starts again */}const said=(o.mine as {talked?:unknown}|undefined)?.talked;return{o,shared:readShared(o.shared,NOTE_IDS),mine:readMine(o.mine,NOTE_IDS,Array.isArray(said)?said.filter((x):x is string=>typeof x==='string'):[])}};
export const STAR_CALENDAR_PASSPORT:Passport={id:'star-calendar',all:[...MISSIONS.map(m=>mission(m.id)),...NOTE_IDS.map(note),...WALKS.map(walk)],
 marks:raw=>{const{shared,mine}=open(raw);return[...MISSIONS.filter(m=>m.steps.every(s=>shared.facts.includes(stepKey(m,s)))).map(m=>mission(m.id)),...NOTE_IDS.filter(id=>mine.finds.includes(id)).map(note),...WALKS.filter(k=>mine[k]).map(walk)]},
 // The missions come one after another, so the furthest one finished brings those before it.
 fold:(raw,marks)=>{if(!raw&&!marks.length)return null;const{o,shared,mine}=open(raw);const last=MISSIONS.reduce((n,m,i)=>marks.includes(mission(m.id))?i:n,-1);
  // A mechanism that was solved elsewhere stands as it was solved.
  for(const m of MISSIONS.slice(0,last+1))for(const s of m.steps){if(shared.facts.includes(stepKey(m,s)))continue;const set=(id:string,v:number)=>{shared.dials[id]=[v,(shared.dials[id]?.[1]??0)+1]};if(s.kind==='dial')s.at.forEach((a,i)=>set(a,s.goal[i]));if(s.kind==='days')set('days',s.goal);if(s.kind==='order')set(stepKey(m,s),s.goal.length)}
  shared.facts=[...new Set([...shared.facts,...MISSIONS.slice(0,last+1).flatMap(facts)])];mine.finds=NOTE_IDS.filter(id=>mine.finds.includes(id)||marks.includes(note(id)));for(const id of mine.finds)shared.finds[id]??='A traveller';for(const k of WALKS)mine[k]=mine[k]||marks.includes(walk(k));
  return JSON.stringify({...o,shared,mine})}};
