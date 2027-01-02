// What a shared world keeps on the screen: a call or an invitation, the last words said, the microphone. Everything else
// about playing together is a page of Journey, Neighbours (LivePages.tsx).
import {lazy,Suspense,useEffect,useRef,useState,type FormEvent} from 'react';
import {Hand,MessageCircle,Mic,MicOff,PhoneOff,Users} from 'lucide-react';
import type {Live} from './live';import {useLiveState} from './LiveProvider';import {EARTH,stepHere} from './places';import {showCode} from './protocol';import './live.css';
const TogetherHud=lazy(()=>import('../shared/TogetherHud'));
const typing=(t:EventTarget|null)=>t instanceof HTMLElement&&Boolean(t.closest('input,textarea,select,[contenteditable=true]'));
export function LiveHud({live}:{live:Live}){
 useLiveState(live);const s=live.snap,v=live.voice,[line,setLine]=useState(''),box=useRef<HTMLInputElement>(null),speak=v.sending&&v.speaking.has('me');
 useEffect(()=>{
  const down=(e:KeyboardEvent)=>{if(e.altKey||e.ctrlKey||e.metaKey||typing(e.target)||!live.inside)return;
   if(e.code==='KeyB'&&v.talk==='push'&&live.mode!=='off'){e.preventDefault();e.stopPropagation();if(!e.repeat)v.push(true)}else if(e.repeat)return;
   else if(e.code==='KeyY'&&!live.open){e.preventDefault();live.typing=true;live.changed()}else if(e.code==='KeyN'&&live.mode!=='off'){e.preventDefault();live.mute()}},
  up=(e:KeyboardEvent)=>{if(e.code==='KeyB')v.push(false)},off=()=>v.push(false);
  window.addEventListener('keydown',down,true);window.addEventListener('keyup',up,true);window.addEventListener('blur',off);return()=>{window.removeEventListener('keydown',down,true);window.removeEventListener('keyup',up,true);window.removeEventListener('blur',off)};
 },[live,v]);
 useEffect(()=>{if(live.typing)box.current?.focus()},[live.typing]);
 const send=(e:FormEvent)=>{e.preventDefault();const t=line.trim();live.typing=false;setLine('');live.markRead();live.changed();box.current?.blur();if(t)void live.run('say',()=>live.say_(t,'world')).then(sent=>{/* It could not go out at all: nobody has to write it again. */if(sent===undefined&&live.inside&&!live.typing){setLine(t);live.typing=true;live.changed()}})};
 const c=s.call,ring=c?.state==='ringing',invite=!live.inside||!live.home?live.home?.invites[0]:live.home.invites.find(i=>i.title!==s.shared?.title),recent=s.chat.filter(m=>Date.now()-m.at<14000).slice(-3);
 const friends=live.home?.friends.filter(f=>f.online&&f.joinable).length??0,free=useFree(!live.inside&&s.phase==='off',live)||(friends>0&&live.me().place!=='menu');
 const state=s.phase==='reconnecting'?'Reconnecting…':s.phase==='entering'?'Joining…':(s.peers.length+1)+' here';
 // The open land offers these through its own Use button; inside a house they are offered here.
 const me=live.inside?live.me():null,meet=me&&me.place!==EARTH&&me.place!=='menu'&&s.shared&&s.peers.some(p=>p.place===me.place)?stepHere(s.shared,me):null;
 return<div className="live" data-large={live.choices.large||undefined} data-inside={live.inside||undefined} data-testid="live">
  <div className="live-notes" role="status" aria-live="polite">{s.phase==='off'&&s.ended&&<p data-testid="live-ended">{s.ended}</p>}{live.notes.filter(n=>n.text!==s.ended).map(n=><p key={n.id}>{n.text}</p>)}</div>
  {ring&&<div className="live-card" role="group" aria-label={c.outgoing?'Calling '+c.name:c.name+' is calling'} data-testid="live-ring"><p><b>{c.name}</b><br/>{c.outgoing?'Ringing…':'wants to talk with you'}</p>{!c.outgoing&&<AddressNote live={live}/>}
   {c.outgoing?<button type="button" onClick={()=>void live.run('call',()=>live.hangup())}>Cancel</button>:<><button type="button" className="live-yes" disabled={live.busy==='call'} onClick={()=>void live.run('call',()=>live.answer(true))}><Mic size={16}/>Answer</button><button type="button" onClick={()=>void live.run('call',()=>live.answer(false))}>Not now</button><button type="button" className="live-text" onClick={()=>void live.run('call',()=>live.answer(true,true))}>Listen without a microphone</button></>}</div>}
  {!ring&&invite&&<div className="live-card" role="group" aria-label={'Invitation from '+invite.from} data-testid="live-invite"><p><b>{invite.from}</b> invites you to<br/>{invite.title}</p><button type="button" className="live-yes" onClick={()=>void live.run('join',()=>live.join({invite:invite.id},invite.from))}>Join {invite.from}</button><button type="button" onClick={()=>void live.run('join',async()=>{live.home=await live.client.decline(invite.id)})}>Not now</button></div>}
  {live.codeToGive&&!live.open&&<div className="live-card" role="group" aria-label="The code for your friend" data-testid="live-give"><p>Give this code to a friend:<br/><output className="live-code">{showCode(live.codeToGive)}</output></p><button type="button" className="live-yes" onClick={()=>void giveCode(live,showCode(live.codeToGive!))}>Send the code</button><button type="button" onClick={()=>{live.fresh=false;live.changed()}}>Later</button></div>}
  {live.inside&&!live.open&&recent.length>0&&<ul className="live-recent" aria-hidden="true">{recent.map(m=><li key={m.n} data-scope={m.scope}><b>{m.mine?'You':m.name}</b> {live.read_(m)}</li>)}</ul>}
  {live.inside&&live.typing&&!live.open&&<form className="live-quick" onSubmit={send}><input ref={box} aria-label="Message to everyone here" placeholder="Say something, then Enter" maxLength={280} value={line} onChange={e=>setLine(e.target.value)} onBlur={()=>{if(!line.trim()){live.typing=false;live.changed()}}} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();setLine('');live.typing=false;live.changed()}}}/><button type="submit">Send</button></form>}
  {meet&&!live.open&&<button type="button" className="live-yes" disabled={live.busy==='step'} onClick={()=>void live.run('step',()=>live.client.step(meet.activity.id,meet.step.step))}>{meet.step.label}</button>}
  {free&&!live.inside&&s.phase==='off'&&!live.open&&<div className="live-bar live-bar-start" role="group" aria-label="Play together"><button type="button" className="live-who" data-testid="live-start" title="Play together" aria-label={'Play together'+(friends?', '+friends+(friends===1?' friend is':' friends are')+' here now':'')} onClick={e=>{e.currentTarget.blur();live.show('people')}}><Users size={18} aria-hidden="true"/><span>Play together</span>{friends>0&&<em>{friends}</em>}</button></div>}
  {/* Its buttons are all pages of Neighbours, so while that is open the bar would only lie over the page's own tabs. */}
  {(live.inside||s.phase==='entering')&&!live.open&&<div className="live-bar" role="group" aria-label="Play together">
   <button type="button" className="live-who" data-phase={s.phase} data-testid="live-open" onClick={e=>{e.currentTarget.blur();live.show(live.inside?live.tab:'people')}}><Users size={18} aria-hidden="true"/><span>{state}</span></button>
   {live.inside&&<><button type="button" aria-label={'Chat'+(live.unread?', '+live.unread+' new':'')+' (Y)'} title="Chat (Y)" onClick={()=>live.show('chat')}><MessageCircle size={18}/>{live.unread>0&&<em>{live.unread}</em>}</button>
    {live.mode==='off'?<button type="button" aria-label="Voice is off. Open voice" title="Voice" onClick={()=>live.show('voice')}><MicOff size={18}/></button>
     :live.listening||!v.hasMic?<button type="button" className="live-listen" onClick={()=>live.show('voice')}>Listening</button>
     :<button type="button" className="live-mic" data-testid="live-mic" data-muted={v.muted||undefined} data-speaking={speak||undefined} aria-pressed={v.muted} aria-label={v.muted?'Unmute (N)':'Mute (N)'} title={v.muted?'Unmute (N)':'Mute (N)'} onClick={()=>live.mute()}>{v.muted?<MicOff size={18}/>:<Mic size={18}/>}</button>}
    {live.mode!=='off'&&!live.listening&&v.hasMic&&v.talk==='push'&&!v.muted&&<button type="button" className="live-push" data-on={v.held||undefined} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);v.push(true)}} onPointerUp={()=>v.push(false)} onPointerCancel={()=>v.push(false)} onContextMenu={e=>e.preventDefault()} onKeyDown={e=>{if(e.key===' '||e.key==='Enter')v.push(true)}} onKeyUp={()=>v.push(false)}>{v.held?'Talking':'Hold to talk (B)'}</button>}
    {live.together?.store&&<button type="button" data-testid="live-wheel" aria-label="Gestures (F)" title="Gestures (F)" onClick={e=>{e.currentTarget.blur();const t=live.together!;t.wheel=!t.wheel;t.changed()}}><Hand size={18}/></button>}
    {c?.state==='active'&&<button type="button" className="live-end" data-testid="live-hangup" aria-label={'End call with '+c.name} title={'End call with '+c.name} onClick={()=>void live.run('call',()=>live.hangup())}><PhoneOff size={18}/></button>}</>}
  </div>}
  {live.inside&&(live.mode!=='off'||c?.state==='active')&&!live.open&&<p className="live-voice" data-testid="live-voice">{voiceLine(live)}</p>}
  {live.inside&&live.together?.store&&<Suspense fallback={null}><TogetherHud live={live} together={live.together}/></Suspense>}
 </div>;
}
/** Said where a first call begins, not only among the settings: the two devices speak to each other directly. */
export const ADDRESS='A call goes straight between your two devices, so it can show your internet address to the other person.';
export const AddressNote=({live}:{live:Live})=>live.choices.told?null:<p className="live-dim" data-testid="live-address">{ADDRESS}</p>;
/** What to send to a friend: the code, copied or handed to the phone's own sharing. */
export async function giveCode(live:Live,code:string){
 const text='Come and play with me in Lemuria. The code is '+code+'.';
 if(matchMedia('(pointer:coarse)').matches&&typeof navigator.share==='function')try{await navigator.share({text});return}catch(e){if(e instanceof Error&&e.name==='AbortError')return}
 try{await navigator.clipboard.writeText(code);live.say('The code is copied. Send it to your friend.')}catch{live.say('Tell your friend this code: '+code)}
}
let menu:ShadowRoot|null=null;
/** The way in is offered to somebody who stands in a world and is not being told something, such as the prologue. When friends are here already it is always offered. */
function useFree(on:boolean,live:Live){
 const[free,set]=useState(false);
 useEffect(()=>{if(!on){set(false);return}const look=()=>{if(!menu?.host.isConnected)menu=[...document.querySelectorAll('div')].find(x=>x.shadowRoot?.querySelector('#over'))?.shadowRoot??null;set(live.me().place!=='menu'&&!menu?.querySelector('#over .talk,#over .won'))};look();const t=window.setInterval(look,700);return()=>window.clearInterval(t)},[on,live]);
 return free;
}
export function voiceLine(live:Live){
 const v=live.voice,links=[...v.links.values()],on=links.filter(l=>l.state==='connected'),names=on.map(l=>live.snap.peers.find(p=>p.id===l.id)?.name).filter(Boolean);
 if(live.mode==='call')return on.length?'In a call with '+names.join(', '):'Connecting your call…';
 const what=live.mode==='near'?'Nearby voice':'Party voice';return links.length&&!on.length?what+': connecting…':names.length?what+' with '+names.join(', '):what+': '+(live.mode==='near'?'nobody close by has it on':'nobody else has joined yet');
}
