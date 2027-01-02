// What Lyra's finished quests, side stories and tablets are called in the account's practice save.
import type {Passport} from '../../game/multiverse/passport';
import {readSave} from './journey';
import {QUESTS,SIDES,TABLETS} from './story';
const quest=(n:number)=>'Quest '+n,side=(id:string)=>'Side '+id,tablet=(id:string)=>'Tablet '+id;
export const LYRA_PASSPORT:Passport={id:'lyra',all:[...QUESTS.map((_,i)=>quest(i+1)),...SIDES.map(q=>side(q.id)),...TABLETS.map(t=>tablet(t.id))],
 marks:raw=>{const s=readSave(raw);return[...Array.from({length:s.done},(_,i)=>quest(i+1)),...SIDES.filter(q=>s.side[q.id]?.done).map(q=>side(q.id)),...s.read.map(tablet)]},
 // The story is told in order, so the furthest quest says all. A step half done here stays unless the story has moved past it.
 fold:(raw,marks)=>{const s=readSave(raw),done=QUESTS.reduce((n,_,i)=>marks.includes(quest(i+1))?i+1:n,0);if(!raw&&!marks.length)return null;
  if(done>s.done)Object.assign(s,{done,step:0,marks:[]});for(const q of SIDES)if(marks.includes(side(q.id))&&!s.side[q.id]?.done)s.side[q.id]={step:q.steps.length-1,marks:[],done:true};
  s.read=TABLETS.map(t=>t.id).filter(id=>s.read.includes(id)||marks.includes(tablet(id)));return JSON.stringify(s)}};
