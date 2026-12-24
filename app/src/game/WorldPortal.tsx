// The one game screen. The living world is always behind; every address opens a panel over it (dashboard/places.ts).
// Home and the world share this shell, so moving between panels never reloads the world.
import {useAccountSave} from '../plugs/account-save';
import {lazy,Suspense,useCallback,useEffect,useLayoutEffect,useRef,useState,type ComponentType,type ReactNode} from 'react';
import {Link,Route,Routes,useLocation,useNavigate,useOutlet,useSearchParams} from 'react-router-dom';
import {ArrowLeft,House,SlidersHorizontal,X} from 'lucide-react';
import {useIdentity} from '../plugs/identity';
import {isWorldInputPaused,setLocalWorldInputPaused} from '../plugs/world-input';
import {InPanel} from '../theme/in-panel';
import {TabRow} from '../theme/kit';
import type {Portal} from '../worlds/future-earth/global-world';
import {WorldPortalHub} from './WorldPortalHub';
import {WorldPanel} from './WorldPanel';
import {GameArrival} from './GameArrival';
import type {EntryMode} from './game-start';
import {openPlaygroundPanel} from './PlaygroundPanel';
import {portalDestinations} from './portal-destinations';
import {PAGES} from './dashboard/pages';
import {BAR,CARDS,YOU,menuOf,place,placeFor,tabOf,type Place} from './dashboard/places';
import {Shelf} from './dashboard/Shelf';
import {Badge,You} from './dashboard/You';
import {enterPlan} from './start-game';
import {holdWorld,isHeldWorld,walksItself,WorldRest,type Held,type HeldWorld} from './world-rest';
import {handToOuterGame} from './outer-game';
import {useShellGamepad} from './useShellGamepad';
import './game-screen.css';
const Places=lazy(()=>import('./dashboard/PlacesPanel').then(m=>({default:m.Places})));

const loadWorld=()=>import('../worlds/future-earth/GlobalWorldWalk');
export const GlobalWorldWalk=lazy(()=>loadWorld().then(m=>({default:m.GlobalWorldWalk})));
const HomeWorld=lazy(()=>import('./HomeWorld'));
export const SCENES:Record<HeldWorld,ComponentType>={'living-earth':lazy(()=>import('../worlds/living-earth/LivingEarth')),skysea:lazy(()=>import('../worlds/skysea/Skysea'))};

const calm=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const typing=(t:EventTarget|null)=>t instanceof HTMLElement&&!!t.closest('input,select,textarea,[contenteditable]');
const dialogOpen=()=>shown('[role="dialog"],[role="alertdialog"]').length>0;

const shown=(what:string)=>[...document.querySelectorAll<HTMLElement>(what)].filter(e=>!e.closest('[inert]'));
/** Moving between menus replaces the step, so the browser's Back leaves the menu for the spot the player came from. */
function Bar({current,open,playing,controls,onControls}:{current:Place|null;open:boolean;playing:boolean;controls:boolean;onControls:()=>void}){
 const menu=current&&menuOf(current.id);
 return <nav className="dash-bar" aria-label="Dashboard">
  <Link data-bar to="/" replace={open} aria-current={!current&&!playing?'page':undefined}><House size={20} aria-hidden="true"/><span>Home</span></Link>
  {BAR.map(({id,label,Icon,tabs})=><Link data-bar key={id} to={place(tabs[0].pages[0]).path} replace={open} aria-current={open&&menu?.id===id?'page':undefined}><Icon size={20} aria-hidden="true"/><span>{label}</span></Link>)}
  {playing&&<button type="button" className="dash-world-toggle" aria-label="World controls" title="World controls" aria-pressed={controls} onClick={onControls}><SlidersHorizontal size={20}/></button>}
 </nav>;
}

