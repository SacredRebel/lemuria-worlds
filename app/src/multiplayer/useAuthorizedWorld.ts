// copied from playground-app@faf0b6d3be2268c139373e61f422d5b92ac0d4d3 (src/hooks/useAuthorizedWorld.ts); restored for W-01 transfer. Online beta remains opt-in and release-gated.
import {useEffect,useRef,useState} from 'react';
import {playground as backend} from '../plugs/playground-auth';
import {onlineRoomsAvailable} from './realtime';
import {nearby,parseRoomEvent,type Peer,type ChatScope} from './social-world';
import type {Position} from '../avatar-pack/higher-self';
type Line={id:string;name:string;text:string;scope:ChatScope;at:number};
type Snapshot={alias:string;position:Position;peers:Peer[];lines:Line[]};
function readSnapshot(v:unknown):Snapshot{
 if(!v||typeof v!=='object')throw Error('Invalid room response');
 const s=v as Snapshot;
 if(typeof s.alias!=='string'||s.alias.length>32||!s.position||!Number.isFinite(s.position.x)||!Number.isFinite(s.position.z)||Math.abs(s.position.x)>8||Math.abs(s.position.z)>7||!Array.isArray(s.peers)||!Array.isArray(s.lines))throw Error('Invalid room snapshot');
 return {alias:s.alias,position:s.position,peers:s.peers.slice(0,24).flatMap(p=>{const valid=parseRoomEvent({...p,kind:'position'});return valid?.kind==='position'&&Number.isFinite(p.seen)?[{id:valid.id,name:valid.name,x:valid.x,z:valid.z,seen:p.seen}]:[]}),lines:s.lines.slice(-80).flatMap(l=>{const valid=parseRoomEvent({...l,kind:'chat'});return valid?.kind==='chat'&&typeof l.name==='string'&&l.name.length<=32&&Number.isFinite(l.at)?[{id:valid.id,name:l.name,text:valid.text,scope:valid.scope??'nearby',at:l.at}]:[]})};
}
const EMPTY:Snapshot={alias:'Traveler',position:{x:0,z:0},peers:[],lines:[]};
export function useAuthorizedWorld(room:string,position:Position,enabled:boolean,uid?:string){
 const available=onlineRoomsAvailable(Boolean(uid));
 const scope=enabled&&available?room+':'+uid:'';
 const [responseScope,setResponseScope]=useState('');
 const [state,setState]=useState<Snapshot>(EMPTY),[status,setStatus]=useState('Online beta unavailable'),[connected,setConnected]=useState(false);
 const latest=useRef(position), generation=useRef(0),inFlight=useRef<Promise<boolean>|null>(null),actionWaiting=useRef(false),leaving=useRef<Promise<void>|null>(null),last=useRef(0);
 latest.current=position;
 async function request(action:string,data:Record<string,unknown>,token:number){
  if(!backend)return false;
  try{
   const response=await backend.rpc('playground_world_action',{p_room:room,p_action:action,p_data:data});
   if(token!==generation.current)return false;
   if(response.error)throw Error('Room unavailable or request denied');
   setState(readSnapshot(response.data));setResponseScope(scope);setConnected(true);setStatus('Authorized online beta · server-validated room');return true;
  }catch{if(token===generation.current&&action==='poll'){setConnected(false);setState(EMPTY);setStatus('Online room unavailable — access or network check required')}return false}
 }
 async function call(action:string,data:Record<string,unknown>){
  if(!enabled||!available||!backend||actionWaiting.current||leaving.current)return false;
  const token=generation.current;
  const isPoll=action==='poll';
  if(isPoll&&(inFlight.current||Date.now()-last.current<250))return false;
  if(!isPoll)actionWaiting.current=true;
  try{
   if(!isPoll){
    await inFlight.current;
    const delay=250-(Date.now()-last.current);
    if(delay>0)await new Promise<void>(resolve=>window.setTimeout(resolve,delay));
    if(token!==generation.current)return false;
   }
   last.current=Date.now();
   const pending=request(action,data,token);
   inFlight.current=pending;
   return await pending;
  }finally{
   if(token===generation.current){
    inFlight.current=null;
    if(!isPoll)actionWaiting.current=false;
   }
  }
 }
 const poll=useRef(()=>{});poll.current=()=>{void call('poll',{x:latest.current.x,z:latest.current.z})};
 useEffect(()=>{
  generation.current++;inFlight.current=null;actionWaiting.current=false;last.current=0;setResponseScope('');setState(EMPTY);setConnected(false);setStatus('Online beta unavailable');
  if(!enabled||!available||!backend)return;
  setStatus('Connecting to authorized room');poll.current();
  const timer=window.setInterval(()=>poll.current(),1200);
  const reconnect=()=>poll.current();window.addEventListener('online',reconnect);
  const client=backend;
  return()=>{
   generation.current++;
   window.clearInterval(timer);window.removeEventListener('online',reconnect);
   const outstanding=inFlight.current;
   const previousLeave=leaving.current;
   inFlight.current=null;
   actionWaiting.current=false;
   // Finish any prior presence write before leaving, so it cannot re-add the player.
   const leave=Promise.all([outstanding,previousLeave]).then(async()=>{
    await client.rpc('playground_world_action',{p_room:room,p_action:'leave',p_data:{}});
   }).catch(()=>{});
   leaving.current=leave;
   void leave.then(()=>{if(leaving.current===leave)leaving.current=null});
  };
 },[room,enabled,available,uid]);
 const visible=scope&&responseScope===scope&&connected?state:EMPTY;
 return {...visible,status:scope&&responseScope!==scope&&connected?'Connecting to authorized room':status,connected:!!scope&&responseScope===scope&&connected,nearby:visible.peers.filter(p=>nearby(visible.position,p)),onlineAvailable:available,
 chat:(text:string,scope:ChatScope='nearby')=>call('chat',{id:crypto.randomUUID(),text,scope}),block:(id:string)=>call('block',{target:id}),report:(id:string,reason:string)=>call('report',{target:id,reason}),
 voiceStatus:'Online voice relay not configured',invite:null as string|null,partner:null as string|null,muted:false,canConnect:false,requestVoice:(_id:string)=>{},acceptVoice:async()=>{},connectVoice:async()=>{},stopVoice:()=>{},toggleMute:()=>{},voiceAvailable:false};
}
