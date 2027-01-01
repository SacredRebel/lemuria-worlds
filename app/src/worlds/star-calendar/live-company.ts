// The Lost Star Calendar inside a shared world. Two tabs tell each other the whole story as a message; a shared world of
// Lemuria Live has only the tail of a place name for it, at most 50 small letters. So the tail says how many steps are done,
// what is touched and turned in the open one, which notes are found, and the last place pressed for a mechanism for two.
import type {Live} from '../../multiplayer/live/live';
import type {Act as LiveAct,Pose as LivePose} from '../../multiplayer/live/protocol';
import type {Act,Company,Pose,Press} from './company';
import {MISSIONS,dial,fresh,stepKey,type Mission,type Shared,type Step} from './missions';
import {NOTE_IDS} from './records';
export const PLACE='star-calendar';
const STEPS:readonly {m:Mission;s:Step}[]=MISSIONS.flatMap(m=>m.steps.map(s=>({m,s})));
/** Every place that is one half of a mechanism for two. */
const PAIRS=STEPS.flatMap(({s})=>s.kind==='pair'?s.at:[]);
const b36=(n:number,w:number)=>Math.max(0,Math.min(36**w-1,Math.round(n))).toString(36).padStart(w,'0');
/** What has a position in a step: its dials, the wheel of days, or how far along an order is. */
const dialsOf=({m,s}:{m:Mission;s:Step})=>s.kind==='dial'?s.at:s.kind==='days'?['days']:s.kind==='order'?[stepKey(m,s)]:[];
const goalOf=({s}:{s:Step},i:number)=>s.kind==='dial'?s.goal[i]:s.kind==='days'?s.goal:s.kind==='order'?s.goal.length:0;
const openStep=(q:Shared)=>{const n=STEPS.findIndex(({m,s})=>!q.facts.includes(stepKey(m,s)));return n<0?STEPS.length:n};
export function writeTail(q:Shared,press:{at:string;n:number}|null):string{
 const n=openStep(q),o=STEPS[n],touched=o?.s.kind==='touch'?o.s.at.reduce((a,x,i)=>a|(q.facts.includes(stepKey(o.m,o.s)+':'+x)?1<<i:0),0):0,turns=o?dialsOf(o).map(d=>b36(dial(q,d),2)+b36(q.dials[d]?.[1]??0,2)).join(''):'';
 return[b36(n,1),b36(touched,1),turns||'0',b36(NOTE_IDS.reduce((a,id,i)=>q.finds[id]!==undefined?a+2**i:a,0),4),press?b36(PAIRS.indexOf(press.at),1)+b36(press.n%36,1):'0'].join(':');
}
/** The story of somebody else, as far as this player's own needs it. A tail that does not fit is no news at all. */
export function readTail(raw:unknown,name:string,mine:Shared):{shared:Shared;press:{at:string;n:number}|null}|null{
 const m=typeof raw==='string'?/^([0-9a-z]):([0-7]):(0|(?:[0-9a-z]{4}){1,6}):([0-9a-z]{4}):(0|[0-9a-z]{2})$/.exec(raw):null;if(!m)return null;
 const n=parseInt(m[1],36),o=STEPS[n];if(n>STEPS.length)return null;const shared=fresh(),turns=m[3].match(/.{4}/g)??[];if(turns.length!==(o?dialsOf(o).length:0))return null;
 // What is done stands as it was left: later than any turn of this player's own.
 STEPS.slice(0,n).forEach(k=>{const key=stepKey(k.m,k.s);shared.facts.push(key);if(k.s.kind==='touch')for(const a of k.s.at)shared.facts.push(key+':'+a);if(!mine.facts.includes(key))dialsOf(k).forEach((d,i)=>{shared.dials[d]=[goalOf(k,i),(mine.dials[d]?.[1]??0)+1]})});
 if(o){const key=stepKey(o.m,o.s),seen=parseInt(m[2],36);if(o.s.kind==='touch'){const has=(x:string)=>mine.facts.includes(key+':'+x);let all=true;o.s.at.forEach((x,i)=>{if(seen&1<<i)shared.facts.push(key+':'+x);else if(!has(x))all=false});/* one of us read the first stone, the other the second: both are read */if(all)shared.facts.push(key,...o.s.at.filter(x=>!shared.facts.includes(key+':'+x)).map(x=>key+':'+x))}dialsOf(o).forEach((d,i)=>{const t=parseInt(turns[i].slice(2),36);if(t)shared.dials[d]=[parseInt(turns[i].slice(0,2),36),t]})}
 const found=parseInt(m[4],36);NOTE_IDS.forEach((id,i)=>{if(Math.floor(found/2**i)%2)shared.finds[id]=name});
 const at=m[5]==='0'?undefined:PAIRS[parseInt(m[5][0],36)];return{shared,press:at?{at,n:parseInt(m[5][1],36)}:null};
}
const ACT:Record<LiveAct,Act>={idle:'idle',walk:'walk',run:'run',air:'air',crouch:'idle',sit:'idle',wave:'wave',heart:'wave',dance:'wave'},JUMPED=9;
export type Told={press:(p:Press)=>void;shared:(q:Shared,from:string)=>void;mine:()=>Shared};
export function starCompany(live:Live,on:Told,view:{set:(p:Omit<LivePose,'place'>)=>void}):Company{
 let was:Omit<LivePose,'place'>|null=null,press:{at:string;n:number}|null=null,told:Shared|null=null,tail='',waved=false;const heard=new Map<string,{tail:string;press:string}>();
 const say=()=>{const q=on.mine();if(q!==told||!tail){told=q;tail=writeTail(q,press)}return tail};
 return{id:'live',
  mates(){const now=Date.now(),here=live.snap.peers.filter(p=>p.place===PLACE);for(const id of heard.keys())if(!here.some(p=>p.id===id))heard.delete(id);
   for(const p of here){const h=heard.get(p.id);if(!p.run||h?.tail===p.run)continue;const r=readTail(p.run,p.name,on.mine()),key=r?.press?r.press.at+r.press.n:'';heard.set(p.id,{tail:p.run,press:key});if(!r)continue;
    // First the hand on the lever, then the story: a mechanism for two counts for both who worked it.
    if(h&&key&&key!==h.press)on.press({at:r.press!.at,by:p.name});on.shared(r.shared,p.name)}
   return here.map(p=>{const t=live.client.tracks.get(p.id)?.at(now);return{id:p.id,name:p.name,x:t?.x??p.x,y:t?.y??p.y,z:t?.z??p.z,yaw:t?.yaw??p.yaw,speed:t?.speed??p.speed,act:ACT[p.act]}})},
  move(p:Pose){const run=say(),next={x:p.x,y:p.y,z:p.z,yaw:p.yaw,speed:p.speed,act:(p.act==='wave'?'idle':p.act) as LiveAct,run};if((p.act==='wave')!==waved){waved=!waved;if(waved)live.gesture('wave')}
   if(was&&Math.hypot(p.x-was.x,p.z-was.z)>JUMPED)live.leapt();if(was&&was.run!==run)live.client.nudge();was=next;view.set(next)},
  press(at){press={at,n:(press?.n??0)+1};tail=''},share(){tail=''},close(){}};
}
