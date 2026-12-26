// Who else is here. Tabs of one browser talk through BroadcastChannel and reach no network. `?relay=` names a small
// WebSocket relay you run yourself (scripts/star-calendar-relay.mjs); it passes the same messages between computers.
import {NOTE_IDS} from './records';
import {readShared,type Shared} from './missions';
export type Act='idle'|'walk'|'run'|'air'|'wave';
export type Pose={x:number;y:number;z:number;yaw:number;speed:number;act:Act};
export type Mate=Pose&{id:string;name:string};
export type Press={at:string;by:string};
const VERSION='lemuria.star-calendar.v1',GONE=6000,EVERY=90,ACTS:readonly Act[]=['idle','walk','run','air','wave'];
export type Message={v:typeof VERSION;id:string;seq:number;name:string;pose?:Pose;press?:string;shared?:Shared;bye?:true;/** asks everyone for what they know */hello?:true};
const num=(v:unknown,m:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=m;
/** Bounded messages only. A part that does not fit is dropped with its message. */
export function readMessage(raw:unknown):Message|null{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;const m=raw as Message;
 if(m.v!==VERSION||typeof m.id!=='string'||!/^[a-z0-9-]{8,64}$/i.test(m.id)||!Number.isSafeInteger(m.seq)||m.seq<1||typeof m.name!=='string')return null;
 const out:Message={v:VERSION,id:m.id,seq:m.seq,name:m.name.replace(/[^\p{L}\p{N} .'-]/gu,'').slice(0,24)||'Traveller'};
 if(m.pose!==undefined){const p=m.pose;if(!p||typeof p!=='object'||!num(p.x,400)||!num(p.y,200)||!num(p.z,400)||!num(p.yaw,1e4)||!num(p.speed,20)||p.speed<0||!ACTS.includes(p.act))return null;out.pose={x:p.x,y:p.y,z:p.z,yaw:p.yaw,speed:p.speed,act:p.act}}
 if(m.press!==undefined){if(typeof m.press!=='string'||!/^[a-z]+\.[A-Za-z]+\d?$/.test(m.press))return null;out.press=m.press}
 if(m.shared!==undefined)out.shared=readShared(m.shared,NOTE_IDS);
 if(m.bye===true)out.bye=true;if(m.hello===true)out.hello=true;return out;
}
export type Wire={post:(m:unknown)=>void;listen:(f:(raw:unknown)=>void)=>()=>void;close:()=>void};
export const browserWire=(room='open'):Wire=>{const c=new BroadcastChannel('lemuria-star-calendar-'+room);return{post:m=>c.postMessage(m),listen:f=>{const on=(e:MessageEvent)=>f(e.data);c.addEventListener('message',on);return()=>c.removeEventListener('message',on)},close:()=>c.close()}};
export function relayWire(url:string):Wire{
 const s=new WebSocket(url),wait:string[]=[];s.addEventListener('open',()=>{for(const m of wait.splice(0))s.send(m)});
 return{post:m=>{const t=JSON.stringify(m);if(s.readyState===1)s.send(t);else if(s.readyState===0&&wait.length<20)wait.push(t)},listen:f=>{const on=(e:MessageEvent)=>{try{f(JSON.parse(String(e.data)))}catch{/* not ours */}};s.addEventListener('message',on);return()=>s.removeEventListener('message',on)},close:()=>s.close()};
}
export type Company={id:string;mates:()=>Mate[];move:(p:Pose)=>void;press:(at:string)=>void;share:(q:Shared)=>void;close:()=>void};
export function joinCompany(on:{name:string;press:(p:Press)=>void;shared:(q:Shared,from:string)=>void;mine:()=>Shared},wire:Wire=browserWire(),id:string=crypto.randomUUID(),clock:()=>number=Date.now):Company{
 const here=new Map<string,Mate&{seen:number;seq:number}>(),gone=new Map<string,number>();let seq=0,sent=-1e9,shut=false;
 const post=(p:Partial<Message>)=>{if(!shut)wire.post({v:VERSION,id,seq:++seq,name:on.name,...p})};
 const off=wire.listen(raw=>{const m=readMessage(raw);if(!m||m.id===id||shut)return;const was=here.get(m.id);if(m.seq<=(was?.seq??gone.get(m.id)??0))return;
  if(m.bye){here.delete(m.id);gone.set(m.id,m.seq);if(gone.size>32)gone.delete(gone.keys().next().value!);return}
  if(!was&&here.size>=7)return;
  const p=m.pose??was??{x:0,y:-500,z:0,yaw:0,speed:0,act:'idle' as Act};here.set(m.id,{x:p.x,y:p.y,z:p.z,yaw:p.yaw,speed:p.speed,act:p.act,id:m.id,name:m.name,seen:clock(),seq:m.seq});
  if(m.shared)on.shared(m.shared,m.name);if(m.press)on.press({at:m.press,by:m.name});if(m.hello)post({shared:on.mine()})});
 post({hello:true,shared:on.mine()});
 return{id,mates(){const now=clock();for(const[k,q]of here)if(now-q.seen>GONE)here.delete(k);return[...here.values()].filter(q=>q.y>-400)},
  move(p){const now=clock();if(now-sent<EVERY)return;sent=now;post({pose:p})},press:at=>post({press:at}),share:q=>post({shared:q}),
  close(){if(shut)return;post({bye:true});shut=true;off();wire.close();here.clear()}};
}
