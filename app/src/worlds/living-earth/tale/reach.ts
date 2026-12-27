// What of the story is in reach from here, and where its places are. Pure.
import {BOARD} from './models';
import {COMMONS,item,KEEPS,PEOPLE,person,SITES,TAKES,type KeepId,type P,type PersonId,type SiteId} from './places';
import {LESSONS} from './lessons';
import {SEATS,SIGHTS,THINGS} from './arrival';
import {leading,nextOf} from './quests';
import {costLine,partyHere,siteStage,takenToday,verbOf,type Tale,type World} from './tale';
export type TaleTarget={kind:'tale';id:string;label:string;detail:string;/** Not to be done now: the sign says when, and offers no key. */later?:boolean};
const far=(a:P,b:P)=>Math.hypot(a.x-b.x,a.z-b.z);
const waiting=(t:Tale,w:World,quest:string,step:string)=>{const q=leading(t);return q?.id===quest&&nextOf(t,w,q)?.id===step};
/** Indoors only what stands in that building can be used: something to play or touch, or a place to sit. */
export function indoorTarget(t:Tale,at:P,house:string):TaleTarget|null{
 const k=THINGS.filter(q=>q.house===house).map(q=>({q,d:far(at,q)})).filter(q=>q.d<q.q.r).sort((a,b)=>a.d-b.d)[0]?.q;
 if(k)return{kind:'tale',id:'thing:'+k.id,label:'voice'in k?k.voice==='gong'&&k.notes.length===1?'Strike '+k.name.toLowerCase():'Play '+k.name.toLowerCase():k.what,detail:t.rang.includes(k.id)?k.name+' · again':k.name};
 const s=SEATS.find(q=>q.house===house&&far(at,q)<q.r);return s?seatTarget(s):null;
}
const seatTarget=(s:typeof SEATS[number]):TaleTarget=>({kind:'tale',id:'seat:'+s.id,label:'Sit for a while',detail:s.name[0].toUpperCase()+s.name.slice(1)});
export function taleTarget(t:Tale,w:World,at:P):TaleTarget|null{
 const got:{d:number;v:TaleTarget}[]=[],add=(d:number,id:string,label:string,detail:string,later=false)=>got.push({d,v:{kind:'tale',id,label,detail,...(later?{later}:{})}});
 for(const p of PEOPLE){const d=far(at,p.at);if(d<3.2)add(d-1.5,'who:'+p.id,'Talk to '+(t.met.includes(p.id)?p.name:'someone new'),p.role)}
 for(const s of SITES){const d=far(at,s),n=siteStage(t,s.id);if(d>(s.kind==='spring'?3.6:4.2))continue;
  if(s.id==='spring'&&waiting(t,w,'quiet-spring','listen'))add(d,'listen','Listen','The quiet spring');
  else if(s.id==='spring'&&n>=3)add(d+1,'song',t.song.length?'Play or change the song':'Put the seven notes in order','The spring');
  else if(n<3)add(d,'site:'+s.id,verbOf(s.kind,n),s.name+' · stage '+(n+1)+' of 3'+(partyHere(t,s.id)?' · the neighbours are here':costLine(s.kind,n)?' · uses '+costLine(s.kind,n):''));
  else add(d+2,'site:'+s.id,'Rest here a moment',s.name)}
 for(const k of KEEPS)if(!t.found.includes(k.id)){const d=far(at,k);if(d<2.4)add(d-1,'keep:'+k.id,'Pick up the '+k.name.toLowerCase(),'Keepsake')}
 for(const k of TAKES){const d=far(at,k);if(d<2.4){const rests=takenToday(t,k.id,w.day),many=item(k.item).many;add(d,'take:'+k.id,rests?many[0].toUpperCase()+many.slice(1)+' grow again tomorrow':'Gather '+many,'You have '+t.pack[k.item],rests)}}
 for(const l of LESSONS){const d=far(at,l);if(d<2.8)add(d,'lesson:'+l.id,(t.lessons.includes(l.id)?'Repeat: ':'')+l.title,l.place+' · a short lesson')}
 for(const s of SEATS)if(!s.house){const d=far(at,s);if(d<s.r)add(d+1.5,'seat:'+s.id,seatTarget(s).label,seatTarget(s).detail)}
 const b=far(at,BOARD);if(b<2.8)add(b,'board',t.pavilion?'Change your pavilion':'Design a pavilion','Drawing board');
 if(far(at,COMMONS)<8.5){if(waiting(t,w,'the-evening','dusk'))add(1,'dusk','Wait here for the evening','The commons');if(waiting(t,w,'the-evening','evening'))add(1,'evening','Begin the evening','Everyone is here')}
 return got.sort((a,b)=>a.d-b.d)[0]?.v??null;
}
/** Where a story step happens. Falls back to the rest of the game for buildings, areas and grounds. */
export function taleWhere(where:string|null,t:Tale,day:number,at:P):{x:number;z:number;label:string}|null{
 if(!where)return null;const[kind,rest]=[where.slice(0,where.indexOf(':')),where.slice(where.indexOf(':')+1)],near=<T extends P>(l:readonly T[])=>[...l].sort((a,b)=>far(at,a)-far(at,b))[0];
 if(where==='pad')return{...BOARD,label:'Drawing board'};
 if(kind==='who'){const p=person(rest as PersonId);return{...p.at,label:p.name}}
 if(kind==='site'){const s=SITES.find(q=>q.id===rest as SiteId);return s?{x:s.x,z:s.z,label:s.name}:null}
 if(kind==='lesson'){const l=LESSONS.find(q=>q.id===rest);return l?{x:l.x,z:l.z,label:l.title}:null}
 if(kind==='keep'){const k=near(KEEPS.filter(q=>rest.split(',').includes(q.id)&&!t.found.includes(q.id as KeepId)));return k?{x:k.x,z:k.z,label:k.name}:null}
 // A hidden place gives itself away only from close by.
 if(kind==='sight'){const s=near(SIGHTS.filter(q=>rest.split(',').includes(q.id)&&!t.sights.includes(q.id)&&(!q.hidden||far(at,q)<120)));return s?{x:s.x,z:s.z,label:s.hidden?'Something quiet':s.name}:null}
 if(kind==='thing'){const all=THINGS.filter(q=>rest.split(',').includes(q.id)),k=near(all.filter(q=>!t.rang.includes(q.id)))??near(all);return k?{x:k.x,z:k.z,label:k.name}:null}
 if(kind==='seat'){const s=near(SEATS.filter(q=>rest.split(',').includes(q.id)&&(!SIGHTS.find(v=>v.id===q.id)?.hidden||t.sights.includes(q.id))));return s?{x:s.x,z:s.z,label:s.name[0].toUpperCase()+s.name.slice(1)}:null}
 if(kind==='take'){const all=TAKES.filter(q=>q.item===rest),k=near(all.filter(q=>!takenToday(t,q.id,day)))??near(all);return k?{x:k.x,z:k.z,label:item(k.item).name}:null}
 return null;
}
/** The way to mend a place, one gentle sentence at a time: which thing is missing and where the nearest is. */
export function missing(t:Tale,where:string|null,costs:Partial<Record<string,number>>){if(!where?.startsWith('site:'))return null;const k=Object.entries(costs).find(([i,n])=>t.pack[i as keyof Tale['pack']]<(n??0));return k?'take:'+k[0]:null}
