// Everything about playing together, one page of Journey, Neighbours: people, chat, voice, things to do, and the world itself.
import {goLand} from '../../game/new-menu/side';
import {lazy,Suspense,useEffect,useRef,useState,type FormEvent,type ReactNode} from 'react';
import {Armchair,Hand,HeartHandshake,Mic,MicOff,Music,Phone} from 'lucide-react';
import type {Live,Tab} from './live';import {useLiveState} from './LiveProvider';import {AddressNote,giveCode,voiceLine} from './LiveHud';
import {ACTIVITIES,EARTH,MEETING,placeName,placeRoute,progress,stepDone,TOUR,TRUTH,whereabouts} from './places';
import {cleanCode,showCode,type Friend,type Peer,type Scope} from './protocol';import {Voice} from './voice';
const page=(k:'GroupPage'|'PocketPage'|'MeadowPage'|'Two')=>lazy(()=>import('../shared/TogetherHud').then(m=>({default:m[k] as React.ComponentType<Record<string,unknown>>}))),GroupPage=page('GroupPage'),PocketPage=page('PocketPage'),MeadowPage=page('MeadowPage'),Two=page('Two');
const TABS:readonly[Tab,string][]=[['people','People'],['chat','Chat'],['voice','Voice'],['do','Do together'],['world','World']];
export function LivePages({live}:{live:Live}){
 useLiveState(live);
 const page=useRef<HTMLElement>(null);useEffect(()=>{if(live.jump){live.jump=false;page.current?.focus({preventScroll:true})}},[live]);
 useEffect(()=>{live.seen(true);return()=>live.seen(false)},[live]);useClear(page);
 return<section ref={page} tabIndex={-1} className="live live-page" data-large={live.choices.large||undefined} aria-label="Play together" data-testid="live-panel">
  {live.inside&&<nav role="tablist" aria-label="Play together">{TABS.map(([id,l])=><button key={id} type="button" role="tab" id={'live-tab-'+id} aria-selected={live.tab===id} aria-controls="live-body" onClick={()=>live.show(id)}>{l}{id==='chat'&&live.unread>0?' ('+live.unread+')':''}</button>)}</nav>}
  <div className="live-body" id="live-body" role={live.inside?'tabpanel':undefined} aria-labelledby={live.inside?'live-tab-'+live.tab:undefined}>{!live.inside?<Lobby live={live}/>:live.tab==='people'?<People live={live}/>:live.tab==='chat'?<Chat live={live}/>:live.tab==='voice'?<VoiceTab live={live}/>:live.tab==='do'?<Do live={live}/>:<World live={live}/>}</div>
 </section>;
}
/** On a low window the menu's reading panel would lie over the row of names above it: it begins under that row instead. */
function useClear(page:React.RefObject<HTMLElement>){
 useEffect(()=>{
  // The menu may lay this page into another panel while it opens, so the panel is looked for each time.
  const find=()=>{let e:Node|null=page.current;while(e&&!(e instanceof HTMLElement&&e.classList.contains('info')))e=(e instanceof Element&&e.assignedSlot)||e.parentNode||(e instanceof ShadowRoot?e.host:null);return e instanceof HTMLElement?e:null};
  let last:HTMLElement|null=null;const free=()=>{if(last)for(const k of['top','bottom','height','max-height','transition'])last.style.removeProperty(k)};
  const fit=()=>{free();let panel=find();/* on a phone the panel lies in a sheet at the lower edge */while(panel&&!/fixed|absolute/.test(getComputedStyle(panel).position))panel=panel.parentElement;last=panel;if(!panel)return;/* measured where it really belongs, not on its way there */panel.style.transition='none';
   if(panel.classList.contains('info')){const row=[...(panel.getRootNode() as ShadowRoot).querySelectorAll<HTMLElement>('.sub')].find(r=>r.offsetWidth>0)?.getBoundingClientRect(),p=panel.getBoundingClientRect(),under=row&&p.top<row.bottom&&p.bottom>row.top+200?row.bottom+8-p.top:0;if(under){panel.style.top=parseFloat(getComputedStyle(panel).top)+under+'px';panel.style.height=p.height-under+'px'}}
   // Some phones lay the keyboard over the page without telling it: then the page ends above the keyboard.
   const v=window.visualViewport,ends=v&&window.innerHeight-v.height>120?v.offsetTop+v.height:Infinity;if(panel.getBoundingClientRect().bottom>ends){panel.style.bottom=window.innerHeight-ends+'px';panel.style.maxHeight=ends-8+'px';if(panel.classList.contains('info')){panel.style.top='8px';panel.style.height='auto'}const a=document.activeElement;if(a instanceof HTMLElement&&page.current?.contains(a))a.scrollIntoView({block:'nearest'})}};
  const v=window.visualViewport;fit();/* it may still be unfolding, longer on a slow computer */const ts=[400,1200,2500].map(ms=>window.setTimeout(fit,ms));window.addEventListener('resize',fit);v?.addEventListener('resize',fit);
  return()=>{ts.forEach(t=>window.clearTimeout(t));window.removeEventListener('resize',fit);v?.removeEventListener('resize',fit);free()};
 },[page]);
}
const Busy=({live,what,children,on,...p}:{live:Live;what:string;children:ReactNode;on:()=>Promise<unknown>;className?:string;disabled?:boolean;'aria-label'?:string})=><button type="button" {...p} disabled={p.disabled||live.busy===what} onClick={()=>void live.run(what,on)}>{children}</button>;

