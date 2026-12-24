// Places: every building of Lemuria in one collection, under Map > Places. The collection pages are its filters, and
// each building opens in place with Walk in and On the land; the pages stay as the walk-in views, one tap away. Data: the register (assets/structures.v1.json) for the
// five families it holds, and the estates' and Masterworks' own manifests for theirs. Nothing is invented or placed here.
import {useEffect,useMemo,useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {Footprints,Info,MapPin,Search,X} from 'lucide-react';
import {FAMILIES as REGISTER_FAMILIES,REGISTER,landPath,walkPath} from '../../worlds/library/library';
import {estatePath} from '../../worlds/estates/estate-links';
import {ROOT as MASTERWORKS,type Manifest as SpacesManifest} from '../../worlds/masterworks/spaces';
import {CARDS} from './places';

export type Kind='residences'|'estates'|'village'|'resort'|'drawn'|'sacred'|'masterworks';
export type PlaceItem={id:string;name:string;kind:Kind;line:string;size:number[];levels:number;rooms:string[];materials:string[];walk:string;land:string|null;picture?:string};
/** The filter row: one chip per family, in the order a visitor meets them. Each old collection page is one of these. */
export const KINDS:{id:Kind;label:string;page:string}[]=[
 {id:'residences',label:'Homes',page:'/worlds/residences'},{id:'estates',label:'Estates',page:'/worlds/estates'},
 {id:'village',label:'Village',page:'/worlds/village'},{id:'resort',label:'Resort',page:'/worlds/resort'},
 {id:'sacred',label:'Sacred & civic',page:'/worlds/sacred'},{id:'masterworks',label:'Masterworks',page:'/worlds/masterworks'},
 {id:'drawn',label:'From drawings',page:'/worlds/drawn'},
];
/** One line each family keeps for the note it used to print on its own page. Shown once, behind the chip. */
export const STANDING='Concept designs for the Black Mountain Ranch proposal. Not surveyed, engineered, permitted, approved or built, and not entitled. Places on the land are our own candidates, awaiting approval.';

const firstSentence=(t?:string|null)=>(t??'').split(/(?<=\.)\s/)[0];
/** The five families of the register, as they are bundled with the game. */
export const REGISTERED:PlaceItem[]=REGISTER.models.map(m=>({id:m.id,name:m.name,kind:m.family,line:firstSentence(m.idea)||REGISTER_FAMILIES[m.family],size:m.size,levels:m.levels,rooms:m.rooms,materials:m.materials,walk:walkPath(m),land:landPath(m)}));

type EstateManifest={assets:{id:string;name:string;lod:number|string;idea?:string;floors?:number;roomNames?:string[];materials?:{name:string}[];footprint?:{width:number;depth:number;height:number}}[]};
export function estateItems(m:EstateManifest):PlaceItem[]{
 return m.assets.filter(a=>Number(a.lod)===0).map(a=>({id:a.id,name:a.name,kind:'estates' as const,line:firstSentence(a.idea),size:a.footprint?[a.footprint.width,a.footprint.depth,a.footprint.height]:[],levels:a.floors??1,rooms:a.roomNames??[],materials:(a.materials??[]).map(x=>x.name),walk:estatePath(a.id),land:null}));
}
export function spaceItems(m:SpacesManifest):PlaceItem[]{
 return m.spaces.map(s=>({id:s.slug,name:s.name,kind:'masterworks' as const,line:firstSentence(s.idea),size:[...(s.extent_m??[]),s.top_m].filter(n=>typeof n==='number'),levels:1,rooms:(s.rooms??[]).map(r=>r.name),materials:[],walk:'/worlds/masterworks?space='+encodeURIComponent(s.slug),land:null,picture:MASTERWORKS+s.slug+'-section.svg'}));
}

/** The estates and the Masterworks load their own lists; the rest is already here. */
export function useAll(){
 const [extra,setExtra]=useState<{estates?:PlaceItem[];spaces?:PlaceItem[]}>({});
 useEffect(()=>{let live=true;
  const get=(url:string)=>fetch(url).then(r=>r.ok?r.json():Promise.reject(r.status));
  get('/worlds/estates/manifest.json').then(m=>{if(live)setExtra(e=>({...e,estates:estateItems(m)}))},()=>{if(live)setExtra(e=>({...e,estates:[]}))});
  get(MASTERWORKS+'manifest.json').then(m=>{if(live)setExtra(e=>({...e,spaces:spaceItems(m)}))},()=>{if(live)setExtra(e=>({...e,spaces:[]}))});
  return()=>{live=false}},[]);
 return {items:[...REGISTERED,...(extra.estates??[]),...(extra.spaces??[])],loading:!extra.estates||!extra.spaces};
}

/** Shown before "Show all" when no filter or search narrows the list. */
const FEW=12;
const round=(n:number)=>Math.round(n*10)/10;
/** A picture of the building's own size: its footprint and height, drawn to scale against a 2 m person. */
export function Massing({item}:{item:PlaceItem}){
 if(item.picture)return <img className="pl-pic" src={item.picture} alt="" loading="lazy"/>;
 const [w=10,d=10,h=4]=item.size,k=Math.min(110/(w+d*.6),70/(h+d*.35)),W=w*k,D=d*.6*k,H=h*k,x=20,y=100;
 return <svg className="pl-pic" viewBox="0 0 160 120" aria-hidden="true" data-kind={item.kind}>
  <path d={`M${x} ${y}h${W}l${D} ${-D*.55}h${-W}z`} className="pl-floor"/>
  <path d={`M${x} ${y}v${-H}h${W}v${H}z`} className="pl-front"/>
  <path d={`M${x+W} ${y}v${-H}l${D} ${-D*.55}v${H}z`} className="pl-side"/>
  <path d={`M${x} ${y-H}h${W}l${D} ${-D*.55}h${-W}z`} className="pl-roof"/>
  <rect x={x+W+D+6} y={y-2*k-D*.55} width={Math.max(1.5,.5*k)} height={2*k} rx="1" className="pl-person"/>
 </svg>;
}

function Detail({item,close}:{item:PlaceItem;close:()=>void}){
 const facts:[string,string][]=[
  ...(item.size.length>=2?[['Size',item.size.map(round).join(' × ')+' m']] as [string,string][]:[]),
  ['Levels',String(item.levels)],
  ...(item.rooms.length?[['Rooms',item.rooms.join(', ')]] as [string,string][]:[]),
  ...(item.materials.length?[['Materials',item.materials.join(', ')]] as [string,string][]:[]),
 ];
 return <section className="pl-detail" aria-label={item.name} data-place-id={item.id}>
  <button type="button" className="game-icon pl-close" aria-label="Close" onClick={close}><X size={20}/></button>
  <Massing item={item}/>
  <div><em className="lm-chip not-italic">{KINDS.find(k=>k.id===item.kind)!.label}</em><p className="lm-title">{item.name}</p><p className="pl-line">{item.line}</p></div>
  <div className="pl-go"><Link className="lm-button" data-main="" to={item.walk}><Footprints aria-hidden="true"/>Walk in</Link>
   {item.land&&<Link className="lm-button" to={item.land}><MapPin aria-hidden="true"/>On the land</Link>}</div>
  <details className="pl-facts"><summary>Facts</summary><dl>{facts.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
   {REGISTER.models.some(m=>m.id===item.id)&&<Link className="dash-link" to={'/worlds/library?building='+encodeURIComponent(item.id)}>Model, source and licence</Link>}</details>
 </section>;
}

/** The collection. `kind` sets the filter it opens on; `?kind=`, `?q=` and `?place=` keep the choice in the address. */
export function Places({kind:start}:{kind?:Kind}){
 const {items,loading}=useAll(),[params,setParams]=useSearchParams();
 const asked=params.get('kind'),kind=asked==='all'?null:(KINDS.some(k=>k.id===asked)?asked as Kind:start)??null,q=(params.get('q')??'').slice(0,60),open=params.get('place');
 const [note,setNote]=useState(false),[all,setAll]=useState(false);
 const set=(k:string,v:string|null)=>{const n=new URLSearchParams(params);if(v)n.set(k,v);else n.delete(k);setParams(n,{replace:k!=='place'});
  if(k==='place'&&v)document.querySelector('.game-panel-body')?.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})};
 const words=q.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const shown=useMemo(()=>items.filter(i=>(!kind||i.kind===kind)&&words.every(w=>(i.name+' '+i.line).toLowerCase().includes(w))),[items,kind,q]);// eslint-disable-line react-hooks/exhaustive-deps -- words come from q
 const chosen=open?items.find(i=>i.id===open)??null:null;
 const count=(k:Kind)=>items.filter(i=>i.kind===k).length;
 return <div className="pl">
  {chosen&&<Detail key={chosen.id} item={chosen} close={()=>set('place',null)}/>}
  <div className="pl-bar">
   <label className="pl-search"><Search aria-hidden="true"/><input type="search" aria-label="Search places" placeholder="Search" value={q} onChange={e=>set('q',e.target.value||null)}/></label>
   <button type="button" className="lm-chip pl-note" aria-expanded={note} onClick={()=>setNote(o=>!o)}><Info aria-hidden="true"/>Proposal</button>
  </div>
  {note&&<p className="pl-standing" role="note">{STANDING}</p>}
  <nav className="lm-tabs pl-kinds" aria-label="Filter places">
   <button type="button" aria-current={!kind||undefined} onClick={()=>set('kind',start?'all':null)}>All <small>{items.length}</small></button>
   {KINDS.map(k=><button key={k.id} type="button" aria-current={kind===k.id||undefined} onClick={()=>set('kind',kind===k.id?(start?'all':null):k.id)}>{k.label} <small>{count(k.id)||''}</small></button>)}
  </nav>
  {kind&&CARDS[kind]&&<p className="pl-quiet">{CARDS[kind].text} <em className="lm-chip not-italic">{CARDS[kind].chip}</em></p>}
  {loading&&<p role="status" className="pl-quiet">Loading the estates and Masterworks…</p>}
  {!shown.length&&!loading?<p role="status" className="pl-quiet">Nothing matches. <button type="button" className="dash-link" onClick={()=>{const n=new URLSearchParams(params);n.delete('q');n.delete('kind');setParams(n,{replace:true})}}>Show every place</button></p>
   :<><ul className="pl-cards" aria-label="Places">{(all||kind||words.length?shown:shown.slice(0,FEW)).map(i=><li key={i.kind+':'+i.id}><button type="button" className="pl-card" aria-pressed={open===i.id} data-place-id={i.id} onClick={()=>set('place',i.id)}><Massing item={i}/><strong>{i.name}</strong><span>{i.line}</span></button></li>)}</ul>
   {!all&&!kind&&!words.length&&shown.length>FEW&&<button type="button" className="lm-button pl-more" onClick={()=>setAll(true)}>Show all {shown.length}</button>}</>}
  <nav aria-label="Nearby" className="lm-near"><h2>Also</h2><div>{KINDS.filter(k=>!kind||k.id===kind).map(k=><Link key={k.id} to={k.page}>{k.label} page</Link>)}<Link to="/worlds/library?view=register">Full register</Link><Link to="/worlds/library?view=network">Communities</Link></div></nav>
 </div>;
}
