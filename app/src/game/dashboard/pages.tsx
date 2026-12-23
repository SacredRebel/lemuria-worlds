// The dashboard pages. Each is built once and shown in the shell or as a panel over the world.
// Only real plug data is shown; anything missing says "Planned".
import type {ReactNode} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {Box,CalendarDays,Compass,Gamepad2,Globe2,GraduationCap,House,Leaf,Map,Settings,ShieldCheck,UserCheck,UserRound,Users,Wallet,Flag,Info,type LucideIcon} from 'lucide-react';
import {Button} from '../../shared/ui/button';
import {useIdentity} from '../../plugs/identity';
import {useCommunity} from '../../plugs/useCommunity';
import {pathLabel} from '../../plugs/community';
import {lemuriaCard} from '../../plugs/community-card';
import {missionUrl,missionsNotice,playgroundHome} from '../../plugs/missions';
import {paths} from '../../avatar-pack/higher-self';
import {useHigherSelf} from '../../avatar-pack/useHigherSelf';
import {JourneyPanel} from '../JourneyPanel';
import {campaignKey,readCampaign} from '../sanctuary-campaign';
import {activities} from '../world-activities';
import {worldTemplates} from '../../builder/world-templates';
import {readLibrary} from '../../shared/world-library';
import {Away,CardLink} from '../../theme/kit';
import {sevenWorlds} from '../../worlds/seven-worlds/seven-worlds';
import {useSanctuaryManifest} from '../../worlds/sanctuary/useSanctuaryManifest';
import {BmrTwinPanel} from '../../worlds/black-mountain/BmrTwinPanel';
import {useMissions} from './useMissions';
import {AccountLinks,PanelButton} from '../PlaygroundPanel';
import {ProgressCard} from './HomeCards';
import {MapPanel} from './MapPanel';
import LemuriaHome from '../../pages/LemuriaHome';
import './dashboard.css';

const away=(path:string)=>playgroundHome+path;
function Card({title,children}:{title:string;children:ReactNode}){return <section className="dash-card hub-glass" aria-label={title}><h2>{title}</h2>{children}</section>}
function Planned({children}:{children:ReactNode}){return <p className="dash-planned"><strong>Planned</strong> {children}</p>}
function Out({to,children}:{to:string;children:ReactNode}){return <Away className="dash-link" href={away(to)}>{children}</Away>}
function Go({to,children}:{to:string;children:ReactNode}){return <Link className="dash-link" to={to}>{children}</Link>}

function Membership(){
 const c=useCommunity();
 return <Card title="Membership">
  {c.loading?<p role="status">Checking Playground…</p>
   :c.membership==='member'?<><p role="status">You are a member of Lemuria on Playground.</p><Button variant="outline" size="sm" disabled={c.busy} onClick={()=>void c.leave()}>Leave Lemuria</Button></>
   :c.membership==='not-member'?<><p role="status">You are not a member yet.</p><Button size="sm" disabled={c.busy} onClick={()=>void c.join()}>Join Lemuria on Playground</Button></>
   :<p role="status">{c.membership==='not-verified'?'Lemuria is not yet a verified community on Playground, so membership is not open.':c.membership==='signed-out'?'Sign in to see whether you are a member.':c.membership==='unconfigured'?'This deployment is not connected to Playground yet.':'Membership could not be confirmed right now.'}</p>}
  {c.notice&&<p role="status">{c.notice}</p>}
  {c.membership==='signed-out'&&<Go to="/sign-in?next=/portal">Sign in with Playground</Go>}
 </Card>;
}

