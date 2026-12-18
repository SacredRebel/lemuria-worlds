// The World Portal is the dashboard shell. The address holds the page (/portal/<id>) and the depth (?depth=portal|world).
import {WorldPortalHub,type Depth} from './WorldPortalHub';
import {RegenerationJourney} from './RegenerationJourney';
import {worldTemplates} from '../builder/world-templates';
import {Fragment,useEffect,useState} from 'react';
import {useIdentity} from '../plugs/identity';
import {GameArrival} from './GameArrival';
import type {EntryMode} from './game-start';
import {Link,useNavigate,useParams,useSearchParams} from 'react-router-dom';
import {GlobalWorldWalk} from '../worlds/future-earth/GlobalWorldWalk';
import {Button} from '../shared/ui/button';
import {Leaf,Droplets,BookOpen,Users,Compass,X,MoreHorizontal,SlidersHorizontal,Sparkles,Wallet} from 'lucide-react';
import {openPlaygroundPanel,PanelButton} from './PlaygroundPanel';
import {isWorldInputPaused} from '../plugs/world-input';
import type {Portal} from '../worlds/future-earth/global-world';
import {BAR_PAGES,PAGES,pagePath} from './dashboard/pages';
const destinations:Portal[]=[
 {id:'living-gardens',title:'Living gardens',category:'soil',description:'Learn about soil restoration and regenerative food systems.',x:-5,z:-4,missionIds:['soil-01']},
 {id:'water-temple',title:'Water sanctuary',category:'water',description:'Observe watersheds and protect the living water cycle.',x:5,z:-4,missionIds:['water-01']},
 {id:'wisdom-temple',title:'House of wisdom',category:'education',description:'Share knowledge and accessible regenerative learning.',x:-5,z:4,missionIds:['education-03']},
 {id:'community-circle',title:'Community circle',category:'community',description:'Meet travelers and find consented ways to support communities.',x:5,z:4,missionIds:['community-04']},
];
const icons=[Leaf,Droplets,BookOpen,Users];
export default function WorldPortal(){const {session,loading}=useIdentity();if(loading)return <main><p className="p-4" role="status">Checking your account…</p></main>;return <PortalExperience key={session?.user.id??'preview'}/>}

// Shown on phones beside Dashboard; the rest sit behind More. A first pick, not measured use.
const FIRST=['journey','missions','communities','create','worlds'];
function DashBar({page,depth,controls,onControls}:{page:string;depth:Depth;controls:boolean;onControls:()=>void}){
 const [more,setMore]=useState(false);
 useEffect(()=>setMore(false),[page,depth]);
 const to=(id:string)=>id?pagePath(id)+(depth==='world'?'?depth=world':''):'/portal';
 const rest=BAR_PAGES.filter(p=>p.id&&!FIRST.includes(p.id));
 return <nav className="dash-bar" aria-label="Dashboard" onKeyDown={e=>{if(e.key==='Escape')setMore(false)}}>
  {BAR_PAGES.map(({id,label,Icon,community},i)=><Fragment key={id}>{community&&!BAR_PAGES[i-1].community&&<hr className="dash-bar-sep"/>}<Link to={to(id)} className={id&&!FIRST.includes(id)?'dash-extra':undefined} aria-label={id?label:'Back to the dashboard'} aria-current={id&&id===page?'page':undefined}><Icon size={20}/><span className={id?'dash-tip':'dash-tip dash-home'}>{id?label:'Dashboard'}</span></Link></Fragment>)}
  <button type="button" className="dash-more-toggle" aria-label="More pages" aria-expanded={more} aria-controls="dash-more" aria-current={rest.some(p=>p.id===page)?'page':undefined} onClick={()=>setMore(o=>!o)}><MoreHorizontal size={20}/><span className="dash-tip">More pages</span></button>
  <div id="dash-more" className="dash-more" hidden={!more}>{rest.map(({id,label,Icon,community},i)=><Fragment key={id}>{community&&!rest[i-1]?.community&&<hr/>}<Link to={to(id)} onClick={()=>setMore(false)} aria-current={id===page?'page':undefined}><Icon size={20}/>{label}</Link></Fragment>)}<hr/><PanelButton kind="character"><Sparkles size={20}/>Your character</PanelButton><PanelButton kind="wallet"><Wallet size={20}/>Your wallet</PanelButton></div>
  <hr className="dash-bar-sep"/>
  <PanelButton kind="character" className="dash-extra" aria-label="Your character on Playground (C)"><Sparkles size={20}/><span className="dash-tip">Your character · C</span></PanelButton>
  <PanelButton kind="wallet" className="dash-extra" aria-label="Your wallet on Playground (B)"><Wallet size={20}/><span className="dash-tip">Your wallet · B</span></PanelButton>
  {depth==='world'&&<button type="button" className="dash-world-toggle" aria-label="World controls" aria-pressed={controls} onClick={onControls}><SlidersHorizontal size={20}/><span className="dash-tip">World controls</span></button>}
 </nav>;
}

