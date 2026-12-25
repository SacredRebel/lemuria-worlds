// The first chapter's own sheets: how to arrive, the guided visit, playing an instrument, sitting together, and the
// journal of architectural discoveries. Plain buttons, so keyboard, touch, gamepad and readers all work.
import {useEffect,useRef,useState} from 'react';
import {breathAt,breathStart,PACES} from '../../masterworks/sanctuary';
import {CHAMBERS,DISCOVERIES,ECHO,OPENS,phrase,seat,SIGHTS,SIT_BREATHS,thing,TOUR} from './arrival';
import {Speech} from './Speech';
import {strike} from './tones';
import {Go} from './TalePanels';
import type {TaleGame} from './useTale';
type P={game:TaleGame;volume:number;reduced:boolean};

export function Arrive({game}:{game:TaleGame}){return<Speech id="tale-arrive" close={()=>game.begin('village')} name="How would you like to arrive?" role="Arrival in Lemuria" text={['Every way leads to the same land, and you can change your mind at any time in the menu, under Map, Travel.']} note="A game on a proposal: not surveyed, acquired or entitled, and nothing here is built."
 answers={[{icon:'journey',name:'Through the main gateway',line:'The first chapter, about half an hour',run:()=>game.begin('gate')},{icon:'sound',name:'Begin in the village',line:'The Listening Land, the long story',run:()=>game.begin('village')},{icon:'people',name:'With a guide',line:TOUR.length+' stops, no quests',run:()=>game.begin('guide')},{icon:'foot',name:'On my own',line:'Explore freely, no markers',run:()=>game.begin('free')},{icon:'wing',name:'From the air first',line:'A slow flight over the land',run:()=>game.begin('air')}]}/>}

export function Visit({game}:{game:TaleGame}){const n=Math.max(1,game.tale.tour),s=TOUR[n-1],last=n===TOUR.length;return<Speech id="tale-tour" node={s.id} close={game.close} name={s.name} role={'Guided visit · '+n+' of '+TOUR.length} text={[s.say]}
 answers={[{icon:last?'check':'journey',name:last?'Finish the visit':'Next: '+TOUR[n].name,run:game.visit.next},{icon:'foot',name:'Look around here first',run:game.close},...(last?[]:[{icon:'out',name:'End the visit',run:game.visit.end}])]}/>}

/** Gongs, bowls, chimes and water. Listening back is optional and can always be read instead of heard. */
export function Instrument({game,volume,reduced,id}:P&{id:string}){
 const k=thing(id),[lit,setLit]=useState<number|null>(null),[seed,setSeed]=useState(()=>Date.now()%9973),[line,setLine]=useState<number[]|null>(null),[msg,setMsg]=useState(''),[show,setShow]=useState(false),timers=useRef<number[]>([]);
 useEffect(()=>()=>timers.current.forEach(t=>window.clearTimeout(t)),[]);
 if(!('voice'in k))return null;const goal=phrase(k.notes.length,seed);
 const ring=(i:number)=>{strike(k.voice,k.notes[i].pitch,volume);game.ripple(k.x,k.z);setLit(i);timers.current.push(window.setTimeout(()=>setLit(v=>v===i?null:v),420))};
 const hear=()=>{setLine([]);setMsg('Listen: four notes.');goal.forEach((i,n)=>timers.current.push(window.setTimeout(()=>{ring(i);if(n===3)setMsg('Now you.')},n*(reduced?900:720)+200)))};
 const play=(i:number)=>{ring(i);game.rung(k.id);if(!line)return;const next=[...line,i];
  if(goal[next.length-1]!==i){setLine([]);setMsg('Nearly. The room is patient: start again from the first note, or hear it once more.');return}
  if(next.length===4){setLine(null);setShow(false);setSeed(seed+31);setMsg('That was it, all four. The room holds the last note a little longer than it needs to.');game.rung(ECHO)}else{setLine(next);setMsg(next.length+' of 4.')}};
 return<div data-testid="tale-play" data-thing={k.id}><p>{k.what}</p><div className="tale-ring" role="group" aria-label={k.name}>{k.notes.map((n,i)=><button key={n.id} type="button" data-lit={lit===i||undefined} style={{['--n' as string]:n.colour,['--s' as string]:String(1-.1*i)}} onClick={()=>play(i)}><i/>{n.name}</button>)}</div>
  <p role="status" className="tale-phrase">{msg}</p>
  {k.echo&&<div className="earth-row"><button type="button" onClick={hear}>{line?'Hear it again':'Let the room play four notes'}</button>{line&&<button type="button" aria-pressed={show} onClick={()=>setShow(!show)}>Show me the order</button>}</div>}
  {k.echo&&line&&show&&<p data-testid="tale-order">{goal.map(i=>k.notes[i].name).join(' · ')}</p>}
  <Go on={game.close}>Step away</Go><p className="earth-dim">Made in your browser from simple tones. A place to listen, with no claim about health.</p></div>;
}

