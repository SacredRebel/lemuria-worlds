// Matches Playground C-03 world-input.v1. Control only, never authentication.
import {useLayoutEffect,useRef,useSyncExternalStore} from 'react';
import {flushSync} from 'react-dom';
export const WORLD_INPUT_PROTOCOL='playground.world-input.v1';
export type WorldInputRequest={protocol:typeof WORLD_INPUT_PROTOCOL;kind:'set';session:string;seq:number;paused:boolean};
export function parseWorldInput(data:unknown):WorldInputRequest|null{
 if(!data||typeof data!=='object'||Array.isArray(data))return null;
 const m=data as Record<string,unknown>;
 if(Object.keys(m).length!==5||m.protocol!==WORLD_INPUT_PROTOCOL||m.kind!=='set'||typeof m.session!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(m.session)||typeof m.seq!=='number'||!Number.isSafeInteger(m.seq)||m.seq<1||typeof m.paused!=='boolean')return null;
 return {protocol:WORLD_INPUT_PROTOCOL,kind:'set',session:m.session,seq:m.seq,paused:m.paused};
}
export function acceptWorldInput(event:Pick<MessageEvent,'origin'|'source'|'data'>,origin:string|null,parent:Window|null){
 return origin&&parent&&event.origin===origin&&event.source===parent?parseWorldInput(event.data):null;
}
export function inputSequence(){
 let last:WorldInputRequest|null=null;const retired=new Set<string>();
 return (next:WorldInputRequest)=>{
  if(last&&next.session===last.session){
   if(next.seq<last.seq||next.seq===last.seq&&next.paused!==last.paused)return false;
  }else if(last){
   if(next.seq!==1||retired.has(next.session)||retired.size>=32)return false;
   retired.add(last.session);
  }
  last=next;return true;
 };
}
// paused = the parent's request (remote) or an in-game panel's (local); either one stops walking.
let remote=false,paused=false,revision=0;
const local=new Set<string>();
const listeners=new Set<()=>void>();
const controllers=new Set<{clear:()=>void;canAck:()=>boolean}>();
export const isWorldInputPaused=()=>paused;
export const worldInputRevision=()=>revision;
const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}};
function apply(){
 const next=remote||local.size>0;if(next===paused)return;
 paused=next;revision++;
 flushSync(()=>{for(const c of controllers)c.clear();for(const notify of listeners)notify()});
}
/** An in-game panel or menu pauses walking while it is open. Each names itself, so closing one never wakes a world another still covers. */
export function setLocalWorldInputPaused(on:boolean,who='panel'){if(on)local.add(who);else local.delete(who);apply()}
export function useWorldInput(clear:()=>void,canAck:()=>boolean){
 const latest=useRef({clear,canAck});latest.current={clear,canAck};
 useLayoutEffect(()=>{const c={clear:()=>latest.current.clear(),canAck:()=>latest.current.canAck()};controllers.add(c);return()=>{controllers.delete(c)}},[]);
 return useSyncExternalStore(subscribe,isWorldInputPaused,isWorldInputPaused);
}
export function installWorldInput(origin:string|null){
 if(!origin||window.parent===window)return;
 const parent=window.parent,sequence=inputSequence();
 window.addEventListener('message',event=>{
  const request=acceptWorldInput(event,origin,parent);
  if(!request||!sequence(request))return;
  // Only these walking routes have audited controllers. Never claim active XR/online pause.
  const supported=/^\/((portal(\/[a-z-]+)?|sanctuary|world-portal|play|worlds\/lemurian-sanctuary)\/?)?$/.test(location.pathname);
  const available=supported&&[...controllers].every(c=>c.canAck());
  if(remote!==request.paused){remote=request.paused;apply()}
  if(available)parent.postMessage({...request,kind:'ack'},origin);
 });
}