function MyJourney(){
 const {session}=useIdentity();const c=useCommunity();const {value}=useHigherSelf();const uid=session?.user.id??'guest';
 return <>
  <Card title="Higher Self"><p>{value.name||'Not named yet'} · {paths.find(p=>p.id===value.path)?.label}</p><PanelButton kind="character" className="dash-link">Customize my Higher Self</PanelButton>
   {c.card&&<p>Playground card: {c.card.name} · {pathLabel(c.card.path)}</p>}</Card>
  <Card title="Sanctuary journey (this device)"><JourneyPanel campaign={readCampaign(campaignKey(uid))} context={{createdWorld:readLibrary(uid).length>0}}/></Card>
  <ProgressCard/>
  <Card title="Verified progress">{c.progress?<p>{c.progress.verifiedXp} XP · rank {c.progress.rank} · {c.progress.completedCount} verified · {c.progress.activeCount} active</p>:<p>{session?'No verified progress returned by Playground.':'Sign in to see verified progress.'}</p>}<Out to="/progress">Open progress on Playground</Out></Card>
 </>;
}

function Missions(){
 const {missions:all,error,retry}=useMissions(),q=(useSearchParams()[0].get('q')??'').trim().slice(0,100);
 const missions=q&&all?all.filter(m=>(m.title+' '+m.category).toLowerCase().includes(q.toLowerCase())):all;
 return <Card title="Missions">
  {q&&<p role="status">Searching for “{q}”. <Link className="dash-link" to="/portal/missions">Show every mission</Link></p>}
  {error?<><p role="status">Mission library unavailable.</p><Button size="sm" variant="outline" onClick={retry}>Retry loading missions</Button></>
   :missions===undefined?<p role="status">Loading missions…</p>
   :missions===null?<p>This build is not connected to Playground. Missions, evidence and review happen there.</p>
   :!missions.length?<p>{q?'No published mission matches.':'No published missions yet.'}</p>
   :<ul className="dash-list">{missions.map(m=><li key={m.id+':'+m.version}><Away href={missionUrl(m.id,m.version,playgroundHome)??away('/missions')}><strong>{m.title}</strong></Away><small>{m.category}{m.expectedMinutes?' · '+m.expectedMinutes+' min':''}</small></li>)}</ul>}
  <p className="dash-note">{missionsNotice}</p>
  {q&&<Out to={'/missions?q='+encodeURIComponent(q)}>Search “{q}” on Playground</Out>}<Out to="/missions">Mission library on Playground</Out><Out to="/my-missions">My missions</Out><Go to="/regenerate">Real impact</Go>
  <Planned>Accepting and following a mission from inside this dashboard.</Planned>
 </Card>;
}

function Communities(){
 return <>
  <Card title="Lemuria community"><p>{lemuriaCard.status==='concept'?'A concept community, not yet verified.':'Status: '+lemuriaCard.status}</p><Go to="/community">Membership, events and the Community Circle</Go><Out to="/communities">Communities on Playground</Out></Card>
  <Card title="Connect inbox"><p>Messages between travelers are kept on Playground.</p><Out to="/connect">Connect inbox</Out></Card>
  <Card title="Other communities"><Planned>A list of other communities you can join, read from Playground.</Planned></Card>
 </>;
}

function Academy(){
 return <>
  <Card title="Activities you can play now"><ul className="dash-list">{activities.map(a=><li key={a.id}><strong>{a.title}</strong></li>)}</ul><Go to="/activities">Open the Regeneration Game Studio</Go></Card>
  <Card title="Courses"><Planned>Courses and learning paths, with progress verified on Playground.</Planned></Card>
 </>;
}

function Create(){
 const {session}=useIdentity();const drafts=readLibrary(session?.user.id??'guest');
 return <>
  <Card title="World templates"><ul className="dash-list">{worldTemplates.map(t=><li key={t.id}><Go to={'/world-builder?template='+t.id}>{t.name}</Go><small>{t.description}</small></li>)}</ul></Card>
  <Card title="Saved on this device"><p>{drafts.length?drafts.length+' saved world'+(drafts.length>1?'s':''):'No saved worlds yet.'}</p><Go to="/builder">World Builder</Go></Card>
  <Card title="Design tools"><Go to="/activities">Regeneration Game Studio</Go><Go to="/build-future-earth">Build Future Earth</Go><Go to="/community-design">Community design and AR field kit (Playground)</Go></Card>
 </>;
}