/** One menu over the world: a heading, one row of tabs and a way back. */
function Panel({at,close,panel,children}:{at:Place;close:()=>void;panel:React.RefObject<HTMLElement>;children:ReactNode}){
 const heading=useRef<HTMLHeadingElement>(null),body=useRef<HTMLDivElement>(null),{pathname,hash}=useLocation();
 useEffect(()=>{heading.current?.focus({preventScroll:true});body.current?.scrollTo({top:0});
  const tab=panel.current?.querySelector<HTMLElement>('header .lm-tabs [aria-current]'),row=tab?.parentElement;
  if(tab&&row)row.scrollLeft+=tab.getBoundingClientRect().left-row.getBoundingClientRect().left-(row.clientWidth-tab.offsetWidth)/2},[pathname,panel]);
 // An anchor may point into a panel that is still loading, so look for it for a few seconds.
 useEffect(()=>{
  const id=hash.slice(1);if(!/^[A-Za-z][\w-]*$/.test(id))return;
  let tries=0;const timer=window.setInterval(()=>{const el=document.getElementById(id);if(el)el.scrollIntoView();if(el||++tries>40)window.clearInterval(timer)},150);
  return()=>window.clearInterval(timer);
 },[pathname,hash]);
 const menu=menuOf(at.id),tab=tabOf(at.id),first=tab?place(tab.pages[0]):at,deeper=first.id!==at.id;
 return <section ref={panel} className="game-panel lm-panel lm-dark" data-size={at.size} data-place={at.id} data-menu={menu?.id} aria-labelledby="game-panel-title">
  <header>{at.size!=='side'&&<Badge replace current={menu===YOU}/>}
   {deeper&&<Link className="game-icon" to={first.path} aria-label={'Back to '+tab!.label} title={'Back to '+tab!.label}><ArrowLeft size={20}/></Link>}
   <h2 id="game-panel-title" className="lm-title" ref={heading} tabIndex={-1}>{tab&&tab.pages.length>1&&!deeper?menu!.label:at.label}</h2>
   {menu&&menu.tabs.length>1&&<TabRow label={menu.label+' pages'} current={tab!.id} replace tabs={menu.tabs.map(t=>({id:t.id,label:t.label,to:place(t.pages[0]).path}))}/>}
   <button type="button" className="game-icon" aria-label="Close panel" title="Close (Esc)" onClick={close}><X size={22}/></button></header>
  <div ref={body} className="game-panel-body">{at.about&&<p className="dash-about">{at.about}</p>}<InPanel.Provider value={true}><Suspense fallback={<p role="status" className="p-4 text-sm">Opening {at.label}…</p>}>
   {at.id==='buildings'?<Places/>:tab&&!deeper&&CARDS[tab.pages[1]]&&<Shelf of={at.id}/>}{children}</Suspense></InPanel.Provider></div>
 </section>;
}

/** Living Earth or Skysea. It stays mounted and asleep under any menu, so closing the menu is being there again. */
function World({held,onLeave}:{held:Held;onLeave:()=>void}){
 const Scene=SCENES[held.id],{label}=place(held.id);
 return <section className="game-panel game-world lm-dark" data-size="full" data-place={held.id} data-resting={held.here?undefined:''} aria-label={label} {...(held.here?{}:{inert:''})}>
  <header><Badge/><h2 className="lm-title">{label}</h2><button type="button" className="game-icon" aria-label={'Leave '+label} title={'Leave '+label} onClick={onLeave}><X size={22}/></button></header>
  <div className="game-panel-body"><WorldRest.Provider value={!held.here}><InPanel.Provider value={true}><Suspense fallback={<p role="status" className="p-4 text-sm">Opening {label}…</p>}>
   {/* The world keeps its own address while the menu over it has another. */}
   <Routes location={held.location}><Route path="*" element={<Scene/>}/></Routes></Suspense></InPanel.Provider></WorldRest.Provider></div>
 </section>;
}

