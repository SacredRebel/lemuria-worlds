// The React door to Lyra. The world itself is plain three.js in game.ts. Players come from the menu, through the standing gate
// in Living Earth, or to a friend who is already here; the save makes sure that they find it as they left it.
import {useContext,useEffect,useRef,useState} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {useLive,useLiveState} from '../../multiplayer/live/LiveProvider';
import {LYRA} from '../../multiplayer/live/places';
import {WorldRest} from '../../game/world-rest';
import {useStoop} from '../../game/stoop';
import {useWorldSide} from '../../game/new-menu/side';
import {liveCompany,tabsCompany} from './company';
import {startLyra,type Game} from './game';
import {lyraSide} from './LyraSide';
import {throughGate} from './gate';
import {LYRA_PASSPORT} from './passport';
import {useVisit,type Visit} from '../../game/multiverse/useVisit';
import './lyra.css';
export default function Lyra(){
 const visit=useVisit(LYRA_PASSPORT);
 return visit?<LyraVisit key={visit.key} visit={visit}/>:<p role="status" className="p-6">Opening your account…</p>;
}
function LyraVisit({visit}:{visit:Visit}){
 const{store,account}=visit;
 const host=useRef<HTMLDivElement>(null),go=useNavigate(),{state}=useLocation(),[failed,setFailed]=useState(''),[game,setGame]=useState<Game|null>(null);
 const{live,why}=useLive();useLiveState(live);const inside=Boolean(live?.inside),arrival=live?.arrival?.place===LYRA?live.arrival:null;
 // Read once: changing these must not restart a world in progress.
 const start=useRef<{through:boolean;tabs:boolean;why:string}>();start.current??={...throughGate(state),why};
 useEffect(()=>{
  const el=host.current;if(!el)return;let g:Game|null=null,gone=false;const{tabs,why,through}=start.current!;
  startLyra(el,{storage:store,tabs:typeof BroadcastChannel==='undefined'?undefined:()=>tabsCompany(),alone:why||'Open Journey, Neighbours to meet others in a shared world.',onLeave:()=>!through?go('/sanctuary?door=lyra'):go('/worlds/living-earth',{state:{lyra:{back:true,tabs:g?.company?.kind==='tabs',keys:g?.journey.keys??0}}})})
   .then(q=>{if(gone){q.stop();return}g=q;(el as HTMLDivElement&{lyra?:Game}).lyra=q;if(tabs)q.setCompany(tabsCompany());setGame(q)}).catch(e=>{if(!gone)setFailed(String(e?.message??e))});
  return()=>{gone=true;setGame(null);g?.stop();el.replaceChildren()};
 },[go,store]);
 // In a shared world everyone who comes through is seen here. Outside one, tabs of this browser may share.
 useEffect(()=>{if(!game||!live||!inside)return;game.setCompany(liveCompany(live,{yaw:()=>game.S.yaw,pull:at=>game.arrive(at.x,at.z,game.me.y)}));return()=>game.setCompany(null)},[game,live,inside]);
 useEffect(()=>{if(!game||!live||!arrival)return;const a=live.takeArrival(LYRA);if(a&&game.save.realm==='aurelia')game.arrive(a.x+1.4,a.z+1.4)},[game,live,arrival]);
 useStoop();useWorldSide(lyraSide(game,()=>live?.show(),start.current.through,account));useEffect(()=>{if(game&&game.S.mode==='title')game.begin()},[game]);
 const resting=useContext(WorldRest);useEffect(()=>game?.rest(resting),[game,resting]);
 return<>{failed&&<p role="alert" className="p-6">Lyra could not start: {failed}.</p>}<div ref={host} hidden={!!failed} style={{position:'absolute',inset:0}}/></>;
}
