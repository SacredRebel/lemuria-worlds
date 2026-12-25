// The field lab: what the ground under your feet would carry and why, how the plots are doing, and three small models of
// water, energy and living land. Every number that goes into a model is listed with where it comes from.
import {fill} from '../../../game/new-menu/look';
import {useMemo,useState,type ReactNode} from 'react';
import {BIOME_NAMES,readSite,SOILS,SOURCES,type Site} from './ecology';
import {CARES,COVERS,energyAssumptions,energyYear,LAB_NOTE,landAssumptions,landYears,RAIN_YEARS,SOIL_GROUPS,waterAssumptions,waterYear,type Assumption,type Care,type Cover,type EnergyIn,type Soil,type WaterIn,type Year} from './models';
import {CROPS,PLOT_NAMES,PLOT_NOTES,PLOTS,plotState,type Patch,type PlotId} from './plots';

/** One hue for each part, always in this order. Checked for colour-blind readers against the sheet behind it. */
const HUES=['#5a9df0','#d8792f','#1fa97a'];
const BASIS={published:'Published',derived:'Worked out',assumed:'Assumption'} as const;
type Row={at:string;v:readonly number[]};
function Stack({title,unit,parts,rows,first}:{title:string;unit:string;parts:readonly string[];rows:readonly Row[];/** Heading of the first column. */first:string}){
 const [on,setOn]=useState<number|null>(null),W=420,H=150,L=34,B=20,most=Math.max(1e-6,...rows.map(r=>r.v.reduce((a,b)=>a+b,0))),raw=most/3,mag=10**Math.floor(Math.log10(raw)),step=[1,2,5,10].map(k=>k*mag).find(k=>k>=raw)!,top=Math.ceil(most/step)*step,y=(v:number)=>8+(1-v/top)*(H-B-8),w=(W-L)/rows.length,bar=Math.min(20,w*.62),say=(v:number)=>v>=20?Math.round(v).toLocaleString('en-US'):Math.round(v*10)/10;
 return<figure className="earth-chart"><figcaption><b>{title}</b> <small>{unit}</small><ul>{parts.map((p,i)=><li key={p}><i style={{background:HUES[i]}}/>{p}</li>)}</ul></figcaption>
  <svg viewBox={'0 0 '+W+' '+H} role="img" aria-label={title+', '+unit+'. The same numbers are in the table below.'} onPointerLeave={()=>setOn(null)}>
   {Array.from({length:Math.round(top/step)+1},(_,i)=>i*step).map(t=><g key={t}><line x1={L} x2={W} y1={y(t)} y2={y(t)} className="earth-axis"/><text x={L-5} y={y(t)+3.5} textAnchor="end">{say(t)}</text></g>)}
   {rows.map((r,i)=>{let base=0;return<g key={r.at} opacity={on===null||on===i?1:.55} onPointerEnter={()=>setOn(i)} onPointerDown={()=>setOn(i)}><rect x={L+i*w} y={0} width={w} height={H} fill="transparent"/>
    {r.v.map((v,k)=>{const y0=y(base),y1=y(base+=v),h=y0-y1-(k<r.v.length-1?2:0);return h>.4?<rect key={k} x={L+i*w+(w-bar)/2} y={y1+(k<r.v.length-1?2:0)} width={bar} height={h} rx={Math.min(2,h/2)} fill={HUES[k]}/>:null})}
    <text x={L+(i+.5)*w} y={H-6} textAnchor="middle">{r.at}</text></g>})}</svg>
  <p className="earth-read" aria-live="off">{on===null?'Point at a month to read it.':rows[on].at+': '+parts.map((p,k)=>p.toLowerCase()+' '+say(rows[on].v[k])).join(', ')+' '+unit.split(' ')[0]}</p>
  <details><summary>Show as a table</summary><div className="earth-table"><table><thead><tr><th>{first}</th>{parts.map(p=><th key={p}>{p}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.at}><td>{r.at}</td>{r.v.map((v,k)=><td key={k}>{say(v)}</td>)}</tr>)}</tbody></table></div></details></figure>;
}
function Line({label,values}:{label:string;values:readonly number[]}){
 const [on,setOn]=useState<number|null>(null),W=200,H=52,n=values.length-1,x=(i:number)=>4+i/n*(W-8),y=(v:number)=>H-4-v/100*(H-10),i=on??n;
 return<figure className="earth-trend"><figcaption><span>{label}</span><b>{Math.round(values[i])}</b><small>year {i}</small></figcaption><svg viewBox={'0 0 '+W+' '+H} preserveAspectRatio="none" aria-hidden="true" onPointerMove={e=>{const b=e.currentTarget.getBoundingClientRect();setOn(Math.max(0,Math.min(n,Math.round((e.clientX-b.left)/b.width*n))))}} onPointerLeave={()=>setOn(null)}><line x1={0} x2={W} y1={H-4} y2={H-4} className="earth-axis"/><polyline points={values.map((v,k)=>x(k)+','+y(v)).join(' ')} className="earth-line"/>{on!==null&&<line x1={x(i)} x2={x(i)} y1={2} y2={H-4} className="earth-cross"/>}</svg></figure>;
}
const Assumed=({list}:{list:readonly Assumption[]})=><details className="earth-assumed" open><summary>What this assumes ({list.filter(a=>a.basis==='assumed').length} of {list.length} are assumptions)</summary><ul>{list.map(a=><li key={a.id} data-basis={a.basis}><b>{a.label}:</b> {a.value} <small><em>{BASIS[a.basis]}.</em> {a.from}.</small></li>)}</ul></details>;
function Pick<T extends string>({label,value,of,set}:{label:string;value:T;of:readonly(readonly[T,string])[];set:(v:T)=>void}){return<label>{label} <select value={value} onChange={e=>set(e.target.value as T)}>{of.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>}
const Slide=({label,value,min,max,step,unit,set}:{label:string;value:number;min:number;max:number;step:number;unit:string;set:(v:number)=>void})=><label>{label} <input type="range" style={fill(value,min,max)} min={min} max={max} step={step} value={value} onChange={e=>set(Number(e.target.value))}/> <small>{value.toLocaleString('en-US')} {unit}</small></label>;
const Facts=({of}:{of:readonly(readonly[string,string])[]})=><dl className="earth-facts">{of.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
const YEARS=(Object.keys(RAIN_YEARS) as Year[]).map(k=>[k,RAIN_YEARS[k].label] as const);

function Water(){
 const [q,set]=useState<WaterIn>({year:'usual',cover:'grazed',soil:'C',roof:200,tank:40,beds:150,mulch:false}),r=useMemo(()=>waterYear(q),[q]),up=(p:Partial<WaterIn>)=>set(o=>({...o,...p}));
 return<><div className="earth-form"><Pick label="Year" value={q.year} of={YEARS} set={year=>up({year})}/><Pick label="Ground cover" value={q.cover} of={(Object.keys(COVERS) as Cover[]).map(k=>[k,COVERS[k].label] as const)} set={cover=>up({cover})}/><Pick label="Soil" value={q.soil} of={(Object.keys(SOIL_GROUPS) as Soil[]).map(k=>[k,k+': '+SOIL_GROUPS[k]] as const)} set={soil=>up({soil})}/>
   <Slide label="Roof" value={q.roof} min={0} max={1000} step={50} unit="m²" set={roof=>up({roof})}/><Slide label="Tank" value={q.tank} min={0} max={200} step={10} unit="m³" set={tank=>up({tank})}/><Slide label="Watered beds" value={q.beds} min={0} max={600} step={50} unit="m²" set={beds=>up({beds})}/><label className="earth-check"><input type="checkbox" checked={q.mulch} onChange={e=>up({mulch:e.target.checked})}/>Mulch the beds</label></div>
  <p data-testid="lab-water">Of {Math.round(r.rain)} mm of rain, about {Math.round(r.runs)} mm runs off and {Math.round(r.soaks)} mm soaks in. The tank gives {q.beds?Math.round(r.covered*100)+'% of what the beds ask for':'no water: there are no beds'}.</p>
  <Stack title="Where the rain goes" unit="mm a month" first="Month" parts={['Runs off','Soaks past the roots','Stays for plants']} rows={r.months.map(m=>({at:m.month,v:[m.runs,Math.min(m.deep,m.soaks),Math.max(0,m.soaks-m.deep)]}))}/>
  <Stack title="Water for the beds" unit="m³ a month" first="Month" parts={['From the tank','Still missing']} rows={r.months.map(m=>({at:m.month,v:[m.met,Math.max(0,m.need-m.met)]}))}/>
  <Facts of={[['Caught from the roof',Math.round(r.caught)+' m³'],['Spilled from a full tank',Math.round(r.spilled)+' m³'],['Used by plants',Math.round(r.plants)+' mm'],['Sinks deep',Math.round(r.deep)+' mm']]}/><Assumed list={waterAssumptions(q)}/></>;
}
function Energy(){
 const [q,set]=useState<EnergyIn>({panels:12,battery:20,homes:3,use:12}),r=useMemo(()=>energyYear(q),[q]),up=(p:Partial<EnergyIn>)=>set(o=>({...o,...p}));
 return<><div className="earth-form"><Slide label="Panels" value={q.panels} min={0} max={60} step={2} unit="kW" set={panels=>up({panels})}/><Slide label="Battery" value={q.battery} min={0} max={150} step={5} unit="kWh" set={battery=>up({battery})}/><Slide label="Homes" value={q.homes} min={1} max={12} step={1} unit="" set={homes=>up({homes})}/><Slide label="Each home uses" value={q.use} min={4} max={40} step={1} unit="kWh a day" set={use=>up({use})}/></div>
  <p data-testid="lab-energy">In this model sunlight covers {Math.round(r.own*100)}% of what {q.homes===1?'the home uses':'these '+q.homes+' homes use'} in a year. {r.spare>r.bought?'The panels make more than is used; storage or evening use is the limit.':'More panels would help more than a larger battery.'}</p>
  <Stack title="Where each day’s electricity comes from" unit="kWh a day" first="Month" parts={['Sun, used at once','Bought in','Sun, from the battery']} rows={r.months.map(m=>({at:m.month,v:[m.direct,m.bought,m.night]}))}/>
  <Facts of={[['Made',Math.round(r.made).toLocaleString('en-US')+' kWh a year'],['Used',Math.round(r.need).toLocaleString('en-US')+' kWh a year'],['Bought in',Math.round(r.bought).toLocaleString('en-US')+' kWh a year'],['Not used',Math.round(r.spare).toLocaleString('en-US')+' kWh a year']]}/><Assumed list={energyAssumptions(q)}/></>;
}
function Land(){
 const [care,setCare]=useState<Care>('leave'),[start,setStart]=useState(15),[rain,setRain]=useState<Year>('usual'),l=useMemo(()=>landYears({care,years:20,start,rain}),[care,start,rain]);
 return<><div className="earth-form"><Pick label="What people do" value={care} of={(Object.keys(CARES) as Care[]).map(k=>[k,CARES[k].label] as const)} set={v=>setCare(v)}/><Slide label="Native cover now" value={start} min={5} max={90} step={5} unit="%" set={setStart}/><Pick label="Rain" value={rain} of={YEARS} set={v=>setRain(v)}/></div>
  <p data-testid="lab-land">{CARES[care].note} After 20 years natives cover about {Math.round(l[20].native)}% in this model.</p>
  <div className="earth-trends">{([['native','Native plants, %'],['weeds','Weeds, %'],['soil','Living soil, score'],['wildlife','Wildlife, score']] as const).map(([k,t])=><Line key={k} label={t} values={l.map(y=>y[k])}/>)}</div>
  <details><summary>Show as a table</summary><div className="earth-table"><table><thead><tr><th>Year</th><th>Native</th><th>Weeds</th><th>Soil</th><th>Wildlife</th></tr></thead><tbody>{l.map(y=><tr key={y.year}><td>{y.year}</td><td>{Math.round(y.native)}</td><td>{Math.round(y.weeds)}</td><td>{Math.round(y.soil)}</td><td>{Math.round(y.wildlife)}</td></tr>)}</tbody></table></div></details><Assumed list={landAssumptions({care,start,rain})}/></>;
}
function Here({site,grows}:{site:Site|null;grows:readonly string[]}){
 if(!site)return<p>Step outdoors to read the ground.</p>;const r=readSite(site),soil=SOILS[r.soil];
 return<><h3>{BIOME_NAMES[r.biome]}</h3><ul>{r.why.map(w=><li key={w}>{w}</li>)}<li>{soil.name}: {soil.note.charAt(0).toLowerCase()+soil.note.slice(1)}</li></ul>
  {grows.length>0&&<p>Growing near you: {grows.join(', ')}.</p>}
  <p className="earth-dim">Worked out from the shape of the recorded ground by rules written from the sources below. It is a picture of how this kind of country is put together. No soil was sampled and no plants were surveyed here.</p>
  <h3>Sources</h3><ul>{SOURCES.map(s=><li key={s.url}>{s.what}. <a href={s.url} target="_blank" rel="noreferrer">{s.who}</a></li>)}</ul></>;
}
function Plots({patches,tank,baskets,settled,shared,go}:{patches:readonly Patch[];tank:number;baskets:number;settled:readonly string[];shared:boolean;go:((id:PlotId)=>void)|null}){
 const natives=CROPS.filter(q=>q.wild);
 return<><p>{shared?'These plots are shared by everyone in this session. Your own plots wait at home, unchanged.':'Rain tank: '+tank+' cans. Baskets harvested: '+baskets+'. Kinds of native plant settled: '+settled.length+' of '+natives.length+'.'} Each garden day the plots grow, dry out, or get weedy.</p>
  <ul className="earth-plots">{PLOTS.map(id=>{const s=plotState(patches,id);return<li key={id} data-plot={id}><div><h3>{PLOT_NAMES[id]}</h3>{go&&<button type="button" onClick={()=>go(id)}>Go<span className="sr-only"> to the {PLOT_NAMES[id].toLowerCase()}</span></button>}</div><p className="earth-dim">{PLOT_NOTES[id]}</p>
   <ul className="earth-scores">{([['Living soil',s.life],['Soil water',s.water],['Ground covered',s.cover],['Weeds',s.weeds]] as const).map(([l,v])=><li key={l}><span>{l}</span><i role="img" aria-label={Math.round(v*100)+' of 100'}><em style={{width:v*100+'%'}}/></i><small>{Math.round(v*100)}</small></li>)}</ul><small>{s.planted} of 8 planted, {s.kinds} {s.kinds===1?'kind':'kinds'}</small></li>})}</ul></>;
}
const TABS=[['here','This ground'],['plots','Plots'],['water','Water'],['energy','Energy'],['land','Living land']] as const;
export type LabTab=typeof TABS[number][0];
export function FieldLab(p:{site:Site|null;grows:readonly string[];patches:readonly Patch[];tank:number;baskets:number;settled:readonly string[];shared:boolean;go:((id:PlotId)=>void)|null}){
 const [tab,setTab]=useState<LabTab>('here'),body:Record<LabTab,ReactNode>={here:<Here site={p.site} grows={p.grows}/>,plots:<Plots {...p}/>,water:<Water/>,energy:<Energy/>,land:<Land/>};
 return<div className="earth-lab"><p className="earth-note"><b>Simulation.</b> {tab==='here'||tab==='plots'?'A teaching world. Nothing here was measured on the real land, and nothing you grow counts as verified work.':LAB_NOTE.replace(/^Simulation for learning\. /,'')}</p>
  <div className="earth-row" role="group" aria-label="Lab topics">{TABS.map(([id,l])=><button key={id} type="button" data-tab={id} aria-pressed={tab===id} onClick={()=>setTab(id)}>{l}</button>)}</div>{body[tab]}</div>;
}
