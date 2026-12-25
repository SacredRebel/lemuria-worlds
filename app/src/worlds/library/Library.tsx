// The library: every building with a real 3D model, the full register behind it, and the places of the network.
// One 3D view at a time, and it always shows the file the game itself loads.
import {sizedPictures} from '../../game/pictures';
import {Component,Suspense,useEffect,useMemo,useState,type ReactNode} from 'react';
import {Canvas,useThree} from '@react-three/fiber';
import {OrbitControls,useGLTF} from '@react-three/drei';
import {Box3,Vector3,type PerspectiveCamera} from 'three';
import {Link,useSearchParams} from 'react-router-dom';
import {Away} from '../../theme/kit';
import {WorldCanvasBoundary} from '../seven-worlds/WorldCanvasBoundary';
import {FAMILIES,find,landPath,pick,REGISTER,ROWS,walkPath,type Family,type Model} from './library';
import {missing,NETWORK,operating,STANDING,VISION} from './network';

const VIEWS=[['models','Buildings'],['register','Full register'],['network','Communities']] as const;
type ViewId=typeof VIEWS[number][0];
const ring='outline-none focus-visible:ring-2 focus-visible:ring-[#3fd0c0]',link='inline-flex min-h-11 items-center rounded-xl border border-[#d8b36a]/50 px-3 text-sm hover:bg-white/10 '+ring,field='min-h-11 rounded-xl border border-white/20 bg-[#0d2f2a] px-3 text-sm '+ring;
const STEP=60;