/** Six slow breaths. Beside somebody else, everybody follows the clock, so all keep the same time and nothing personal is sent. */
export function Sitting({game,reduced,id}:P&{id:string}){
 const s=seat(id),[from,setFrom]=useState<number|null>(null),[now,setNow]=useState(0),[done,setDone]=useState(false),company=useRef(false),ended=useRef(false),beside=game.beside;
 if(from!==null&&beside)company.current=true;
 const {rest}=game,leave=useRef(rest);leave.current=rest;
 useEffect(()=>{leave.current(id);return()=>leave.current(null)},[id]);
 useEffect(()=>{if(from===null||done)return;const t=window.setInterval(()=>setNow(Date.now()),reduced?500:60);return()=>window.clearInterval(t)},[from===null,done,reduced]);// eslint-disable-line react-hooks/exhaustive-deps -- starts once
 const b=from===null?null:breathAt(Math.max(0,now-from)/1000,'even'),first=useRef(0);
 useEffect(()=>{if(b&&!ended.current&&b.count-first.current>=SIT_BREATHS){ended.current=true;setDone(true);game.sat(id,company.current)}});
 const start=()=>{const t=Date.now(),at=breathStart(t,beside>0);first.current=t-at>(PACES.even.in*500)?1:0;setNow(t);setFrom(at)},left=b?Math.max(0,SIT_BREATHS-(b.count-first.current)):SIT_BREATHS;
 return<div data-testid="tale-sit" data-seat={id}><p>You sit down in {s.name}. {done?'':'Follow the circle, or only watch it. You can get up whenever you like.'}</p>
  <div className="tale-breath" aria-hidden="true"><i style={{transform:'scale('+(reduced?.7:b&&!done?.4+.6*b.fill:.4)+')'}}/><b>{done?'':b?b.count<first.current?'Wait for the next breath in':b.word:'Ready when you are'}</b></div>
  <p role="status">{done?'Six breaths. Nothing else was needed.':b?left+(left===1?' breath':' breaths')+' to go.':'About a minute.'}</p>
  <p data-testid="tale-beside">{beside?beside+(beside===1?' traveller sits':' travellers sit')+' here with you, breathing to the same clock.':'You are alone here. Somebody who shares this land with you can sit down beside you: Journey, People, Play together.'}</p>
  {done?<Go first on={game.close}>Get up</Go>:from===null?<Go first on={start}>Begin</Go>:<button type="button" onClick={game.close}>Get up early</button>}<p className="earth-dim">A pause in a game. Rest, not treatment.</p></div>;
}

/** The journal of buildings and gardens found, and what finding them opened. */
export function Discoveries({game,go}:{game:TaleGame;go:(x:number,z:number,name:string)=>void}){
 const have=game.tale.sights,hidden=SIGHTS.filter(s=>s.hidden),next=OPENS.find(o=>game.found<o.at),open=DISCOVERIES.filter(s=>!s.hidden);
 return<div data-testid="tale-discoveries"><p><b>{game.found} of {DISCOVERIES.length}</b> places found. {next?'At '+next.at+' a new colour opens on the drawing board.':'Every colour on the drawing board is open.'}</p>
  <h3>The seven chambers</h3><p>{CHAMBERS.map(c=>SIGHTS.find(s=>s.id===c)!.name.replace(' Chamber','')+(have.includes(c)?' ✓':'')).join(' · ')}</p>
  <h3>Buildings and gardens</h3><ul className="earth-list">{open.map(s=>have.includes(s.id)?<li key={s.id}><span>{s.name}<small>{s.lore}</small></span><button type="button" onClick={()=>go(s.x,s.z,s.name)}>Go<span className="sr-only"> back to {s.name}</span></button></li>:<li key={s.id}><span className="earth-dim">{CHAMBERS.includes(s.id as never)||s.id==='temple'?'Somewhere on the humming hill':s.name}<small>Not visited yet</small></span></li>)}</ul>
  <h3>Hidden sanctuaries</h3><ul className="earth-list">{hidden.map(s=>have.includes(s.id)?<li key={s.id}><span>{s.name}<small>{s.lore}</small></span><button type="button" onClick={()=>go(s.x,s.z,s.name)}>Go<span className="sr-only"> back to {s.name}</span></button></li>:<li key={s.id}><span>Not on the map<small>{s.hidden}</small></span></li>)}</ul>
  <p className="earth-dim">Concept buildings on a proposed site. The notes describe the models in this game, not finished architecture.</p></div>;
}
