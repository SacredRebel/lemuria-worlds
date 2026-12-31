// The masterplan in the menu: the twenty districts, whether each is recorded land, a proposal or the game's own, what the
// recorded ground says there, and how its buildings are reached.
import {useMemo,useState} from 'react';
import type {Ground} from '../terrain';
import {STANDING,type District,type Standing} from './plan';
import {Net} from './route';
type P={x:number;z:number};
const HARMONY:Record<keyof District['harmony'],string>={backing:'higher land behind',facing:'opens away from the ridge',sun:'winter sun',water:'clear of drainage',approach:'an open approach',gentle:'gentle ground',wayOut:'a second way out'};
const long=(m:number)=>m>950?(m/1000).toFixed(1)+' km':Math.round(m/10)*10+' m';
export function PlanSheet({ground,at,travel}:{ground:Ground;at:P;travel:(x:number,z:number,name:string,to?:P)=>void}){
 const m=ground.world.masterplan,[show,setShow]=useState<Standing|'all'>('all'),net=useMemo(()=>new Net(ground.world),[ground]),far=useMemo(()=>{const s=net.nearest(at);return s<0?null:net.from(s).far},[net,at.x,at.z]);// eslint-disable-line react-hooks/exhaustive-deps -- the place, not the object
 if(!m)return<p>This land file has no masterplan yet.</p>;const by=m.access.filter(a=>a.by==='path').length;
 const walk=(d:District)=>{const n=net.nearest(d.at),v=n<0||!far?Infinity:far[n];return Number.isFinite(v)?long(v)+' on foot by paths':'no path from here: use Go there'};
 return<div className="earth-plan"><p>{m.note}</p><p className="earth-dim">The land records add up to {m.acres.recorded.toLocaleString('en-US')} acres, not the often quoted {m.acres.brief.toLocaleString('en-US')}. {by} of {m.access.length} buildings are reached by a path; the others stand on ground too steep or too far for one and are shown in an explorer.</p>
  <div className="earth-row" role="group" aria-label="Show districts">{(['all','recorded','proposal','game'] as const).map(k=><button key={k} type="button" aria-pressed={show===k} onClick={()=>setShow(k)}>{k==='all'?'All':STANDING[k]}</button>)}</div>
  <ul className="earth-list" data-testid="earth-districts">{m.districts.filter(d=>show==='all'||d.standing===show).map(d=><li key={d.id}><span><b>{d.n}. {d.name}</b><small>{STANDING[d.standing]} · {walk(d)}</small><small>Slope {d.reading.slope}%, about {Math.round(d.reading.winterSun)} h of midwinter sun; {(Object.keys(HARMONY) as (keyof typeof HARMONY)[]).filter(k=>d.harmony[k]).map(k=>HARMONY[k]).join(', ')}</small></span><button type="button" onClick={()=>travel(d.at.x,d.at.z,d.name,d.at.to)}>Go<span className="sr-only"> to {d.name}</span></button></li>)}</ul>
  <h3>Reached through an explorer</h3><ul>{m.access.filter(a=>a.by==='explorer').map(a=><li key={a.id}>{a.name}: {m.explorers.find(e=>e.id===a.via)?.name}</li>)}</ul></div>;
}
