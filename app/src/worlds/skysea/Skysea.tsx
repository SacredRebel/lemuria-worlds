// The React door to Skysea. The game itself is plain three.js in game.ts, shared with the single-file build.
// Players come here from the Sanctuary or the menu and go back to its door in the Sanctuary, through a tide door in Living Earth (?call=…), or to a friend who is already here.
import {useContext,useEffect,useRef,useState} from 'react';
import {useLocation,useNavigate,useSearchParams} from 'react-router-dom';
import {useIdentity} from '../../plugs/identity';
import {useAccountSave} from '../../plugs/account-save';
import {browserSkysea,browserSkyseaEpoch} from './account';
import {useLive,useLiveState} from '../../multiplayer/live/LiveProvider';
import {SKYSEA} from '../../multiplayer/live/places';
import {callOf} from './calls';
import {tabsCompany} from './company';
import {fromDoor,type Through} from './tide-doors';
import {startSkysea,type Skysea as Game} from './game';
import {liveCompany} from './live-company';
import {WalkStick} from '../../game/WalkStick';
import {runs} from '../../game/walk-thumb';
import {WorldRest} from '../../game/world-rest';
import {useStoop} from '../../game/stoop';
import {gleam,useWorldSide} from '../../game/new-menu/side';
import {skySide} from './SkySide';
import './skysea.css';
export default function Skysea(){
 const {session,loading}=useIdentity(),account=useAccountSave(),scope=session?.user.id??'guest';
 if(loading)return <p role="status" className="p-6">Opening your account…</p>;
 return <SkyseaVisit key={scope+':'+browserSkyseaEpoch(scope)} scope={scope} revision={account.revision}/>;
}
function SkyseaVisit({scope,revision}:{scope:string;revision:number}){
 const host=useRef<HTMLDivElement>(null),go=useNavigate(),[asked]=useSearchParams(),{state}=useLocation(),[failed,setFailed]=useState(''),[game,setGame]=useState<Game|null>(null);
 const {live,why}=useLive();useLiveState(live);const inside=Boolean(live?.inside),arrival=live?.arrival?.place===SKYSEA?live.arrival:null;
 // Read once: changing these must not restart a game in progress.
 const start=useRef<{through:Through|null;call:ReturnType<typeof callOf>;why:string}>();start.current??={through:fromDoor(state),call:callOf(asked.get('call')),why};
 useEffect(()=>{
  const el=host.current;if(!el)return;let g:Game|null=null,gone=false;const{through,call,why}=start.current!;
  startSkysea(el,{ownStick:false,storage:browserSkysea(scope),accountProgress:scope!=='guest',call:call?.id,tabs:scope!=='guest'||typeof BroadcastChannel==='undefined'?undefined:()=>tabsCompany(),alone:why||'Open Journey, Neighbours to meet others in a shared world.',
   stepped:()=>{const m=(window as unknown as {__lemuriaMenu?:Parameters<typeof gleam>[0]}).__lemuriaMenu;if(m)gleam(m,matchMedia('(prefers-reduced-motion:reduce)').matches)},
   onLeave:answered=>through?go('/worlds/living-earth',{state:{tide:{door:through.door,answered,tabs:g?.company?.kind==='tabs'}}}):go('/sanctuary?door=skysea')})
   .then(q=>{if(gone){q.stop();return}g=q;(el as HTMLDivElement&{skysea?:Game}).skysea=q;if(scope==='guest'&&through?.tabs&&typeof BroadcastChannel!=='undefined')q.setCompany(tabsCompany());setGame(q)}).catch(e=>{if(!gone)setFailed(String(e?.message??e))});
  return()=>{gone=true;setGame(null);g?.stop();el.replaceChildren()};
 },[go,scope]);
 // In a shared world, everyone there who comes through is seen here. Outside one, tabs of this browser may share.
 useEffect(()=>{if(!game||!live||!inside)return;game.setCompany(liveCompany(live,{yaw:()=>game.S.yaw,pull:at=>game.arrive(at.x,at.z)}));return()=>game.setCompany(null)},[game,live,inside]);
 useEffect(()=>{if(!game||!live||!arrival)return;const a=live.takeArrival(SKYSEA);if(!a)return;const way=Math.random()*Math.PI*2;game.arrive(a.x+Math.sin(way)*2.4,a.z+Math.cos(way)*2.4)},[game,live,arrival]);
 // The one game menu: no title of its own, the calls and finds are rows of the Journey.
 useStoop();useWorldSide(skySide(game,live?()=>live.show():null,!!start.current.through,scope!=='guest'));useEffect(()=>game?.refreshProgress(),[game,revision]);useEffect(()=>{if(game&&game.S.mode==='title')game.act('start')},[game]);
 const resting=useContext(WorldRest);useEffect(()=>game?.rest(resting),[game,resting]);
 return <>{failed&&<p role="alert" className="p-6">Skysea could not start: {failed}.</p>}<div ref={host} hidden={!!failed} style={{position:'absolute',inset:0}}/>{game&&<WalkStick disabled={resting} onMove={v=>game.walk(v.x,v.z,runs(v))}/>}</>;
}
