import type {Position} from '../avatar-pack/higher-self';

export type ChatScope='nearby'|'room';
/** Approved looks a traveler may show to others (wardrobe.ts). Anything else renders as the neutral figure. */
export const sharedLooks=['feminine','masculine'] as const;
export type SharedLook=typeof sharedLooks[number];
/** Gestures supported by both the human rig clips and the lightweight remote figure. */
export const gestures=['Wave','HeartGreeting','Gesture','Meditation','Dance','Sit'] as const;
export type GestureName=typeof gestures[number];
export const gestureLabels:Record<GestureName,string>={Wave:'Waving',HeartGreeting:'Heart greeting',Gesture:'Gesturing',Meditation:'Meditating',Dance:'Dancing',Sit:'Sitting'};
export const GESTURE_MS=4000;
export type Peer={id:string;name:string;x:number;z:number;seen:number;look?:SharedLook;gesture?:GestureName;gestureAt?:number;away?:boolean};
/** `seq` is the sender's monotonically increasing event counter (local preview only); used to drop replayed or reordered deliveries. */
type Seq={seq?:number};
export type RoomEvent=Seq&({kind:'position';id:string;name:string;x:number;z:number;look?:SharedLook;away?:boolean}|{kind:'gesture';id:string;gesture:GestureName}|{kind:'leave';id:string}|{kind:'chat';id:string;mid:string;text:string;scope?:ChatScope}|{kind:'voice';id:string;to:string;signal:{type:'invite'|'decline'|'end'|'offer'|'answer'|'ice';sdp?:string;candidate?:RTCIceCandidateInit}});
export const validId=(v:unknown):v is string=>typeof v==='string'&&/^[a-z0-9-]{8,64}$/i.test(v);
export function parseRoomEvent(v:unknown):RoomEvent|null{
 const e=parseRoomEventBody(v);if(!e)return null;
 const r=v as Record<string,unknown>;
 const seq=typeof r.seq==='number'&&Number.isSafeInteger(r.seq)&&r.seq>=0?r.seq:undefined;
 const out:RoomEvent=e.kind==='position'&&r.away===true?{...e,away:true}:e;
 return seq===undefined?out:{...out,seq};
}
function parseRoomEventBody(v:unknown):RoomEvent|null{
 if(!v||typeof v!=='object')return null;
 const e=v as Record<string,unknown>;
 if(!validId(e.id))return null;
 if(e.kind==='leave')return {kind:'leave',id:e.id};
 if(e.kind==='position'&&typeof e.name==='string'&&e.name.trim().length>0&&e.name.length<=32&&typeof e.x==='number'&&Number.isFinite(e.x)&&Math.abs(e.x)<=8&&typeof e.z==='number'&&Number.isFinite(e.z)&&Math.abs(e.z)<=7)return {kind:'position',id:e.id,name:e.name,x:e.x,z:e.z,...((sharedLooks as readonly unknown[]).includes(e.look)?{look:e.look as SharedLook}:{})};
 if(e.kind==='gesture'&&(gestures as readonly unknown[]).includes(e.gesture))return {kind:'gesture',id:e.id,gesture:e.gesture as GestureName};
 if(e.kind==='chat'&&typeof e.mid==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(e.mid)&&typeof e.text==='string'&&e.text.trim().length>0&&e.text.length<=280&&(e.scope===undefined||e.scope==='nearby'||e.scope==='room'))return {kind:'chat',id:e.id,mid:e.mid.toLowerCase(),text:e.text.trim(),...(e.scope?{scope:e.scope as ChatScope}:{})};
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

/** A gesture is shown for GESTURE_MS after it arrives, then the figure returns to idle. */
export function activeGesture(p:Pick<Peer,'gesture'|'gestureAt'>,now:number):GestureName|null{return p.gesture&&typeof p.gestureAt==='number'&&now-p.gestureAt>=0&&now-p.gestureAt<GESTURE_MS?p.gesture:null}
/** Remote figures use a fixed palette per approved look; no member-supplied colours, images or models. */
export function lookPalette(look:SharedLook|undefined):{outfit:string;skin:string;hair:string;label:string}{
 if(look==='feminine')return {outfit:'#c9b48a',skin:'#b97a57',hair:'#33251d',label:'Lemurian linen · feminine'};
 if(look==='masculine')return {outfit:'#9c8a64',skin:'#9a6446',hair:'#2a1f18',label:'Lemurian linen · masculine'};
 return {outfit:'#41867c',skin:'#b97a57',hair:'#33251d',label:'Default traveler'};
}

/** Plain reasons a microphone request failed, so the UI never shows a generic "Voice off". */
export function micFailure(err:unknown):string{
 const name=err&&typeof err==='object'&&'name' in err?String((err as {name:unknown}).name):'';
 if(name==='NotAllowedError'||name==='SecurityError'||name==='PermissionDeniedError')return 'Microphone permission denied — voice is off. Allow the microphone in your browser to try again.';
 if(name==='NotFoundError'||name==='DevicesNotFoundError'||name==='OverconstrainedError')return 'No microphone found — voice is off.';
 if(name==='NotReadableError'||name==='TrackStartError'||name==='AbortError')return 'The microphone is in use or unavailable — voice is off.';
 return 'Voice unavailable on this device.';
}
export function voiceMessage(err:unknown):string{
 const m=err instanceof Error?err.message:'';
 return m==='Call cancelled'?'Call cancelled':/^(Microphone|No microphone|The microphone|Voice unavailable)/.test(m)?m:'Voice could not connect — voice is off.';
}

/** Local preview names are derived from the sender's random id, so a same-browser tab cannot claim someone else's name. */
export const localAlias=(id:string)=>'Traveler '+id.slice(0,4);

/** A traveler who stops announcing disappears after STALE_MS; one who said the tab was hidden is kept as "away" for AWAY_MS. */
export const STALE_MS=6000,AWAY_MS=70000;
/** `partner`: somebody in a call or invited to one keeps the longer time too, so a device that stands still for a moment does not end the call. */
export function prunePeers(peers:Peer[],now:number,partner?:string|null):Peer[]{return peers.filter(p=>{const age=now-p.seen;return age>=0?age<(p.away||p.id===partner?AWAY_MS:STALE_MS):true})}

/**
 * Per-sender ordering: accept an event only if its sequence number is newer than the last one seen from that sender.
 * Events without a sequence (older clients) are accepted. The table is bounded; a forgotten sender starts afresh.
 */
/**
 * A departed tab (pagehide) must go silent: position, look, chat, gesture, voice and a repeated leave are all dropped
 * after the goodbye, whichever code path sends them. The goodbye itself goes out once, directly, before this closes.
 * Returns whether the event was sent, so callers never echo a chat or gesture locally that nobody received.
 */
export function guardDeparted<E>(isGone: () => boolean, post: (e: E) => void) {
  return (e: E): boolean => { if (isGone()) return false; post(e); return true; };
}

export function createSequenceGuard(limit=256){
 const last=new Map<string,number>();
 return {
  accept(sender:string,seq:number|undefined):boolean{
   if(seq===undefined)return true;
   const prev=last.get(sender);
   if(prev!==undefined&&seq<=prev)return false;
   last.delete(sender);last.set(sender,seq);
   if(last.size>limit)last.delete(last.keys().next().value!);
   return true;
  },
  clear(){last.clear()},
 };
}

/** The speech bubble shown above a traveler: their most recent line, for BUBBLE_MS after it arrived. */
export const BUBBLE_MS=6000;
export function latestBubble(lines:readonly {from?:string;text:string;at:number}[],peer:string,now:number,ms=BUBBLE_MS):string|null{
 for(let i=lines.length-1;i>=0;i--){const l=lines[i];if(l.from!==peer)continue;const age=now-l.at;return age>=0&&age<ms?l.text:null}
 return null;
}

/** Messages from someone not yet in the room roster (their first position is still on its way) wait briefly instead of vanishing. */
export function createPendingChats(maxPerSender=4,maxSenders=16,ttlMs=3000){
 const held=new Map<string,{at:number;event:unknown}[]>();
 return {
  hold(sender:string,event:unknown,now:number){const list=(held.get(sender)??[]).filter(x=>now-x.at<ttlMs);if(list.length>=maxPerSender)return false;list.push({at:now,event});held.delete(sender);held.set(sender,list);if(held.size>maxSenders)held.delete(held.keys().next().value!);return true},
  release(sender:string,now:number):unknown[]{const list=held.get(sender)??[];held.delete(sender);return list.filter(x=>now-x.at<ttlMs).map(x=>x.event)},
  /** Drop this sender's held events that match, in place: the rest keep their original arrival time (and so their expiry). */
  discard(sender:string,matches:(event:unknown)=>boolean){const list=held.get(sender);if(!list)return;const keep=list.filter(x=>!matches(x.event));if(keep.length)held.set(sender,keep);else held.delete(sender)},
  clear(){held.clear()},
 };
}

type VoiceEvent=Extract<RoomEvent,{kind:'voice'}>;
type PendingEvents=ReturnType<typeof createPendingChats>;
function isHeldInvite(event:unknown):boolean{
 if(typeof event!=='object'||event===null)return false;const e=event as {kind?:unknown;signal?:unknown};
 return e.kind==='voice'&&typeof e.signal==='object'&&e.signal!==null&&(e.signal as {type?:unknown}).type==='invite';
}
/**
 * Route a voice signal that may arrive before its sender's first position announcement.
 * Signals addressed to another traveler are ignored here, so they can never fill this tab's held queue.
 * An invite from a sender not yet in the roster is held; an end or decline cancels any invite still held from
 * that sender, so a withdrawn invite is never shown when the sender is announced. Everything else is handled now.
 */
export function routeVoice(pending:PendingEvents,e:VoiceEvent,self:string,known:boolean,now:number):'dispatch'|'held'|'ignored'{
 if(e.to!==self)return 'ignored';
 if(e.signal.type==='end'||e.signal.type==='decline'){pending.discard(e.id,isHeldInvite);return 'dispatch'}
 if(e.signal.type==='invite'&&!known)return pending.hold(e.id,e,now)?'held':'ignored';
 return 'dispatch';
}

/** Lines from other travelers that arrived after the conversation was last open. */
export function unreadCount(lines:readonly {from?:string;name:string;at:number}[],seenAt:number,self?:string):number{
 return lines.filter(l=>l.at>seenAt&&l.name!=='You'&&(self===undefined||l.from!==self)).length;
}

/** Roster order: active travelers nearest first, then those whose tab is in the background. */
export function rosterOrder<T extends {x:number;z:number;away?:boolean}>(peers:readonly T[],at:{x:number;z:number}):T[]{
 return [...peers].sort((a,b)=>Number(!!a.away)-Number(!!b.away)||Math.hypot(a.x-at.x,a.z-at.z)-Math.hypot(b.x-at.x,b.z-at.z));
}
export function lastLineFrom<T extends {from?:string}>(lines:readonly T[],peer:string):T|null{for(let i=lines.length-1;i>=0;i--)if(lines[i].from===peer)return lines[i];return null}