function Name({live}:{live:Live}){
 const now=live.home?.me.name??'',[name,setName]=useState(now),was=useRef(now);useEffect(()=>{if(was.current!==now){was.current=now;setName(now)}},[now]);
 return<form className="live-row" onSubmit={e=>{e.preventDefault();void live.run('name',async()=>{const home=await live.savePrefs({name});live.say(live.inside?'Saved. Others see it the next time you join.':'Others will see you as '+home.me.name+'.')})}}><label>Your name here<input value={name} maxLength={24} autoComplete="off" onChange={e=>setName(e.target.value)}/></label><button type="submit" disabled={!name.trim()||name===now}>Save</button></form>;
}
function Friends({live}:{live:Live}){
 const friends=live.home?.friends??[];if(!friends.length)return<p className="live-dim">Friends you add while playing appear here, so you can join each other next time.</p>;
 const line=(f:Friend)=>f.state==='pending'?(f.outgoing?'Asked, waiting for an answer':'Asked to be your friend. Meet in a world to accept'):f.online?'Online · '+(f.place?placeName(f.place):''):'Offline';
 return<ul className="live-list" data-testid="live-friends">{friends.map(f=><li key={f.contact}><span><b><i data-on={f.online||undefined}/>{f.name}</b><small>{line(f)}{f.online&&f.title?' · '+f.title:''}</small></span>
  {live.inside&&f.world===live.snap.world&&(()=>{const p=live.snap.peers.find(q=>q.friend&&q.name===f.name);return p&&placeRoute(p.place)?<button type="button" className="live-yes" onClick={goLand(()=>live.travelTo(p))}>Go there</button>:null})()}
  {f.joinable&&f.world&&f.world!==live.snap.world&&<Busy live={live} what={'join'+f.contact} className="live-yes" aria-label={'Go to '+f.name} on={()=>live.join({world:f.world!},f.name)}>Go there</Busy>}
  {live.inside&&f.state==='accepted'&&f.world!==live.snap.world&&(!live.snap.shared?.guided||live.snap.shared.host)&&<Busy live={live} what={'invite'+f.contact} on={async()=>{await live.client.invite(f.contact);live.say('Invitation sent to '+f.name+'.')}}>Invite</Busy>}</li>)}</ul>;
}
function Lobby({live}:{live:Live}){
 const [code,setCode]=useState(''),[title,setTitle]=useState(''),[kind,setKind]=useState<'invited'|'friends'>('invited'),[tour,setTour]=useState(false),h=live.home,own=(h?.worlds??[]).filter(w=>!(live.square&&w.kind==='public')),good=cleanCode(code);
 return<><p>Meet in the same world: walk together, talk, and look around the buildings.</p>
  <Busy live={live} what="create" className="live-yes live-wide" on={()=>live.start({title:'Our sanctuary',kind:'invited',guided:false})}>Start a world and get a code</Busy>
  <h3>Your friend gave you a code?</h3><form className="live-row" onSubmit={e=>{e.preventDefault();if(good)void live.run('code',()=>live.join({code:good},null))}}><label>World code<input value={code} maxLength={14} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ABCDE-FGH23" onChange={e=>setCode(e.target.value)}/></label><button type="submit" className="live-yes" disabled={!good||live.busy==='code'}>Join</button></form>
  {live.square&&<><h3>The Sanctuary square</h3><p>Everyone signed in may come here. You land beside friends when they are there.</p><Busy live={live} what="square" on={()=>live.toSquare()} className="live-yes">Go to the square</Busy></>}
  {Boolean(own.length)&&<><h3>Your worlds</h3><ul className="live-list">{own.map(w=><li key={w.id}><span><b>{w.title}</b><small>{w.guided?'Guided tour · ':''}{w.kind==='friends'?'Friends':w.kind==='public'?'Open to everyone signed in':'By code or invitation'}{w.host?' · you are the host':''} · {w.here?w.here+' here now':'nobody here now'}</small></span><Busy live={live} what={'enter'+w.id} on={()=>live.join({world:w.id},null)} aria-label={'Enter '+w.title}>Enter</Busy></li>)}</ul></>}
  <h3>Friends</h3><Friends live={live}/><Name live={live}/>
  <details><summary><b>Start a world your own way</b></summary><form onSubmit={(e:FormEvent)=>{e.preventDefault();void live.run('create',()=>live.start({title:title.trim()||'Our sanctuary',kind,guided:tour}))}}>
   <div className="live-row"><label>Name<input value={title} maxLength={40} placeholder="Our sanctuary" onChange={e=>setTitle(e.target.value)}/></label></div>
   <fieldset><legend>Who can come in?</legend><label className="live-check"><input type="radio" name="live-kind" checked={kind==='invited'} onChange={()=>setKind('invited')}/>People with the code, or an invitation</label><label className="live-check"><input type="radio" name="live-kind" checked={kind==='friends'} onChange={()=>setKind('friends')}/>My friends, without a code</label></fieldset>
   <label className="live-check"><input type="checkbox" checked={tour} onChange={e=>setTour(e.target.checked)}/>Guided tour: only I set the route and invite people</label>
   <button type="submit" className="live-yes live-wide" disabled={live.busy==='create'}>Start this world</button></form></details>
  <Privacy live={live}/></>;
}
function Privacy({live}:{live:Live}){const m=live.home?.me;if(!m)return null;const one=(k:'showOnline'|'allowJoin'|'allowInvites',l:string)=><label className="live-check"><input type="checkbox" checked={m[k]} onChange={e=>{const on=e.target.checked;void live.run('prefs',async()=>{await live.savePrefs({[k]:on})})}}/>{l}</label>;
 return<><h3>Privacy</h3>{one('showOnline','Friends can see when I am online')}{one('allowJoin','Friends can join me')}{one('allowInvites','Friends can invite me')}
  <fieldset><legend>Who can reach me?</legend>{([['friends','Everyone here can ask me to join in. Only friends can call or write privately'],['quiet','Quiet: only friends can ask me for anything'],['everyone','Everyone in the same world, also with calls and private messages']] as const).map(([id,l])=><label key={id} className="live-check"><input type="radio" name="live-reach" checked={live.choices.reach===id} onChange={()=>live.choose({reach:id})}/>{l}</label>)}</fieldset>
  <label className="live-check"><input type="checkbox" checked={live.choices.mild} onChange={e=>live.choose({mild:e.target.checked})}/>Hide rude words in what others write</label><p className="live-dim">Others only ever see the name you choose here, never your email or account.</p></>}