export default function WorldPortal(){
 const {session,loading}=useIdentity(),uid=session?.user.id??'preview';const accountSave=useAccountSave();
 const [entered,setEntered]=useState(false),[mode,setMode]=useState<EntryMode>('solo'),[picked,setPicked]=useState<Portal|null>(null);
 // The world opens with its own interface, so data-hud="full" is what the player sees: objective, movement, Interact,
 // HUD modes and Exit. "World controls" folds the duplicated chrome into the quiet view; the objective always stays.
 const [controls,setControls]=useState(true),[scenery,setScenery]=useState(false);
 const location=useLocation(),{pathname,hash}=location,navigate=useNavigate(),outlet=useOutlet(),depth=useSearchParams()[0].get('depth');
 const at=placeFor(pathname),wanted=!at&&(depth==='world'||depth==='portal');
 const playing=wanted&&entered,arrival=wanted&&!entered,home=!at&&!wanted;
 // A world is where the player is; everything else that opens is a menu over it, and the world rests meanwhile.
 const [heldNow,setHeld]=useState<Held|null>(null),held=playing?null:holdWorld(heldNow,at?.id,location);
 if(held!==heldNow)setHeld(held);
 const inWorld=isHeldWorld(at?.id),menu=!!at&&!inWorld;
 useEffect(()=>{if(!held||held.here||walksItself(pathname))return;setLocalWorldInputPaused(true,'menu');return()=>setLocalWorldInputPaused(false,'menu')},[held,pathname]);
 const panel=useRef<HTMLElement>(null),from=useRef<[number,number]|null>(null);
 // Signing in or out starts a fresh visit, as reloading the portal always did.
 const visitor=useRef(uid);
 useEffect(()=>{if(visitor.current===uid)return;visitor.current=uid;setEntered(false);setMode('solo')},[uid]);
 useEffect(()=>handToOuterGame(navigate),[navigate]);
 // Words and buttons first; the scenery and the game's code follow, so Start Game finds them already here.
 useEffect(()=>{const t=window.setTimeout(()=>{setScenery(true);void loadWorld()},350);return()=>window.clearTimeout(t)},[]);

 const leave=useCallback(async(go:()=>void)=>{
  const el=panel.current;
  if(!el?.animate||calm()){go();return}
  const out=el.animate({opacity:0,transform:'scale(.97)'},{duration:130,easing:'ease-in',fill:'forwards'});
  await out.finished.catch(()=>{});go();
  window.setTimeout(()=>out.cancel(),80); // one step back can stay in the same panel
 },[]);
 // Esc, the close button and Circle / B all mean the same: back to the spot the menu was opened from.
 const resting=held?place(held.id).path:entered?'/portal?depth=world':'/';
 const close=useCallback(()=>void leave(()=>navigate(resting,{replace:true})),[leave,navigate,resting]);
 const quit=useCallback(()=>void leave(()=>{setHeld(null);navigate('/')}),[leave,navigate]);

 // Panels grow out of the button that opened them.
 useEffect(()=>{const down=(e:PointerEvent)=>{from.current=[e.clientX,e.clientY]},key=()=>{from.current=null};
  window.addEventListener('pointerdown',down,true);window.addEventListener('keydown',key,true);
  return()=>{window.removeEventListener('pointerdown',down,true);window.removeEventListener('keydown',key,true)}},[]);
 const id=menu?at.id:undefined;
 useLayoutEffect(()=>{const el=panel.current;if(!el||!id)return;const box=el.getBoundingClientRect(),[x,y]=from.current??[box.left+box.width/2,window.innerHeight];
  el.style.transformOrigin=`${x-box.left}px ${y-box.top}px`},[id]);
 // Leaving a panel gives the keyboard back: to the world when playing, else to the bar item it belongs to.
 const last=useRef<string>();
 useEffect(()=>{const was=last.current;last.current=id;if(!was||id)return;
  if(!home)(document.activeElement as HTMLElement|null)?.blur?.();
  else{const n=BAR.findIndex(m=>m===menuOf(was));(n<0?shown('[data-badge]')[0]:shown('[data-bar]')[n+1])?.focus()}},[id,home]);

 const bar=useCallback((n:number)=>(shown('[data-bar]')[n]??shown('[data-badge]')[0])?.click(),[]);
 const slot=menu?BAR.findIndex(m=>m===menuOf(at.id))+1:0;
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented||typing(e.target)||dialogOpen())return;
   if(e.key==='Escape'){if(menu||arrival){e.preventDefault();close()}return}
   if(/^[1-7]$/.test(e.key)){e.preventDefault();from.current=null;bar(Number(e.key)-1);return}
   // While playing, C opens your character and B your wallet (walking uses WASD, arrows, Shift and E).
   const k=e.key.toLowerCase();if(playing&&!isWorldInputPaused()&&(k==='c'||k==='b')){e.preventDefault();openPlaygroundPanel(k==='c'?'character':'wallet')}
  };
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
 },[playing,menu,arrival,close,bar]);
 useShellGamepad({next:by=>bar((slot+by+6)%6),back:()=>{if((menu||arrival)&&!dialogOpen())close()}});

 const enter=(next:EntryMode)=>{setMode(next);setEntered(true);if(depth!=='world')navigate('/portal?depth=world',{replace:true})};
 // Playground's Play hands over /portal#character=…: that player has chosen a character and came to play, so they go
 // straight in. Waits until the character card has been taken off the address, so the two moves never race.
 const [handedOver]=useState(()=>pathname==='/portal'&&hash.startsWith('#character=')),moved=useRef(false);
 useEffect(()=>{if(!handedOver||moved.current||loading||hash||pathname!=='/portal'||depth)return;moved.current=true;
  const plan=enterPlan(localStorage,session?.user.id??'guest');
  if(plan.id==='sanctuary')enter('solo');else navigate(plan.href,{replace:true,state:{enter:'chosen'}})});
 const page=at&&PAGES.find(p=>p.id===at.id);
 return <div className="game-screen" data-scene={menu?at.size:inWorld?'full':home?'home':playing?'world':'start'} data-entered={entered||undefined} data-quiet={playing&&!controls?'':undefined}>
  <div className="game-poster" aria-hidden="true"/>
  {/* The start card brings its own character preview, so the courtyard steps aside for it: one 3D scene, one body in memory. */}
  {scenery&&!entered&&!held&&!arrival&&at?.size!=='full'&&!at?.ownWorld&&<Suspense fallback={null}><HomeWorld asleep={menu}/></Suspense>}
  {entered&&<div className={'immersive-portal-shell dash-world'+(playing?'':' dash-rest')}><div><Suspense fallback={<p role="status" className="p-4">Loading sanctuary…</p>}><GlobalWorldWalk portals={portalDestinations} color="#759b75" room="lemuria-sanctuary" sanctuary immersive asleep={!playing} stowed={!!held||at?.size==='full'&&at.id!=='map'} keysOff={!playing} startShared={mode==='shared'} onExit={()=>{setEntered(false);setMode('solo');navigate('/',{replace:true})}} onDiscover={setPicked}/></Suspense></div></div>}
  {held&&<World key={held.visit} held={held} onLeave={quit}/>}
  {home&&<WorldPortalHub resting={resting==='/'?null:resting} ready={!loading} onSanctuary={()=>enter('solo')}/>}
  {arrival&&<main className="dash-portal lm-dark">{loading?<p role="status">Checking your account…</p>:<div key={uid+':'+accountSave.revision}><GameArrival onEnter={enter}/></div>}</main>}
  {(playing||arrival||at?.size==='side')&&<Badge replace={menu} current={!!at&&menuOf(at.id)===YOU}/>}
  {at&&menu&&<Panel key={at.id} at={at} close={close} panel={panel}>{page?<main className="game-page" data-page={page.id}>{page.id==='world'?<WorldPanel picked={picked}/>:page.Content&&<page.Content/>}</main>:at.id==='you'?<You/>:outlet}</Panel>}
  <Bar current={at} open={menu} playing={playing} controls={controls} onControls={()=>setControls(o=>!o)}/>
 </div>;
}
