// The Infinite Dream inside a shared world. The dream already keeps company with other tabs of one browser through a small wire
// (worlds/infinite-dream/coop.ts); here the same wire runs to the shared world instead. What the dream shows stays as it is.
import {useEffect,useRef,type MutableRefObject} from 'react';
import {useLive,useLiveState} from './LiveProvider';
import {DREAM} from './places';
import type {Live} from './live';
import type {Pose} from './protocol';
import {Company,tabsWire,type Msg,type Wire} from '../../worlds/infinite-dream/coop';
import type {Dream} from '../../worlds/infinite-dream/dream';
import type {RealmId} from '../../worlds/infinite-dream/realms/types';
type Pos=Extract<Msg,{t:'pose'}>;
const DONE=99;
/** 'mushroom:m4:3:1' is the third note of mission M4, sent for the second time. */
export function readDeed(run:string|undefined):{realm:string;mission?:string;n?:number;k?:string}{const[realm='hub',mission,n,k]=(run||'hub').split(':');return mission&&/^[a-z]\d{1,2}$/.test(mission)&&/^\d{1,2}$/.test(n??'')?{realm,mission:mission.toUpperCase(),n:Number(n),k}:{realm}}
export function dreamWire(live:Live,every=50):Wire&{pose:()=>Omit<Pose,'place'>|null}{
 let mine:Pos|null=null,deed='',k=0,until=0;const hear=new Set<(m:Msg)=>void>(),here=new Set<string>(),seen=new Map<string,string>(),tell=(m:Msg)=>{for(const f of hear)f(m)};
 const t=setInterval(()=>{const now=Date.now(),at=live.inside?live.snap.peers.filter(p=>p.place===DREAM):[];if(deed&&now>until)deed='';
  for(const p of at){const d=live.client.tracks.get(p.id)?.at(now)??p,q=readDeed(p.run),mv=live.client.moving.get(p.id);here.add(p.id);tell({t:'pose',id:p.id,realm:q.realm as RealmId,x:d.x,y:d.y,z:d.z,ry:d.yaw,v:d.speed,ride:mv?.ride==='horse'||p.act==='sit'});
   if(q.mission&&seen.get(p.id)!==p.run){seen.set(p.id,p.run!);tell(q.n===DONE?{t:'done',id:p.id,mission:q.mission}:{t:'act',id:p.id,realm:q.realm as RealmId,mission:q.mission,n:q.n!})}else if(!q.mission)seen.delete(p.id)}
  for(const id of here)if(!at.some(p=>p.id===id)){here.delete(id);seen.delete(id);tell({t:'bye',id})}},every);
 const say=(mission:string,n:number)=>{k=(k+1)%10;deed=':'+mission.toLowerCase()+':'+n+':'+k;until=Date.now()+2500;live.client.nudge()};
 return{send:m=>{if(m.t==='pose')mine=m;else if(m.t==='act')say(m.mission,m.n);else if(m.t==='done')say(m.mission,DONE)},on:f=>{hear.add(f)},close:()=>{clearInterval(t);hear.clear()},
  pose:()=>mine&&{run:mine.realm+deed,x:mine.x,y:mine.y,z:mine.z,yaw:mine.ry,speed:Math.min(20,mine.v),act:mine.ride?'sit':mine.v>4?'run':mine.v>.2?'walk':'idle',...(mine.ride?{ride:'horse' as const}:{})}};
}
export function useDreamCompany(dream:MutableRefObject<Dream|null>,on:boolean){
 const{live}=useLive();useLiveState(live);const inside=Boolean(live?.inside),arrival=live?.arrival?.place===DREAM?live.arrival:null,going=useRef(false);
 useEffect(()=>{const d=dream.current;if(!d||!on||!live||!inside)return;const was=d.company,wire=dreamWire(live),c=new Company(wire);c.onAct=was.onAct;c.onDone=was.onDone;was.dispose();d.company=c;
  const leave=live.enterScene({yaw:()=>d.yaw,pull:at=>{if(!d.busy)d.pos.set(at.x,d.place.height(at.x,at.z,99),at.z)},pose:()=>({place:DREAM,...(wire.pose()??{run:d.realm,x:d.pos.x,y:d.pos.y,z:d.pos.z,yaw:d.ry,speed:0,act:'idle' as const})})});
  return()=>{leave();if(dream.current===d){const back=new Company(tabsWire());back.onAct=c.onAct;back.onDone=c.onDone;d.company=back}c.dispose()}},[dream,on,live,inside]);
 useEffect(()=>{const d=dream.current;if(!d||!on||!live||!arrival||going.current)return;const a=live.takeArrival(DREAM);if(!a)return;const realm=readDeed(a.run).realm as RealmId;going.current=true;
  void(async()=>{try{if(!d.started)d.ui.start();if(realm!==d.realm){if(!d.canGo(realm)){live.say(a.label+' is in a dream that is still closed to you. Its keys open it.');return}await d.go(realm)}if(dream.current!==d)return;const w=Math.random()*Math.PI*2,x=a.x+Math.sin(w)*1.8,z=a.z+Math.cos(w)*1.8;d.pos.set(x,d.place.height(x,z,(a.y??90)+1),z);live.leapt()}finally{going.current=false}})()},[dream,on,live,arrival]);
}
