// The cinematic front of the World Portal, brought over from Mark's playground-app work.
// Each left-menu entry is a page inside this shell; the running world is shown in its centre.
import {Fragment,useState,type ReactNode} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {ArrowLeft,ArrowRight,ExternalLink,Wallet,Bell,Box,CalendarDays,ChevronRight,Compass,Gamepad2,Globe2,GraduationCap,Leaf,MapPin,Menu,Radio,Search,Sparkles,UserRound,Users} from 'lucide-react';
import {paths} from '../avatar-pack/higher-self';
import {useHigherSelf} from '../avatar-pack/useHigherSelf';
import {useIdentity} from '../plugs/identity';
import {playgroundOrigin} from '../plugs/playground-auth';
import {missionUrl,playgroundHome} from '../plugs/missions';
import {useMissions} from './dashboard/useMissions';
import {BAR_PAGES,PAGES,pagePath} from './dashboard/pages';
import {PanelButton,playgroundAccountUrl} from './PlaygroundPanel';
import type {SanctuaryManifest,VillageDistrict} from '../worlds/sanctuary/sanctuary';
import {useSanctuaryManifest} from '../worlds/sanctuary/useSanctuaryManifest';
import {BlackMountainCard,ProgressCard} from './dashboard/HomeCards';
import {startLabel} from './start-game';
import './world-portal-hub.css';

const village='/sanctuary';
const away=(path:string)=>playgroundHome+path;
// Absolute addresses are Playground pages; the rest are routes of this site.
function Go({to,children,...rest}:{to:string;children:React.ReactNode;className?:string;'aria-label'?:string;'aria-current'?:'page';onClick?:()=>void}){
 return to.startsWith('/')?<Link to={to} {...rest}>{children}</Link>:<a href={to} {...rest}>{children}</a>;
}
const cards=[['panel:character','My Higher Self','Customize your explorer',Sparkles,'self'],['/worlds/future-earth','Future Earth','Explore projects and places',Globe2,'earth'],['/activities','Academy','Learning and tools',GraduationCap,'academy'],['/builder','Create & Build','Design your own world',Box,'build']] as const;
const districtPath=(d:VillageDistrict)=>village+'?district='+encodeURIComponent(d.id)+'#village-guide';

function VillageMapLink({manifest}:{manifest?:SanctuaryManifest}){
 return <Link className="hub-map" to={village+'#village-guide'} aria-label="Open village map">
  {manifest?<span className="hub-map-plot" aria-hidden="true"><span className="hub-map-north">N</span>{manifest.districts?.map(d=><span key={d.id} className="hub-map-point" title={d.label} style={{left:(d.x-manifest.bounds.minX)/(manifest.bounds.maxX-manifest.bounds.minX)*100+'%',top:(d.z-manifest.bounds.minZ)/(manifest.bounds.maxZ-manifest.bounds.minZ)*100+'%'}}/>)}</span>:<Compass size={30}/>}
  <span>Village map</span>
 </Link>;
}