function People({live}:{live:Live}){
 const s=live.snap,me=live.me(),[who,setWho]=useState<string|null>(null);
 return<><ul className="live-list" data-testid="live-people"><li><span><b><i data-on/>{s.name} (you)</b><small>{placeName(me.place,me)}{s.shared?.host?' · host':''}</small></span></li>
  {s.peers.map(p=><li key={p.id} data-peer={p.name}><button type="button" className="live-person" aria-expanded={who===p.id} onClick={()=>setWho(w=>w===p.id?null:p.id)}><b><i data-on={p.state==='online'||undefined}/>{p.name}{live.voice.speaking.has(p.id)&&<em>speaking</em>}</b><small>{whereabouts(me,p)}{p.host?' · host':''}{p.voice!=='off'?p.voice==='call'?' · in a call':p.muted?' · muted':' · voice on':''}</small></button>
   {who===p.id&&<Person live={live} p={p}/>}</li>)}</ul>
  {!s.peers.length&&<p>You are the only one here.{s.shared?.code?' Share the code '+showCode(s.shared.code)+', or invite a friend below.':' Invite a friend below.'}</p>}
  <div className="live-row" role="group" aria-label="Gestures"><button type="button" onClick={()=>live.gesture('wave')}><Hand size={16}/>Wave</button><button type="button" onClick={()=>live.gesture('heart')}><HeartHandshake size={16}/>Greet</button><button type="button" onClick={()=>live.gesture('dance')}><Music size={16}/>Dance</button><button type="button" aria-pressed={live.sitting} onClick={()=>live.sitting?live.stand():live.gesture('sit')}><Armchair size={16}/>{live.sitting?'Stand up':'Sit down'}</button></div>
  {live.together?.store&&<Suspense fallback={null}><GroupPage live={live} t={live.together}/></Suspense>}
  <h3>Friends</h3><Friends live={live}/></>;
}
function Person({live,p}:{live:Live;p:Peer}){
 const [why,setWhy]=useState(''),[ask,setAsk]=useState<'block'|'report'|'remove'|null>(null),inCall=live.snap.call&&live.snap.call.state!=='ended';
 return<div className="live-person-more"><div className="live-row">
   {placeRoute(p.place)&&<button type="button" onClick={goLand(()=>live.travelTo(p))}>Go to {p.name}</button>}<Busy live={live} what="call" className="live-yes" disabled={Boolean(inCall)} on={()=>live.call(p)}><Phone size={16}/>Call</Busy>{!inCall&&<AddressNote live={live}/>}<button type="button" onClick={()=>{live.show('chat');window.dispatchEvent(new CustomEvent('live-direct',{detail:p.id}))}}>Message</button>
   {!p.friend&&<Busy live={live} what="friend" on={async()=>{await live.client.befriend(p.id);live.say('You are friends once you have both added each other.');await live.refresh()}}>Add friend</Busy>}</div>
  {live.together?.store&&p.place===live.me().place&&<Suspense fallback={null}><Two t={live.together} id={p.id} done={()=>live.present(false)}/></Suspense>}
  {live.voice.links.has(p.id)&&<label>{p.name}’s volume<input type="range" min={0} max={1.5} step={.05} value={live.volumes.get(p.id)??1} onChange={e=>live.volume(p.id,Number(e.target.value))}/></label>}
  <div className="live-row"><button type="button" className="live-text" aria-pressed={live.client.hushed.has(p.id)} onClick={()=>{const on=!live.client.hushed.has(p.id);live.client.hush(p.id,on);live.say(on?'You will not hear or read '+p.name+' for now.':'You hear '+p.name+' again.')}}>{live.client.hushed.has(p.id)?'Unmute':'Mute'}</button><button type="button" className="live-text" onClick={()=>setAsk('block')}>Block</button><button type="button" className="live-text" onClick={()=>setAsk('report')}>Report</button>{live.snap.shared?.host&&<button type="button" className="live-text" onClick={()=>setAsk('remove')}>Remove from this world</button>}</div>
  {ask==='block'&&<p>You will not see, hear or read each other again.{live.snap.shared?.host?' They also leave this world.':''} This also blocks them in Connect, and there is no unblock button yet. <Busy live={live} what="block" on={async()=>{await live.client.block(p.id);live.say(p.name+' is blocked.')}}>Block {p.name}</Busy></p>}
  {ask==='remove'&&<p>They leave now and cannot come back to this world. <Busy live={live} what="remove" on={()=>live.client.remove(p.id)}>Remove {p.name}</Busy></p>}
  {ask==='report'&&<form className="live-row" onSubmit={e=>{e.preventDefault();void live.run('report',async()=>{await live.client.report(p.id,why.trim());setAsk(null);setWhy('');live.say('Reported to the moderators. You can also block '+p.name+'.')})}}><label>What happened?<input value={why} maxLength={280} onChange={e=>setWhy(e.target.value)}/></label><button type="submit" disabled={!why.trim()}>Send report</button></form>}
 </div>;
}
function Chat({live}:{live:Live}){
 const [to,setTo]=useState<string>('world'),[text,setText]=useState(''),end=useRef<HTMLDivElement>(null),s=live.snap,n=s.chat.length;
 useEffect(()=>{const on=(e:Event)=>setTo((e as CustomEvent<string>).detail);window.addEventListener('live-direct',on);return()=>window.removeEventListener('live-direct',on)},[]);
 useEffect(()=>{end.current?.scrollIntoView({block:'end'});live.markRead()},[n,live]);
 const scope:Scope=to==='world'||to==='near'?to:'direct',person=s.peers.find(p=>p.id===to);
 return<div className="live-chat"><ol aria-label="Messages" data-testid="live-chat" tabIndex={0}>{s.chat.map(m=><li key={m.n} data-mine={m.mine||undefined}><b>{m.mine?'You':m.name}</b><small>{m.scope==='near'?'nearby':m.scope==='direct'?(m.mine?'to '+(s.peers.find(p=>p.id===m.to)?.name??'them')+', private':'private'):''} {new Date(m.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</small><p>{live.read_(m)}</p></li>)}{!n&&<li className="live-dim">Nothing said yet. Messages can be read for ten minutes, then they are removed.</li>}<div ref={end}/></ol>
  <form onSubmit={e=>{e.preventDefault();const t=text.trim();if(!t)return;void live.run('say',async()=>{if(await live.say_(t,scope,scope==='direct'?to:undefined))setText('')})}}>
   <label>To <select value={scope==='direct'&&!person?'world':to} onChange={e=>setTo(e.target.value)}><option value="world">Everyone here</option><option value="near">People near me</option>{s.peers.map(p=><option key={p.id} value={p.id}>{p.name}, privately</option>)}</select></label>
   <div className="live-row"><input aria-label="Message" value={text} maxLength={280} autoComplete="off" onChange={e=>setText(e.target.value)}/><button type="submit" className="live-yes" disabled={!text.trim()||live.busy==='say'}>Send</button></div></form></div>;
}
function Meter({live}:{live:Live}){const bar=useRef<HTMLElement>(null);useEffect(()=>{const t=window.setInterval(()=>{if(bar.current)bar.current.style.width=Math.min(100,Math.sqrt(live.voice.level)*160)+'%'},80);return()=>window.clearInterval(t)},[live]);return<div className="live-meter" role="img" aria-label="Microphone level"><i ref={bar}/></div>}
function VoiceTab({live}:{live:Live}){
 const v=live.voice,c=live.choices,[mics,setMics]=useState<MediaDeviceInfo[]>([]),[outs,setOuts]=useState<MediaDeviceInfo[]>([]),[back,setBack]=useState(false),[line,setLine]=useState('');
 useEffect(()=>{if(!v.hasMic)return;const read=()=>void navigator.mediaDevices.enumerateDevices().then(d=>{setMics(d.filter(q=>q.kind==='audioinput'&&q.deviceId));setOuts(d.filter(q=>q.kind==='audiooutput'&&q.deviceId))},()=>{});read();navigator.mediaDevices.addEventListener?.('devicechange',read);return()=>navigator.mediaDevices.removeEventListener?.('devicechange',read)},[v,v.hasMic]);
 useEffect(()=>()=>v.listenBack(false),[v]);
 useEffect(()=>{if(live.mode==='off'){setLine('');return}const read=()=>void v.stats().then(s=>setLine(s.filter(q=>q.state==='connected').map(q=>(live.snap.peers.find(p=>p.id===q.id)?.name??'')+': '+(q.lost>.08||(q.roundTrip??0)>400?'weak connection':q.lost>.03||(q.roundTrip??0)>200?'fair connection':'good connection')+(q.relay?' through the relay':'')).join(' · ')));read();const t=window.setInterval(read,3000);return()=>window.clearInterval(t)},[live,v,live.mode]);
 const calling=live.snap.call&&live.snap.call.state!=='ended',pick=(mode:'off'|'near'|'party',label:string,about:string)=><button type="button" aria-pressed={live.mode===mode&&!calling} disabled={live.busy==='voice'||Boolean(calling)} onClick={()=>void live.run('voice',()=>live.talk(mode))}><b>{label}</b><small>{about}</small></button>;
 return<><p data-testid="live-voice-state"><b>{live.mode==='off'?'Voice is off. Your microphone is not in use.':voiceLine(live)}</b></p>{v.problem&&<p role="alert" className="live-warn">{v.problem}</p>}{line&&<p className="live-dim">{line}</p>}
  <div className="live-choices" role="group" aria-label="Who to talk with">{pick('off','Off','Text chat only')}{pick('near','Nearby','People close to you hear you, fading with distance')}{pick('party','Party','Everyone in the party, wherever they are, up to 7')}</div>
  <p className="live-dim">Turning voice on asks for your microphone. Voice goes directly between your devices, encrypted, so people you talk with can learn your internet address. Nothing is recorded. To talk with one person privately, choose them under People and press Call.</p>
  {live.mode==='off'&&!calling&&<div className="live-row"><Busy live={live} what="voice" on={()=>live.talk('party',true)}>Join the party to listen only</Busy></div>}
  {v.hasMic&&<><h3>Microphone</h3><div className="live-row"><button type="button" aria-pressed={v.muted} onClick={()=>live.mute()}>{v.muted?<MicOff size={16}/>:<Mic size={16}/>}{v.muted?'Muted':'On'}</button><Meter live={live}/></div>
   <fieldset><legend>When to send</legend>{([['open','Always, until I mute'],['auto','Only when I speak'],['push','While I hold B, or the talk button']] as const).map(([id,l])=><label key={id} className="live-check"><input type="radio" name="live-talk" checked={c.talk===id} onChange={()=>live.choose({talk:id})}/>{l}</label>)}</fieldset>
   {mics.length>1&&<label>Microphone<select value={c.device} onChange={e=>void live.run('mic',()=>live.device(e.target.value))}><option value="">Automatic</option>{mics.map(m=><option key={m.deviceId} value={m.deviceId}>{m.label||'Microphone'}</option>)}</select></label>}
   {outs.length>1&&Voice.canChooseOutput()&&<label>Speaker<select value={c.output} onChange={e=>live.choose({output:e.target.value})}><option value="">Automatic</option>{outs.map(m=><option key={m.deviceId} value={m.deviceId}>{m.label||'Speaker'}</option>)}</select></label>}
   <label className="live-check"><input type="checkbox" checked={back} onChange={e=>{setBack(e.target.checked);v.listenBack(e.target.checked)}}/>Test: hear myself, half a second later (use headphones)</label>
   {([['echo','Remove echo'],['noise','Reduce background noise'],['gain','Even out my loudness']] as const).map(([k,l])=><label key={k} className="live-check"><input type="checkbox" checked={c[k]} onChange={e=>void live.run('mic',()=>live.remic({[k]:e.target.checked}))}/>{l}</label>)}</>}
  <h3>Listening</h3><label>How far nearby voices carry: {c.radius} m<input type="range" min={6} max={24} step={1} value={c.radius} onChange={e=>live.choose({radius:Number(e.target.value)})}/></label><label className="live-check"><input type="checkbox" checked={c.stereo} onChange={e=>live.choose({stereo:e.target.checked})}/>Hear which side nearby people are on</label>
  <h3>Display</h3><label className="live-check"><input type="checkbox" checked={c.large} onChange={e=>live.choose({large:e.target.checked})}/>Larger text</label><label className="live-check"><input type="checkbox" checked={c.names} onChange={e=>live.choose({names:e.target.checked})}/>Show names above people</label><label className="live-check"><input type="checkbox" checked={c.sounds} onChange={e=>live.choose({sounds:e.target.checked})}/>Ring for calls</label></>;
}
function Do({live}:{live:Live}){
 const s=live.snap.shared!,w=s.waypoint,may=!s.guided||s.host,me=live.me(),set=(label:string,place:string,x:number,z:number)=>live.run('guide',()=>live.client.guide({waypoint:{label:label.slice(0,24),place,x,z}}));
 const stop=TOUR.find(t=>t.label===w?.label);
 return<>{s.note&&<p className="live-note"><b>From the host:</b> {s.note}</p>}
  <h3>Meeting point</h3>{w?<div className="live-stop" data-testid="live-waypoint"><p><b>{w.label}</b><small>Set by {w.by}</small></p>{stop&&<p>{stop.about}<br/><small>{TRUTH[stop.truth]}.</small></p>}<div className="live-row"><button type="button" className="live-yes" onClick={goLand(()=>live.travel({...w}))}>Go there</button>{may&&<Busy live={live} what="guide" on={()=>live.client.guide({waypoint:null})}>Clear</Busy>}</div></div>:<p className="live-dim">{may?'Choose where to meet. Everyone sees it, and each person decides when to travel.':'The host has not set a stop yet.'}</p>}
  {may&&<div className="live-row">{me.place!=='menu'&&<button type="button" onClick={()=>void set(me.place===EARTH?'Beside '+(live.snap.name??''):placeName(me.place),me.place,Math.round(me.x),Math.round(me.z))}>Meet where I am</button>}<button type="button" onClick={()=>void set(MEETING.label,MEETING.place,MEETING.x,MEETING.z)}>Meet in Octave Hearth House</button></div>}
  <details open={s.guided}><summary>{s.guided?'Tour stops':'More places to go'}</summary><ul className="live-list">{TOUR.map(t=><li key={t.id}><span><b>{t.label}</b><small>{TRUTH[t.truth]}</small></span>{may&&<button type="button" aria-label={'Set '+t.label+' as the meeting point'} aria-pressed={w?.label===t.label} onClick={()=>void set(t.label,t.place,t.x,t.z)}>Set</button>}</li>)}</ul></details>
  {s.host&&<HostNote live={live}/>}
  {live.together?.store&&<Suspense fallback={null}><MeadowPage live={live} t={live.together}/><PocketPage t={live.together}/></Suspense>}
  <h3>Practice activities</h3><p className="live-dim">Simulations for two or more. They earn a keepsake here, not Playground XP, tokens or land, and change nothing on the real land.</p>
  <ul className="live-acts">{ACTIVITIES.map(a=>{const p=progress(s,a),first=a.steps.find(k=>!stepDone(s,a,k)),spot=first??(a.id==='garden'?{label:'Garden',place:EARTH,x:26,z:-50}:a.id==='gathering'?{label:'Shared ground',place:EARTH,x:0,z:-76}:null);return<li key={a.id} data-activity={a.id} data-done={p.complete||undefined}><details><summary><b>{p.complete?'✓ ':''}{a.title}</b><small>{p.complete?'Complete':p.done+' of '+p.of}</small></summary><p>{a.how}</p>{a.steps.length>0&&<ol>{a.steps.map(k=><li key={k.step} data-done={stepDone(s,a,k)||undefined}>{k.label}</li>)}</ol>}{spot&&!p.complete&&<div className="live-row"><button type="button" onClick={goLand(()=>live.travel({...spot,z:spot.z+(spot.place===EARTH?1:0)}))}>Go there</button>{may&&<button type="button" onClick={()=>void set(spot.label,spot.place,spot.x,spot.z)}>Show everyone</button>}</div>}</details></li>})}</ul>
  {s.keepsakes.length>0&&<p data-testid="live-keepsakes"><b>Your keepsakes:</b> {s.keepsakes.map(k=>ACTIVITIES.find(a=>a.id===k)?.title??k).join(', ')}</p>}</>;
}
function HostNote({live}:{live:Live}){const now=live.snap.shared?.note??'',[t,setT]=useState(now);return<form className="live-row" onSubmit={e=>{e.preventDefault();void live.run('guide',()=>live.client.guide({note:t}))}}><label>Note everyone can read<input value={t} maxLength={280} placeholder="Welcome! We start in the village." onChange={e=>setT(e.target.value)}/></label><button type="submit" disabled={t===now}>Show</button></form>}
function World({live}:{live:Live}){
 const s=live.snap,w=s.shared!,[sure,setSure]=useState(false),copy=()=>giveCode(live,showCode(w.code!));
 return<><p>{w.guided?'Guided tour. ':''}{w.kind==='friends'?'The host’s friends can come in.':w.kind==='public'?'Open to everyone signed in.':'People with the code or an invitation can come in.'}</p>
  {w.code&&<div className="live-row"><output className="live-code" data-testid="live-code">{showCode(w.code)}</output><button type="button" onClick={()=>void copy()}>Copy code</button></div>}
  <p className="live-dim">Connection: {s.phase==='reconnecting'?'lost, trying again':s.roundTrip===null?'starting':s.roundTrip<250?'good':s.roundTrip<700?'fair':'slow'}{s.roundTrip!==null&&s.phase==='live'?' ('+Math.round(s.roundTrip)+' ms)':''}. What you build and grow here stays in this world. Your own garden, sanctuary and saved place are not changed. Missions you finish count for you as usual.</p>
  <Name live={live}/><button type="button" className="live-wide" data-testid="live-leave" onClick={()=>void live.leave()}>Leave this world</button>
  {w.host&&(sure?<p>Close it for everyone, for good? <Busy live={live} what="close" on={()=>live.client.close()}>Yes, close it</Busy> <button type="button" onClick={()=>setSure(false)}>Keep it</button></p>:<button type="button" className="live-text" onClick={()=>setSure(true)}>Close this world for everyone</button>)}<Privacy live={live}/></>;
}