function WorldIntro(){return <Card title="Enter the world"><p>The portal opens over this dashboard. You choose your character first; your pages stay in the icon row.</p><Go to="/portal?depth=portal">Open the portal</Go></Card>}
function AboutPage(){return <LemuriaHome/>}

function SevenWorldsPage(){
 const {manifest}=useSanctuaryManifest();
 return <>
  <section className="dash-seven" aria-labelledby="seven-worlds"><h3 id="seven-worlds" className="lm-title">Seven Worlds</h3><p>Seven landscapes of Lemuria, from forest to coast, each with stations to visit.</p>
   <ul className="lm-cards">{sevenWorlds.map(w=><li key={w.id}><CardLink to={'/worlds?world='+w.id} title={w.title} text={w.description} chip={w.category+' · concept'} Icon={Globe2}/></li>)}</ul>
   <Go to="/worlds">Explorer journal, 3D viewer and downloads</Go></section>
  <Card title="Sanctuary village"><ul className="dash-list">{manifest?.districts?.map(d=><li key={d.id}><Go to={'/sanctuary?district='+encodeURIComponent(d.id)+'#village-guide'}>{d.label}</Go></li>)}</ul><Go to="/sanctuary">Walk the village</Go></Card>
 </>;
}

function Challenges(){return <Card title="Challenges"><Out to="/challenges">Challenges on Playground</Out><Planned>Challenges listed here with your entries and results.</Planned></Card>}
function ArVr(){return <Card title="AR / VR (experimental)"><p>Headset and phone AR are experimental and depend on your device.</p><Go to="/sanctuary#sanctuary-xr">Open Sanctuary AR / VR</Go></Card>}

function SettingsPage(){
 const {session,profile}=useIdentity();
 return <>
  <Card title="Account"><p>{session?'Signed in as '+(profile?.display_name||'a Playground traveler'):'Not signed in. Worlds work solo without an account.'}</p><AccountLinks/></Card>
  <Card title="Elsewhere"><PanelButton kind="character" className="dash-link">Your look</PanelButton><Go to="/portal/about">About Lemuria Worlds</Go><Go to="/regenerate">Regeneration bridge</Go><Out to="/settings">Settings on Playground</Out></Card>
 </>;
}

function Members(){
 return <><Membership/><Card title="Member directory"><Planned>The members who chose to be listed. No names are shown until Playground provides them.</Planned></Card></>;
}
function Steward(){
 const {role,session}=useIdentity();
 return <Card title="Steward"><p>{session?'Your role here: '+(role??'participant')+'. Lemuria does not raise roles.':'Sign in to see your role.'}</p><Away className="dash-link" href={playgroundHome}>Open Playground, where review happens</Away><Planned>Review queue and community care tools for stewards.</Planned></Card>;
}
function Onboarding(){
 const {session}=useIdentity();const c=useCommunity();const uid=session?.user.id??'guest';const journey=readCampaign(campaignKey(uid)).journey;
 const steps:[string,boolean,string][]=[['Sign in with Playground',Boolean(session),'/sign-in?next=/portal'],['Join the Lemuria community',c.membership==='member','/community'],['Make your character',Boolean(c.card),'panel:character'],['Walk in the Sanctuary',journey.moved,'/portal'],['Complete a verified mission',(c.progress?.completedCount??0)>0,'/portal/missions']];
 return <Card title="Getting started"><ul className="dash-list">{steps.map(([label,done,to])=><li key={label}>{to==='panel:character'?<PanelButton kind="character" className="dash-link">{done?'✓ ':'○ '}{label}</PanelButton>:<Go to={to}>{done?'✓ ':'○ '}{label}</Go>}</li>)}</ul></Card>;
}
function Land(){return <><Card title="Land"><p>Black Mountain Ranch is a proposal. The land has not been acquired.</p></Card><div className="dash-twin"><BmrTwinPanel/></div></>}
function WalletPage(){return <Card title="Wallet · test network only"><p>Nothing financial is live. No balances, payments or tokens exist here.</p><PanelButton kind="wallet" className="dash-link">Open your Playground wallet</PanelButton><Planned>A wallet view on a test network.</Planned></Card>}

