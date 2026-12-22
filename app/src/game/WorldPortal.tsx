// The one game screen. The living world is always behind; every address opens a panel over it (dashboard/places.ts).
// Home and the world share this shell, so moving between panels never reloads the world.
import {useAccountSave} from '../plugs/account-save';
import {lazy,Suspense,useCallback,useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {Link,useLocation,useNavigate,useOutlet,useSearchParams} from 'react-router-dom';
import {ArrowLeft,ExternalLink,House,MoreHorizontal,SlidersHorizontal,Sparkles,Wallet,X} from 'lucide-react';
import {useIdentity} from '../plugs/identity';
import {playgroundOrigin} from '../plugs/playground-auth';
import {isWorldInputPaused} from '../plugs/world-input';
import {InPanel} from '../theme/in-panel';
import type {Portal} from '../worlds/future-earth/global-world';
import {WorldPortalHub} from './WorldPortalHub';
import {WorldPanel} from './WorldPanel';
import {GameArrival} from './GameArrival';
import type {EntryMode} from './game-start';
import {openPlaygroundPanel,PanelButton,playgroundAccountUrl} from './PlaygroundPanel';
import {portalDestinations} from './portal-destinations';
import {PAGES} from './dashboard/pages';
import {GROUPS,MORE,groupOf,place,placeFor,type Place} from './dashboard/places';
import {handToOuterGame} from './outer-game';
import {useShellGamepad} from './useShellGamepad';
import './game-screen.css';

const loadWorld=()=>import('../worlds/future-earth/GlobalWorldWalk');
const GlobalWorldWalk=lazy(()=>loadWorld().then(m=>({default:m.GlobalWorldWalk})));
const HomeWorld=lazy(()=>import('./HomeWorld'));

const calm=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const typing=(t:EventTarget|null)=>t instanceof HTMLElement&&!!t.closest('input,select,textarea,[contenteditable]');
const dialogOpen=()=>!!document.querySelector('[role="dialog"],[role="alertdialog"]');

function Bar({current,playing,controls,onControls}:{current:Place|null;playing:boolean;controls:boolean;onControls:()=>void}){
 const [more,setMore]=useState(false),here=useLocation().key,toggle=useRef<HTMLButtonElement>(null);
 useEffect(()=>setMore(false),[here]);
 useEffect(()=>{if(!more)return;
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();setMore(false);toggle.current?.focus()}};
  const away=(e:PointerEvent)=>{if(!(e.target as HTMLElement).closest?.('.game-more,.game-more-toggle'))setMore(false)};
  window.addEventListener('keydown',key,true);window.addEventListener('pointerdown',away);
  return()=>{window.removeEventListener('keydown',key,true);window.removeEventListener('pointerdown',away)};
 },[more]);
 const group=current&&groupOf(current.id);
 return <nav className="dash-bar" aria-label="Dashboard">
  <Link data-bar to="/" aria-current={!current?'page':undefined}><House size={20}/><span>Home</span></Link>
  {GROUPS.map(({id,label,Icon,pages})=><Link data-bar key={id} to={place(pages[0]).path} aria-current={group?.id===id?'page':undefined}><Icon size={20}/><span>{label}</span></Link>)}
  <button data-bar ref={toggle} type="button" className="game-more-toggle" aria-expanded={more} aria-controls="game-more" aria-current={MORE.some(g=>g===group)?'page':undefined} onClick={()=>setMore(o=>!o)}><MoreHorizontal size={20}/><span>More</span></button>
  <div id="game-more" className="game-more" hidden={!more}>
   {MORE.map(g=><section key={g.id} aria-label={g.label}><h2>{g.label}</h2>{g.pages.map(id=>{const {path,label,Icon}=place(id);return <Link key={id} to={path} aria-current={id===current?.id?'page':undefined}><Icon size={18}/>{label}</Link>})}</section>)}
   <section aria-label="Playground"><h2>Playground</h2>
    <PanelButton kind="character"><Sparkles size={18}/>Your character</PanelButton><PanelButton kind="wallet"><Wallet size={18}/>Your wallet</PanelButton>
    <a href={playgroundAccountUrl} target="_blank" rel="noopener noreferrer"><ExternalLink size={18}/>Account &amp; settings</a>
    {playgroundOrigin&&<a href={playgroundOrigin} target={window.parent!==window?'_blank':undefined} rel="noopener noreferrer"><ArrowLeft size={18}/>Back to Playground</a>}
   </section>
  </div>
  {playing&&<button type="button" className="dash-world-toggle" aria-label="World controls" title="World controls" aria-pressed={controls} onClick={onControls}><SlidersHorizontal size={20}/></button>}
 </nav>;
}

