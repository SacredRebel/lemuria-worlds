// copied from playground-app@faf0b6d3be2268c139373e61f422d5b92ac0d4d3 (src/hooks/useAuthorizedWorld.ts); restored for W-01 transfer. Online beta remains opt-in and release-gated.
import {useEffect,useRef,useState} from 'react';
import {playground as backend} from '../plugs/playground-auth';
import {onlineRoomsAvailable} from './realtime';
import {nearby,parseRoomEvent,validId,type Peer,type ChatScope,type GestureName} from './social-world';
import {createChatOutbox,mayLeaveAs,reconnectDelay} from './netcode';
import type {Position} from '../avatar-pack/higher-self';
type Line={id:string;name:string;text:string;scope:ChatScope;at:number};
type Snapshot={alias:string;position:Position;peers:Peer[];lines:Line[]};
function readSnapshot(v:unknown):Snapshot{
 if(!v||typeof v!=='object')throw Error('Invalid room response');
 const s=v as Snapshot;
 if(typeof s.alias!=='string'||s.alias.length>32||!s.position||!Number.isFinite(s.position.x)||!Number.isFinite(s.position.z)||Math.abs(s.position.x)>8||Math.abs(s.position.z)>7||!Array.isArray(s.peers)||!Array.isArray(s.lines))throw Error('Invalid room snapshot');
 return {alias:s.alias,position:s.position,peers:s.peers.slice(0,24).flatMap(p=>{const valid=parseRoomEvent({...p,kind:'position'});return valid?.kind==='position'&&Number.isFinite(p.seen)?[{id:valid.id,name:valid.name,x:valid.x,z:valid.z,seen:p.seen}]:[]}),lines:s.lines.slice(-80).flatMap(l=>{return l&&validId(l.id)&&typeof l.name==='string'&&l.name.trim().length>0&&l.name.length<=32&&typeof l.text==='string'&&l.text.trim().length>0&&l.text.length<=280&&(l.scope==='nearby'||l.scope==='room')&&Number.isFinite(l.at)?[{id:l.id,name:l.name,text:l.text.trim(),scope:l.scope,at:l.at}]:[]})};
}
const EMPTY:Snapshot={alias:'Traveler',position:{x:0,z:0},peers:[],lines:[]};
export function useAuthorizedWorld(room:string,position:Position,enabled:boolean,uid?:string){
 const available=onlineRoomsAvailable(Boolean(uid));
 const scope=enabled&&available?room+':'+uid:'';
 const [responseScope,setResponseScope]=useState('');
 const [state,setState]=useState<Snapshot>(EMPTY),[status,setStatus]=useState('Online beta unavailable'),[connected,setConnected]=useState(false);
 const outbox=useRef(createChatOutbox(()=>crypto.randomUUID())),failures=useRef(0),nextPoll=useRef(0);
 const latest=useRef(position), generation=useRef(0),inFlight=useRef<Promise<boolean>|null>(null),actionWaiting=useRef(false),leaving=useRef<Promise<void>|null>(null),last=useRef(0);
 latest.current=position;
 async function request(action:string,data:Record<string,unknown>,token:number){
  if(!backend)return false;
  try{
   const response=await backend.rpc('playground_world_action',{p_room:room,p_action:action,p_data:data});
   if(token!==generation.current)return false;
   if(response.error)throw Error('Room unavailable or request denied');
   setState(readSnapshot(response.data));setResponseScope(scope);setConnected(true);failures.current=0;nextPoll.current=0;setStatus('Authorized online beta · server-validated room');return true;
  }catch{if(token===generation.current&&action==='poll'){failures.current++;nextPoll.current=Date.now()+reconnectDelay(failures.current-1,Math.random());setConnected(false);setState(EMPTY);setStatus('Online room unavailable — access, session or network check required. Retrying.')}return false}
 }
 async function call(action:string,data:Record<string,unknown>){
  if(!enabled||!available||!backend||actionWaiting.current||leaving.current)return false;
  const token=generation.current;
  const isPoll=action==='poll';
  if(isPoll&&(inFlight.current||Date.now()-last.current<250||Date.now()<nextPoll.current))return false;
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
  generation.current++;inFlight.current=null;actionWaiting.current=false;last.current=0;outbox.current.reset();failures.current=0;nextPoll.current=0;setResponseScope('');setState(EMPTY);setConnected(false);setStatus('Online beta unavailable');
  if(!enabled||!available||!backend)return;
  setStatus('Connecting to authorized room');poll.current();
  const timer=window.setInterval(()=>poll.current(),1200);
  const reconnect=()=>{nextPoll.current=0;poll.current()};window.addEventListener('online',reconnect);
  const client=backend;
  return()=>{
   generation.current++;
   window.clearInterval(timer);window.removeEventListener('online',reconnect);
   const outstanding=inFlight.current;
   const previousLeave=leaving.current;
   inFlight.current=null;
   actionWaiting.current=false;
   // Finish any prior presence write before leaving, so it cannot re-add the player.
   // The leave runs only if the same account is still signed in. After sign-out or an account switch the
   // server expires the old presence (15 s); the next account must never send the previous one's leave.
   const joinedAs=uid;
   const leave=Promise.all([outstanding,previousLeave]).then(async()=>{
    const {data}=await client.auth.getSession();
    if(!mayLeaveAs(joinedAs,data.session?.user.id))return;
    await client.rpc('playground_world_action',{p_room:room,p_action:'leave',p_data:{}});
   }).catch(()=>{});
   leaving.current=leave;
   void leave.then(()=>{if(leaving.current===leave)leaving.current=null});
  };
 },[room,enabled,available,uid]);
 const visible=scope&&responseScope===scope&&connected?state:EMPTY;
 return {...visible,status:scope&&responseScope!==scope&&connected?'Connecting to authorized room':status,connected:!!scope&&responseScope===scope&&connected,nearby:visible.peers.filter(p=>nearby(visible.position,p)),onlineAvailable:available,
 chat:async(text:string,scope:ChatScope='nearby')=>{const id=outbox.current.idFor(text,scope);const ok=await call('chat',{id,text:text.trim(),scope});outbox.current.settle(id,ok);return ok},block:(id:string)=>call('block',{target:id}),report:(id:string,reason:string)=>call('report',{target:id,reason}),
 gesture:(_g:GestureName)=>false,gesturesAvailable:false,myGesture:null as {name:GestureName;at:number}|null,reportsAvailable:true,mutedPeers:[] as string[],mutePeer:(_id:string)=>{},
 voiceStatus:'Online voice is not available: Playground has no approved voice signaling contract',invite:null as string|null,partner:null as string|null,muted:false,canConnect:false,requestVoice:(_id:string)=>{},acceptVoice:async()=>{},connectVoice:async()=>{},stopVoice:()=>{},toggleMute:()=>{},voiceAvailable:false};
}
