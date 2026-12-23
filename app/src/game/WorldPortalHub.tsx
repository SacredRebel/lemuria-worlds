// Home: the cinematic front of the World Portal, brought over from Mark's playground-app work, laid over the living world.
import {useState} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {ArrowRight,Bell,CalendarDays,ChevronRight,Compass,Gamepad2,Globe2,Leaf,Map as MapIcon,MapPin,Search,Sparkles,UserRound,Users,Wallet} from 'lucide-react';
import {useIdentity} from '../plugs/identity';
import {missionUrl,playgroundHome} from '../plugs/missions';
import {useMissions} from './dashboard/useMissions';
import {playgroundAccountUrl} from './PlaygroundPanel';
import type {SanctuaryManifest,VillageDistrict} from '../worlds/sanctuary/sanctuary';
import {useSanctuaryManifest} from '../worlds/sanctuary/useSanctuaryManifest';
import {BlackMountainCard} from './dashboard/HomeCards';
import {Badge} from './dashboard/You';
import {ago,enterPlan,writeStart} from './start-game';
import {useAccountSave,useStartGuard} from '../plugs/account-save';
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

/** Enter: straight into the world. Later visits go on where this player was; a first one meets the land's own card, where
 * the character is chosen once. Another place, a shared room or a different character: the start page, one link below. */
function Enter({resting,onSanctuary}:{resting:string|null;onSanctuary:()=>void}){
 const navigate=useNavigate(),{session}=useIdentity(),account=useAccountSave(),scope=session?.user.id??'guest';
 const plan=enterPlan(localStorage,scope),{waiting,blind}=useStartGuard(plan.returning);
 const go=()=>{try{writeStart(localStorage,scope,plan.id)}catch{/* an optional device note */}
  if(plan.id==='sanctuary')onSanctuary();else navigate(plan.href,{state:{enter:'on'}})};
 return <div className="hub-world-entry">
  {resting?<Link className="hub-enter lm-button" data-main to={resting}><Compass size={20}/>Return to the world</Link>
   :<button type="button" className="hub-enter lm-button" data-main disabled={waiting} onClick={go}><Compass size={20}/>{blind?'Enter as a new player':'Enter'}</button>}
  <p className="hub-enter-line" role="status">{resting?'The world is waiting where you left it.':waiting?'Checking your account for where you left off…':blind?'Your account has not answered. If you enter now, this becomes your saved place.':plan.returning?'Continue in '+plan.title+(plan.at?' · '+ago(plan.at):''):'Choose who you walk as, then step onto the land.'}</p>
  {account.guest&&!resting&&<p className="lm-prompt"><span>This device has a journey you played as a guest.</span><button type="button" className="lm-button" onClick={account.addGuest}>Add it to my account</button></p>}
  <div className="hub-more-ways"><Link className="lm-button" to="/worlds/living-earth?place=village"><MapPin size={18}/>Explore the village</Link><Link className="lm-button" to="/portal?depth=portal">Start somewhere else</Link></div>
 </div>;
}

/** Inside Playground its own bar already carries the brand, the account and sign-in. */
const framed=window.parent!==window;
export function WorldPortalHub({resting,ready,onSanctuary}:{/** The way back to a world that is waiting behind Home. */resting:string|null;ready:boolean;onSanctuary:()=>void}){
 const navigate=useNavigate();const {session}=useIdentity();const {manifest}=useSanctuaryManifest();
 const [query,setQuery]=useState(''),[searchOpen,setSearchOpen]=useState(false);
 const term=query.trim().toLowerCase();const places=term?manifest?.districts?.filter(d=>d.label.toLowerCase().includes(term))??[]:[];
 const {missions,error,retry}=useMissions();
 return <div className="portal-hub" data-framed={framed||undefined}>
  <header className="hub-header"><Badge/>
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
   <section className="hub-world" aria-labelledby="hub-title">
    <div className="hub-world-head">
     <h1 id="hub-title">The World Portal</h1>
     <p>Meet · Explore · Collaborate · Create real-world impact</p>
     <nav className="hub-world-nav" aria-label="World activities"><Link to={village}><Compass size={17}/>Explore</Link><Link to="/community"><Users size={17}/>Meet</Link><Link to="/portal/challenges"><CalendarDays size={17}/>Challenges</Link><Link to={village+'#sanctuary-xr'}><Gamepad2 size={18}/>AR / VR</Link></nav>
    </div>
    {ready?<Enter resting={resting} onSanctuary={onSanctuary}/>:<p role="status">Checking your account…</p>}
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
  </main>
 </div>;
}