/** One panel over the world: a heading, the sibling pages as tabs and a way back. */
function Panel({at,close,panel,children}:{at:Place;close:()=>void;panel:React.RefObject<HTMLElement>;children:ReactNode}){
 const heading=useRef<HTMLHeadingElement>(null),body=useRef<HTMLDivElement>(null),{pathname,hash}=useLocation();
 useEffect(()=>{heading.current?.focus({preventScroll:true});body.current?.scrollTo({top:0});
  const tab=panel.current?.querySelector<HTMLElement>('header nav [aria-current]'),row=tab?.parentElement;
  if(tab&&row)row.scrollLeft+=tab.getBoundingClientRect().left-row.getBoundingClientRect().left-(row.clientWidth-tab.offsetWidth)/2},[pathname,panel]);
 // An anchor may point into a panel that is still loading, so look for it for a few seconds.
 useEffect(()=>{
  const id=hash.slice(1);if(!/^[A-Za-z][\w-]*$/.test(id))return;
  let tries=0;const timer=window.setInterval(()=>{const el=document.getElementById(id);if(el)el.scrollIntoView();if(el||++tries>40)window.clearInterval(timer)},150);
  return()=>window.clearInterval(timer);
 },[pathname,hash]);
 const tabs=groupOf(at.id);
 const arrows=(e:React.KeyboardEvent<HTMLElement>)=>{
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  const links=[...e.currentTarget.querySelectorAll('a')],i=links.indexOf(document.activeElement as HTMLAnchorElement);
  if(i<0)return;e.preventDefault();links[(i+(e.key==='ArrowRight'?1:-1)+links.length)%links.length].focus();
 };
 return <section ref={panel} className="game-panel" data-size={at.size} data-place={at.id} aria-labelledby="game-panel-title">
  <header><h2 id="game-panel-title" ref={heading} tabIndex={-1}>{at.label}</h2>
   {tabs&&<nav aria-label={tabs.label+' pages'} onKeyDown={arrows}>{tabs.pages.map(id=>{const p=place(id);return <Link key={id} to={p.path} aria-current={id===at.id?'page':undefined}>{p.label}</Link>})}</nav>}
   <button type="button" aria-label="Close panel" title="Close (Esc)" onClick={close}><X size={22}/></button></header>
  <div ref={body} className="game-panel-body">{at.about&&<p className="dash-about">{at.about}</p>}<InPanel.Provider value={true}><Suspense fallback={<p role="status" className="p-4 text-sm">Opening {at.label}…</p>}>{children}</Suspense></InPanel.Provider></div>
 </section>;
}

