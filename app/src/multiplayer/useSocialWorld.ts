import {useEffect,useRef,useState} from 'react';
import {onlineRoomsAvailable,openRealtimeRoom,realtimeEnabled} from './realtime';
import {createLimiter,publicAlias,shouldAnnounce} from './netcode';
import {parseRoomEvent,roomTopic,nearby,voiceGain,canDisplayChat,type ChatScope,type RoomEvent,type Peer} from './social-world';
import type {Position} from '../avatar-pack/higher-self';
import {useIdentity} from '../plugs/identity';

type Line={id:string;name:string;text:string;scope:ChatScope;at:number};
type Send=(e:RoomEvent)=>void;
export function useSocialWorld(room:string,position:Position,enabled:boolean,online:boolean){
 const {session,profile}=useIdentity();const uid=session?.user.id;
 const [id]=useState(()=>crypto.randomUUID()),[peers,setPeers]=useState<Peer[]>([]),[lines,setLines]=useState<Line[]>([]),[status,setStatus]=useState('Solo'),[blocked,setBlocked]=useState<string[]>([]);
 const [invite,setInvite]=useState<string|null>(null),[partner,setPartner]=useState<string|null>(null),[voiceStatus,setVoiceStatus]=useState('Voice off');
 const [muted,setMuted]=useState(false),[connected,setConnected]=useState(false);const incomingChat=useRef(new Map<string,number>());
 const send=useRef<Send|null>(null),latest=useRef(position),peersRef=useRef<Peer[]>([]),blocks=useRef<string[]>([]),lastChat=useRef(0);
 const pc=useRef<RTCPeerConnection|null>(null),stream=useRef<MediaStream|null>(null),audio=useRef<HTMLAudioElement|null>(null),target=useRef<string|null>(null),pending=useRef<string|null>(null),invitedAt=useRef(0),generation=useRef(0),ice=useRef<RTCIceCandidateInit[]>([]);
 latest.current=position;blocks.current=blocked;
 const alias=online&&uid?publicAlias(profile?.display_name,'Traveler '+id.slice(0,4)):'Traveler '+id.slice(0,4);
 const lastSent=useRef(0),lastPos=useRef<Position|null>(null);
 function voiceEvent(to:string,signal:Extract<RoomEvent,{kind:'voice'}>['signal']){send.current?.({kind:'voice',id,to,signal})}
 function stopVoice(notify=true){offerRef.current=null;setCanConnect(false);const other=target.current||pending.current;if(other&&notify)voiceEvent(other,{type:'end'});generation.current++;target.current=null;pending.current=null;invitedAt.current=0;ice.current=[];pc.current?.close();pc.current=null;stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;if(audio.current){audio.current.pause();audio.current.srcObject=null;audio.current=null}setPartner(null);setInvite(null);setMuted(false);setVoiceStatus('Voice off')}
 async function prepare(other:string){
  if(!navigator.mediaDevices?.getUserMedia||typeof RTCPeerConnection==='undefined')throw Error('Voice unavailable on this device');
  const token=++generation.current;target.current=other;setPartner(other);setVoiceStatus('Requesting microphone');
  const mic=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
  if(token!==generation.current){mic.getTracks().forEach(t=>t.stop());throw Error('Call cancelled')}
  stream.current=mic;const conn=new RTCPeerConnection({iceServers:[]});pc.current=conn;mic.getTracks().forEach(t=>conn.addTrack(t,mic));
  conn.onicecandidate=e=>{if(e.candidate&&target.current===other)voiceEvent(other,{type:'ice',candidate:e.candidate.toJSON()})};
  conn.ontrack=e=>{if(token!==generation.current)return;const a=new Audio();a.srcObject=e.streams[0]??new MediaStream([e.track]);audio.current=a;const peer=peersRef.current.find(p=>p.id===other);a.volume=peer?voiceGain(Math.hypot(peer.x-latest.current.x,peer.z-latest.current.z)):0;void a.play().catch(()=>setVoiceStatus('Audio playback blocked; reconnect to retry'))};
  conn.onconnectionstatechange=()=>{if(token!==generation.current)return;if(conn.connectionState==='failed'||conn.connectionState==='closed'){stopVoice();setVoiceStatus('Voice failed; relay may be required');return}setVoiceStatus(conn.connectionState==='connected'?'Voice connected':'Voice '+conn.connectionState)};
  return conn;
 }
 function requestVoice(other:string){if(!send.current||target.current||pending.current||!peersRef.current.some(p=>p.id===other&&nearby(latest.current,p))||blocks.current.includes(other))return;pending.current=other;invitedAt.current=Date.now();setPartner(other);setVoiceStatus('Invitation sent; waiting for consent');voiceEvent(other,{type:'invite'})}
 async function acceptVoice(){const other=pending.current;if(!other||target.current)return;setInvite(null);try{const conn=await prepare(other);const offer=await conn.createOffer();await conn.setLocalDescription(offer);if(pc.current===conn)voiceEvent(other,{type:'offer',sdp:offer.sdp});}catch{if(target.current===other)stopVoice();}}
 async function handleVoice(e:Extract<RoomEvent,{kind:'voice'}>){
  if(e.to!==id||blocks.current.includes(e.id))return;const s=e.signal;
  if(s.type==='invite'){if(target.current||pending.current||!peersRef.current.some(p=>p.id===e.id&&nearby(latest.current,p)))return;pending.current=e.id;invitedAt.current=Date.now();setPartner(e.id);setInvite(e.id);setVoiceStatus('Voice invitation');return}
  if(e.id!==target.current&&e.id!==pending.current)return;
  if(s.type==='end'||s.type==='decline'){stopVoice(false);return}
  // The inviter must explicitly enable the microphone after the other party accepts.
  if(s.type==='offer'&&s.sdp&&!pc.current){setVoiceStatus('Peer accepted — enable microphone to connect');offerRef.current={other:e.id,sdp:s.sdp};return}
  if(s.type==='ice'&&s.candidate){if(ice.current.length>=64)return;if(pc.current?.remoteDescription)await pc.current.addIceCandidate(s.candidate);else ice.current.push(s.candidate);return}
  if(s.type==='answer'&&s.sdp&&pc.current){await pc.current.setRemoteDescription({type:'answer',sdp:s.sdp});for(const c of ice.current.splice(0))await pc.current.addIceCandidate(c)}
 }
 const offerRef=useRef<{other:string;sdp:string}|null>(null);
 const [canConnect,setCanConnect]=useState(false);
 async function connectVoice(){const offer=offerRef.current;offerRef.current=null;setCanConnect(false);if(!offer||pending.current!==offer.other)return;try{const conn=await prepare(offer.other);await conn.setRemoteDescription({type:'offer',sdp:offer.sdp});for(const c of ice.current.splice(0))await conn.addIceCandidate(c);const answer=await conn.createAnswer();await conn.setLocalDescription(answer);if(pc.current===conn)voiceEvent(offer.other,{type:'answer',sdp:answer.sdp})}catch{if(target.current===offer.other)stopVoice()}}
 const receive=useRef<(v:unknown)=>void>(()=>{});
 receive.current=(raw)=>{const e=parseRoomEvent(raw);if(!e||e.id===id||blocks.current.includes(e.id))return;
  if(e.kind==='position'){const p={...e,seen:Date.now()};const next=[...peersRef.current.filter(x=>x.id!==p.id),p].slice(-24);peersRef.current=next;setPeers(next)}
  else if(e.kind==='leave'){peersRef.current=peersRef.current.filter(p=>p.id!==e.id);setPeers(peersRef.current);if(target.current===e.id||pending.current===e.id)stopVoice(false)}
  else if(e.kind==='chat'){const p=peersRef.current.find(x=>x.id===e.id);const now=Date.now();if(p&&canDisplayChat(e.scope,latest.current,p)&&now-(incomingChat.current.get(e.id)??0)>=650){incomingChat.current.set(e.id,now);if(incomingChat.current.size>64)incomingChat.current.delete(incomingChat.current.keys().next().value!);setLines(v=>[...v,{id:e.id,name:p.name,text:e.text,scope:e.scope??'nearby',at:now}].slice(-80))}}
  else void handleVoice(e).then(()=>setCanConnect(Boolean(offerRef.current))).catch(()=>stopVoice());
 };
 useEffect(()=>{
  setConnected(false);incomingChat.current.clear();setPeers([]);peersRef.current=[];setLines([]);setBlocked([]);blocks.current=[];setCanConnect(false);offerRef.current=null;stopVoice(false);
  if(!enabled){setStatus('Solo');return}
  let alive=true,cleanup=()=>{};const announce=()=>{lastSent.current=Date.now();lastPos.current={...latest.current};send.current?.({kind:'position',id,name:alias,...latest.current})};
  if(online){
   if(!onlineRoomsAvailable(Boolean(uid))){setStatus(realtimeEnabled?'Sign in with Playground to join online rooms':'Online rooms are not enabled on this deployment');return}
   const limit=createLimiter();
   const r=openRealtimeRoom(room,payload=>{if(!alive)return;const sender=(payload as {id?:unknown}|null)?.id;if(typeof sender==='string'&&!limit(sender,Date.now()))return;receive.current(payload)},st=>{if(!alive)return;setConnected(st==='online');setStatus(st==='online'?'Online room · signed-in travelers':st==='refused'?'Online room refused: realtime access is not enabled for your account':st==='connecting'?'Connecting to online room':'Online room closed');if(st==='online')announce()});
   send.current=e=>r.send(e);cleanup=()=>r.close();
  }else{
   if(typeof BroadcastChannel==='undefined'){setStatus('Local room unsupported');return}
   const bus=new BroadcastChannel(roomTopic(room));bus.onmessage=e=>{if(alive)receive.current(e.data)};send.current=e=>bus.postMessage(e);setConnected(true);setStatus('Local preview · same browser only');announce();cleanup=()=>bus.close();
  }
  const timer=window.setInterval(()=>{announce();const next=peersRef.current.filter(p=>Date.now()-p.seen<6000);peersRef.current=next;setPeers(next);const other=target.current||pending.current;if(other){const peer=next.find(p=>p.id===other);if(!peer||!nearby(latest.current,peer)||(!target.current&&Date.now()-invitedAt.current>30000))stopVoice();else if(audio.current)audio.current.volume=voiceGain(Math.hypot(peer.x-latest.current.x,peer.z-latest.current.z))}},1000);
  return()=>{alive=false;send.current?.({kind:'leave',id});stopVoice();send.current=null;clearInterval(timer);cleanup()};
 },[room,enabled,online,uid,id,alias]);
 useEffect(()=>{if(!send.current)return;const now=Date.now();if(shouldAnnounce(now,lastSent.current,lastPos.current,position)){lastSent.current=now;lastPos.current={...position};send.current({kind:'position',id,name:alias,...position})}},[position.x,position.z,alias,id]);
 function chat(text:string,scope:ChatScope='nearby'){const clean=text.trim();if(!send.current||!clean||clean.length>280||(scope==='nearby'&&!peersRef.current.some(p=>nearby(latest.current,p)))||(scope==='room'&&!peersRef.current.length)||Date.now()-lastChat.current<800)return false;lastChat.current=Date.now();send.current({kind:'chat',id,text:clean,scope});setLines(v=>[...v,{id,name:'You',text:clean,scope,at:Date.now()}].slice(-80));return true}
 function block(other:string){blocks.current=[...blocks.current,other];setBlocked(blocks.current);setPeers(v=>v.filter(p=>p.id!==other));peersRef.current=peersRef.current.filter(p=>p.id!==other);setLines(v=>v.filter(p=>p.id!==other));if(target.current===other||pending.current===other)stopVoice()}
 function toggleMute(){const tracks=stream.current?.getAudioTracks();if(!tracks?.length)return;const next=tracks.some(t=>t.enabled);tracks.forEach(t=>{t.enabled=!next});setMuted(next)}
 return {peers,lines,status,alias,chat,block,report:(_id:string,_reason:string)=>false,position,voiceAvailable:true,invite,partner,voiceStatus,muted,toggleMute,connected,requestVoice,acceptVoice,connectVoice,canConnect,stopVoice:()=>{offerRef.current=null;setCanConnect(false);stopVoice()},nearby:peers.filter(p=>nearby(position,p)),onlineAvailable:onlineRoomsAvailable(Boolean(uid))};
}