// person: about you, not the community. Kept reachable by address, but not in the dashboard bar or menu; the Playground panel replaces it there.
export type DashPage={id:string;label:string;Icon:LucideIcon;Content?:()=>ReactNode;community?:boolean;about?:string;person?:boolean};
// Home is laid out in WorldPortalHub.tsx.
export const PAGES:DashPage[]=[
 {id:'',label:'Home',Icon:House},
 {id:'journey',label:'My Journey',Icon:UserRound,about:'Your own path: your character, your practice in the Sanctuary and your verified progress. Verified XP and rank appear when Worlds is connected to Playground and you sign in.',Content:MyJourney},
 {id:'missions',label:'Missions',Icon:Leaf,about:'Real-world tasks you can take on. The published mission list appears here when Worlds is connected to Playground; accepting and proving a mission happens there.',Content:Missions},
 {id:'world',label:'World Portal',Icon:Globe2,about:'The way into the 3D Sanctuary. It works without an account; shared rooms, when enabled, need a Playground sign-in.',Content:WorldIntro},
 {id:'communities',label:'Communities and inbox',Icon:Users,about:'Lemuria among the other communities, and your messages. Both live on Playground.',Content:Communities},
 {id:'academy',label:'Academy',Icon:GraduationCap,about:'Practice and learning. The games here work now; courses with progress verified on Playground are planned.',Content:Academy},
 {id:'create',label:'Create & Build',Icon:Box,about:'Design your own worlds. Drafts are saved on this device; community design tools open on Playground.',Content:Create},
 {id:'worlds',label:'Worlds',Icon:Compass,about:'Concept worlds and places you can walk now; they are not surveyed sites.',Content:SevenWorldsPage},
 {id:'challenges',label:'Challenges',Icon:CalendarDays,about:'Time-bound community challenges. They run on Playground; a list with your entries and results is planned here.',Content:Challenges},
 {id:'ar-vr',label:'AR / VR',Icon:Gamepad2,about:'Try the Sanctuary in a headset or phone AR. Experimental, and it depends on your device.',Content:ArVr},
 {id:'settings',label:'Settings',Icon:Settings,about:'Your account, your look and the ways out of the dashboard.',Content:SettingsPage,person:true},
 {id:'members',label:'Members',Icon:UserCheck,about:'Who belongs to Lemuria. Your membership shows when Worlds is connected to Playground; a directory of members who chose to be listed is planned.',Content:Members,community:true},
 {id:'steward',label:'Steward',Icon:ShieldCheck,about:'For the people who review work and care for the community. Your role shows after you sign in; review itself happens on Playground.',Content:Steward,community:true},
 {id:'onboarding',label:'Onboarding',Icon:Flag,about:'Your first five steps. Walking in the Sanctuary is remembered on this device; the other ticks come from Playground once Worlds is connected.',Content:Onboarding,community:true},
 {id:'land',label:'Land',Icon:Map,about:'The Black Mountain Ranch proposal. The land has not been acquired; nothing here is a survey, an offer or permission to visit.',Content:Land,community:true},
 {id:'wallet',label:'Wallet',Icon:Wallet,about:'Planned: a test-network wallet view. Nothing financial is live, and XP never turns into tokens or money.',Content:WalletPage,community:true,person:true},
 {id:'map',label:'Map',Icon:Map,Content:MapPanel},
 {id:'about',label:'About Lemuria Worlds',Icon:Info,Content:AboutPage,person:true},
];
export const pagePath=(id:string)=>id?'/portal/'+id:'/portal';