export default function WorldPortal(){
 const {session,loading}=useIdentity(),uid=session?.user.id??'preview';const accountSave=useAccountSave();
 const [entered,setEntered]=useState(false),[mode,setMode]=useState<EntryMode>('solo'),[picked,setPicked]=useState<Portal|null>(null);
 // The world opens with its own interface, so data-hud="full" is what the player sees: objective, movement, Interact,
 // HUD modes and Exit. "World controls" folds the duplicated chrome into the quiet view; the objective always stays.
 const [controls,setControls]=useState(true),[scenery,setScenery]=useState(false);
 const {pathname,hash,key:step}=useLocation(),navigate=useNavigate(),outlet=useOutlet(),depth=useSearchParams()[0].get('depth');
 const at=placeFor(pathname),wanted=!at&&(depth==='world'||depth==='portal');
 const playing=wanted&&entered,arrival=wanted&&!entered,home=!at&&!wanted;
 const covered=!!at&&at.size!=='side';
 const panel=useRef<HTMLElement>(null),from=useRef<[number,number]|null>(null);
 // Signing in or out starts a fresh visit, as reloading the portal always did.
 const visitor=useRef(uid);
 useEffect(()=>{if(visitor.current===uid)return;visitor.current=uid;setEntered(false);setMode('solo')},[uid]);
 useEffect(()=>handToOuterGame(navigate),[navigate]);
 // Playground's Play hands over /portal#character=…: that player came to play, so it opens the start card as it always did.
 // Waits until the character card has been taken off the address, so the two replacements never race.
 const [handedOver]=useState(()=>pathname==='/portal'&&hash.startsWith('#character=')),moved=useRef(false);
 useEffect(()=>{if(!handedOver||moved.current||hash||pathname!=='/portal'||depth)return;moved.current=true;navigate('/portal?depth=portal',{replace:true})},[handedOver,hash,pathname,depth,navigate]);
 // Words and buttons first; the scenery and the game's code follow, so Start Game finds them already here.
 useEffect(()=>{const t=window.setTimeout(()=>{setScenery(true);void loadWorld()},350);return()=>window.clearTimeout(t)},[]);

 const leave=useCallback(async(go:()=>void)=>{
  const el=panel.current;
  if(!el?.animate||calm()){go();return}
  const out=el.animate({opacity:0,transform:'scale(.97)'},{duration:130,easing:'ease-in',fill:'forwards'});
  await out.finished.catch(()=>{});go();
  window.setTimeout(()=>out.cancel(),80); // one step back can stay in the same panel
 },[]);
 // A view opened from inside Living Earth closes back into the game, where the player stood.
 const returnTo=(useLocation().state as {returnTo?:string}|null)?.returnTo;
 const resting=entered?'/portal?depth=world':'/';
 const close=useCallback(()=>void leave(()=>returnTo?navigate(returnTo,{state:{resume:true}}):navigate(resting)),[leave,navigate,resting,returnTo]);
 const back=useCallback(()=>void leave(()=>step==='default'?navigate(resting):navigate(-1)),[leave,navigate,resting,step]);

 // Panels grow out of the button that opened them.
 useEffect(()=>{const down=(e:PointerEvent)=>{from.current=[e.clientX,e.clientY]},key=()=>{from.current=null};
  window.addEventListener('pointerdown',down,true);window.addEventListener('keydown',key,true);
  return()=>{window.removeEventListener('pointerdown',down,true);window.removeEventListener('keydown',key,true)}},[]);
 const id=at?.id;
 useLayoutEffect(()=>{const el=panel.current;if(!el||!id)return;const box=el.getBoundingClientRect(),[x,y]=from.current??[box.left+box.width/2,window.innerHeight];
  el.style.transformOrigin=`${x-box.left}px ${y-box.top}px`},[id]);
 // Leaving a panel gives the keyboard back: to the world when playing, else to the bar item it belongs to.
 const last=useRef<string>();
 useEffect(()=>{const was=last.current;last.current=id;if(!was||id)return;
  if(entered)(document.activeElement as HTMLElement|null)?.blur?.();
  else{const n=GROUPS.findIndex(g=>g.pages.includes(was));document.querySelectorAll<HTMLElement>('[data-bar]')[n<0?6:n+1]?.focus()}},[id,entered]);

 const bar=useCallback((n:number)=>document.querySelectorAll<HTMLElement>('[data-bar]')[n]?.click(),[]);
 const slot=!at?0:Math.max(0,GROUPS.findIndex(g=>g.pages.includes(at.id))+1)||6;
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented||typing(e.target)||dialogOpen())return;
   if(e.key==='Escape'){if(!home&&!playing){e.preventDefault();back()}return}
   if(/^[1-7]$/.test(e.key)){e.preventDefault();from.current=null;bar(Number(e.key)-1);return}
   // While playing, C opens your character and B your wallet (walking uses WASD, arrows, Shift and E).
   const k=e.key.toLowerCase();if(playing&&!isWorldInputPaused()&&(k==='c'||k==='b')){e.preventDefault();openPlaygroundPanel(k==='c'?'character':'wallet')}
  };
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
 },[playing,home,back,bar]);
 useShellGamepad({next:by=>bar((Math.min(slot,5)+by+6)%6),back:()=>{if(!home&&!playing&&!dialogOpen())back()}});

 const enter=(next:EntryMode)=>{setMode(next);setEntered(true);if(depth!=='world')navigate('/portal?depth=world',{replace:true})};
 const walking=playing||(entered&&at?.size==='side');
 const page=at&&PAGES.find(p=>p.id===at.id);
 return <div className="game-screen" data-scene={at?at.size:home?'home':playing?'world':'start'} data-entered={entered||undefined} data-quiet={playing&&!controls?'':undefined}>
  <div className="game-poster" aria-hidden="true"/>
  {/* The start card brings its own character preview, so the courtyard steps aside for it: one 3D scene, one body in memory. */}
  {scenery&&!entered&&!arrival&&at?.size!=='full'&&!at?.ownWorld&&<Suspense fallback={null}><HomeWorld asleep={covered}/></Suspense>}
  {entered&&<div className={'immersive-portal-shell dash-world'+(walking?'':' dash-rest')}><div><Suspense fallback={<p role="status" className="p-4">Loading sanctuary…</p>}><GlobalWorldWalk portals={portalDestinations} color="#759b75" room="lemuria-sanctuary" sanctuary immersive asleep={covered} stowed={at?.size==='full'&&at.id!=='map'} keysOff={!walking} startShared={mode==='shared'} onExit={()=>{setEntered(false);setMode('solo');navigate('/portal?depth=portal',{replace:true})}} onDiscover={setPicked}/></Suspense></div></div>}
  {home&&<WorldPortalHub entered={entered} ready={!loading}/>}
  {arrival&&<main className="dash-portal">{loading?<p role="status">Checking your account…</p>:<div key={uid+':'+accountSave.revision}><GameArrival onEnter={enter}/></div>}</main>}
  {at&&<Panel key={at.id} at={at} close={close} panel={panel}>{page?<main className="game-page" data-page={page.id}>{page.id==='world'?<WorldPanel picked={picked}/>:page.Content&&<page.Content/>}</main>:outlet}</Panel>}
  <Bar current={at} playing={playing} controls={controls} onControls={()=>setControls(o=>!o)}/>
 </div>;
}
