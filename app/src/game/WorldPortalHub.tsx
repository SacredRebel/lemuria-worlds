// Home: the cinematic front of the World Portal, brought over from Mark's playground-app work, laid over the living world.
import {useState} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {ArrowRight,Bell,CalendarDays,ChevronRight,Compass,Gamepad2,Globe2,Leaf,Map as MapIcon,MapPin,Search,Sparkles,UserRound,Users,Wallet} from 'lucide-react';
import {paths} from '../avatar-pack/higher-self';
import {useHigherSelf} from '../avatar-pack/useHigherSelf';
import {useIdentity} from '../plugs/identity';
import {missionUrl,playgroundHome} from '../plugs/missions';
import {useMissions} from './dashboard/useMissions';
import {PanelButton,playgroundAccountUrl} from './PlaygroundPanel';
import type {SanctuaryManifest,VillageDistrict} from '../worlds/sanctuary/sanctuary';
import {useSanctuaryManifest} from '../worlds/sanctuary/useSanctuaryManifest';
import {BlackMountainCard} from './dashboard/HomeCards';
import {startLabel} from './start-game';
import './world-portal-hub.css';

const village='/sanctuary';
const away=(path:string)=>playgroundHome+path;
// Absolute addresses are Playground pages; the rest are routes of this site.
function Go({to,children,...rest}:{to:string;children:React.ReactNode;className?:string;'aria-label'?:string;'aria-current'?:'page';onClick?:()=>void}){
 return to.startsWith('/')?<Link to={to} {...rest}>{children}</Link>:<a href={to} {...rest}>{children}</a>;
}
const districtPath=(d:VillageDistrict)=>village+'?district='+encodeURIComponent(d.id)+'#village-guide';

function VillageMapLink({manifest}:{manifest?:SanctuaryManifest}){
 return <Link className="hub-map" to={village+'#village-guide'} aria-label="Open village map">
  {manifest?<span className="hub-map-plot" aria-hidden="true"><span className="hub-map-north">N</span>{manifest.districts?.map(d=><span key={d.id} className="hub-map-point" title={d.label} style={{left:(d.x-manifest.bounds.minX)/(manifest.bounds.maxX-manifest.bounds.minX)*100+'%',top:(d.z-manifest.bounds.minZ)/(manifest.bounds.maxZ-manifest.bounds.minZ)*100+'%'}}/>)}</span>:<Compass size={30}/>}
  <span>Village map</span>
 </Link>;
}

