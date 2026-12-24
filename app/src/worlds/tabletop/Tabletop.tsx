// The masterplan on a table: the recorded ground of the proposal at a true, printed scale, with every placed building to
// pick up. On a screen it turns under a finger; with AR it stands on a real table; in a headset without see-through it
// stands in a quiet room; on an iPhone it opens in Apple's own viewer. The list below the model does all of it without 3D.
import {Component,useCallback,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {Canvas} from '@react-three/fiber';
import {OrbitControls} from '@react-three/drei';
import {Link,useSearchParams} from 'react-router-dom';
import type {WebGLRenderer} from 'three';
import {PageHeader} from '../../theme/PageHeader';
import {WorldXR,type WorldXRMode} from '../../shared/spatial/WorldXR';
import {useComfortSettings} from '../../shared/spatial/XRComfortControls';
import type {BoardWords} from '../../shared/spatial/xr-board';
import {walkPath} from '../library/library';
import {quickLookSupported} from '../sanctuary/quick-look';
import {applyGesture} from '../sanctuary/sanctuary-xr';
import {loadGround,loadTile,type Ground} from '../living-earth/terrain';
import {facts,modelOf,STANDING} from './building-facts';
import {barLength,fitWidth,focuses,items,labels,NARROW,pick,ratio,TABLE,tilesFor,WHOLE,WIDE,type Focus,type Item} from './masterplan';
import {Raised,TableModel,useRelief} from './TableModel';
import {TabletopStage,type Placing} from './TabletopStage';

const btn='inline-flex min-h-11 items-center justify-center rounded-xl border border-[#d8b36a]/50 px-3 text-sm outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#3fd0c0] disabled:opacity-50 aria-pressed:bg-[#d8b36a] aria-pressed:text-[#0b2a25]';
class Boundary extends Component<{children:ReactNode},{bad:boolean}>{state={bad:false};static getDerivedStateFromError(){return{bad:true}}render(){return this.state.bad?<p role="alert" className="rounded-2xl border border-[#eacc88]/40 p-4 text-sm">The 3D model did not open on this device. The list of places below still works.</p>:this.props.children}}

export default function Tabletop(){
 const [ground,setGround]=useState<Ground|null>(null),[failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0);
 useEffect(()=>{const c=new AbortController();setFailed(false);loadGround(c.signal).then(setGround,()=>{if(!c.signal.aborted)setFailed(true)});return()=>c.abort()},[attempt]);
 return<main className="min-h-screen bg-[#0a2420] text-[#f3ead6]"><PageHeader/><div className="mx-auto max-w-7xl px-4 pb-24 pt-24">
  <header className="mb-5 max-w-3xl space-y-2"><p className="text-sm text-[#eacc88]">Black Mountain Ranch proposal · concept</p><h1 className="font-serif text-3xl md:text-5xl">The land on a table</h1>
   <p className="text-sm leading-relaxed text-[#e4dccb] md:text-base">Every building placed so far on the shape of the land itself, at a true scale. Choose a district, pick up a building, or put the whole model on your own table.</p></header>
  {failed?<div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-[#eacc88]/40 p-4 text-sm"><span>The land did not load. Check your connection and try again.</span><button type="button" className={btn} onClick={()=>setAttempt(n=>n+1)}>Try again</button></div>
   :ground?<Table ground={ground}/>:<p role="status" className="text-sm text-[#b7c9c3]">Opening the land…</p>}
 </div></main>;
}

function Table({ground}:{ground:Ground}){
 const all=useMemo(()=>focuses(ground.world),[ground]),[asked,setAsked]=useSearchParams();
 const focus=all.find(f=>f.id===asked.get('part'))??all[0],[ready,setReady]=useState(false),[partial,setPartial]=useState(false);
 // Detailed ground for a district. Until it arrives, or where it cannot, the overview of the same land is shown.
 useEffect(()=>{const c=new AbortController(),want=tilesFor(ground.world,focus).filter(k=>!ground.has(k));setPartial(false);if(!want.length){setReady(true);return()=>c.abort()}setReady(false);
  void Promise.allSettled(want.map(k=>loadTile(k,c.signal).then(d=>ground.add(k,d)))).then(r=>{if(c.signal.aborted)return;setPartial(r.some(x=>x.status==='rejected'));setReady(true)});return()=>c.abort()},[ground,focus]);
 const made=useRelief(ground,focus,ready),list=useMemo(()=>items(ground,focus,all),[ground,focus,all]),names=useMemo(()=>labels(list),[list]),{floor,low,top}=made.relief;
 const chosen=ground.world.buildings.find(b=>b.id===asked.get('building')&&list.some(i=>i.id===b.id))??null,[hover,setHover]=useState<string|null>(null);
 const go=useCallback((part:string|null,building:string|null=null)=>{setAsked(was=>{const n=new URLSearchParams(was);for(const[k,v]of[['part',part===WHOLE?null:part],['building',building]] as const)if(v)n.set(k,v);else n.delete(k);return n},{replace:true});setHover(null)},[setAsked]);
 const take=useCallback((i:Item)=>{if(i.kind==='district')go(i.id);else go(focus.id,i.id)},[go,focus]),back=useCallback(()=>go(chosen?focus.id:WHOLE),[go,chosen,focus]);

 const [renderer,setRenderer]=useState<WebGLRenderer|null>(null),[xr,setXR]=useState<WorldXRMode|null>(null),[overlay,setOverlay]=useState<HTMLDivElement|null>(null),[status,setStatus]=useState(''),[reset,setReset]=useState(0),{comfort}=useComfortSettings();
 const [size,setSize]=useState({scale:TABLE,yaw:0}),gesture=useCallback((g:Placing)=>setSize(s=>applyGesture(s,g,NARROW,WIDE)),[]),width=fitWidth(size.scale);
 const at=ground.world.buildings.find(b=>b.id===hover)??chosen,scale='1:'+ratio(focus,width).toLocaleString('en'),bar=barLength(focus),barWords=(bar>=1000?bar/1000+' km':bar+' m');
 const words=useMemo<BoardWords>(()=>{
  if(at){const f=facts(at);return{title:f.name,lines:[f.size,f.position],foot:chosen?'Select this card to put it back':'Select it to pick it up'}}
  const near=hover?all.find(f=>f.id===hover):null;if(near)return{title:near.name,lines:[near.count+(near.count===1?' building':' buildings')],foot:'Select it to look closer'};
  return{title:focus.name,lines:[list.length+(focus.id===WHOLE?' districts':list.length===1?' building':' buildings')+' at '+scale,'Gold and pale bar: '+barWords],foot:focus.id===WHOLE?'Concept, not built':'Select this card for the whole land'};
 },[at,chosen,hover,all,focus,list.length,scale,barWords]);
 const f=chosen?facts(chosen):null,model=chosen?modelOf(chosen):null;
 const picked=xr?null:(ray:{origin:{x:number;y:number;z:number};direction:{x:number;y:number;z:number}})=>{const k=focus.w,i=pick(list,focus,floor,{x:ray.origin.x*k,y:ray.origin.y*k,z:ray.origin.z*k},ray.direction);if(i)take(i)};
 const table=<TableModel ground={ground} focus={focus} made={made} list={list} selected={chosen?.id??null} hover={hover}/>,held=(s:number)=>chosen?<Raised at={chosen} size={s}/>:null;
 return<div className="space-y-4">
  <label className="flex max-w-xl flex-wrap items-center gap-2 text-sm">Show<select data-testid="table-part" value={focus.id} onChange={e=>go(e.target.value)} className="min-h-11 min-w-0 flex-1 rounded-xl border border-[#d8b36a]/50 bg-[#10342e] px-3">{all.map(q=><option key={q.id} value={q.id}>{q.name} · {q.count}</option>)}</select></label>
  <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
   <Boundary><div className="relative h-[52vh] min-h-[320px] overflow-hidden rounded-2xl border border-[#d8b36a]/40 bg-[#10211e]" data-testid="table-view">
    <Canvas dpr={[1,1.75]} camera={{position:window.innerWidth<640?[0,1.1,1.45]:[0,.72,.98],fov:42,near:.01,far:30}} aria-label={'Model of '+focus.name+'. The list of places does the same without 3D.'} onCreated={({gl})=>setRenderer(gl)}>
     {xr!=='immersive-ar'&&<color attach="background" args={['#10211e']}/>}
     <hemisphereLight args={['#fff4dc','#4a5a4c',1.7]}/><directionalLight position={[-2,3,1.2]} intensity={2.3}/>
     {xr?<TabletopStage mode={xr} focus={focus} floor={floor} list={list} width={width} yaw={size.yaw} comfort={comfort} words={words} resetPlacement={reset} onPick={take} onHover={setHover} onBack={back} onGesture={gesture} onStatus={setStatus} raised={held(.26)}>{table}</TabletopStage>
      :<><group scale={1/focus.w} onClick={e=>{e.stopPropagation();picked?.(e.ray)}}>{table}</group>{chosen&&<group position={[0,.27,-.12]}>{held(.2)}</group>}<OrbitControls makeDefault target={[0,.04,0]} minDistance={.35} maxDistance={2.4} maxPolarAngle={Math.PI*.48} enablePan={false}/></>}
    </Canvas>
    <p className="pointer-events-none absolute left-3 top-3 max-w-[72%] rounded-xl bg-black/60 px-3 py-2 text-sm"><b>{focus.name}</b><span className="block text-[#d9d2bf]">Bar: {barWords} · {Math.round(top-low)} m from lowest to highest</span></p>
    <p className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/60 px-3 py-1 text-[12px] text-[#eacc88]">Concept · not surveyed · not built</p>
    {!ready&&<p role="status" className="absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1 text-[12px]">Loading the detailed ground…</p>}
   </div></Boundary>
   <section aria-label="Chosen building" aria-live="polite" className="rounded-2xl border border-[#d8b36a]/30 p-4 text-sm" data-testid="table-facts">
    {f&&chosen?<><h2 className="font-serif text-2xl">{f.name}</h2><p className="mt-1 text-[#eacc88]">{f.district}</p>{f.idea&&<p className="mt-2 leading-relaxed text-[#e4dccb]">{f.idea}</p>}
     <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1"><dt className="text-[#eacc88]">Size</dt><dd>{f.size}</dd>{f.levels&&<><dt className="text-[#eacc88]">Levels</dt><dd>{f.levels}</dd></>}{f.rooms.length>0&&<><dt className="text-[#eacc88]">Rooms</dt><dd>{f.rooms.join(', ')}</dd></>}{f.materials.length>0&&<><dt className="text-[#eacc88]">Materials</dt><dd>{f.materials.join(', ')}</dd></>}<dt className="text-[#eacc88]">Place</dt><dd>{f.position}</dd></dl>
     <p className="mt-3 text-[#b7c9c3]">{STANDING}</p>
     <div className="mt-3 flex flex-wrap gap-2">{model&&<Link className={btn} to={walkPath(model)}>Walk in</Link>}<Link className={btn} to={'/worlds/living-earth?place='+encodeURIComponent(chosen.id)}>Stand in front of it</Link><button type="button" className={btn} onClick={()=>go(focus.id)}>Put it back</button></div></>
    :<><h2 className="font-serif text-2xl">{focus.name}</h2><p className="mt-2 leading-relaxed text-[#e4dccb]">{focus.id===WHOLE?'The gold pins are districts. Choose one here, on the model, or in the list.':'Choose a building on the model or in the list to pick it up.'}</p><p className="mt-3 text-[#b7c9c3]">{STANDING} Heights are not exaggerated. {ground.world.credit}.</p>{partial&&<p role="status" className="mt-2">Some detailed ground did not load, so a smoother shape is shown there.</p>}</>}
   </section>
  </div>
  <section aria-label="Places on the table"><h2 className="mb-2 font-serif text-xl">{focus.id===WHOLE?'Districts':'Buildings here'}</h2>
   <ul className="flex flex-wrap gap-2" data-testid="table-list">{list.map(i=><li key={i.id}><button type="button" className={btn} aria-pressed={i.kind==='building'?i.id===chosen?.id:undefined} onClick={()=>take(i)}>{names.get(i.id)}</button></li>)}{focus.id!==WHOLE&&<li><button type="button" className={btn} onClick={()=>go(WHOLE)}>Back to the whole land</button></li>}</ul></section>
  <section aria-label="In your room" className="space-y-3 rounded-2xl border border-[#d8b36a]/30 p-4 text-sm"><h2 className="font-serif text-xl">In your room</h2>
   <div ref={setOverlay} className="xr-overlay-root space-y-2 rounded-xl bg-[#0a2420]/90 p-2 text-[#f3ead6]">
    {xr&&<p role="status" aria-label="Immersive tracking status">{status}</p>}
    <p data-testid="table-scale">Table {Math.round(width*100)} cm wide, scale {scale}</p>
    <label className="flex items-center gap-2">Width<input type="range" min={NARROW} max={WIDE} step={.05} value={width} aria-label="Width of the table" aria-valuetext={Math.round(width*100)+' cm'} onChange={e=>setSize(s=>({...s,scale:Number(e.target.value)}))} className="h-11 min-w-0 flex-1 accent-[#d8b36a]"/></label>
    <label className="flex items-center gap-2">Turn<input type="range" min={-180} max={180} step={5} value={Math.round(size.yaw)} aria-label="Turn the table" aria-valuetext={Math.round(size.yaw)+' degrees'} onChange={e=>setSize(s=>({...s,yaw:Number(e.target.value)}))} className="h-11 min-w-0 flex-1 accent-[#d8b36a]"/></label>
    {xr&&<div className="flex flex-wrap gap-2"><button type="button" className={btn} onClick={()=>setReset(n=>n+1)}>{xr==='immersive-ar'?'Place it again':'Bring it to me'}</button>{(chosen||focus.id!==WHOLE)&&<button type="button" className={btn} onClick={back}>{chosen?'Put it back':'Whole land'}</button>}</div>}
   </div>
   <WorldXR renderer={renderer} onMode={m=>{setXR(m);setStatus('');setHover(null)}} placement overlay={overlay} arLabel="Place the table in AR"/>
   <AppleTable key={focus.id+width+ready} focus={focus} made={made} list={list} width={width} scale={scale}/>
  </section>
 </div>;
}

/** iPhone and iPad: the same table as a still model for Apple's AR viewer. */
function AppleTable({focus,made,list,width,scale}:{focus:Focus;made:ReturnType<typeof useRelief>;list:readonly Item[];width:number;scale:string}){
 const [url,setUrl]=useState(''),[state,setState]=useState<'idle'|'busy'|'bad'>('idle'),live=useRef(true),held=useRef(''),[native]=useState(()=>quickLookSupported(typeof document==='undefined'?undefined:document));
 useEffect(()=>{live.current=true;return()=>{live.current=false;if(held.current)URL.revokeObjectURL(held.current)}},[]);
 const make=async()=>{setState('busy');try{const {tableUsdz}=await import('./table-usdz'),b=await tableUsdz(focus,made.relief,made.geometry,list,width);if(!live.current)return;if(held.current)URL.revokeObjectURL(held.current);held.current=URL.createObjectURL(b);setUrl(held.current);setState('idle')}catch{if(live.current)setState('bad')}};
 return<section aria-label="iPhone and iPad" className="space-y-2 border-t border-white/10 pt-3"><h3 className="font-semibold">iPhone and iPad</h3><p>{native?'Make the model, then open it to stand it on your table.':'Make the model here and open the file on an iPhone or iPad.'} It is a still model at {scale} with plain blocks for buildings, made on this device.</p>
  <div className="flex flex-wrap items-center gap-3"><button type="button" className={btn} disabled={state==='busy'} onClick={()=>void make()}>{state==='busy'?'Making the model…':'Make the table model'}</button>
   {url&&native&&<a rel="ar" href={url} aria-label="Open the table in Apple AR"><img alt="Open the table in Apple AR" src="/worlds/lemurian-sanctuary/ar-preview.svg" width="112" height="72"/></a>}{url&&<a className="underline" data-testid="table-usdz" href={url} download={'lemuria-table-'+focus.id+'.usdz'}>Save the file (USDZ)</a>}</div>
  {state==='bad'&&<p role="alert">The model could not be made in this browser.</p>}</section>;
}
