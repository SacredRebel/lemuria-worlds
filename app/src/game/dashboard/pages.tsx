// What the menu's reading panel shows of the game's own pages.
// Only real plug data is shown; anything missing says "Planned".
import type {ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {Box,CalendarDays,Compass,Gamepad2,Globe2,GraduationCap,House,Leaf,Map,Settings,ShieldCheck,UserCheck,UserRound,Users,Wallet,Flag,Info,type LucideIcon} from 'lucide-react';
import {Button} from '../../shared/ui/button';
import {useIdentity} from '../../plugs/identity';
import {useCommunity} from '../../plugs/useCommunity';
import {pathLabel} from '../../plugs/community';
import {lemuriaCard} from '../../plugs/community-card';
import {playgroundHome} from '../../plugs/missions';
import {paths} from '../../avatar-pack/higher-self';
import {useHigherSelf} from '../../avatar-pack/useHigherSelf';
import {JourneyPanel} from '../JourneyPanel';
import {campaignKey,readCampaign} from '../sanctuary-campaign';
import {activities} from '../world-activities';
import {readLibrary} from '../../shared/world-library';
import {Away} from '../../theme/kit';
import {BmrTwinPanel} from '../../worlds/black-mountain/BmrTwinPanel';
import {MissionsPage} from './MissionsPage';
import {PlaygroundLink} from '../../plugs/playground-links';
import {ProgressCard} from './HomeCards';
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
  <Card title="Higher Self"><p>{value.name||'Not named yet'} · {paths.find(p=>p.id===value.path)?.label}</p><PlaygroundLink page="character" className="dash-link">Customize my Higher Self</PlaygroundLink>
   {c.card&&<p>Playground card: {c.card.name} · {pathLabel(c.card.path)}</p>}</Card>
  <Card title="Sanctuary journey (this device)"><JourneyPanel campaign={readCampaign(campaignKey(uid))} context={{createdWorld:readLibrary(uid).length>0}}/></Card>
  <ProgressCard/>
  <Card title="Verified progress">{c.progress?<p>{c.progress.verifiedXp} XP · rank {c.progress.rank} · {c.progress.completedCount} verified · {c.progress.activeCount} active</p>:<p>{session?'No verified progress returned by Playground.':'Sign in to see verified progress.'}</p>}<Out to="/progress">Open progress on Playground</Out></Card>
 </>;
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


function AboutPage(){return <LemuriaHome/>}


function Challenges(){return <Card title="Challenges"><Out to="/challenges">Challenges on Playground</Out><Planned>Challenges listed here with your entries and results.</Planned></Card>}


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
 return <Card title="Getting started"><ul className="dash-list">{steps.map(([label,done,to])=><li key={label}>{to==='panel:character'?<PlaygroundLink page="character" className="dash-link">{done?'✓ ':'○ '}{label}</PlaygroundLink>:<Go to={to}>{done?'✓ ':'○ '}{label}</Go>}</li>)}</ul></Card>;
}
function Land(){return <><Card title="Land"><p>Black Mountain Ranch is a proposal. The land has not been acquired.</p></Card><div className="dash-twin"><BmrTwinPanel/></div></>}

// Pages without content are addresses only: the menu opens the part that holds them (GameShell.tsx, OPENS).
export type DashPage={id:string;label:string;Icon:LucideIcon;Content?:()=>ReactNode;about?:string};
export const PAGES:DashPage[]=[
 {id:'',label:'Home',Icon:House},
 {id:'journey',label:'My Journey',Icon:UserRound,about:'Your own path: your character, your practice in the Sanctuary and your verified progress. Verified XP and rank appear when Worlds is connected to Playground and you sign in.',Content:MyJourney},
 {id:'missions',label:'Missions',Icon:Leaf,Content:MissionsPage},
 {id:'world',label:'World Portal',Icon:Globe2},
 {id:'communities',label:'Communities and inbox',Icon:Users,about:'Lemuria among the other communities, and your messages. Both live on Playground.',Content:Communities},
 {id:'academy',label:'Academy',Icon:GraduationCap,about:'Practice and learning. The games here work now; courses with progress verified on Playground are planned.',Content:Academy},
 {id:'create',label:'Create & Build',Icon:Box},
 {id:'worlds',label:'Worlds',Icon:Compass},
 {id:'challenges',label:'Challenges',Icon:CalendarDays,about:'Time-bound community challenges. They run on Playground; a list with your entries and results is planned here.',Content:Challenges},
 {id:'ar-vr',label:'AR / VR',Icon:Gamepad2},
 {id:'settings',label:'Settings',Icon:Settings},
 {id:'members',label:'Members',Icon:UserCheck,about:'Who belongs to Lemuria. Your membership shows when Worlds is connected to Playground; a directory of members who chose to be listed is planned.',Content:Members},
 {id:'steward',label:'Steward',Icon:ShieldCheck,about:'For the people who review work and care for the community. Your role shows after you sign in; review itself happens on Playground.',Content:Steward},
 {id:'onboarding',label:'Onboarding',Icon:Flag,about:'Your first five steps. Walking in the Sanctuary is remembered on this device; the other ticks come from Playground once Worlds is connected.',Content:Onboarding},
 {id:'land',label:'Land',Icon:Map,about:'The Black Mountain Ranch proposal. The land has not been acquired; nothing here is a survey, an offer or permission to visit.',Content:Land},
 {id:'wallet',label:'Wallet',Icon:Wallet},
 {id:'map',label:'Map',Icon:Map},
 {id:'about',label:'About Lemuria Worlds',Icon:Info,Content:AboutPage},
];
export const pagePath=(id:string)=>id?'/portal/'+id:'/portal';
