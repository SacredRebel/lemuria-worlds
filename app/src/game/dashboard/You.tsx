// You: who you are in Lemuria and everything that is yours. It holds what stood on Home's profile card and in More.
import {ArrowLeft,Globe2,Leaf,TrendingUp,UserRound} from 'lucide-react';
import {lazy,Suspense} from 'react';
import {Link} from 'react-router-dom';
import {paths} from '../../avatar-pack/higher-self';
import {usePortrait} from '../../avatar-pack/portrait';
import {useHigherSelf} from '../../avatar-pack/useHigherSelf';
import {useIdentity} from '../../plugs/identity';
import {playgroundOrigin} from '../../plugs/playground-auth';
import {Row} from '../../theme/kit';
import {place,YOU} from './places';

const framed=window.parent!==window;
const Journal=lazy(()=>import('./Journal'));
const LINES:Record<string,string>={avatar:'Body, colours, outfit and linen looks',wallet:'Test network only. Nothing financial is live',settings:'Your account and settings on Playground',account:'Sign in, sign out and saves','ar-vr':'See the Sanctuary in a headset or on a phone',about:'What this place is, and what it is not'};
export function useYou(){
 const {profile}=useIdentity(),{value}=useHigherSelf(),name=value.name||profile?.display_name||'Lemuria Traveler';
 return{name,path:paths.find(p=>p.id===value.path)?.label};
}
/** The character the player walks as. A plain figure until they have chosen one. */
export function Portrait(){
 const picture=usePortrait();
 return <span className="you-portrait" aria-hidden="true">{picture?<img src={picture} alt=""/>:<UserRound/>}</span>;
}
/** Top left on every screen: your character, and the way to You. */
export function Badge({current,replace}:{current?:boolean;replace?:boolean}){
 const {name}=useYou();
 return <Link className="you-badge" data-badge to={place('you').path} replace={replace} aria-label={'You: '+name} aria-current={current?'page':undefined}><Portrait/></Link>;
}
export function You(){
 const {name,path}=useYou(),{session}=useIdentity();
 return <main className="game-page you" data-page="you">
  <div className="you-head"><Portrait/><div><p className="lm-title">{name}</p>{path&&<p>{path}</p>}</div></div>
  <Suspense fallback={null}><Journal/></Suspense>
  <ul className="lm-rows" aria-label="Your pages">{YOU.tabs[0].pages.slice(1).map(id=>{const p=place(id);return <li key={id}><Row to={p.path} title={p.label} text={LINES[id]} Icon={p.Icon}/></li>})}</ul>
  <ul className="lm-rows" aria-label="Your progress">
   <li><Row to={session?'/portal/journey':'/sign-in?next=/portal'} title="Verified progress" text={session?'On Playground':'Sign in to see it'} Icon={TrendingUp}/></li>
   <li><Row to="/portal/missions#yours" title="My missions" text="Today's step, practice and verified" Icon={Leaf}/></li>
   <li><Row to="/regenerate" title="Impact" text="The regeneration bridge" Icon={Globe2}/></li>
   {playgroundOrigin&&<li><a className="lm-row" href={playgroundOrigin} target={framed?'_blank':undefined} rel="noopener noreferrer"><ArrowLeft aria-hidden="true"/><span>Back to Playground</span></a></li>}
  </ul>
 </main>;
}
