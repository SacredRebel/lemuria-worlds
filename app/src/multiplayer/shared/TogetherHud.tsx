// What doing things together puts on the screen: one button for what lies within reach, a question somebody asks, the wheel of
// gestures, a trade, and the job in a mission. Everything a player starts here can be left again with one press.
import {useEffect,useRef,useState,useSyncExternalStore,type ReactNode} from 'react';
import {Armchair,ArrowLeftRight,Check,Gift,Hand,HandHeart,Hammer,Heart,Lightbulb,MapPin,Music,PartyPopper,Smile,Users,X} from 'lucide-react';
import {isBuilt} from '../../game/multiverse/worlds';
import type {Live} from '../live/live';
import {placeName,placeRoute} from '../live/places';
import {DUO_WORDS,hint,ITEM_WORDS,pileWords,type Together} from './together';
import {DUOS,ITEMS,type DuoKind,type Item,type Pile,type Trade} from './kinds/people';
import {MEADOW_GATE} from './spots';
import './together.css';
const typing=(t:EventTarget|null)=>t instanceof HTMLElement&&Boolean(t.closest('input,textarea,select,[contenteditable=true]'));
export const useTogether=(t:Together)=>useSyncExternalStore(t.subscribe,t.stamp);
const MOVES:readonly{id:string;name:string;icon:ReactNode;move?:string;act?:'wave'|'heart'|'dance'}[]=[
 {id:'wave',name:'Wave',icon:<Hand/>,move:'wave',act:'wave'},{id:'point',name:'Look here',icon:<MapPin/>},{id:'greet',name:'Greet',icon:<Heart/>,move:'act-formal_bow',act:'heart'},{id:'thanks',name:'Thank you',icon:<HandHeart/>,move:'act-thankful'},
 {id:'cheer',name:'Cheer',icon:<PartyPopper/>,move:'cheer'},{id:'laugh',name:'Laugh',icon:<Smile/>,move:'laugh'},{id:'dance',name:'Dance',icon:<Music/>,move:'dance1',act:'dance'},{id:'sit',name:'Sit down',icon:<Armchair/>,move:'sit-ground-idle'}];
