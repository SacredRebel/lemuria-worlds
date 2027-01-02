// Who else is in the Lyran worlds. As in Skysea, the game asks only this much of any connection: two tabs of one browser and
// a shared world of Lemuria Live look the same to it. On the server the place name says only which world ('lyra:aurelia'), because
// people hear each other nearby only where that name is the same; form, dye and the chamber somebody is waking in the great
// pyramid travel as whole turns of the heading. The server needs no change for either.
import type {Live} from '../../multiplayer/live/live';
import {turnsOf,type Act,type Pose} from '../../multiplayer/live/protocol';
import {LYRA} from '../../multiplayer/live/places';
import {isRealm,type RealmId} from './plan';
import {DYES,isPeople,PEOPLE,type PeopleId} from './story';
export type Chamber='sun'|'moon';export type Tag={realm:RealmId;form:PeopleId;dye:number;chamber:Chamber|null};
export const writeTag=(t:Tag)=>[t.realm,t.form,t.dye,...(t.chamber?[t.chamber]:[])].join(':');
export function readTag(raw:unknown):Tag|null{if(typeof raw!=='string'||raw.length>48)return null;const p=raw.split(':');if(p.length<3||p.length>4)return null;const[r,f,d,c]=p,n=Number(d);return isRealm(r)&&isPeople(f)&&/^\d$/.test(d)&&n<DYES.length&&(c===undefined||c==='sun'||c==='moon')?{realm:r,form:f,dye:n,chamber:(c??null) as Chamber|null}:null}
const ROOMS=[null,'sun','moon'] as const;
export const tagTurns=(t:Tag)=>PEOPLE.indexOf(t.form)*DYES.length*3+t.dye*3+ROOMS.indexOf(t.chamber);
export function tagFrom(run:unknown,turns:number):Tag|null{const form=PEOPLE[Math.floor(turns/DYES.length/3)];return isRealm(run)&&Number.isInteger(turns)&&turns>=0&&form?{realm:run,form,dye:Math.floor(turns/3)%DYES.length,chamber:ROOMS[turns%3]}:null}
export const MATE_ACTS=['idle','walk','run','air','sit','heart','wave','dance'] as const;export type MateAct=typeof MATE_ACTS[number];
export type MatePose={x:number;y:number;z:number;yaw:number;speed:number;act:MateAct;tag:Tag};export type Mate=MatePose&{id:string;name:string};
export type Company={kind:'tabs'|'live';/** Fastest the connection can follow, in metres a second. */pace:number;mates:()=>Mate[];move:(p:MatePose)=>void;gesture:(a:'heart'|'wave'|'dance')=>void;/** The player was moved, not walked. */leapt:()=>void;close:()=>void};
/** The two chambers answer only to two people: somebody else in the one, you in the other, now. */
export const pairWakes=(mine:Tag,mates:readonly Mate[])=>mine.realm==='aurelia'&&mine.chamber!==null&&mates.some(m=>m.tag.realm==='aurelia'&&m.tag.chamber!==null&&m.tag.chamber!==mine.chamber);
/** A woken stone: how long it glows, and how long after that news of the other stone still counts, for it may have been on its way. */
export type Stone={chamber:Chamber;until:number};const GLOW=7,LATE=8;
export const wakeStone=(chamber:Chamber,t:number):Stone=>({chamber,until:t+GLOW}),glows=(s:Stone|null,t:number)=>!!s&&s.until>=t,spent=(s:Stone|null,t:number)=>!!s&&s.until+LATE<t;
/** The two wake together: my stone, lit again, so that the other side sees both as well. Each side finds out by itself and at its own time. */
export const pairStone=(mine:Stone|null,t:number,tag:Tag,mates:readonly Mate[])=>mine&&!spent(mine,t)&&pairWakes({...tag,chamber:mine.chamber},mates)?wakeStone(mine.chamber,t):null;

