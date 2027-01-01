// One small kit for missions that people do together. A mission is data: places, jobs and stages. The rule below runs them all.
// Everybody has a job of their own; people may come late, drop out, be replaced and come back; everyone who helped is thanked.
import {count,isAlias,no,onlyKeys,plain,yes,type Decision,type Thing,type Where} from '../contract';
import {MEADOW} from '../spots';
type P={x:number;z:number};
/** hold: that many people keep their hands on it at the same time. press: done once by whoever has the job. both: two presses by
 * two people within a moment. pass: a full bucket goes from hand to hand along a line. */
export type Part={job:string;label:string;how:'hold'|'press'|'both'|'pass';spots:readonly P[];times:number;/** Only while this other job is being held. */while?:string};
export type Stage={id:string;say:string;parts:readonly Part[]};
export type Mission={id:string;title:string;about:string;thanks:string;place:string;at:P;from:number;most:number;jobs:Readonly<Record<string,string>>;stages:readonly Stage[]};
const on=(x:number,z:number):P=>({x:MEADOW.x+x,z:MEADOW.z+z});
export const BARN=on(-12,-12);
const around=(n:number):readonly P[]=>[0,1,2,3,4,5,6].map(i=>({x:BARN.x-3.6+1.2*i,z:BARN.z+3.2-n*2}));
const bent=(n:number,name:string):Stage=>({id:'bent-'+n,say:name,parts:[{job:'lift',label:'Lift the frame',how:'hold',spots:around(n),times:1},{job:'peg',label:'Drive the pegs',how:'press',spots:[{x:BARN.x-4.6,z:BARN.z+2.6-n*2},{x:BARN.x+4.6,z:BARN.z+2.6-n*2}],times:3,while:'lift'}]});
export const MISSIONS:readonly Mission[]=[
 {id:'barn',title:'Barn raising',about:'Some lift the frame, one drives the pegs. Two can do it; up to eight have a place.',thanks:'The barn stands. It took all of you.',place:MEADOW.place,at:BARN,from:2,most:8,jobs:{lift:'Lifting',peg:'Pegging'},
  stages:[bent(0,'Raise the first frame'),bent(1,'Raise the second frame'),bent(2,'Raise the third frame'),{id:'ridge',say:'Set the ridge beam',parts:[{job:'lift',label:'Hold the ridge beam',how:'hold',spots:around(1),times:1},{job:'peg',label:'Pin the ridge beam',how:'press',spots:[{x:BARN.x-4.6,z:BARN.z},{x:BARN.x+4.6,z:BARN.z}],times:2,while:'lift'}]}]},
 {id:'keys',title:'Two keys',about:'Two locks, far apart. They only open when both are turned in the same moment.',thanks:'Both locks turned as one, and the old shutters opened.',place:MEADOW.place,at:on(0,-18),from:2,most:2,jobs:{east:'East lock',west:'West lock'},
  stages:[{id:'first',say:'Turn both locks together',parts:[{job:'east',label:'Turn the east lock',how:'both',spots:[on(16,-18)],times:1},{job:'west',label:'Turn the west lock',how:'both',spots:[on(-16,-22)],times:1}]},{id:'second',say:'Once more, to open the shutters',parts:[{job:'east',label:'Turn the east lock',how:'both',spots:[on(16,-18)],times:1},{job:'west',label:'Turn the west lock',how:'both',spots:[on(-16,-22)],times:1}]}]},
 {id:'buckets',title:'Bucket line',about:'Stand in a line from the spring to the dry bed and pass the buckets along.',thanks:'The dry bed is full again. Look, the first green.',place:MEADOW.place,at:on(6,22),from:2,most:8,jobs:{line:'In the line'},
  stages:[{id:'pass',say:'Pass six buckets along the line',parts:[{job:'line',label:'Pass the bucket',how:'pass',spots:[on(-6,24),on(14,20)],times:6}]}]},
];
export const missionOf=(id:string)=>MISSIONS.find(m=>m.id===id)??null;
export type Helper={who:string;job:string;/** Gone for a moment: the place is kept until somebody else wants it. */away:boolean;/** Since when their hands are on it, or when they pressed. */on:number};
export type Run={stage:number;/** -1: not begun. */team:Helper[];/** How often each job of this stage was done. */did:Record<string,number>;/** Which place in the line holds each bucket. */buckets:number[];helped:string[];began:number;ended:number};
export type MissionWish={do:'join';job?:string}|{do:'job';job:string}|{do:'leave'|'begin'|'press'|'release'|'again'};
export const TOGETHER=1500,STEADY=900,SPOT=2.2,REST=8000;
const fresh:Run={stage:-1,team:[],did:{},buckets:[],helped:[],began:0,ended:0};
const present=(r:Run)=>r.team.filter(h=>!h.away);
/** How many hands a frame needs: most of those who lift, so that one who is looking at the view does not hold up the rest. */
export const handsFor=(r:Run)=>Math.max(1,Math.min(4,Math.ceil(present(r).filter(h=>h.job==='lift').length*2/3)));
/** Where the people of a bucket line stand: evenly from the spring to the bed, however many they are. */
export function lineSpots(m:Mission,n:number):P[]{const[a,b]=m.stages[0].parts[0].spots;return Array.from({length:n},(_,i)=>{const k=n<2?0:i/(n-1);return{x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k}})}
export const inLine=(r:Run)=>present(r).map(h=>h.who);
/** The spot of a helper now, if their job has one of its own. */
export function spotFor(m:Mission,r:Run,who:string):P|null{
 const h=r.team.find(x=>x.who===who),part=m.stages[r.stage]?.parts.find(p=>p.job===h?.job);if(!h||!part)return null;if(part.how==='pass'){const line=inLine(r),i=line.indexOf(who);return i<0?null:lineSpots(m,line.length)[i]}
 const same=r.team.filter(x=>x.job===h.job).findIndex(x=>x.who===who);return part.spots[part.how==='press'?(r.did[h.job]??0)%part.spots.length:same%part.spots.length];
}
/** The job that is needed most: one of each first, then wherever many hands help. */
export function openJob(m:Mission,r:Run):string{const jobs=Object.keys(m.jobs),n=(j:string)=>present(r).filter(h=>h.job===j).length;return m.id==='barn'?(n('lift')===0?'lift':n('peg')===0?'peg':'lift'):jobs.reduce((a,b)=>n(b)<n(a)?b:a)}
const holding=(r:Run,job:string,t:number)=>r.team.filter(h=>h.job===job&&!h.away&&h.on>0&&t-h.on>=STEADY).length;
export const isUp=(r:Run,t:number)=>holding(r,'lift',t)>=handsFor(r);
/** One of each job stays filled: if the last one left, the fullest job gives somebody up. */
function even(m:Mission,r:Run):Run{let team=r.team;for(const j of Object.keys(m.jobs)){const here=team.filter(h=>!h.away);if(here.length<m.from||here.some(h=>h.job===j))continue;const many=Object.keys(m.jobs).map(k=>here.filter(h=>h.job===k)).sort((a,b)=>b.length-a.length)[0];if(many.length>1){const last=many[many.length-1].who;team=team.map(h=>h.who===last?{...h,job:j,on:0}:h)}}return{...r,team}}
const spread=(r:Run):Run=>{const n=inLine(r).length;return{...r,buckets:r.buckets.map(b=>Math.max(0,Math.min(n-1,b)))}};
function next(m:Mission,r:Run,t:number):Run{const done=r.stage+1>=m.stages.length;return{...r,stage:done?m.stages.length:r.stage+1,did:{},buckets:[],ended:done?t:0,team:r.team.map(h=>({...h,on:0}))}}
const isHelper=(v:unknown)=>plain(v)&&onlyKeys(v,'who,job,away,on')&&isAlias(v.who)&&typeof v.job==='string'&&v.job.length<=12&&typeof v.away==='boolean'&&count(v.on,1e14);
export const mission:Thing<Run,MissionWish>={
 kind:'mission',keep:true,start:k=>missionOf(k)?fresh:null,
 state:(v):v is Run=>plain(v)&&onlyKeys(v,'stage,team,did,buckets,helped,began,ended')&&count(v.stage,20,-1)&&Array.isArray(v.team)&&v.team.length<=8&&v.team.every(isHelper)&&new Set(v.team.map(h=>(h as Helper).who)).size===v.team.length&&plain(v.did)&&Object.entries(v.did).every(([k,n])=>k.length<=12&&count(n,99))&&Array.isArray(v.buckets)&&v.buckets.length<=8&&v.buckets.every(b=>count(b,8))&&Array.isArray(v.helped)&&v.helped.length<=32&&v.helped.every(isAlias)&&count(v.began,1e14)&&count(v.ended,1e14),
 wish:(v):v is MissionWish=>plain(v)&&((onlyKeys(v,'do')&&['join','leave','begin','press','release','again'].includes(v.do as string))||(onlyKeys(v,'do,job')&&(v.do==='join'||v.do==='job')&&typeof v.job==='string'&&v.job.length<=12)),
 rule(r,w,c):Decision<Run>{
  const m=missionOf(c.key)!,t=Math.floor(c.time),me=r.team.find(h=>h.who===c.who),here:Where=c.where,put=(h:Helper):Run=>({...r,team:r.team.map(x=>x.who===h.who?h:x)}),near=(p:P,d:number)=>here.place===m.place&&Math.hypot(here.x-p.x,here.z-p.z)<=d;
  if(w.do==='join'){
   if(me&&!me.away)return no('You are already helping.');if(!near(m.at,40))return no('Come a little closer.');if(r.stage>=m.stages.length)return no('It is finished. Look at what you made.');if(w.job!==undefined&&!(w.job in m.jobs))return no('There is no such job.');
   if(me)return yes(spread(even(m,put({...me,away:false,on:0}))));
   let team=r.team;if(team.length>=m.most){const gap=team.find(h=>h.away);if(!gap)return no('Everybody has a job already. You can cheer.');team=team.filter(h=>h!==gap)}
   const base={...r,team};return yes({...base,team:[...team,{who:c.who,job:w.job??openJob(m,base),away:false,on:0}]});
  }
  if(w.do==='again')return r.stage<m.stages.length?no('It is not finished yet.'):t-r.ended<REST?no('Enjoy it for a moment.'):yes(fresh);
  if(!me||me.away)return no('Join in first.');
  if(w.do==='leave')return yes(spread(even(m,{...r,team:r.team.filter(h=>h!==me)})));
  if(w.do==='begin')return r.stage>=0?no('It has already begun.'):present(r).length<m.from?no('You need one more person.'):yes({...even(m,r),stage:0,began:t});
  if(w.do==='job'){if(!(w.job in m.jobs))return no('There is no such job.');if(w.job===me.job)return no('That is your job already.');const last=present(r).filter(h=>h.job===me.job).length===1,swap=present(r).find(h=>h.job===w.job);
   return last&&swap?yes({...r,team:r.team.map(h=>h===me?{...h,job:w.job,on:0}:h===swap?{...h,job:me.job,on:0}:h)}):last&&r.stage>=0?no('Somebody has to do your job first.'):yes(put({...me,job:w.job,on:0}))}
  if(r.stage<0)return no('Begin first, when everybody is ready.');const stage=m.stages[r.stage],part=stage?.parts.find(p=>p.job===me.job);if(!stage||!part)return no('There is nothing to do just now.');
  if(w.do==='release')return yes(put({...me,on:0}));
  const spot=spotFor(m,r,c.who)!;if(!near(spot,part.how==='hold'?SPOT+.6:SPOT))return no('Go to your place first. It is marked for you.');
  const helped=r.helped.includes(c.who)||r.helped.length>=32?r.helped:[...r.helped,c.who];
  if(part.how==='hold')return me.on?no('You have it. Hold on!'):yes({...put({...me,on:t}),helped});
  if(part.how==='press'){if(part.while&&!isUp(r,t))return no('Wait until the frame is up.');if(t-me.on<500)return no('One strike at a time.');const n=(r.did[part.job]??0)+1,q={...put({...me,on:t}),helped,did:{...r.did,[part.job]:n}};return yes(n>=part.times?next(m,q,t):q)}
  if(part.how==='both'){const q:Run={...put({...me,on:t}),helped};return yes(stage.parts.every(p=>q.team.some(h=>h.job===p.job&&!h.away&&h.on>0&&t-h.on<=TOGETHER))?next(m,q,t):q)}
  // The line: the first one fills a bucket, the last one pours it out, and in between it goes from hand to hand.
  const line=inLine(r),i=line.indexOf(c.who),mine=r.buckets.indexOf(i),last=line.length-1;if(mine<0){if(i!==0)return no('No bucket has reached you yet.');if(r.buckets.length+(r.did.line??0)>=part.times)return no('That was the last bucket. Well done.');return yes({...r,helped,buckets:[...r.buckets,0]})}
  if(i===last){const n=(r.did.line??0)+1,q={...r,helped,buckets:r.buckets.filter((_,k)=>k!==mine),did:{...r.did,line:n}};return yes(n>=part.times?next(m,q,t):q)}
  if(r.buckets.includes(i+1))return no('Their hands are still full. A moment.');return yes({...r,helped,buckets:r.buckets.map((b,k)=>k===mine?i+1:b)});
 },
 visible:()=>true,rest:r=>({...r,team:r.team.map(h=>({...h,away:true,on:0}))}),
 watch(r,c){const m=missionOf(c.key)!,part=m.stages[r.stage]?.parts.find(p=>p.how==='hold');if(!part)return null;const off=r.team.filter(h=>h.job===part.job&&h.on>0&&!h.away).filter(h=>{const at=c.at(h.who),p=spotFor(m,r,h.who);return!at||!p||at.place!==m.place||Math.hypot(at.x-p.x,at.z-p.z)>SPOT+1.6});return off.length?yes({...r,team:r.team.map(h=>off.includes(h)?{...h,on:0}:h)}):null},
 /** Whoever dropped out for a moment and still stands at the work has their place back without asking. */
 back(r,who,c){const m=missionOf(c.key)!,me=r.team.find(h=>h.who===who);return me?.away&&r.stage>=0&&r.stage<m.stages.length&&c.where.place===m.place&&Math.hypot(c.where.x-m.at.x,c.where.z-m.at.z)<=40?yes(spread(even(m,{...r,team:r.team.map(h=>h===me?{...h,away:false,on:0}:h)}))):null},
 gone(r,who,why,c){const me=r.team.find(h=>h.who===who);return!me||why==='blocked'?null:yes(spread(even(missionOf(c.key)!,{...r,team:why==='left'&&r.stage<0?r.team.filter(h=>h!==me):r.team.map(h=>h===me?{...h,away:true,on:0}:h)})))},
};
