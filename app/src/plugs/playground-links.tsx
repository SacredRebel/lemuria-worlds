// What lives on Playground (your character there, your wallet, your account) is one link away, in a tab of its own.
// Nothing is sent along: no session, token or personal data. When you come back, the game reads your character again.
import {useSyncExternalStore,type ReactNode} from 'react';
import {ExternalLink} from 'lucide-react';
import {playgroundHome} from './missions';
import {useIdentity} from './identity';

export type PlaygroundPage='character'|'wallet'|'account';
const PATHS:Record<PlaygroundPage,string>={character:'/avatar',wallet:'/wallet',account:'/account'};
export const playgroundUrl=(page:PlaygroundPage,origin:string=playgroundHome)=>origin+PATHS[page];

let away=false,revision=0;
const listeners=new Set<()=>void>();
/** Leaving for Playground, and coming back: only a visit that began here makes the game look again. */
export const leaveForPlayground=()=>{away=true};
export function backFromPlayground(visible:boolean){if(!away||!visible)return false;away=false;revision++;for(const l of listeners)l();return true}
const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}};
/** Goes up each time you come back from Playground; hooks that load the character read it again. */
export const useCharacterRevision=()=>useSyncExternalStore(subscribe,()=>revision,()=>revision);
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>backFromPlayground(!document.hidden));

export function PlaygroundLink({page,className,children,'aria-label':label}:{page:PlaygroundPage;className?:string;children:ReactNode;'aria-label'?:string}){
 return <a className={className} aria-label={label} href={playgroundUrl(page)} target="_blank" rel="noopener noreferrer" onClick={leaveForPlayground}>{children}</a>;
}
/** Account lives on Playground. Signing this browser out of Worlds stays here. */
export function AccountLinks({className='dash-link',signOut=true}:{className?:string;signOut?:boolean}){
 const {session,signOut:out}=useIdentity();
 return <><PlaygroundLink page="account" className={className}>Account on Playground<ExternalLink size={13} aria-hidden="true" style={{display:'inline',marginLeft:4}}/></PlaygroundLink>
  {signOut&&session&&<button type="button" className={className} onClick={()=>void out()}>Sign out of Worlds on this device</button>}</>;
}