export default function TogetherHud({live,together:t}:{live:Live;together:Together}){
 useTogether(t);const wheel=t.wheel,first=t.offers[0],q=t.questions[0];
 const act=()=>{const o=t.offers[0];if(o)void t.take(o)},turn=(on:boolean)=>{t.wheel=on;t.changed()};
 useEffect(()=>{const down=(e:KeyboardEvent)=>{if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||typing(e.target)||!live.inside||live.open||document.documentElement.classList.contains('menu-open'))return;
   // The same key as everything else that one uses. It is only taken while something shared lies within reach.
   if(e.code==='KeyE'&&t.offers.length){e.preventDefault();e.stopPropagation();act()}else if(e.code==='KeyF'){e.preventDefault();e.stopPropagation();turn(!t.wheel)}else if(e.code==='Escape'&&t.wheel){e.preventDefault();e.stopPropagation();turn(false)}};
  window.addEventListener('keydown',down,true);return()=>window.removeEventListener('keydown',down,true)},[live,t]);// eslint-disable-line react-hooks/exhaustive-deps -- both only read what stands in `t`
 const trade=t.trade();
 return<><div className="tg-side">
  {q&&<Ask key={q.id} t={t}/>}
  {trade&&<TradeTable t={t} id={trade[0]} x={trade[1]}/>}
  {!trade&&<MissionStrip t={t}/>}
 </div>
 {!wheel&&!live.open&&!(trade&&trade[1].stage==='open')&&t.offers.length>0&&<div className="tg-deeds" role="group" aria-label="Within reach" data-testid="tg-deeds">{t.offers.map((o,i)=><button key={o.id} type="button" className={i?undefined:'live-yes'} onClick={e=>{e.currentTarget.blur();void t.take(o)}}>{o.label}{o===first&&<kbd aria-hidden="true">E</kbd>}</button>)}</div>}
 {wheel&&!live.open&&<Wheel live={live} t={t} close={()=>turn(false)}/>}</>;
}
function Ask({t}:{t:Together}){
 const q=t.questions[0],[,tick]=useState(0);useEffect(()=>{const i=window.setInterval(()=>tick(n=>n+1),500);return()=>window.clearInterval(i)},[]);const left=q.until?Math.max(0,Math.ceil((q.until-t.time)/1000)):null;
 return<div className="live-card" role="group" aria-label={q.who+' '+q.text} data-testid="tg-ask"><p><b>{q.who}</b> {q.text}{left!==null&&left<60&&<small> · {left} s</small>}</p><button type="button" className="live-yes" onClick={()=>void t.answer(q,true)}>{q.yes}</button><button type="button" onClick={()=>void t.answer(q,false)}>{q.no}</button></div>;
}
/** Gestures in a ring, and under it what two people can do when somebody stands close. */
function Wheel({live,t,close}:{live:Live;t:Together;close:()=>void}){
 const ring=useRef<HTMLDivElement>(null),near=t.close(),[who,setWho]=useState<string|null>(null),p=near.find(x=>x.id===who)??near[0];
 useEffect(()=>{ring.current?.querySelector('button')?.focus({preventScroll:true})},[]);
 const go=(f:()=>void)=>{close();f()};
 const does=(m:typeof MOVES[number])=>go(()=>{if(m.id==='point'){t.point();return}if(m.act)live.gesture(m.act);live.perform(m.move!)});
 /* Marked as a part of the world, so that the menu sees a window standing open there and leaves Escape to it. */return<div className="nm-scene" style={{display:'contents'}}><div className="tg-wheel" role="dialog" aria-label="Gestures" data-testid="tg-wheel"><button type="button" className="tg-shade" aria-label="Close" tabIndex={-1} onClick={close}/>
  <div className="tg-ring" ref={ring}>{MOVES.map((m,i)=><button key={m.id} type="button" style={{['--a' as string]:i/MOVES.length*360+'deg'}} onClick={()=>does(m)}>{m.icon}<span>{m.name}</span></button>)}<button type="button" className="tg-mid" onClick={close} aria-label="Close"><X/></button></div>
  {p&&<div className="tg-two"><p>{near.length>1?<label>With <select value={p.id} onChange={e=>setWho(e.target.value)}>{near.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>:<>With <b>{p.name}</b>. They are asked first.</>}</p><Two t={t} id={p.id} done={close}/></div>}
  {!p&&<p className="tg-two">Stand close to somebody to dance, hug, trade or give something.</p>}</div></div>;
}
/** What one can ask one person for. Also on their row in the menu. */
export function Two({t,id,done}:{t:Together;id:string;done?:()=>void}){
 const[gift,setGift]=useState(false),bag=t.bag(),ask=(k:DuoKind)=>{done?.();void t.askDuo(id,k)},inGroup=t.group()?.[1].in.includes(id);
 if(gift)return<div className="live-row">{ITEMS.filter(i=>bag[i]).map(i=><button key={i} type="button" onClick={()=>{done?.();void t.askTrade(id,{[i]:1})}}>{ITEM_WORDS[i]} ({bag[i]})</button>)}<button type="button" onClick={()=>setGift(false)}>Back</button></div>;
 return<div className="live-row">{DUOS.map(k=><button key={k} type="button" onClick={()=>ask(k)}>{DUO_WORDS[k].ask}</button>)}{ITEMS.some(i=>bag[i])&&<button type="button" onClick={()=>setGift(true)}><Gift size={16}/>Give</button>}<button type="button" onClick={()=>{done?.();void t.askTrade(id)}}><ArrowLeftRight size={16}/>Trade</button>{!inGroup&&<button type="button" onClick={()=>{done?.();void t.invite(id)}}><Users size={16}/>Invite to my group</button>}</div>;
}
function TradeTable({t,id,x}:{t:Together;id:string;x:Trade}){
 const me=t.alias,mine=x.a!.who===me?x.a!:x.b!,theirs=mine===x.a?x.b!:x.a!,bag=t.bag(),name=t.name(theirs.who);
 const put=(i:Item,by:number)=>{const g:Pile={...mine.gives},n=(g[i]??0)+by;if(n>0)g[i]=n;else delete g[i];void t.wish(id,{do:'offer',gives:g})};
 useEffect(()=>{if(x.stage!=='done'&&x.stage!=='off')return;const h=window.setTimeout(()=>{if(id==='trade:'+me)void t.store?.wish(id,{do:'clear'})},6000);return()=>window.clearTimeout(h)},[id,me,t,x.stage]);
 if(x.stage==='done')return<div className="live-card" role="status" data-testid="tg-trade-done"><p>{x.gift?(mine===x.a?name+' has your '+pileWords(mine.gives).replace(/^1 × /,'')+' now.':'You have '+pileWords(theirs.gives)+' from '+name+'.'):'Done. You gave '+pileWords(mine.gives)+' and have '+pileWords(theirs.gives)+' from '+name+'.'}</p></div>;
 if(x.stage==='off')return<div className="live-card" role="status" data-testid="tg-trade-off"><p>{x.why||'The trade has ended.'} Everybody keeps what they had.</p></div>;
 if(x.stage==='asked')return<div className="live-card"><p>{x.gift?'You hold it out to ':'You asked '}<b>{name}</b>…</p><button type="button" onClick={()=>void t.wish(id,{do:'no'})}>Never mind</button></div>;
 const have=ITEMS.filter(i=>bag[i]);
 return<section className="live-card tg-trade" aria-label={'Trade with '+name} data-testid="tg-trade"><div><h3>You give</h3><ul>{have.map(i=><li key={i}><span>{ITEM_WORDS[i]} <small>{bag[i]}</small></span><button type="button" aria-label={'One '+ITEM_WORDS[i]+' less'} disabled={!mine.gives[i]} onClick={()=>put(i,-1)}>−</button><output>{mine.gives[i]??0}</output><button type="button" aria-label={'One '+ITEM_WORDS[i]+' more'} disabled={(mine.gives[i]??0)>=bag[i]!} onClick={()=>put(i,1)}>+</button></li>)}{!have.length&&<li>Your pockets are empty.</li>}</ul></div>
  <div><h3>{name} gives</h3><ul>{Object.entries(theirs.gives).map(([i,n])=><li key={i}>{n} × {ITEM_WORDS[i as Item]}</li>)}{!Object.keys(theirs.gives).length&&<li className="live-dim">Nothing yet</li>}</ul><p className="live-dim" role="status">{theirs.yes?<><Check size={14}/> {name} agrees</>:name+' is still looking'}</p></div>
  <div className="live-row"><button type="button" className="live-yes" aria-pressed={mine.yes} onClick={()=>void t.wish(id,mine.yes?{do:'unsure'}:{do:'agree',n:x.n})}>{mine.yes?'You agreed. Wait':'Agree'}</button><button type="button" onClick={()=>void t.wish(id,{do:'no'})}>Stop</button></div></section>;
}
function MissionStrip({t}:{t:Together}){
 const on=t.mission();if(!on)return null;const[m,r]=on,me=t.me(),mine=r.team.find(h=>h.who===me.alias&&!h.away),here=r.team.filter(h=>!h.away),thing='mission:'+m.id;if(!mine&&r.stage>=m.stages.length&&!r.helped.includes(me.alias))return null;
 return<section className="live-card tg-mission" aria-label={m.title} data-testid="tg-mission"><p><b><Hammer size={15}/>{m.title}</b><small>{r.stage<0?here.length+' of '+m.most:r.stage<m.stages.length?'Step '+(r.stage+1)+' of '+m.stages.length+': '+m.stages[r.stage].say:'Finished'}</small></p>
  {/* Somebody passing by needs one line; the how belongs to those who take part. */(mine||here.length>0||r.stage>=m.stages.length)&&<p role="status">{hint(m,r,me,t.time,t.name)}</p>}
  {here.length>0&&r.stage<m.stages.length&&<ul>{r.team.map(h=><li key={h.who} data-away={h.away||undefined} data-on={h.on>0||undefined}>{h.who===me.alias?'You':t.name(h.who)}<small>{h.away?'away':m.jobs[h.job]}</small></li>)}</ul>}
  {mine&&r.stage<m.stages.length&&<div className="live-row">{Object.entries(m.jobs).length>1&&Object.entries(m.jobs).filter(([j])=>j!==mine.job).map(([j,l])=><button key={j} type="button" className="live-text" onClick={()=>void t.wish(thing,{do:'job',job:j})}>Change to {l.toLowerCase()}</button>)}<button type="button" className="live-text" onClick={()=>void t.wish(thing,{do:'leave'})}>Step out</button></div>}</section>;
}
// ---- Pages in the menu (live/LivePages.tsx) ----
export function GroupPage({live,t}:{live:Live;t:Together}){
 useTogether(t);const g=t.group()?.[1],id=t.group()?.[0],me=t.alias,peers=live.snap.peers;
 if(!g)return<><h3>Your group</h3><p className="live-dim">Up to eight people who travel together. Everybody is asked, nobody is taken along.</p>{peers.length>0&&<div className="live-row">{peers.slice(0,8).map(p=><button key={p.id} type="button" onClick={()=>void t.invite(p.id)}>Ask {p.name}</button>)}</div>}</>;
 const lead=g.lead===me;
 return<section data-testid="tg-group"><h3>Your group ({g.in.length} of 8)</h3><ul className="live-list">{g.in.map(a=>{const p=peers.find(q=>q.id===a);return<li key={a}><span><b><i data-on/>{a===me?live.snap.name+' (you)':t.name(a)}</b><small>{g.lead===a?'leads':''}{p?(g.lead===a?' · ':'')+placeName(p.place,p):''}</small></span>{p&&placeRoute(p.place)&&<button type="button" onClick={()=>live.travelTo(p)}>Go there</button>}{lead&&a!==me&&<button type="button" onClick={()=>void t.wish(id!,{do:'lead',who:a})}>Let {t.name(a)} lead</button>}</li>})}</ul>
  <div className="live-row"><button type="button" onClick={()=>t.gather()}>Gather here</button>{g.gather&&g.gather.by!==me&&<button type="button" className="live-yes" onClick={()=>live.travel({...g.gather!,label:g.gather!.label})}>Go to the group</button>}{g.gather&&(g.gather.by===me||lead)&&<button type="button" onClick={()=>void t.wish(id!,{do:'off'})}>Take the sign away</button>}{!lead&&<button type="button" aria-pressed={t.follow} onClick={()=>{t.follow=!t.follow;t.changed()}}>{t.follow?'Staying with '+t.name(g.lead!):'Stay with '+t.name(g.lead!)}</button>}<button type="button" className="live-text" onClick={()=>void t.wish(id!,{do:'leave'})}>Leave the group</button></div>
  <h3>Ask somebody along</h3><div className="live-row">{peers.filter(p=>!g.in.includes(p.id)).slice(0,8).map(p=><button key={p.id} type="button" disabled={(g.asked[p.id]??0)>t.time} onClick={()=>void t.invite(p.id)}>{(g.asked[p.id]??0)>t.time?'Asked '+p.name:'Ask '+p.name}</button>)}{peers.every(p=>g.in.includes(p.id))&&<p className="live-dim">Everybody here is with you.</p>}</div>
  <h3>Travel together</h3>{g.trip&&!g.trip.gone?<p role="status"><b>{g.trip.label}</b>: {g.trip.ready.map(t.name).join(', ')} ready. {(g.trip.by===me||lead)&&<button type="button" onClick={()=>void t.wish(id!,{do:'off'})}>Call it off</button>}</p>:<div className="live-row">{TRIPS.map(q=><button key={q.label} type="button" onClick={()=>void t.trip({place:q.place,x:q.x,y:q.y,z:q.z},q.label)}>{q.label}</button>)}</div>}</section>;
}
/** Where a group can go in one step. The heights are found on arriving. */
export const TRIPS=[{label:'The Sanctuary',place:'sanctuary',x:0,y:0,z:62},{label:'Together Meadow',...MEADOW_GATE},{label:'Lemuria Village',place:'earth',x:14,y:0,z:-21},{label:'Skysea',place:'skysea',x:0,y:0,z:0},{label:'Lyra',place:'lyra',x:0,y:0,z:226},{label:'The Infinite Dream',place:'infinite-dream',x:0,y:0,z:14},...(isBuilt('celestial')?[{label:'The Celestial Kingdom',place:'celestial-kingdom',x:-34,y:0,z:223}]:[]),...(isBuilt('star-calendar')?[{label:'The Lost Star Calendar',place:'star-calendar',x:0,y:2.3,z:256}]:[]),{label:'Living Gardens',place:'world:living-gardens',x:0,y:0,z:27},{label:'Oak Court',place:'house:residence-01-oak-court',x:0,y:0,z:12}];
export function PocketPage({t}:{t:Together}){useTogether(t);const b=t.bag();return<><h3>Your pockets</h3><p data-testid="tg-bag">{pileWords(b)}</p><p className="live-dim">Small things to give and to trade in this world. They have no value outside it.</p></>}
export function MeadowPage({live,t}:{live:Live;t:Together}){useTogether(t);return<><h3>Together Meadow</h3><p>A stone for two, a gate, seats, lamps, beds to plant and soft ground to dig. Three things to do together: raise a barn, turn two keys, and a bucket line.</p><div className="live-row"><button type="button" className="live-yes" onClick={()=>live.travel({place:MEADOW_GATE.place,x:MEADOW_GATE.x,z:MEADOW_GATE.z,label:'the Together Meadow'})}><Lightbulb size={16}/>Go to the meadow</button></div></>}
