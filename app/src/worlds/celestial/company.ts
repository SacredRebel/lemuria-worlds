// Who else is here. The same small contract as Skysea's company: a connection only has to say where people are, what
// they are doing and which gate they are at. Two tabs of one browser use this file; nothing here reaches a network.
import {readRun} from './gates';
export const MATE_ACTS=['idle','walk','run','air','glide','fly','heart','wave'] as const;export type MateAct=typeof MATE_ACTS[number];
export type Note={/** Which instrument: 0-7 stones, 8-15 pipes, 16-17 harps, 18 the bell. */n:number;/** Counts up with every note, so none is heard twice. */k:number};
export type MatePose={x:number;y:number;z:number;yaw:number;speed:number;act:MateAct;run:string|null;note:Note|null};
export type Mate=MatePose&{id:string;name:string};
export type Company={kind:'tabs'|'live';/** Fastest the connection can follow, in metres a second. */pace:number;mates:()=>Mate[];move:(p:MatePose)=>void;gesture:(a:'heart'|'wave')=>void;/** The player was moved, not walked. */leapt:()=>void;close:()=>void};
const VERSION='lemuria.celestial.company.v1',GONE=5000,MOST=7,EVERY=80;
type Message={v:typeof VERSION;id:string;seq:number;pose:MatePose|null};
const num=(v:unknown,m:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=m,keys=(o:object,n:string)=>Object.keys(o).sort().join()===n;
const note=(v:unknown):v is Note|null=>v===null||(typeof v==='object'&&keys(v as object,'k,n')&&Number.isSafeInteger((v as Note).k)&&(v as Note).k>0&&Number.isInteger((v as Note).n)&&(v as Note).n>=0&&(v as Note).n<=18);
/** Exact, bounded messages only. Anything else is dropped, never repaired. */
export function readMessage(raw:unknown):Message|null{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||!keys(raw,'id,pose,seq,v'))return null;const m=raw as Message;
 if(m.v!==VERSION||typeof m.id!=='string'||!/^[a-z0-9-]{8,64}$/i.test(m.id)||!Number.isSafeInteger(m.seq)||m.seq<1)return null;const p=m.pose;if(p===null)return{v:VERSION,id:m.id,seq:m.seq,pose:null};
 if(typeof p!=='object'||!keys(p,'act,note,run,speed,x,y,yaw,z')||!num(p.x,700)||!num(p.z,700)||!num(p.y,500)||!num(p.yaw,1e4)||!num(p.speed,40)||p.speed<0||!MATE_ACTS.includes(p.act)||(p.run!==null&&!readRun(p.run))||!note(p.note))return null;
 return{v:VERSION,id:m.id,seq:m.seq,pose:{x:p.x,y:p.y,z:p.z,yaw:p.yaw,speed:p.speed,act:p.act,run:p.run,note:p.note&&{n:p.note.n,k:p.note.k}}};
}
export type Wire={post:(m:unknown)=>void;listen:(f:(raw:unknown)=>void)=>()=>void;close:()=>void};
export const browserWire=():Wire=>{const c=new BroadcastChannel('lemuria-celestial');return{post:m=>c.postMessage(m),listen:f=>{const on=(e:MessageEvent)=>f(e.data);c.addEventListener('message',on);return()=>c.removeEventListener('message',on)},close:()=>c.close()}};
export function tabsCompany(id:string=crypto.randomUUID(),wire:Wire=browserWire(),clock:()=>number=Date.now):Company{
 const here=new Map<string,Mate&{seen:number;seq:number}>(),left=new Map<string,number>();let seq=0,sent=-1e9,act:{act:'heart'|'wave';until:number}|null=null,shut=false;
 const off=wire.listen(raw=>{const m=readMessage(raw);if(!m||m.id===id||shut||m.seq<=(here.get(m.id)?.seq??left.get(m.id)??0))return;
  if(!m.pose){here.delete(m.id);left.set(m.id,m.seq);if(left.size>64)left.delete(left.keys().next().value!);return}
  if(!here.has(m.id)&&here.size>=MOST)return;here.set(m.id,{...m.pose,id:m.id,name:'Traveller '+m.id.slice(0,4).toUpperCase(),seen:clock(),seq:m.seq})});
 return{kind:'tabs',pace:40,
  mates(){const now=clock();for(const[k,q]of here)if(now-q.seen>GONE)here.delete(k);return[...here.values()].map(({seen:_s,seq:_q,...q})=>q)},
  move(p){const now=clock();if(shut||now-sent<EVERY)return;sent=now;if(act&&(act.until<now||p.speed>.6))act=null;wire.post({v:VERSION,id,seq:++seq,pose:{...p,act:act?act.act:p.act}})},
  gesture(a){act={act:a,until:clock()+2500};sent=-1e9},leapt(){},
  close(){if(shut)return;shut=true;if(seq)wire.post({v:VERSION,id,seq:++seq,pose:null});off();wire.close();here.clear()}};
}
