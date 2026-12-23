// You: who you are in Lemuria and everything that is yours. It holds what stood on Home's profile card and in More.
import {ArrowLeft,ExternalLink,Globe2,Leaf,Sparkles,TrendingUp,Wallet} from 'lucide-react';
import {Link} from 'react-router-dom';
import {paths} from '../../avatar-pack/higher-self';
import {useHigherSelf} from '../../avatar-pack/useHigherSelf';
import {useIdentity} from '../../plugs/identity';
import {playgroundHome} from '../../plugs/missions';
import {playgroundOrigin} from '../../plugs/playground-auth';
import {Row} from '../../theme/kit';
import {PanelButton,playgroundAccountUrl} from '../PlaygroundPanel';
import {place,YOU} from './places';

const framed=window.parent!==window;
const LINES:Record<string,string>={avatar:'Linen looks, colours and importing a body',wallet:'Test network only. Nothing financial is live',settings:'Account, look and settings on Playground',account:'Sign in, sign out and saves','ar-vr':'See the Sanctuary in a headset or on a phone',about:'What this place is, and what it is not'};
/** The player's picture and name, or their initials while there is no picture. */
export function useYou(){
 const {profile}=useIdentity(),{value}=useHigherSelf(),name=value.name||profile?.display_name||'Lemuria Traveler';
 return{name,path:paths.find(p=>p.id===value.path)?.label,initials:name.split(/\s+/).filter(Boolean).slice(0,2).map(w=>Array.from(w)[0]).join('').toUpperCase()};
}
export function Portrait({initials}:{initials:string}){
 return <span className="you-portrait" aria-hidden="true">{initials}<img src="/portal/portal-traveler.webp" alt="" onError={e=>{e.currentTarget.hidden=true}}/></span>;
}
/** Top left on every screen: your character, and the way to You. */
export function Badge({current,replace}:{current?:boolean;replace?:boolean}){
 const {name,initials}=useYou();
 return <Link className="you-badge" data-badge to={place('you').path} replace={replace} aria-label={'You: '+name} aria-current={current?'page':undefined}><Portrait initials={initials}/></Link>;
}
export function You(){
 const {name,path,initials}=useYou(),{session}=useIdentity();
 return <main className="game-page you" data-page="you">
  <div className="you-head"><Portrait initials={initials}/><div><p className="lm-title">{name}</p>{path&&<p>{path}</p>}</div></div>
  <ul className="lm-rows" aria-label="Your character and progress">
   <li><PanelButton kind="character" className="lm-row"><Sparkles aria-hidden="true"/><span>Your character<small>Higher Self: body, colours and outfit</small></span></PanelButton></li>
   <li><PanelButton kind="wallet" className="lm-row"><Wallet aria-hidden="true"/><span>Your Playground wallet<small>Test network only</small></span></PanelButton></li>
   <li><Row to={session?'/portal/journey':'/sign-in?next=/portal'} title="Verified progress" text={session?'On Playground':'Sign in to see it'} Icon={TrendingUp}/></li>
   <li><Row href={playgroundHome+'/my-missions'} title="My missions" text="On Playground" Icon={Leaf}/></li>
   <li><Row to="/regenerate" title="Impact" text="The regeneration bridge" Icon={Globe2}/></li>
  </ul>
  <ul className="lm-rows" aria-label="Your pages">{YOU.tabs[0].pages.slice(1).map(id=>{const p=place(id);return <li key={id}><Row to={p.path} title={p.label} text={LINES[id]} Icon={p.Icon}/></li>})}</ul>
  <ul className="lm-rows" aria-label="Playground">
   <li><Row href={playgroundAccountUrl} title="Account & settings" text="On Playground" Icon={ExternalLink}/></li>
   {playgroundOrigin&&<li><a className="lm-row" href={playgroundOrigin} target={framed?'_blank':undefined} rel="noopener noreferrer"><ArrowLeft aria-hidden="true"/><span>Back to Playground</span></a></li>}
  </ul>
 </main>;
}