/** What the menu's page of the library shows; the page of its own keeps the same in the address. */
export type Shelf={view?:string|null;building?:string|null};
export default function Library({shelf,put}:{shelf?:Shelf;put?:(s:Shelf)=>void}){
 const [params,setParams]=useSearchParams(),asked=shelf?shelf.view:params.get('view'),building=shelf?shelf.building??null:params.get('building'),view:ViewId=VIEWS.some(v=>v[0]===asked)?asked as ViewId:'models',t=REGISTER.totals,inside=!!shelf;
 const set=(k:string,v:string|null)=>{if(shelf){put?.({...shelf,[k]:v});return}const n=new URLSearchParams(params);if(v)n.set(k,v);else n.delete(k);setParams(n,{replace:k==='building'})};
 const intro=<>
  <p className="max-w-3xl text-sm leading-relaxed text-[#e4dccb] md:text-base">{t.models} buildings have a 3D model you can walk in. The register behind them holds {t.records} places drawn on the map and {t.concepts} written concepts; most have no model yet.</p>
  <p className="mt-2 max-w-3xl text-xs text-[#eacc88]">{REGISTER.status}.</p>
  </>;
 return<main className="min-h-screen bg-[#0a2420] text-[#f3ead6]"><div className={inside?'':'mx-auto max-w-7xl px-4 pb-24 pt-24'}>
  {!inside&&intro}
  <div className="lm-filters my-4"><label>Show <select value={view} onChange={e=>set('view',e.target.value==='models'?null:e.target.value)}>{VIEWS.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div>
  {view==='models'?<Models inside={inside} chosen={pick(building)} asked={building} choose={id=>set('building',id)}/>:view==='register'?<Registered inside={inside} open={shelf?id=>put?.({building:id}):undefined}/>:<Network/>}
  {inside&&intro}
 </div></main>;
}

function Models({inside,chosen,asked,choose}:{inside:boolean;chosen:Model|null;asked:string|null;choose:(id:string)=>void}){
 const [family,setFamily]=useState<Family|''>(''),m=chosen??REGISTER.models[0],list=REGISTER.models.filter(q=>!family||q.family===family),land=landPath(m);
 return<div className={'grid gap-5'+(inside?'':' lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]')}>
  <section aria-label={m.name} data-testid="library-model" data-model={m.id} className={'order-1 min-w-0'+(inside?'':' lg:order-2')}>
   {asked&&!chosen&&<p role="status" className="mb-3 rounded-xl border border-[#eacc88]/40 p-3 text-sm">That building is not in the library, so here is the first one.</p>}
   <Turntable m={m}/>
   <h2 className="mt-4 font-serif text-2xl">{m.name}</h2>{m.idea&&<p className="mt-1 text-sm text-[#e4dccb]">{m.idea}</p>}
   <div className="mt-3 flex flex-wrap gap-2"><Link className={link} to={walkPath(m)}>Walk inside</Link>{land&&<Link className={link} to={land}>See it on the land</Link>}</div>
   <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm [&_dt]:text-[#b7c9c3]">
    <dt>Size</dt><dd>{m.size.map(v=>Math.round(v*10)/10).join(' × ')} m, width × depth × height</dd>
    <dt>Rooms</dt><dd>{m.rooms.length?m.rooms.join(', '):'Not named'}</dd>
    <dt>Levels</dt><dd>{m.levels}</dd>
    <dt>Materials</dt><dd>{m.materials.join(', ')}</dd>
    <dt>Made</dt><dd>{said(m.made)}</dd>
    {m.drawing&&<><dt>Drawing</dt><dd>{m.drawing}</dd></>}
    <dt>On the land</dt><dd>{m.placed.length?m.placed.map(p=>p.record).join(', ')+(m.placed.every(p=>p.basis==='recorded')?', as the map names it':', our own placement, awaiting approval'):'No honest spot for it yet'}</dd>
    <dt>Licence</dt><dd>{said(m.license)}</dd>
   </dl>
   <details className="mt-3 text-sm"><summary className="min-h-11 content-center">For makers</summary><dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 break-all [&_dt]:text-[#b7c9c3]">
    <dt>Original 3D scene</dt><dd>{m.blender??'Not kept'}</dd><dt>How it was made</dt><dd>{m.made}</dd><dt>Licence note</dt><dd>{m.license}</dd><dt>Detail</dt><dd>{m.triangles.toLocaleString('en-US')} triangles</dd><dt>Fingerprint</dt><dd>{m.sha256.slice(0,16)}</dd>
   </dl></details>
  </section>
  <section aria-label="Buildings" className={'order-2 min-w-0'+(inside?'':' lg:order-1')}>
   <label className="mb-3 flex items-center gap-3 text-sm">Show <select className={field} value={family} onChange={e=>setFamily(e.target.value as Family|'')}><option value="">All {REGISTER.models.length}</option>{(Object.keys(FAMILIES) as Family[]).map(f=><option key={f} value={f}>{FAMILIES[f]} ({REGISTER.models.filter(q=>q.family===f).length})</option>)}</select></label>
   <ul className="space-y-1 lg:max-h-[70vh] lg:overflow-y-auto lg:pr-2">{list.map(q=><li key={q.id}><button type="button" aria-pressed={q.id===m.id} onClick={()=>choose(q.id)} className={'flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm '+ring+(q.id===m.id?' bg-[#d8b36a]/25':' hover:bg-white/10')}><span>{q.name}</span><small className="text-[12px] shrink-0 text-[#b7c9c3]">{FAMILIES[q.family]}</small></button></li>)}</ul>
  </section>
 </div>;
}

class Missing extends Component<{children:ReactNode;fail:()=>void},{bad:boolean}>{state={bad:false};static getDerivedStateFromError(){return{bad:true}}componentDidCatch(){this.props.fail()}render(){return this.state.bad?null:this.props.children}}
/** What a player reads: the same words without the names of files. */
const said=(t:string)=>t.replace(/\s*\([^)]*\.mjs\)/g,'').replace(/;\s*see \S+\.md/g,'').replace(/^Compiled/,'Made');
/** `quiet` and `waiting`: on a card the drawn size of the house stands where the words would be. */
export function Turntable({m,quiet=false,waiting}:{m:Model;quiet?:boolean;waiting?:ReactNode}){
 const [state,setState]=useState<'loading'|'ready'|'failed'>('loading'),[turn,setTurn]=useState(()=>!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
 useEffect(()=>setState('loading'),[m.id]);
 return<div onWheelCapture={e=>{if(!e.ctrlKey)e.stopPropagation();}} className="relative h-[46vh] min-h-64 overflow-hidden rounded-2xl border border-white/15 bg-[#cfdcd6]" data-testid="library-view" data-state={state}>
  <WorldCanvasBoundary><Canvas dpr={[1,1.5]} camera={{fov:38,near:.5,far:600,position:[30,16,34]}}>
   <color attach="background" args={['#cfdcd6']}/><hemisphereLight args={['#f2f6f4','#a89b78',2.2]}/><directionalLight position={[30,42,22]} intensity={2.4} color="#fff1d8"/>
   <mesh rotation-x={-Math.PI/2} position-y={-.06}><circleGeometry args={[140,48]}/><meshLambertMaterial color="#a9b389"/></mesh>
   <Missing key={m.id} fail={()=>setState('failed')}><Suspense fallback={null}><Shown url={m.model} turn={turn} near={quiet?.68:.92} ready={()=>setState('ready')}/></Suspense></Missing>
  </Canvas></WorldCanvasBoundary>
  {state!=='ready'&&waiting&&<div className="absolute inset-0 grid place-items-center bg-[#0d2f2a]">{waiting}{state==='loading'&&<p role="status" className="absolute inset-x-0 bottom-2 m-0 text-center text-sm">The house is coming. This is its size.</p>}</div>}{state!=='ready'&&!quiet&&<p role="status" className="absolute inset-x-0 top-1/2 text-center text-sm font-semibold text-[#0b2a25]">{state==='loading'?'Loading '+m.name+'…':'This model did not load. Choose another, or try again later.'}</p>}
  <button type="button" onClick={()=>setTurn(v=>!v)} className={'absolute bottom-3 right-3 min-h-11 rounded-xl bg-[#0a2420] px-3 text-sm '+ring}>{turn?'Stop turning':'Turn'}</button>
 </div>;
}
function Shown({url,turn,near,ready}:{url:string;/** How close the building is drawn. */near:number;turn:boolean;ready:()=>void}){
 const {scene}=useGLTF(url,true,true,sizedPictures),camera=useThree(s=>s.camera) as PerspectiveCamera,size=useThree(s=>s.size),object=useMemo(()=>scene.clone(true),[scene]);
 const [middle,reach]=useMemo(()=>{const b=new Box3().setFromObject(object),c=b.getCenter(new Vector3());return[c,b.getSize(new Vector3()).length()/2] as const},[object]);
 useEffect(()=>{const half=Math.min(camera.fov/2,Math.atan(Math.tan(camera.fov*Math.PI/360)*size.width/size.height)*180/Math.PI),d=reach/Math.sin(half*Math.PI/180)*near;camera.position.set(middle.x+d*.58,middle.y+d*.36,middle.z+d*.73);camera.lookAt(middle);ready()},[object,size.width,size.height]);// eslint-disable-line react-hooks/exhaustive-deps -- reframe for a new building or window only
 return<><primitive object={object}/><OrbitControls target={middle} autoRotate={turn} autoRotateSpeed={.7} enablePan={false} minDistance={4} maxDistance={reach*5} maxPolarAngle={1.5}/></>;
}

function Registered({inside,open}:{inside:boolean;open?:(id:string)=>void}){
 const [text,setText]=useState(''),[area,setArea]=useState(''),[built,setBuilt]=useState(false),[most,setMost]=useState(STEP),rows=useMemo(()=>find({text,area,built}),[text,area,built]),areas=useMemo(()=>[...new Set(ROWS.map(r=>r.area))].filter(Boolean).sort(),[]),t=REGISTER.totals;
 useEffect(()=>setMost(STEP),[text,area,built]);
 return<section aria-label="Full register">
  <p className="max-w-3xl text-sm text-[#e4dccb]">Of {t.records} places on the map, {t.recordsShowingModel} show one of our models, {t.recordsWithCandidateOnly} have a drawing that may fit, and {t.recordsWithNothing} are named only. {t.conceptsWithModel} of {t.concepts} written concepts has a model. None is approved for construction.</p>
  <div className="my-4 flex flex-wrap items-center gap-3 text-sm"><input type="search" aria-label="Search the register" placeholder="Search" value={text} onChange={e=>setText(e.target.value)} className={field}/>
   <label>Area <select className={field} value={area} onChange={e=>setArea(e.target.value)}><option value="">All</option>{areas.map(a=><option key={a}>{a}</option>)}</select></label>
   <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={built} onChange={e=>setBuilt(e.target.checked)} className="h-5 w-5"/>With a model</label><output data-testid="library-count">{rows.length} shown of {ROWS.length}</output></div>
  <ul className="divide-y divide-white/10 rounded-2xl border border-white/15">{rows.slice(0,most).map(r=><li key={r.id} className={'grid gap-x-4 px-4 py-3 text-sm'+(inside?'':' sm:grid-cols-[7rem_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.2fr)]')}><code className="text-[#b7c9c3]">{r.id}</code><span>{r.model&&open?<button type="button" className={'text-left underline '+ring} onClick={()=>open(r.model!)}>{r.name}</button>:r.model?<Link className={'underline '+ring} to={'?building='+r.model}>{r.name}</Link>:r.name}</span><span className="text-[#b7c9c3]">{r.what} · area {r.area}{r.phase?' · phase '+r.phase:''}</span><span>{r.state}</span></li>)}</ul>
  {!rows.length&&<p role="status" className="mt-3 text-sm">Nothing matches. Clear the search to see everything.</p>}
  {rows.length>most&&<button type="button" className={link+' mt-4'} onClick={()=>setMost(n=>n+STEP)}>Show {Math.min(STEP,rows.length-most)} more</button>}
 </section>;
}

function Network(){
 return<section aria-label="Communities">
  <p className="max-w-3xl text-sm text-[#e4dccb]">The long-term vision is a network of {VISION.toLocaleString('en-US')} communities. Operating today: {operating()}. A place appears here only with a source, and its standing is stated.</p>
  <ul className="mt-5 grid gap-4 md:grid-cols-2">{NETWORK.map(c=><li key={c.id} data-community={c.id} className="rounded-2xl border border-white/15 p-5 text-sm"><h2 className="font-serif text-xl">{c.name}</h2><p className="mt-1 text-[#eacc88]">{STANDING[c.standing]}</p><p className="mt-2">{c.region}{c.identity?'. '+c.identity:''}.</p>
   <p className="mt-2 text-[#b7c9c3]">Source: {c.source}.{missing(c).length?' Still missing: '+missing(c).join(', ')+'.':''}</p>
   {c.enter&&<p className="mt-3">{c.enter.outside?<Away className={link} href={c.enter.to}>Open the outside site</Away>:<Link className={link} to={c.enter.to}>Enter</Link>}</p>}</li>)}</ul>
 </section>;
}