const VERSION='lemuria.lyra.company.v1',GONE=5000,MOST=7,EVERY=100;
const num=(v:unknown,m:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=m,keys=(o:object,n:string)=>Object.keys(o).sort().join()===n;
type Message={v:typeof VERSION;id:string;seq:number;pose:MatePose|null};
/** Exact, bounded messages only. Anything else is dropped, never repaired. */
export function readMessage(raw:unknown):Message|null{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||!keys(raw,'id,pose,seq,v'))return null;const m=raw as {v:unknown;id:unknown;seq:unknown;pose:Record<string,unknown>|null};
 if(m.v!==VERSION||typeof m.id!=='string'||!/^[a-z0-9-]{8,64}$/i.test(m.id)||!Number.isSafeInteger(m.seq)||(m.seq as number)<1)return null;const head={v:VERSION as typeof VERSION,id:m.id,seq:m.seq as number},p=m.pose;if(p===null)return{...head,pose:null};
 if(typeof p!=='object'||!keys(p,'act,speed,tag,x,y,yaw,z')||!num(p.x,900)||!num(p.z,900)||!num(p.y,300)||!num(p.yaw,1e4)||!num(p.speed,20)||p.speed<0||!MATE_ACTS.includes(p.act as MateAct))return null;const tag=readTag(p.tag);
 return tag?{...head,pose:{x:p.x,y:p.y,z:p.z,yaw:p.yaw,speed:p.speed,act:p.act as MateAct,tag}}:null;
}
export type Wire={post:(m:unknown)=>void;listen:(f:(raw:unknown)=>void)=>()=>void;close:()=>void};
const browserWire=():Wire=>{const c=new BroadcastChannel('lemuria-lyra-v1');return{post:m=>c.postMessage(m),listen:f=>{const on=(e:MessageEvent)=>f(e.data);c.addEventListener('message',on);return()=>c.removeEventListener('message',on)},close:()=>c.close()}};
/** Two or more tabs of the same browser. Nothing here reaches a network. */
export function tabsCompany(id:string=crypto.randomUUID(),wire:Wire=browserWire(),clock:()=>number=Date.now):Company{
 const here=new Map<string,Mate&{seen:number;seq:number}>(),left=new Map<string,number>();let seq=0,sent=-1e9,act:{act:MateAct;until:number}|null=null,shut=false;
 const off=wire.listen(raw=>{const m=readMessage(raw);if(!m||m.id===id||shut||m.seq<=(here.get(m.id)?.seq??left.get(m.id)??0))return;if(!m.pose){here.delete(m.id);left.set(m.id,m.seq);if(left.size>64)left.delete(left.keys().next().value!);return}
  if(!here.has(m.id)&&here.size>=MOST)return;here.set(m.id,{...m.pose,id:m.id,name:'Traveller '+m.id.slice(0,4).toUpperCase(),seen:clock(),seq:m.seq})});
 return{kind:'tabs',pace:20,mates(){const now=clock();for(const[k,q]of here)if(now-q.seen>GONE)here.delete(k);return[...here.values()].map(({seen:_s,seq:_q,...q})=>q)},
  move(p){const now=clock();if(shut||now-sent<EVERY)return;sent=now;if(act&&(act.until<now||p.speed>.6))act=null;wire.post({v:VERSION,id,seq:++seq,pose:{x:p.x,y:p.y,z:p.z,yaw:p.yaw,speed:Math.min(20,p.speed),act:act?act.act:p.act,tag:writeTag(p.tag)}})},
  gesture(a){act={act:a,until:clock()+2600};sent=-1e9},leapt(){},close(){if(shut)return;shut=true;if(seq)wire.post({v:VERSION,id,seq:++seq,pose:null});off();wire.close();here.clear()}};
}
/** The server follows ten metres a second and pulls back anyone faster. */
export const LIVE_PACE=9.5;
const ACT:Partial<Record<Act,MateAct>>={crouch:'idle'};
/** Inside a shared world of Lemuria Live: the same people, chat, voice and calls, only somewhere else. */
export function liveCompany(live:Live,view:{yaw:()=>number;pull:(at:{x:number;z:number})=>void}):Company{
 let pose:Pose|null=null;const leave=live.enterScene({pose:()=>pose??{place:LYRA,x:0,y:0,z:226,yaw:0,speed:0,act:'idle'},yaw:()=>view.yaw()+Math.PI,pull:view.pull});
 return{kind:'live',pace:LIVE_PACE,
  mates(){const now=Date.now();return live.snap.peers.filter(p=>p.place===LYRA).flatMap(p=>{const tag=tagFrom(p.run,turnsOf(p.yaw));if(!tag)return[];const t=live.client.tracks.get(p.id)?.at(now);return[{id:p.id,name:p.name,x:t?.x??p.x,y:t?.y??p.y,z:t?.z??p.z,yaw:t?.yaw??p.yaw,speed:t?.speed??p.speed,act:ACT[p.act]??p.act as MateAct,tag}]})},
  move(p){const run=p.tag.realm,turns=tagTurns(p.tag),same=pose?.run===run&&pose.turns===turns;pose={place:LYRA,x:p.x,y:p.y,z:p.z,yaw:p.yaw,speed:p.speed,act:p.act,run,turns};if(!same)live.client.nudge()},gesture:a=>live.gesture(a),leapt:()=>live.leapt(),close:leave};
}