function PortalExperience(){
 const [selected,setSelected]=useState<Portal|null>(null),[entered,setEntered]=useState(false),[mode,setMode]=useState<EntryMode>('solo');
 // The world opens with its own interface, so data-hud="full" is what the player sees: objective, movement, Interact,
 // HUD modes and Exit. "World controls" folds the duplicated chrome into the quiet view; the objective always stays.
 const [controls,setControls]=useState(true);
 const raw=(useParams()['*']??'').replace(/\/+$/,''),page=PAGES.some(p=>p.id===raw)?raw:'';
 const wanted=useSearchParams()[0].get('depth'),navigate=useNavigate();
 const depth:Depth=wanted==='world'||wanted==='portal'?(entered?'world':'portal'):'dashboard';
 const current=PAGES.find(p=>p.id===page);
 useEffect(()=>{window.scrollTo(0,0)},[page,depth]);
 // In the world, C opens your character and B your wallet (walking uses WASD, arrows, Shift and E).
 useEffect(()=>{
  if(depth!=='world')return;
  const key=(e:KeyboardEvent)=>{
   if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented||isWorldInputPaused())return;
   if(e.target instanceof HTMLElement&&e.target.closest('input,select,textarea,[contenteditable]'))return;
   const k=e.key.toLowerCase();if(k==='c'||k==='b'){e.preventDefault();openPlaygroundPanel(k==='c'?'character':'wallet')}
  };
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
 },[depth]);
 const below=depth==='dashboard'&&(page===''||page==='world');
 const arrival=!entered&&(depth==='portal'||below);
 const elsewhere=<>
  <section className="rounded-2xl border bg-card p-4 space-y-3"><h2 className="text-lg font-semibold">Explore other Lemuria worlds</h2><p className="text-sm text-muted-foreground">Walk through these editable concept worlds privately, or open the layout to build your own version. Only the central sanctuary has the shared-room candidate.</p><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{worldTemplates.filter(t=>t.id!=='sanctuary').map(t=><article key={t.id} className="rounded-lg border p-3"><h3 className="font-medium">{t.name}</h3><p className="text-xs text-muted-foreground">{t.description}</p><Link className="mt-2 inline-block text-sm underline" to={'/world-builder?template='+t.id+'&mode=walk'}>Explore {t.name}</Link></article>)}</div></section>
  <aside className="grid gap-3 md:grid-cols-2"><section className="rounded-2xl border bg-card p-4"><h2 className="flex items-center gap-2 text-lg font-semibold"><Compass className="h-5 w-5"/>Portal destinations</h2><p className="mt-1 text-xs text-muted-foreground">Choose a theme or walk to its gate. Concept world, not a historical or surveyed site.</p><div className="mt-3 space-y-2">{destinations.map((d,i)=>{const Icon=icons[i];return <button type="button" key={d.id} aria-pressed={selected?.id===d.id} onClick={()=>setSelected(d)} className="flex w-full items-start gap-3 rounded-xl border p-3 text-left hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"><Icon className="mt-1 h-5 w-5 shrink-0 text-emerald-600"/><span><strong className="block text-sm">{d.title}</strong><span className="text-xs text-muted-foreground">{d.description}</span></span></button>})}</div>{selected&&<div className="mt-4 space-y-2 rounded-lg bg-muted p-3"><h3 className="font-semibold">{selected.title}</h3><p className="text-sm">{selected.description}</p><Button asChild className="w-full"><Link to={'/missions?category='+selected.category}>Explore related missions</Link></Button></div>}</section><section className="rounded-2xl border bg-card p-4"><h2 className="font-semibold">Today's focus</h2><p className="mt-1 text-sm text-muted-foreground">Choose one real-world action. Verified contributions—not time spent in the world—drive progression.</p><Link className="mt-3 block underline" to="/missions">Browse mission library</Link><Link className="mt-3 block underline" to="/build-future-earth">Build Future Earth</Link><Link className="mt-3 block underline" to="/world-builder">Create or enter my saved worlds</Link><Link className="mt-3 block underline" to="/activity-studio">Regeneration Game Studio</Link><Link className="mt-3 block underline" to="/community-design">Community design & AR field kit</Link></section></aside>
 </>;
 const world=entered?<GlobalWorldWalk portals={destinations} color="#759b75" room="lemuria-sanctuary" sanctuary immersive asleep={depth!=='world'&&page!==''} keysOff={depth!=='world'} startShared={mode==='shared'} onExit={()=>{setEntered(false);setMode('solo');navigate('/portal',{replace:true})}} onDiscover={setSelected}/>:undefined;
 const enter=(next:EntryMode)=>{setMode(next);setEntered(true);if(wanted!=='world')navigate(pagePath(page==='world'?'':page)+'?depth=world',{replace:wanted==='portal'})};
 return <main className={'min-h-screen bg-background'+(depth==='world'&&!controls?' dash-quiet':'')+(depth==='world'&&current&&page!==''?' dash-panel':'')}>
  <WorldPortalHub page={page} depth={depth} world={world} content={current?.Content&&<current.Content/>}/>
  <div className={depth==='portal'?'dash-portal':'mx-auto max-w-7xl px-4'}>{arrival&&<div className={depth==='portal'?'':'pt-6'}><GameArrival onEnter={enter}/></div>}</div>
  {below&&<div className="mx-auto max-w-7xl px-4 pt-5 pb-24 space-y-4">{!entered&&<RegenerationJourney current="/world-portal"/>}{elsewhere}<p className="text-xs text-muted-foreground">Social preview is opt-in. Online multiplayer and headset experiences remain experimental; no live player count, event or reward is fabricated.</p></div>}
  {depth!=='dashboard'&&<DashBar page={page} depth={depth} controls={controls} onControls={()=>setControls(o=>!o)}/>}
  {depth==='world'&&current&&page!==''&&<section className="dash-drawer" aria-labelledby="dash-drawer-title"><header><h2 id="dash-drawer-title">{current.label}</h2><Link to="/portal?depth=world" aria-label="Close panel"><X size={22}/></Link></header>{current.about&&<p className="dash-about">{current.about}</p>}{page==='world'?elsewhere:current.Content&&<current.Content/>}</section>}
 </main>;
}
