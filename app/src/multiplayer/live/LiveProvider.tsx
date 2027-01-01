// Gives every page the same live session, or null where playing online is not open. See live-gate.ts.
import {createContext,lazy,Suspense,useContext,useEffect,useMemo,useState,useSyncExternalStore,type ReactNode} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {playground,plugConfig} from '../../plugs/playground-auth';
import {beforeSignOut,useIdentity} from '../../plugs/identity';
import {useHumanAvatar} from '../../avatar-pack/HumanAvatarContext';
import type {Live} from './live';import {liveGate} from './live-gate';import {isLook} from './look';import {standIn} from './people-link';import {readWay,watchWay} from '../../avatar-pack/ways';import {lookFor,personOf,watchPersonLook} from '../../avatar-pack/people';
// The session and its lines on screen load only once playing online is open, so a closed game carries none of it.
const LiveHud=lazy(()=>import('./LiveHud').then(m=>({default:m.LiveHud})));
declare global{interface Window{__livePeers?:()=>{id:string;name:string;x:number;z:number;place:string;act:string;state:string}[]}}
const Context=createContext<{live:Live|null;why:string}>({live:null,why:''});
const env=import.meta.env as Record<string,string|undefined>;
export function LiveProvider({children}:{children:ReactNode}){
 const {session,loading}=useIdentity(),uid=session?.user.id??null,{model}=useHumanAvatar(),navigate=useNavigate(),{pathname}=useLocation();
 const gate=useMemo(()=>liveGate({flag:env.VITE_LIVE_ROOMS,local:env.VITE_LIVE_LOCAL_STACK,host:window.location.hostname,backend:plugConfig?.url??null,signedIn:Boolean(uid)}),[uid]);
 const [live,setLive]=useState<Live|null>(null),[missed,setMissed]=useState(false);
 useEffect(()=>{
  if(!gate.open||loading||!playground)return;
  let mine=true,end=()=>{};setMissed(false);
  void import('./live').then(({Live})=>{if(!mine)return;const l=new Live(async(action,data)=>{// A request that hangs, as after sleep or a change of network, is given up so the session can recover.
   // Joining voice may fall together with the first drawing of the land, so it is given longer. It is never sent twice.
   const stop=new AbortController(),t=window.setTimeout(()=>stop.abort(),action==='voice'?25000:8000);
   try{const {data:out,error}=await playground!.rpc('lemuria_live_v1',{p_action:action,p_data:data}).abortSignal(stop.signal);if(error)throw Error(error.message);return out}finally{window.clearTimeout(t)}});
  // The room server, where one is set. Without it nothing else changes: playing together goes through Playground as ever.
  const url=env.VITE_LIVE_ROOM_URL?.trim();if(url)l.client.door={url,token:async fresh=>{const a=playground!.auth,{data}=fresh?await a.refreshSession():await a.getSession();return data.session?.access_token??null}};
  // Public squares have a switch of their own, and need the proposal in docs/design/proposed/lemuria-squares.v1.sql.
  if(env.VITE_LIVE_SQUARES==='true')l.square=async()=>{const{data:out,error}=await playground!.rpc('lemuria_square_v1');if(error)throw Error(error.message);return String((out as {world?:unknown}|null)?.world??'')};
  // Checks against a disposable local backend may look inside; a deployment never sets this flag.
  if(env.VITE_LIVE_LOCAL_STACK==='true')(window as unknown as {__live?:Live}).__live=l;
  setLive(l);void l.refresh().then(()=>{if(mine)return l.resume()});const off=beforeSignOut(()=>l.leave()),t=window.setInterval(()=>{if(!document.hidden)void l.refresh()},15000);
  end=()=>{off();window.clearInterval(t);setLive(null);l.dispose()}},()=>{if(mine)setMissed(true)});
  return()=>{mine=false;end()};
 },[gate.open,uid,loading]);
 // A sign-in is renewed every hour or so: the room hears of it before the old one ends.
 const token=session?.access_token;useEffect(()=>{if(token)live?.client.line?.refresh(token)},[live,token]);
 // Where everyone is drawn, for the browser checks. It belongs to the session: a world can come and go while another stays.
 useEffect(()=>{if(!live)return;window.__livePeers=()=>live.snap.peers.map(p=>{const t=live.client.tracks.get(p.id)?.at(Date.now());return{id:p.id,name:p.name,x:t?.x??p.x,z:t?.z??p.z,place:p.place,act:p.act,state:p.state}});return()=>{delete window.__livePeers}},[live]);
 useEffect(()=>{if(!live)return;const away=(r:string)=>{/* Out of a house, the land waits behind it: the menu takes that for being there already, so go back to it directly. */if(live.at?.startsWith('house:')&&r==='/worlds/living-earth'){live.present(false);navigate(r)}else if(!live.way(r))navigate(r)};
  // Whoever says "we go" on a page of the menu has decided. With the menu still open it would ask once more, and the others would leave alone.
  const open=()=>document.documentElement.classList.contains('menu-open');let t=0;live.go=r=>{window.clearInterval(t);if(!live.at||!open()){away(r);return}live.present(false);let n=0;t=window.setInterval(()=>{if(open()&&n++<200)return;window.clearInterval(t);away(r)},25)};return()=>window.clearInterval(t)},[live,navigate]);
 useEffect(()=>{if(live){const id=model?.lookId??model?.stockId;live.client.look=isLook(id)?id:standIn(id)??'default';
  const tell=()=>{live.body=model?.stockId&&personOf(model.stockId)?{person:{...lookFor(model.stockId),way:readWay()},move:live.body?.move??null,n:live.body?.n??0}:null;live.client.dress=live.body?{...live.body.person}:null};tell();const a=watchPersonLook(tell),b=watchWay(tell);return()=>{a();b()}}},[live,model]);
 const value=useMemo(()=>({live,why:gate.why||(missed?'Playing together could not be loaded. Check your connection, then reload the game.':'')}),[live,gate.why,missed]);
 return<Context.Provider value={value}>{children}{live&&pathname!=='/sign-in'&&<Suspense fallback={null}><LiveHud live={live}/></Suspense>}</Context.Provider>;
}
/** The live session, or null. Pass it into a Canvas as a prop: contexts do not cross into it. */
export const useLive=()=>useContext(Context);
const none=()=>()=>{},zero=()=>0;
/** Re-renders on every change of the session. */
export function useLiveState(live:Live|null){return useSyncExternalStore(live?.subscribe??none,live?.stamp??zero)}
