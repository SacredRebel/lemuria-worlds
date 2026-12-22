// The community dashboard: one simulated village, why its stores rise and fall, and the choices behind it.
import {useState} from 'react';
import {advice,aims,balanced,CHOICES,flows,homes,room,stageOf,STEADY_DAYS,STEADY_PEOPLE,WORKS,strength,type ChoiceId,type Civic,type Day,type WorkId} from './civic';
import type {Garden} from './garden';

const STORES=[{id:'water',label:'Water'},{id:'energy',label:'Energy'},{id:'food',label:'Food'}] as const;
const SCORES=[{id:'soil',label:'Soil'},{id:'life',label:'Wildlife'},{id:'learning',label:'Learning'},{id:'making',label:'Making'},{id:'together',label:'Togetherness'}] as const;
const signed=(v:number)=>(v>0?'+':v<0?'−':'±')+Math.abs(Math.round(v*10)/10);

function Trend({days,k,label}:{days:readonly Day[];k:'water'|'energy'|'food'|'life'|'people';label:string}){
 const [at,setAt]=useState<number|null>(null),W=200,H=44,most=Math.max(1,...days.map(d=>d[k])),x=(i:number)=>days.length<2?W/2:4+i/(days.length-1)*(W-8),y=(v:number)=>H-4-v/most*(H-10),i=at??days.length-1,d=days[i];
 return<figure className="earth-trend"><figcaption><span>{label}</span><b>{Math.round(d[k]*10)/10}</b><small>day {d.day}</small></figcaption>
  <svg viewBox={'0 0 '+W+' '+H} preserveAspectRatio="none" aria-hidden="true" onPointerMove={e=>{const b=e.currentTarget.getBoundingClientRect();setAt(Math.max(0,Math.min(days.length-1,Math.round((e.clientX-b.left)/b.width*(days.length-1)))))}} onPointerLeave={()=>setAt(null)}>
   <line x1={0} x2={W} y1={H-4} y2={H-4} className="earth-axis"/><polyline points={days.map((q,n)=>x(n)+','+y(q[k])).join(' ')} className="earth-line"/>{at!==null&&<line x1={x(i)} x2={x(i)} y1={2} y2={H-4} className="earth-cross"/>}</svg></figure>;
}
export function Community({civic,garden,choose,go}:{civic:Civic;garden:Garden;choose:(k:ChoiceId,v:string)=>void;go:(id:WorkId)=>void}){
 const f=flows(civic,garden,garden.day+1),cap=room(civic),aim=aims(civic,garden);
 return<><p className="earth-note"><b>Simulation.</b> A teaching model with invented numbers. It measures nothing on the real land and promises no yield, supply or savings.</p>
  <p data-testid="earth-advice">{advice(civic,garden)}</p>
  <p data-testid="earth-people"><b>{civic.people}</b> of {homes(civic)} places to live are taken. {balanced(civic)?'In balance for '+civic.steady+' days.':'Needs met for '+civic.steady+' of '+STEADY_DAYS+' days running, with '+STEADY_PEOPLE+' people as the aim.'}</p>
  <h3>Stores</h3>{STORES.map(s=>{const net=f[s.id].reduce((a,b)=>a+b.amount,0),met=civic.met[s.id];return<details key={s.id} className="earth-store"><summary><span>{s.label}</span><b>{Math.round(civic.stores[s.id])} of {cap[s.id]}</b><i><em style={{width:civic.stores[s.id]/cap[s.id]*100+'%'}}/></i><small>{met<1?'⚠ '+Math.round(met*100)+'% of need met today':'Needs met'} · {signed(net)} tomorrow</small></summary><ul>{f[s.id].map(l=><li key={l.label}>{l.label} <b>{signed(l.amount)}</b></li>)}</ul></details>})}
  <h3>The land and its people</h3><ul className="earth-scores">{SCORES.map(s=>{const v=civic[s.id],to=aim[s.id];return<li key={s.id}><span>{s.label}</span><i role="img" aria-label={Math.round(v)+' of 100'}><em style={{width:v+'%'}}/></i><small>{Math.round(v)} {to-v>2?'↑ rising':to-v<-2?'↓ falling':'→ steady'}</small></li>})}</ul>
  {civic.history.length>1&&<><h3>Last {civic.history.length} days</h3><div className="earth-trends">{([['water','Water kept'],['energy','Energy kept'],['food','Food kept'],['life','Wildlife'],['people','People']] as const).map(([k,l])=><Trend key={k} days={civic.history} k={k} label={l}/>)}</div>
   <details><summary>Show as a table</summary><div className="earth-table"><table><thead><tr><th>Day</th><th>Water</th><th>Energy</th><th>Food</th><th>Wildlife</th><th>People</th></tr></thead><tbody>{civic.history.slice().reverse().map(d=><tr key={d.day}><td>{d.day}</td><td>{Math.round(d.water)}</td><td>{Math.round(d.energy)}</td><td>{Math.round(d.food)}</td><td>{Math.round(d.life)}</td><td>{d.people}</td></tr>)}</tbody></table></div></details></>}
  <h3>Choices</h3>{(Object.keys(CHOICES) as ChoiceId[]).map(k=><fieldset key={k}><legend>{CHOICES[k].ask}</legend><div className="earth-choices">{CHOICES[k].options.map(o=><button key={o.id} type="button" data-choice={k+'-'+o.id} aria-pressed={civic.choices[k]===o.id} onClick={()=>choose(k,o.id)}><b>{o.label}</b><small>{o.effect}</small></button>)}</div></fieldset>)}
  <h3>Projects</h3><p className="earth-dim">Each takes three visits, a day apart. Rest at the garden bench to bring the next morning.</p><ul className="earth-list">{WORKS.map(w=>{const n=stageOf(civic,w.id);return<li key={w.id} data-work={w.id} data-stage={n}><span>{n===3?'✓ ':''}{w.name}<small>{n===3?(w.grows&&strength(civic,w.id)<1?'Planted, '+Math.round(strength(civic,w.id)*100)+'% grown':w.why):'Next: '+w.stages[n].toLowerCase()+' ('+(n+1)+' of 3)'}</small></span><button type="button" onClick={()=>go(w.id)}>Go<span className="sr-only"> to {w.name}</span></button></li>})}</ul></>;
}
