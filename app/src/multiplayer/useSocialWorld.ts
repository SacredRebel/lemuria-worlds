import {useEffect,useRef,useState} from 'react';
import {onlineRoomsAvailable} from './realtime';
import {localVoiceAllowed} from './online-gate';
import {useAuthorizedWorld} from './useAuthorizedWorld';
import {movementDelay,createLimiter} from './netcode';
import {useHumanAvatar} from '../avatar-pack/HumanAvatarContext';
import {parseRoomEvent,roomTopic,nearby,voiceGain,canDisplayChat,sharedLooks,micFailure,voiceMessage,localAlias,prunePeers,createSequenceGuard,createPendingChats,routeVoice,guardDeparted,type ChatScope,type RoomEvent,type Peer,type GestureName,type SharedLook} from './social-world';
import type {Position} from '../avatar-pack/higher-self';
import {useIdentity} from '../plugs/identity';

type Line={id:string;from?:string;name:string;text:string;scope:ChatScope;at:number};
type Send=(e:RoomEvent)=>boolean;
export function useSocialWorld(room:string,position:Position,enabled:boolean,online:boolean){
 // Voice remains restricted to loopback testing pending independent acceptance.
 const voiceAvailable=typeof window!=='undefined'&&localVoiceAllowed(window.location.hostname,import.meta.env.VITE_LOCAL_VOICE_TEST);
 const {session}=useIdentity();const uid=session?.user.id;const scope=enabled&&!online?JSON.stringify([room,uid??null]):'';const [localScope,setLocalScope]=useState('');const visible=Boolean(scope&&scope===localScope);const remote=useAuthorizedWorld(room,position,enabled&&online,uid);
 const {model}=useHumanAvatar();const look:SharedLook|undefined=(sharedLooks as readonly unknown[]).includes(model?.lookId)?model!.lookId as SharedLook:undefined;const lookRef=useRef(look);lookRef.current=look;
 const limiter=useRef(createLimiter(30,20)),lastGesture=useRef(0);const [mutedPeers,setMutedPeers]=useState<string[]>([]),mutedRef=useRef<string[]>([]);mutedRef.current=mutedPeers;const [myGesture,setMyGesture]=useState<{name:GestureName;at:number}|null>(null);
 const [id]=useState(()=>crypto.randomUUID()),[peers,setPeers]=useState<Peer[]>([]),[lines,setLines]=useState<Line[]>([]),[status,setStatus]=useState('Solo'),[blocked,setBlocked]=useState<string[]>([]);
 const [invite,setInvite]=useState<string|null>(null),[partner,setPartner]=useState<string|null>(null),[voiceStatus,setVoiceStatus]=useState('Voice off');
 const [muted,setMuted]=useState(false),[connected,setConnected]=useState(false);const incomingChat=useRef(new Map<string,number>());
 const send=useRef<Send|null>(null),latest=useRef(position),peersRef=useRef<Peer[]>([]),blocks=useRef<string[]>([]),lastChat=useRef(0);
 const direction=useRef<'incoming'|'outgoing'|null>(null);const pc=useRef<RTCPeerConnection|null>(null),stream=useRef<MediaStream|null>(null),audio=useRef<HTMLAudioElement|null>(null),target=useRef<string|null>(null),pending=useRef<string|null>(null),invitedAt=useRef(0),generation=useRef(0),ice=useRef<RTCIceCandidateInit[]>([]);
 latest.current=position;blocks.current=blocked;
 const alias=localAlias(id);
 const lastSent=useRef(0),lastPos=useRef<Position|null>(null);
 // Every outgoing local event carries this tab's next sequence number; receivers drop replays and reordered deliveries.
 const seq=useRef(0),order=useRef(createSequenceGuard()),pendingChats=useRef(createPendingChats());
 // Blocks belong to the signed-in account (or guest) for this page session: leaving and rejoining the room keeps them.
 const blockOwner=useRef<string|null|undefined>(undefined);
 function voiceEvent(to:string,signal:Extract<RoomEvent,{kind:'voice'}>['signal']){send.current?.({kind:'voice',id,to,signal})}
 function stopVoice(notify=true){offerRef.current=null;setCanConnect(false);const other=target.current||pending.current;if(other&&notify)voiceEvent(other,{type:'end'});generation.current++;direction.current=null;target.current=null;pending.current=null;invitedAt.current=0;ice.current=[];pc.current?.close();pc.current=null;stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;if(audio.current){audio.current.pause();audio.current.srcObject=null;audio.current=null}setPartner(null);setInvite(null);setMuted(false);setVoiceStatus('Voice off')}
 async function prepare(other:string){
  if(!voiceAvailable||!enabled||online)throw Error('Voice is not approved for this deployment');
  if(!navigator.mediaDevices?.getUserMedia||typeof RTCPeerConnection==='undefined')throw Error('Voice unavailable on this device');
  const token=++generation.current;target.current=other;setPartner(other);setVoiceStatus('Requesting microphone');
  let mic:MediaStream;
  try{mic=await navigator.mediaDevices.getUserMedia({audio:true,video:false})}catch(err){throw Error(token!==generation.current?'Call cancelled':micFailure(err))}
  // Permission resolved after a cancel, leave, block or sign-out: release the microphone at once.
  if(token!==generation.current){mic.getTracks().forEach(t=>t.stop());throw Error('Call cancelled')}
  stream.current=mic;const conn=new RTCPeerConnection({iceServers:[]});pc.current=conn;mic.getTracks().forEach(t=>conn.addTrack(t,mic));
  conn.onicecandidate=e=>{if(token===generation.current&&pc.current===conn&&e.candidate&&target.current===other)voiceEvent(other,{type:'ice',candidate:e.candidate.toJSON()})};
  conn.ontrack=e=>{if(token!==generation.current)return;const a=new Audio();a.srcObject=e.streams[0]??new MediaStream([e.track]);audio.current=a;const peer=peersRef.current.find(p=>p.id===other);a.volume=peer?voiceGain(Math.hypot(peer.x-latest.current.x,peer.z-latest.current.z)):0;a.muted=mutedRef.current.includes(other);void a.play().catch(()=>{if(token===generation.current&&audio.current===a)setVoiceStatus('Audio playback blocked; reconnect to retry')})};
  let lost=0;
  conn.onconnectionstatechange=()=>{if(token!==generation.current)return;const st=conn.connectionState;window.clearTimeout(lost);
   if(st==='failed'||st==='closed'){stopVoice();setVoiceStatus(st==='failed'?'Voice failed: no direct connection between these devices (no relay is configured)':'Voice ended');return}
   // A brief network drop can recover by itself; end the call if it does not within 6 seconds.
   if(st==='disconnected'){setVoiceStatus('Voice interrupted — reconnecting');lost=window.setTimeout(()=>{if(token===generation.current&&conn.connectionState==='disconnected'){stopVoice();setVoiceStatus('Voice connection lost')}},6000);return}
   setVoiceStatus(st==='connected'?'Voice connected':'Voice '+st)};
  return conn;
 }
 function requestVoice(other:string){if(!voiceAvailable||!enabled||online||!send.current||target.current||pending.current||!peersRef.current.some(p=>p.id===other&&nearby(latest.current,p))||blocks.current.includes(other))return;direction.current='outgoing';pending.current=other;invitedAt.current=Date.now();setPartner(other);setVoiceStatus('Invitation sent; waiting for consent');voiceEvent(other,{type:'invite'})}
 async function acceptVoice(){const other=pending.current;if(!other||target.current||direction.current!=='incoming')return;setInvite(null);const preparing=prepare(other);const token=generation.current;try{const conn=await preparing;const offer=await conn.createOffer();if(pc.current!==conn)return;await conn.setLocalDescription(offer);if(pc.current===conn)voiceEvent(other,{type:'offer',sdp:offer.sdp});}catch(err){if(token===generation.current&&(target.current===other||pending.current===other)){stopVoice();setVoiceStatus(voiceMessage(err))}}}
 async function handleVoice(e:Extract<RoomEvent,{kind:'voice'}>){
  if(!voiceAvailable||!enabled||online||e.to!==id||blocks.current.includes(e.id))return;const s=e.signal;
  if(s.type==='invite'){if(target.current||!peersRef.current.some(p=>p.id===e.id&&nearby(latest.current,p)))return;if(pending.current){if(pending.current!==e.id||direction.current!=='outgoing'||id<e.id)return;stopVoice(false)}direction.current='incoming';pending.current=e.id;invitedAt.current=Date.now();setPartner(e.id);setInvite(e.id);setVoiceStatus('Voice invitation');return}
  if(e.id!==target.current&&e.id!==pending.current)return;
  if(s.type==='end'||s.type==='decline'){stopVoice(false);return}
  // The inviter must explicitly enable the microphone after the other party accepts.
  // Their answer restarts the invitation's 30 s, so a late yes still leaves the inviter time to press the button.
  if(s.type==='offer'&&s.sdp&&!pc.current&&direction.current==='outgoing'){invitedAt.current=Date.now();setVoiceStatus('Peer accepted — enable microphone to connect');offerRef.current={other:e.id,sdp:s.sdp};return}
  if(s.type==='ice'&&s.candidate){if(ice.current.length>=64)return;if(pc.current?.remoteDescription)await pc.current.addIceCandidate(s.candidate);else ice.current.push(s.candidate);return}
  if(s.type==='answer'&&s.sdp&&pc.current&&!pc.current.remoteDescription&&direction.current==='incoming'){const conn=pc.current;await conn.setRemoteDescription({type:'answer',sdp:s.sdp});if(pc.current!==conn)return;for(const c of ice.current.splice(0))if(pc.current===conn)await conn.addIceCandidate(c)}
 }
 const offerRef=useRef<{other:string;sdp:string}|null>(null);
 const [canConnect,setCanConnect]=useState(false);
 async function connectVoice(){const offer=offerRef.current;offerRef.current=null;setCanConnect(false);if(!offer||pending.current!==offer.other||direction.current!=='outgoing')return;const preparing=prepare(offer.other);const token=generation.current;try{const conn=await preparing;await conn.setRemoteDescription({type:'offer',sdp:offer.sdp});for(const c of ice.current.splice(0))await conn.addIceCandidate(c);if(pc.current!==conn)return;const answer=await conn.createAnswer();if(pc.current!==conn)return;await conn.setLocalDescription(answer);if(pc.current===conn)voiceEvent(offer.other,{type:'answer',sdp:answer.sdp})}catch(err){if(token===generation.current&&(target.current===offer.other||pending.current===offer.other)){stopVoice();setVoiceStatus(voiceMessage(err))}}}
 type ChatEvent=Extract<RoomEvent,{kind:'chat'}>;
 function showChat(e:ChatEvent){const p=peersRef.current.find(x=>x.id===e.id);const now=Date.now();
  // Logical dedup by message id: a duplicate delivery never shows twice. Sender id is kept for block, mute and bubbles.
  if(p&&canDisplayChat(e.scope,latest.current,p)&&!incomingChat.current.has(e.mid)){incomingChat.current.set(e.mid,now);if(incomingChat.current.size>256)incomingChat.current.delete(incomingChat.current.keys().next().value!);setLines(v=>[...v,{id:e.mid,from:e.id,name:p.name,text:e.text,scope:e.scope??'nearby',at:now}].slice(-80))}}
 const announceRef=useRef<()=>void>(()=>{});
 const receive=useRef<(v:unknown)=>void>(()=>{});
 receive.current=(raw)=>{const e=parseRoomEvent(raw);if(!e||e.id===id||blocks.current.includes(e.id)||!limiter.current(e.id,Date.now())||!order.current.accept(e.id,e.seq))return;
  if(e.kind==='gesture'){const known=peersRef.current.find(x=>x.id===e.id);if(!known)return;const next=peersRef.current.map(x=>x.id===e.id?{...x,gesture:e.gesture,gestureAt:Date.now()}:x);peersRef.current=next;setPeers(next);return}
  if(e.kind==='position'){const prev=peersRef.current.find(x=>x.id===e.id);const p:Peer={id:e.id,name:localAlias(e.id),x:e.x,z:e.z,seen:Date.now(),...(e.look?{look:e.look}:{}),...(e.away?{away:true}:{}),...(prev?.gesture?{gesture:prev.gesture,gestureAt:prev.gestureAt}:{})};const next=[...peersRef.current.filter(x=>x.id!==p.id),p].slice(-24);peersRef.current=next;setPeers(next);if(!prev){for(const held of pendingChats.current.release(e.id,Date.now())){const h=held as RoomEvent;if(h.kind==='chat')showChat(h);else if(h.kind==='voice')dispatchVoice(h)}
   // Hello reply: answer a newcomer at once so it can see this traveler (and accept an invite from it) without
   // waiting for the next periodic announcement, which a background tab may delay for seconds.
   announceRef.current()}}
  else if(e.kind==='leave'){pendingChats.current.release(e.id,0);peersRef.current=peersRef.current.filter(p=>p.id!==e.id);setPeers(peersRef.current);if(target.current===e.id||pending.current===e.id)stopVoice(false)}
  else if(e.kind==='chat'){if(!peersRef.current.some(x=>x.id===e.id)){pendingChats.current.hold(e.id,e,Date.now());return}showChat(e)}
  // An invite can overtake its sender's first position announcement (the inviter saw this tab first): hold it
  // briefly, like early chat lines, and handle it when the sender is announced instead of dropping it silently.
  // A cancel or decline that also arrives early withdraws the held invite (routeVoice).
  else if(routeVoice(pendingChats.current,e,id,peersRef.current.some(x=>x.id===e.id),Date.now())==='dispatch')dispatchVoice(e)
 };
 function dispatchVoice(e:Extract<RoomEvent,{kind:'voice'}>){const handling=handleVoice(e);const token=generation.current;void handling.then(()=>{if(token===generation.current)setCanConnect(Boolean(offerRef.current))}).catch(()=>{if(token===generation.current)stopVoice()})}
 useEffect(()=>{
  setLocalScope(scope);setConnected(false);incomingChat.current.clear();setMutedPeers([]);mutedRef.current=[];setMyGesture(null);limiter.current=createLimiter(30,20);setPeers([]);peersRef.current=[];setLines([]);order.current.clear();pendingChats.current.clear();if(blockOwner.current!==(uid??null)){blockOwner.current=uid??null;setBlocked([]);blocks.current=[]}setCanConnect(false);offerRef.current=null;stopVoice(false);
  if(!enabled||online){setStatus('Solo');return}
  let alive=true,gone=false,cleanup=()=>{};const announce=()=>{if(gone)return;lastSent.current=Date.now();lastPos.current={...latest.current};send.current?.({kind:'position',id,name:alias,...latest.current,...(lookRef.current?{look:lookRef.current}:{}),...(document.hidden?{away:true}:{})})};
  {
   if(typeof BroadcastChannel==='undefined'){setStatus('Local room unsupported');return}
   const bus=new BroadcastChannel(roomTopic(room));bus.onmessage=e=>{if(alive&&!gone)receive.current(e.data)};const post=(e:RoomEvent)=>bus.postMessage({...e,seq:++seq.current});send.current=guardDeparted<RoomEvent>(()=>gone,post);setConnected(true);setStatus('Local preview · same browser only');announce();
   // A closed or reloaded tab never runs React cleanup: say goodbye on pagehide so others see the departure at once,
   // and tell others when this tab is hidden so a throttled background tab shows as away instead of flickering out.
   // Browsers fire visibilitychange after pagehide while unloading: once gone, say nothing more until restored.
   // The guard is on the transport, so look, position, chat, gesture, voice and a second leave from React cleanup
   // are silenced too, and incoming events are ignored. The microphone and peer connection are released at goodbye
   // (the leave tells the other side to end its call); a restore brings back presence only, never a call.
   const goodbye=()=>{if(gone)return;stopVoice(false);gone=true;post({kind:'leave',id})};const back=(e:PageTransitionEvent)=>{if(e.persisted){gone=false;announce()}};const visibility=()=>announce();
   window.addEventListener('pagehide',goodbye);window.addEventListener('pageshow',back);document.addEventListener('visibilitychange',visibility);
   cleanup=()=>{window.removeEventListener('pagehide',goodbye);window.removeEventListener('pageshow',back);document.removeEventListener('visibilitychange',visibility);bus.close()};
  }
  announceRef.current=announce;
  const timer=window.setInterval(()=>{announce();const next=prunePeers(peersRef.current,Date.now());peersRef.current=next;setPeers(next);const other=target.current||pending.current;if(other){const peer=next.find(p=>p.id===other);if(!peer||!nearby(latest.current,peer)||(!target.current&&Date.now()-invitedAt.current>30000))stopVoice();else if(audio.current)audio.current.volume=voiceGain(Math.hypot(peer.x-latest.current.x,peer.z-latest.current.z))}},1000);
  return()=>{alive=false;announceRef.current=()=>{};send.current?.({kind:'leave',id});stopVoice();send.current=null;clearInterval(timer);cleanup()};
 },[room,enabled,online,uid,id,alias]);
 // Coalesce a burst to its latest position. Without a trailing send, a
 // quick stop inside the 100 ms window could wait for the 1 s heartbeat.
 useEffect(()=>{
  if(!scope||!send.current)return;
  const delay=()=>movementDelay(Date.now(),lastSent.current,lastPos.current,latest.current);
  const wait=delay();
  if(wait===null)return;
  if(!wait){announceRef.current();return}
  const timer=window.setTimeout(()=>{if(delay()===0)announceRef.current()},wait);
  return ()=>window.clearTimeout(timer);
 },[position.x,position.z,scope]);
 // Announce a look change at once so others see the approved look the traveler actually loaded.
 useEffect(()=>{if(send.current)send.current({kind:'position',id,name:alias,...latest.current,...(look?{look}:{}),...(document.hidden?{away:true}:{})})},[look,alias,id]);
 function chat(text:string,scope:ChatScope='nearby'){const clean=text.trim();if(!send.current||!clean||clean.length>280||(scope==='nearby'&&!peersRef.current.some(p=>nearby(latest.current,p)))||(scope==='room'&&!peersRef.current.length)||Date.now()-lastChat.current<800)return false;const mid=crypto.randomUUID();if(!send.current({kind:'chat',id,mid,text:clean,scope}))return false;lastChat.current=Date.now();setLines(v=>[...v,{id:mid,from:id,name:'You',text:clean,scope,at:Date.now()}].slice(-80));return true}
 function block(other:string){blocks.current=[...blocks.current,other];setBlocked(blocks.current);setPeers(v=>v.filter(p=>p.id!==other));peersRef.current=peersRef.current.filter(p=>p.id!==other);setLines(v=>v.filter(l=>l.from!==other));if(target.current===other||pending.current===other)stopVoice()}
 function gesture(name:GestureName){if(!send.current||Date.now()-lastGesture.current<1200)return false;if(!send.current({kind:'gesture',id,gesture:name}))return false;lastGesture.current=Date.now();setMyGesture({name,at:Date.now()});return true}
 function mutePeer(other:string){const next=mutedRef.current.includes(other)?mutedRef.current.filter(x=>x!==other):[...mutedRef.current,other];mutedRef.current=next;setMutedPeers(next);if(audio.current&&(target.current===other))audio.current.muted=next.includes(other)}
 function toggleMute(){const tracks=stream.current?.getAudioTracks();if(!tracks?.length)return;const next=tracks.some(t=>t.enabled);tracks.forEach(t=>{t.enabled=!next});setMuted(next)}
 if(online)return remote;
 // A muted traveler's lines stay hidden (and their voice silent) until unmuted; blocking removes them entirely.
 return {peers:visible?peers:[],lines:visible?lines.filter(l=>!l.from||!mutedPeers.includes(l.from)):[],status:visible?status:'Solo',alias,chat,block,report:async(_id:string,_reason:string)=>false,reportsAvailable:false,gesture,gesturesAvailable:true,myGesture:visible?myGesture:null,mutedPeers:visible?mutedPeers:[],mutePeer,position,voiceAvailable:voiceAvailable&&visible,invite:visible?invite:null,partner:visible?partner:null,voiceStatus:voiceAvailable?(visible?voiceStatus:'Voice off'):'Voice unavailable pending independent security acceptance',muted:visible&&muted,toggleMute,connected:visible&&connected,requestVoice,acceptVoice,connectVoice,canConnect:visible&&canConnect,stopVoice:()=>{offerRef.current=null;setCanConnect(false);stopVoice()},nearby:visible?peers.filter(p=>nearby(position,p)):[],onlineAvailable:onlineRoomsAvailable(Boolean(uid))};
}
