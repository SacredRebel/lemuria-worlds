// The React door to the Celestial Kingdom. The game itself is plain three.js in game.ts, shared with the standalone page.
// It is offered only in a build that holds its models (vite.config.ts, game/multiverse/worlds.ts).
import {useContext,useEffect,useRef,useState} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {WorldRest} from '../../game/world-rest';
import {useStoop} from '../../game/stoop';
import {useWorldSide} from '../../game/new-menu/side';
import {cameThrough,home,HOME} from '../../game/multiverse/worlds';
import {useVisit,type Visit} from '../../game/multiverse/useVisit';
import {CELESTIAL_PASSPORT} from './passport';
import {celestialSide} from './CelestialSide';
import {tabsCompany} from './company';
import {celestialCompany,PLACE} from './live-company';
import {useLive} from '../../multiplayer/live/LiveProvider';
import {usePlace,AWAY} from '../../multiplayer/live/usePlace';
import {startCelestial,type Celestial as Game} from './game';
import './celestial.css';
export default function Celestial(){
 const visit=useVisit(CELESTIAL_PASSPORT);
 return visit?<CelestialVisit key={visit.key} visit={visit}/>:<p role="status" className="p-6">Opening your account…</p>;
}
function CelestialVisit({visit}:{visit:Visit}){
 const{store,account}=visit,leave=useRef(()=>{});
 const host=useRef<HTMLDivElement>(null),go=useNavigate(),gate=useRef(cameThrough(useLocation().state,'celestial')).current,[failed,setFailed]=useState(''),[game,setGame]=useState<Game|null>(null);
 // Through the gate in Living Earth back to that gate; everyone else back to the Sanctuary.
 leave.current=()=>gate?go(HOME,{state:home('celestial')}):go('/sanctuary?door=celestial');
 useEffect(()=>{
  const el=host.current;if(!el)return;let g:Game|null=null,gone=false;
  startCelestial(el,{shelf:f=>'/worlds/celestial/'+f,tabs:typeof BroadcastChannel==='undefined'?undefined:()=>tabsCompany(),storage:store,account,shared:true,onLeave:()=>leave.current()})
   .then(q=>{if(gone){q.stop();return}g=q;(el as HTMLDivElement&{celestial?:Game}).celestial=q;setGame(q)}).catch(e=>{if(!gone)setFailed(String(e?.message??e))});
  return()=>{gone=true;setGame(null);g?.stop();el.replaceChildren()};
 },[go,store,account]);
 useStoop();useWorldSide(celestialSide(game,()=>leave.current(),account,gate));
 const resting=useContext(WorldRest),live0=useLive(),told=useRef<ReturnType<typeof celestialCompany>|null>(null),live=usePlace({place:PLACE,on:!!game&&!resting,yaw:()=>game?.S.yaw??0,pose:()=>game&&game.S.mode!=='title'&&told.current?.pose()||{...AWAY},go:(x,z,y,who)=>game?.come(x,z,y,live0.live?.snap.peers.find(p=>p.id===who)?.run?.split('--')[0])}),inside=Boolean(live?.inside);
 useEffect(()=>{if(!game||!live||!inside)return;const c=told.current=celestialCompany(live);game.setCompany(c.company);return()=>{told.current=null;game.setCompany(null)}},[game,live,inside]);
useEffect(()=>game?.rest(resting),[game,resting]);
 return <>{failed&&<p role="alert" className="p-6">The Celestial Kingdom could not start: {failed}.</p>}<div ref={host} hidden={!!failed} style={{position:'absolute',inset:0,'--shared-menu':'44px'} as React.CSSProperties/* the game's own Menu button stands under the thumb buttons */}/></>;
}