/** Inside Playground its own bar already carries the brand, the account and sign-in. */
const framed=window.parent!==window;
export function WorldPortalHub({entered,ready}:{entered:boolean;ready:boolean}){
 const navigate=useNavigate();const {profile,session}=useIdentity();const {value}=useHigherSelf();const {manifest}=useSanctuaryManifest();
 const [query,setQuery]=useState(''),[searchOpen,setSearchOpen]=useState(false);
 const term=query.trim().toLowerCase();const places=term?manifest?.districts?.filter(d=>d.label.toLowerCase().includes(term))??[]:[];
 const {missions,error,retry}=useMissions();
 const name=value.name||profile?.display_name||'Lemuria Traveler';
 const initials=name.split(/\s+/).filter(Boolean).slice(0,2).map(w=>Array.from(w)[0]).join('').toUpperCase();
 return <div className="portal-hub" data-framed={framed||undefined}>
  <header className="hub-header">
   {!framed&&<><Link to="/portal/about" className="hub-brand">LEMURIA</Link>
   <p className="hub-motto">A Living World for a Regenerative Earth</p></>}
   <div className="hub-search-area" onFocus={()=>setSearchOpen(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setSearchOpen(false)}} onKeyDown={e=>{if(e.key==='Escape')setSearchOpen(false)}}>
    <form className="hub-search" role="search" onSubmit={e=>{e.preventDefault();const exact=places.find(p=>p.label.toLowerCase()===term);if(exact)navigate(districtPath(exact));else if(term)window.location.assign(away('/missions?q='+encodeURIComponent(query.trim())))}}>
     <button type="submit" aria-label="Submit portal search"><Search size={17}/></button>
     <input type="search" aria-label="Search missions or places" placeholder="Search missions or places…" value={query} onChange={e=>{setQuery(e.target.value);setSearchOpen(true)}} maxLength={100}/>
    </form>
    {searchOpen&&places.length>0&&<div className="hub-search-results" aria-label="Matching village places">{places.map(p=><Link key={p.id} to={districtPath(p)}><MapPin size={15}/><span>{p.label}</span><ChevronRight size={14}/></Link>)}</div>}
   </div>
   {!framed&&<div className="hub-header-links">
    <Go aria-label="Connect inbox" to={away('/connect')}><Bell size={20}/></Go>
    <Go aria-label="Communities" to="/portal/communities"><Users size={21}/></Go>
    <a aria-label="My account on Playground (new tab)" href={playgroundAccountUrl} target="_blank" rel="noopener noreferrer"><UserRound size={20}/></a>
    {!session&&<Link className="hub-signin" to={'/sign-in?next='+'/portal'}>Sign in</Link>}
   </div>}
  </header>
  <main className="hub-grid">
   <section className="hub-profile hub-glass" aria-labelledby="hub-profile-title">
    <PanelButton kind="character" className="hub-portrait" aria-label="Customize my Higher Self"><span aria-hidden="true">{initials}</span><img src="/portal/portal-traveler.webp" alt="" onError={e=>{e.currentTarget.hidden=true}}/></PanelButton>
    <h2 id="hub-profile-title">{name}</h2>
    <p>{paths.find(p=>p.id===value.path)?.label}</p>
    <Go to={session?'/portal/journey':'/sign-in?next=/portal'} className="hub-progress"><span>Verified progress</span><strong>{session?'On Playground':'Sign in'}</strong></Go>
    <div className="hub-profile-links"><PanelButton kind="character"><Sparkles/>Higher Self</PanelButton><PanelButton kind="wallet"><Wallet/>Wallet</PanelButton><a href={away('/my-missions')}><Leaf/>My missions</a><Link to="/regenerate"><Globe2/>Impact</Link></div>
   </section>
   <section className="hub-world" aria-labelledby="hub-title">
    <div className="hub-world-head">
     <h1 id="hub-title">The World Portal</h1>
     <p>Meet · Explore · Collaborate · Create real-world impact</p>
     <nav className="hub-world-nav" aria-label="World activities"><Link to={village}><Compass size={17}/>Explore</Link><Link to="/community"><Users size={17}/>Meet</Link><Link to="/portal/challenges"><CalendarDays size={17}/>Challenges</Link><Link to={village+'#sanctuary-xr'}><Gamepad2 size={18}/>AR / VR</Link></nav>
    </div>
    <div className="hub-world-entry">{!ready?<p role="status">Checking your account…</p>:entered?<Link className="hub-enter" to="/portal?depth=world"><Compass size={19}/>Return to the world</Link>:<Link className="hub-enter" to="/portal?depth=portal"><Compass size={19}/>{startLabel(session?.user.id??'guest')}</Link>}<Link to="/worlds/living-earth?place=village"><MapPin size={18}/>Explore the village</Link></div>
   </section>
   <aside className="hub-rail" aria-label="Missions and community">
    <section className="hub-focus hub-glass"><Leaf size={23}/><div><h2>Today’s Focus</h2><p>Explore a mission or meet travelers in the Sanctuary.</p></div></section>
    <div className="hub-maps"><VillageMapLink manifest={manifest}/><BlackMountainCard/></div>
    <section className="hub-paper hub-missions">
     <div className="hub-panel-title"><h2><Leaf size={18}/>Featured Missions</h2><Link to="/portal/missions">View all <ArrowRight size={13}/></Link></div>
     {error?<div><p role="status">Mission library unavailable.</p><button className="hub-mission-retry" type="button" onClick={retry}>Retry loading missions</button></div>
      :missions===undefined?<p role="status">Loading missions…</p>
      :missions===null?<p>Missions, evidence and review happen on Playground.</p>
      :!missions.length?<p>No published missions yet.</p>
      :missions.slice(0,3).map((m,i)=><a className="hub-mission" key={m.id+':'+m.version} href={missionUrl(m.id,m.version,playgroundHome)??away('/missions')}><span className={'hub-mission-art hub-mission-art-'+i}/><span><strong>{m.title}</strong><small>{m.expectedMinutes?m.expectedMinutes+' min':m.category}</small></span><ChevronRight size={14}/></a>)}
    </section>
   </aside>
   <nav className="hub-quick" aria-label="Today"><Link to="/portal/map"><MapIcon size={18}/>Map</Link><Link to="/portal/missions"><Leaf size={18}/>Missions</Link><Link to={village+'#village-guide'}><Compass size={18}/>Village</Link></nav>
  </main>
 </div>;
}
