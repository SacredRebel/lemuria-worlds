// Today's small tasks: three a day, the same three for everyone on the same date, and one more when someone is here.
// Pure rules. Nothing is lost by missing a day: there is no streak, no count kept, and nothing is given for doing them.
import {PLACES} from './plan';
export type TaskId='gallop'|'leap'|'pool'|'tide'|'top'|'names'|'whistle'|'walk'|'places'|'call'|'beside';
export type Task={id:TaskId;text:string;of:number;unit:string};
export const TASKS:readonly Task[]=[
 {id:'gallop',text:'Gallop 600 metres',of:600,unit:'m'},
 {id:'leap',text:'Leap five times on the stag',of:5,unit:''},
 {id:'pool',text:'Stand still in the Still Pool',of:10,unit:'s'},
 {id:'tide',text:'Be awake at high tide',of:1,unit:''},
 {id:'top',text:'Look out from the top of the Spire',of:1,unit:''},
 {id:'names',text:'Stand among the names behind the Tide Gate',of:1,unit:''},
 {id:'whistle',text:'Call the stag from fifty metres away',of:1,unit:''},
 {id:'walk',text:'Walk 300 metres on your own feet',of:300,unit:'m'},
 {id:'places',text:'Visit three of the five great places',of:3,unit:''},
 {id:'call',text:'Answer any call',of:1,unit:''},
];
/** Offered only while someone else is here. */
export const BESIDE:Task={id:'beside',text:'Ride beside another traveller for 100 metres',of:100,unit:'m'};
export const taskOf=(id:unknown)=>[...TASKS,BESIDE].find(t=>t.id===id)??null;
/** The player's own date, as 2026-12-22. */
export const today=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
/** Steps through the list in threes, turning the order a little each time round, so neighbouring days never share one. */
export function tasksFor(date:string):Task[]{
 const n=Math.floor(Date.parse(date+'T00:00:00Z')/864e5),L=TASKS.length;if(!Number.isFinite(n))return TASKS.slice(0,3);
 const at=((n*3)%L+L)%L;return[0,1,2].map(i=>TASKS[(at+i)%L]);
}
export type DayLog={on:string;done:TaskId[]};
export const freshDay=(on=today()):DayLog=>({on,done:[]});
export function readDay(raw:unknown):DayLog|null{
 if(!raw||typeof raw!=='object')return null;const v=raw as {on?:unknown;done?:unknown};if(typeof v.on!=='string'||!/^\d{4}-\d\d-\d\d$/.test(v.on)||!Array.isArray(v.done))return null;
 const d=v.done;return{on:v.on,done:[...TASKS,BESIDE].map(t=>t.id).filter(id=>d.includes(id))};
}
export type Now={x:number;z:number;riding:boolean;speed:number;/** On the ground, not mid-leap. */ground:boolean;high:boolean;resting:boolean;top:boolean;names:boolean;mates:readonly {x:number;z:number;act:string;speed:number}[]};
/** Watches one day's play. A new date starts a new day, even in the middle of a session. */
export class Day{
 log:DayLog;private got:Partial<Record<TaskId,number>>={};private seen=new Set<string>();private last:{x:number;z:number;air:boolean}|null=null;
 constructor(log:DayLog|null,private date:()=>string=()=>today()){const d=date();this.log=log?.on===d?{on:d,done:[...log.done]}:freshDay(d)}
 list(company:boolean):(Task&{got:number;done:boolean})[]{return[...tasksFor(this.log.on),...(company||this.log.done.includes('beside')?[BESIDE]:[])].map(t=>{const done=this.log.done.includes(t.id);return{...t,done,got:done?t.of:Math.min(t.of,Math.floor(this.got[t.id]??0))}})}
 private add(id:TaskId,n:number,company:boolean,out:Task[]){const t=this.list(company).find(q=>q.id===id);if(!t||t.done)return;const g=this.got[id]=(this.got[id]??0)+n;if(g>=t.of){this.log.done.push(id);out.push(taskOf(id)!)}}
 /** Something that happened once: a call answered, or a whistle from far off. */
 note(what:'call'|{whistle:number},company=false):Task[]{const o:Task[]=[];if(what==='call')this.add('call',1,company,o);else if(what.whistle>=50)this.add('whistle',1,company,o);return o}
 tick(dt:number,n:Now):Task[]{
  const out:Task[]=[],d=this.date(),c=n.mates.length>0;if(d!==this.log.on){this.log=freshDay(d);this.got={};this.seen.clear()}
  const p=this.last,m=p?Math.hypot(n.x-p.x,n.z-p.z):0,moved=m<2?m:0;this.last={x:n.x,z:n.z,air:!n.ground};// more than that in one step is travel, not walking
  if(n.riding){if(n.speed>7)this.add('gallop',moved,c,out);if(p&&!p.air&&!n.ground)this.add('leap',1,c,out);if(moved&&n.mates.some(q=>q.act==='sit'&&q.speed>1&&Math.hypot(q.x-n.x,q.z-n.z)<12))this.add('beside',moved,c,out)}
  else if(n.ground)this.add('walk',moved,c,out);
  if(n.speed<.4&&Math.hypot(n.x-PLACES.pool.x,n.z-PLACES.pool.z)<19)this.add('pool',dt,c,out);
  if(n.high&&!n.resting)this.add('tide',1,c,out);if(n.top)this.add('top',1,c,out);if(n.names)this.add('names',1,c,out);
  for(const[k,q]of Object.entries(PLACES))if(!this.seen.has(k)&&Math.hypot(n.x-q.x,n.z-q.z)<28){this.seen.add(k);this.add('places',1,c,out)}
  return out;
 }
}
