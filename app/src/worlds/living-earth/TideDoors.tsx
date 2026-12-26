// The way from Living Earth into Skysea: standing doors, what each one asks, and the walk back out.
// LivingEarth.tsx holds only small hooks into this file; positions and rules are in ../skysea/tide-doors.ts.
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {useFrame} from '@react-three/fiber';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import type {Live} from '../../multiplayer/live/live';
import {SKYSEA} from '../../multiplayer/live/places';
import {readRun} from '../skysea/calls';
import {buildTideDoor} from '../skysea/door';
import {answeredCalls,backFrom,callAt,CALLING,doorFor,doorNear,DOORS,doorState,nextDoor,outOf,todayInSkysea,type Door} from '../skysea/tide-doors';
import type {CallId} from '../skysea/plan';
import {browserSkysea} from '../skysea/account';
import type {Ground} from './terrain';

type P={x:number;z:number};
export type Tides=ReturnType<typeof useTides>;
export function useTides(o:{/** Whose progress the doors show. */scope:string;revision:number;at:P;walking:boolean;live:Live|null;tabs:boolean;/** The doors call only once the first quest is done. */calls:boolean;say:(t:string)=>void;save:()=>void}){
 const go=useNavigate(),{state,pathname}=useLocation(),done=useMemo(()=>answeredCalls(browserSkysea(o.scope)),[o.scope,o.revision]),[way,setWay]=useState<CallId|null>(null),[hidden,setHidden]=useState<CallId|null>(null);
 const [back]=useState(()=>backFrom(state)),returned=useRef(false),here=o.walking?doorNear(o.at):null,calling=o.walking&&o.calls?doorNear(o.at,CALLING):null,called=useRef<CallId|null>(null),{say}=o;
 /** Friends already in Skysea, and the call they are answering. */
 const peers=o.live?.inside?o.live.snap.peers.filter(p=>p.place===SKYSEA).map(p=>({name:p.name,call:p.run?readRun(p.run)?.call??null:null})):[];
 useEffect(()=>{if(!calling){called.current=null;return}if(called.current===calling.id)return;called.current=calling.id;const s=doorState(calling,done),c=callAt(calling);if(s==='open')say('The tide door hums. Skysea is asking for you: '+c.title+'.')},[calling,done,say]);
 useEffect(()=>{if(way&&here?.id===way)setWay(null);if(!here)setHidden(null)},[here,way]);
 const latest=useRef(o);latest.current=o;
 const since=useRef(0),up=here&&hidden!==here.id?here.id:null;useEffect(()=>{since.current=up?performance.now():0},[up]);
 const enter=useCallback((d:Door)=>{const s=doorState(d,done),c=callAt(d);if(s==='waiting'){latest.current.say(`This door wakes once ${c.after} other calls are answered.`);return}latest.current.save();go('/worlds/skysea?call='+d.id,{state:{through:{door:d.id,tabs:latest.current.tabs}}})},[done,go]);
 /** The door someone has just come out of, once. */
 const takeBack=useCallback(()=>{if(!back||returned.current)return null;returned.current=true;go(pathname,{replace:true,state:null});const d=doorFor(back.door)!;return{...outOf(d),tabs:back.tabs,line:back.answered?'Back in Lemuria. Answered: '+callAt(doorFor(back.answered)!).title+'. '+callAt(doorFor(back.answered)!).learned:'Back in Lemuria.'}},[back,go,pathname]);
 const shown=here&&hidden!==here.id?here:null,wayTo=doorFor(way);
 return{scope:o.scope,done,here,shown,/** The use key was meant for something else when the door's card has only just come up. */justCame:()=>since.current>0&&performance.now()-since.current<700,peers,enter,takeBack,coming:Boolean(back)&&!returned.current,hide:()=>setHidden(here?.id??null),show:(id:CallId)=>setWay(id),
  goal:wayTo?{x:wayTo.x,z:wayTo.z,label:'Tide door: '+callAt(wayTo).title}:null,
  target:here?{kind:'tide' as const,id:here.id,label:doorState(here,done)==='waiting'?'Listen at the door':'Enter Skysea',detail:callAt(here).title+(doorState(here,done)==='answered'?' · answered':'')}:null};
}
export function TideCard({tides,useKey}:{tides:Tides;/** What to press, where there are keys. */useKey?:string|null}){
 const d=tides.shown;if(!d)return null;const c=callAt(d),s=doorState(d,tides.done),same=tides.peers.filter(p=>p.call?.id===c.id);
 return<section className="earth-tide" aria-label={'Tide door: '+c.title} data-testid="tide-card"><p className="earth-dim">A call from Skysea{s==='answered'?' · answered':''}</p><h2>{c.title}</h2><p>{c.why}</p>
  {tides.peers.length>0&&<p data-testid="tide-peers">{same.length?same.map(p=>p.name).join(', ')+(same.length===1?' is':' are')+' answering this now. Go in and help.':tides.peers.map(p=>p.name).join(', ')+(tides.peers.length===1?' is':' are')+' in Skysea now.'}</p>}
  {s==='waiting'?<p>This door wakes once {c.after} other calls are answered.</p>:<div className="earth-row"><button type="button" className="earth-main" onClick={()=>tides.enter(d)}>{useKey&&<kbd aria-hidden="true">{useKey}</kbd>}{s==='answered'?'Go in again':'Enter the mission'}</button><button type="button" onClick={tides.hide}>Not now</button></div>}
 </section>;
}
/** For the Journal: every call, whether it is answered, and the way there. */
export function TideJournal({tides,close}:{tides:Tides;close:()=>void}){
 const next=nextDoor(tides.done);
 return<><h3>Calls from Skysea</h3><p className="earth-dim">{DOORS.length} tide doors stand around the village. Each leads to one mission in Skysea, alone or together, and brings you back to the same spot. {tides.done.length} of {DOORS.length} answered. Completed calls can be kept in your account practice save; daily tasks stay on this device. Play only, no points or rewards.</p><p><Link to="/worlds/masterworks?space=temple-of-resonance">Visit the Temple of Resonance</Link> · virtual concept, not placed on the land.</p>
  <ul className="earth-list" data-testid="tide-journal">{DOORS.map(d=>{const c=callAt(d),s=doorState(d,tides.done);return<li key={d.id} data-state={s}><span><b>{s==='answered'?'✓ ':''}{c.title}</b><small>{s==='waiting'?'Wakes once '+c.after+' others are answered':d.near[0].toUpperCase()+d.near.slice(1)}{d===next?' · next':''}</small></span><button type="button" onClick={()=>{tides.show(d.id);close()}}>Show the way<span className="sr-only"> to {c.title}</span></button></li>})}</ul>
  <h4>Today in Skysea</h4><ul className="earth-list" data-testid="tide-today">{todayInSkysea(browserSkysea(tides.scope)).map(t=><li key={t.id}><span>{t.done?'✓ ':''}{t.text}</span></li>)}</ul></>;
}
export function TideDoorsView({ground,at,done}:{ground:Ground;at:P;done:readonly CallId[]}){
 return<>{DOORS.filter(d=>Math.hypot(d.x-at.x,d.z-at.z)<420).map(d=><OneDoor key={d.id} d={d} ground={ground} at={at} answered={done.includes(d.id)} open={doorState(d,done)!=='waiting'}/>)}</>;
}
function OneDoor({d,ground,at,answered,open}:{d:Door;ground:Ground;at:P;answered:boolean;open:boolean}){
 const door=useMemo(()=>buildTideDoor({answered,open}),[answered,open]),now=useRef(at);now.current=at;
 useEffect(()=>()=>door.dispose(),[door]);
 // The land under a door can still be arriving, so its height is read again as the player comes closer.
 const y=Math.min(ground.height(d.x,d.z),ground.height(d.x+Math.cos(d.yaw)*.8,d.z-Math.sin(d.yaw)*.8),ground.height(d.x-Math.cos(d.yaw)*.8,d.z+Math.sin(d.yaw)*.8));
 useFrame(({clock})=>door.tick(clock.elapsedTime,Math.max(0,1-Math.max(0,Math.hypot(d.x-now.current.x,d.z-now.current.z)-3)/13)));
 return<primitive object={door.root} position={[d.x,Number.isFinite(y)?y:0,d.z]} rotation={[0,d.yaw,0]} dispose={null}/>;
}