export type Depth='dashboard'|'portal'|'world';
export function WorldPortalHub({page,depth,content,world}:{page:string;depth:Depth;content?:ReactNode;world?:ReactNode}){
 const navigate=useNavigate();const {pathname}=useLocation();const {profile,session}=useIdentity();const {value}=useHigherSelf();const {manifest}=useSanctuaryManifest();
 const [menuOpen,setMenuOpen]=useState(false),[query,setQuery]=useState(''),[searchOpen,setSearchOpen]=useState(false);
 const term=query.trim().toLowerCase();const places=term?manifest?.districts?.filter(d=>d.label.toLowerCase().includes(term))??[]:[];
 const {missions,error,retry}=useMissions();
 const name=value.name||profile?.display_name||'Lemuria Traveler';
 const home=page===''||depth==='world';
 const initials=name.split(/\s+/).filter(Boolean).slice(0,2).map(w=>Array.from(w)[0]).join('').toUpperCase();
 return <div className="portal-hub" data-depth={depth} data-page={page}>
  <div className="hub-header">
   <Link to="/" className="hub-brand">LEMURIA</Link>
   <p className="hub-motto">A Living World for a Regenerative Earth</p>
   <div className="hub-search-area" onFocus={()=>setSearchOpen(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setSearchOpen(false)}} onKeyDown={e=>{if(e.key==='Escape')setSearchOpen(false)}}>
    <form className="hub-search" role="search" onSubmit={e=>{e.preventDefault();const exact=places.find(p=>p.label.toLowerCase()===term);if(exact)navigate(districtPath(exact));else if(term)window.location.assign(away('/missions?q='+encodeURIComponent(query.trim())))}}>
     <button type="submit" aria-label="Submit portal search"><Search size={17}/></button>
     <input type="search" aria-label="Search missions or places" placeholder="Search missions or places…" value={query} onChange={e=>{setQuery(e.target.value);setSearchOpen(true)}} maxLength={100}/>
    </form>
    {searchOpen&&places.length>0&&<div className="hub-search-results" aria-label="Matching village places">{places.map(p=><Link key={p.id} to={districtPath(p)}><MapPin size={15}/><span>{p.label}</span><ChevronRight size={14}/></Link>)}</div>}
   </div>
   <div className="hub-header-links">
    <Go aria-label="Connect inbox" to={away('/connect')}><Bell size={20}/></Go>
    <Go aria-label="Communities on Playground" to={away('/communities')}><Users size={21}/></Go>
    <a aria-label="My account on Playground (new tab)" href={playgroundAccountUrl} target="_blank" rel="noopener noreferrer"><UserRound size={20}/></a>
    {!session&&<Link className="hub-signin" to={'/sign-in?next='+encodeURIComponent(pathname)}>Sign in</Link>}
    <button className="hub-menu-toggle" type="button" aria-label="Playground menu" aria-expanded={menuOpen} aria-controls="hub-navigation" onClick={()=>setMenuOpen(o=>!o)}><Menu size={20}/></button>
   </div>
  </div>
  <div className="hub-grid">
   <nav id="hub-navigation" className="hub-nav hub-glass" data-open={menuOpen} aria-label="Playground">{BAR_PAGES.map(({id,label,Icon,community},i)=><Fragment key={id}>{community&&!BAR_PAGES[i-1].community&&<hr className="dash-sep"/>}<Link to={pagePath(id)} onClick={()=>setMenuOpen(false)} aria-current={id===page?'page':undefined}><Icon size={19}/>{label}</Link></Fragment>)}<hr className="dash-sep"/><PanelButton kind="character"><Sparkles size={19}/>Your character</PanelButton><PanelButton kind="wallet"><Wallet size={19}/>Wallet</PanelButton><a href={playgroundAccountUrl} target="_blank" rel="noopener noreferrer"><ExternalLink size={19}/>Account &amp; settings</a>{playgroundOrigin&&<><hr className="dash-sep"/><a href={playgroundOrigin} target={window.parent!==window?'_blank':undefined} rel="noopener noreferrer"><ArrowLeft size={19}/>Back to Playground</a></>}</nav>
   {home&&<section className="hub-profile hub-glass" aria-labelledby="hub-profile-title">
    <PanelButton kind="character" className="hub-portrait" aria-label="Customize my Higher Self"><span aria-hidden="true">{initials}</span><img src="/portal/portal-traveler.webp" alt="" onError={e=>{e.currentTarget.hidden=true}}/></PanelButton>
    <h2 id="hub-profile-title">{name}</h2>
    <p>{paths.find(p=>p.id===value.path)?.label}</p>
    <Go to={session?away('/progress'):'/sign-in?next=/portal'} className="hub-progress"><span>Verified progress</span><strong>{session?'On Playground':'Sign in'}</strong></Go>
    <div className="hub-profile-links"><PanelButton kind="character"><Sparkles/>Higher Self</PanelButton><PanelButton kind="wallet"><Wallet/>Wallet</PanelButton><a href={away('/my-missions')}><Leaf/>My missions</a><a href={away('/progress')}><Globe2/>Impact</a></div>
   </section>}
   {(home||world)&&<section className="hub-world" hidden={!home} aria-labelledby="hub-title">
    {!world&&<>
    <div className="hub-world-head">
     <h1 id="hub-title">The World Portal</h1>
     <p>Meet · Explore · Collaborate · Create real-world impact</p>
     <nav className="hub-world-nav" aria-label="World activities"><Link to={village}><Compass size={17}/>Explore</Link><a href={away('/connect')}><Users size={17}/>Meet</a><a href={away('/challenges')}><CalendarDays size={17}/>Challenges</a><Link to={village+'#sanctuary-xr'}><Gamepad2 size={18}/>AR / VR</Link></nav>
    </div>
    <VillageMapLink manifest={manifest}/>
    <div className="hub-world-entry"><Link className="hub-enter" to="/portal?depth=portal"><Compass size={19}/>{startLabel(session?.user.id??'guest')}</Link><Link to={village}><MapPin size={18}/>Explore the village</Link></div>
    </>}
    {world&&home&&<h1 id="hub-title" className="sr-only">The World Portal</h1>}
    {world&&<div className={depth==='world'?'immersive-portal-shell dash-world':'dash-window'}><div>{world}</div></div>}
    {world&&depth!=='world'&&<Link className="hub-enter dash-return" to="/portal?depth=world"><Compass size={19}/>Return to the world</Link>}
   </section>}
   {home?<>
   <aside className="hub-rail" aria-label="Missions and community">
    <section className="hub-focus hub-glass"><Leaf size={23}/><div><h2>Today’s Focus</h2><p>Explore a mission or meet travelers in the Sanctuary.</p></div></section>
    <ProgressCard/>
    <BlackMountainCard/>
    <section className="hub-paper">
     <div className="hub-panel-title"><h2><Leaf size={18}/>Featured Missions</h2><a href={away('/missions')}>View all <ArrowRight size={13}/></a></div>
     {error?<div><p role="status">Mission library unavailable.</p><button className="hub-mission-retry" type="button" onClick={retry}>Retry loading missions</button></div>
      :missions===undefined?<p role="status">Loading missions…</p>
      :missions===null?<p>Missions, evidence and review happen on Playground.</p>
      :!missions.length?<p>No published missions yet.</p>
      :missions.slice(0,3).map((m,i)=><a className="hub-mission" key={m.id+':'+m.version} href={missionUrl(m.id,m.version,playgroundHome)??away('/missions')}><span className={'hub-mission-art hub-mission-art-'+i}/><span><strong>{m.title}</strong><small>{m.expectedMinutes?m.expectedMinutes+' min':m.category}</small></span><ChevronRight size={14}/></a>)}
    </section>
    <section className="hub-paper">
     <div className="hub-panel-title"><h2><Radio size={18}/>Gather Together</h2></div>
     <div className="hub-gather"><span className="hub-mission-art"/><div><strong>Community Circle</strong><p>Open the Sanctuary to see available room options.</p><Link to={village}>Enter Sanctuary <ArrowRight size={13}/></Link></div></div>
    </section>
   </aside>
   <nav className="hub-launchers" aria-label="Playground tools">{cards.map(([to,title,subtitle,Icon,art])=>{const inner=<><Icon size={26}/><span><strong>{title}</strong><small>{subtitle}</small></span><ChevronRight size={17}/></>;return to==='panel:character'?<PanelButton kind="character" className={'hub-tile hub-tile-'+art} key={to}>{inner}</PanelButton>:<Link to={to} className={'hub-tile hub-tile-'+art} key={to}>{inner}</Link>})}</nav>
   </>:<section className="dash-page" aria-labelledby="hub-title"><h1 id="hub-title">{PAGES.find(p=>p.id===page)?.label}</h1>{PAGES.find(p=>p.id===page)?.about&&<p className="dash-about">{PAGES.find(p=>p.id===page)?.about}</p>}{content}</section>}
  </div>
 </div>;
}
