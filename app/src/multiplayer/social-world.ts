import type {Position} from '../avatar-pack/higher-self';

export type ChatScope='nearby'|'room';
export type Peer={id:string;name:string;x:number;z:number;seen:number};
export type RoomEvent={kind:'position';id:string;name:string;x:number;z:number}|{kind:'leave';id:string}|{kind:'chat';id:string;text:string;scope?:ChatScope}|{kind:'voice';id:string;to:string;signal:{type:'invite'|'decline'|'end'|'offer'|'answer'|'ice';sdp?:string;candidate?:RTCIceCandidateInit}};
export const validId=(v:unknown):v is string=>typeof v==='string'&&/^[a-z0-9-]{8,64}$/i.test(v);
export function parseRoomEvent(v:unknown):RoomEvent|null{
 if(!v||typeof v!=='object')return null;
 const e=v as Record<string,unknown>;
 if(!validId(e.id))return null;
 if(e.kind==='leave')return {kind:'leave',id:e.id};
 if(e.kind==='position'&&typeof e.name==='string'&&e.name.trim().length>0&&e.name.length<=32&&typeof e.x==='number'&&Number.isFinite(e.x)&&Math.abs(e.x)<=8&&typeof e.z==='number'&&Number.isFinite(e.z)&&Math.abs(e.z)<=7)return {kind:'position',id:e.id,name:e.name,x:e.x,z:e.z};
 if(e.kind==='chat'&&typeof e.text==='string'&&e.text.trim().length>0&&e.text.length<=280&&(e.scope===undefined||e.scope==='nearby'||e.scope==='room'))return {kind:'chat',id:e.id,text:e.text.trim(),...(e.scope?{scope:e.scope as ChatScope}:{})};
 if(e.kind==='voice'&&validId(e.to)&&e.signal&&typeof e.signal==='object'){
  const s=e.signal as Record<string,unknown>;
  if(s.type==='invite'||s.type==='decline'||s.type==='end')return {kind:'voice',id:e.id,to:e.to,signal:{type:s.type}};
  if((s.type==='offer'||s.type==='answer')&&typeof s.sdp==='string'&&s.sdp.length<=16000)return {kind:'voice',id:e.id,to:e.to,signal:{type:s.type,sdp:s.sdp}};
  if(s.type==='ice'&&s.candidate&&typeof s.candidate==='object'){
   const c=s.candidate as RTCIceCandidateInit;
   if(typeof c.candidate==='string'&&c.candidate.length<=2048&&(c.sdpMid==null||typeof c.sdpMid==='string')&&(c.sdpMLineIndex==null||Number.isInteger(c.sdpMLineIndex)))return {kind:'voice',id:e.id,to:e.to,signal:{type:'ice',candidate:{candidate:c.candidate,sdpMid:c.sdpMid,sdpMLineIndex:c.sdpMLineIndex}}};
  }
 }
 return null;
}
export const nearby=(a:Position,b:Position)=>Math.hypot(a.x-b.x,a.z-b.z)<=4;
export const roomTopic=(region:string)=>'playground-world-v1:'+region;

export function canDisplayChat(scope:ChatScope|undefined,listener:Position,sender:Position){return scope==='room'||nearby(listener,sender)}

// Local voice attenuation, never a privacy or authorization boundary.
export function voiceGain(distance:number):number {if(!Number.isFinite(distance)||distance>=4)return 0;return Math.max(0,Math.min(1,1-Math.max(0,distance-1)/3));}
