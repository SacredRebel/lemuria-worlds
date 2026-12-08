// The cinematic front of the World Portal, brought over from Mark's playground-app work.
// Platform pages (missions, communities, progress) open on Playground; worlds open here.
import {useEffect,useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {ArrowRight,Bell,Box,CalendarDays,ChevronRight,Compass,Gamepad2,Globe2,GraduationCap,House,Leaf,MapPin,Menu,Radio,Search,Settings,Sparkles,UserRound,Users} from 'lucide-react';
import {paths} from '../avatar-pack/higher-self';
import {useHigherSelf} from '../avatar-pack/useHigherSelf';
import {useIdentity} from '../plugs/identity';
import {fetchAuthorizedMissions,missionUrl,playgroundHome,type AuthorizedMission} from '../plugs/missions';
import type {SanctuaryManifest,VillageDistrict} from '../worlds/sanctuary/sanctuary';
import {useSanctuaryManifest} from '../worlds/sanctuary/useSanctuaryManifest';
import './world-portal-hub.css';

const village='/sanctuary';
const away=(path:string)=>playgroundHome+path;
// Absolute addresses are Playground pages; the rest are routes of this site.
function Go({to,children,...rest}:{to:string;children:React.ReactNode;className?:string;'aria-label'?:string;'aria-current'?:'page';onClick?:()=>void}){
 return to.startsWith('/')?<Link to={to} {...rest}>{children}</Link>:<a href={to} {...rest}>{children}</a>;
}
const nav=[['/','Home',House],['/avatar','My Journey',UserRound],[away('/missions'),'Missions',Leaf],['/portal','World Portal',Globe2],[away('/communities'),'Communities',Users],['/activities','Academy',GraduationCap],['/builder','Create & Build',Box],['/worlds','Seven Worlds',Compass],[away('/challenges'),'Challenges',CalendarDays],[village+'#sanctuary-xr','AR / VR',Gamepad2],[away('/settings'),'Settings',Settings]] as const;
const cards=[['/avatar','My Higher Self','Customize your explorer',Sparkles,'self'],['/worlds/future-earth','Future Earth','Explore projects and places',Globe2,'earth'],['/activities','Academy','Learning and tools',GraduationCap,'academy'],['/builder','Create & Build','Design your own world',Box,'build']] as const;
const districtPath=(d:VillageDistrict)=>village+'?district='+encodeURIComponent(d.id)+'#village-guide';

function VillageMapLink({manifest}:{manifest?:SanctuaryManifest}){
 return <Link className="hub-map" to={village+'#village-guide'} aria-label="Open village map">
  {manifest?<span className="hub-map-plot" aria-hidden="true"><span className="hub-map-north">N</span>{manifest.districts?.map(d=><span key={d.id} className="hub-map-point" title={d.label} style={{left:(d.x-manifest.bounds.minX)/(manifest.bounds.maxX-manifest.bounds.minX)*100+'%',top:(d.z-manifest.bounds.minZ)/(manifest.bounds.maxZ-manifest.bounds.minZ)*100+'%'}}/>)}</span>:<Compass size={30}/>}
  <span>Village map</span>
 </Link>;
}

export function WorldPortalHub(){
 const navigate=useNavigate();const {profile,session}=useIdentity();const {value}=useHigherSelf();const {manifest}=useSanctuaryManifest();
 const [menuOpen,setMenuOpen]=useState(false),[query,setQuery]=useState(''),[searchOpen,setSearchOpen]=useState(false);
 const term=query.trim().toLowerCase();const places=term?manifest?.districts?.filter(d=>d.label.toLowerCase().includes(term))??[]:[];
 // undefined: loading; null: this build is not connected to Playground.
 const [missions,setMissions]=useState<AuthorizedMission[]|null>();const [missionError,setMissionError]=useState(false),[attempt,setAttempt]=useState(0);
 useEffect(()=>{let live=true;fetchAuthorizedMissions().then(m=>{if(live)setMissions(m)},()=>{if(live)setMissionError(true)});return()=>{live=false}},[attempt]);
 const name=value.name||profile?.display_name||'Lemuria Traveler';
 return <div className="portal-hub">
  <div className="hub-header">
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
    <Go aria-label="My account" to="/account"><UserRound size={20}/></Go>
    <button className="hub-menu-toggle" type="button" aria-label="Playground menu" aria-expanded={menuOpen} aria-controls="hub-navigation" onClick={()=>setMenuOpen(o=>!o)}><Menu size={20}/></button>
   </div>
  </div>
  <div className="hub-grid">
   <nav id="hub-navigation" className="hub-nav hub-glass" data-open={menuOpen} aria-label="Playground">{nav.map(([to,label,Icon])=><Go key={label} to={to} onClick={()=>setMenuOpen(false)} aria-current={to==='/portal'?'page':undefined}><Icon size={19}/>{label}</Go>)}</nav>
   <section className="hub-profile hub-glass" aria-labelledby="hub-profile-title">
    <Link to="/avatar" className="hub-portrait" aria-label="Customize my Higher Self"><UserRound size={58}/></Link>
    <h2 id="hub-profile-title">{name}</h2>
    <p>{paths.find(p=>p.id===value.path)?.label}</p>
    <Go to={session?away('/progress'):'/account'} className="hub-progress"><span>Verified progress</span><strong>{session?'On Playground':'Sign in'}</strong></Go>
    <div className="hub-profile-links"><Link to="/avatar"><Sparkles/>Higher Self</Link><a href={away('/my-missions')}><Leaf/>My missions</a><a href={away('/progress')}><Globe2/>Impact</a></div>
   </section>
   <section className="hub-world" aria-labelledby="hub-title">
    <div className="hub-world-head">
     <h1 id="hub-title">The World Portal</h1>
     <p>Meet · Explore · Collaborate · Create real-world impact</p>
     <nav className="hub-world-nav" aria-label="World activities"><Link to={village}><Compass size={17}/>Explore</Link><a href={away('/connect')}><Users size={17}/>Meet</a><a href={away('/challenges')}><CalendarDays size={17}/>Challenges</a><Link to={village+'#sanctuary-xr'}><Gamepad2 size={18}/>AR / VR</Link></nav>
    </div>
    <VillageMapLink manifest={manifest}/>
    <div className="hub-world-entry"><a className="hub-enter" href="#game-arrival"><Compass size={19}/>Enter Lemuria</a><Link to={village}><MapPin size={18}/>Explore the village</Link><Link to="/sanctuary/play"><Gamepad2 size={18}/>Play the game</Link></div>
   </section>
   <aside className="hub-rail" aria-label="Missions and community">
    <section className="hub-focus hub-glass"><Leaf size={23}/><div><h2>Today’s Focus</h2><p>Explore a mission or meet travelers in the Sanctuary.</p></div></section>
    <section className="hub-paper">
     <div className="hub-panel-title"><h2><Leaf size={18}/>Featured Missions</h2><a href={away('/missions')}>View all <ArrowRight size={13}/></a></div>
     {missionError?<div><p role="status">Mission library unavailable.</p><button className="hub-mission-retry" type="button" onClick={()=>{setMissionError(false);setAttempt(n=>n+1)}}>Retry loading missions</button></div>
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
   <nav className="hub-launchers" aria-label="Playground tools">{cards.map(([to,title,subtitle,Icon,art])=><Link to={to} className={'hub-tile hub-tile-'+art} key={to}><Icon size={26}/><span><strong>{title}</strong><small>{subtitle}</small></span><ChevronRight size={17}/></Link>)}</nav>
  </div>
 </div>;
}
