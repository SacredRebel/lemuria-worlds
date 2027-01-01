// The React door to The Lost Star Calendar, made like Skysea's. It is offered only in a build that holds its models
// (vite.config.ts, game/multiverse/worlds.ts).
import {useContext,useEffect,useRef,useState} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {WorldRest} from '../../game/world-rest';
import {useStoop} from '../../game/stoop';
import {useWorldSide} from '../../game/new-menu/side';
import {cameThrough,home,HOME} from '../../game/multiverse/worlds';
import {useVisit,type Visit} from '../../game/multiverse/useVisit';
import {STAR_CALENDAR_PASSPORT} from './passport';
import {starSide} from './StarSide';
import {startStarCalendar,type StarCalendar as Game} from './game';
import {starCompany,PLACE} from './live-company';
import {AWAY,usePlace} from '../../multiplayer/live/usePlace';
import type {Pose} from '../../multiplayer/live/protocol';
import './star-calendar.css';
export default function StarCalendar(){
 const visit=useVisit(STAR_CALENDAR_PASSPORT),[again,setAgain]=useState(0);
 return visit?<StarVisit key={visit.key+again} visit={visit} restart={()=>setAgain(n=>n+1)}/>:<p role="status" className="p-6">Opening your account…</p>;
}
function StarVisit({visit,restart}:{visit:Visit;restart:()=>void}){
 const{store,account}=visit,anew=useRef(restart);anew.current=restart;const leave=useRef(()=>{});
 const host=useRef<HTMLDivElement>(null),go=useNavigate(),gate=useRef(cameThrough(useLocation().state,'star-calendar')).current,resting=useContext(WorldRest),[game,setGame]=useState<Game|null>(null),[failed,setFailed]=useState('');
 // Through the gate in Living Earth back to that gate; everyone else back to the Sanctuary.
 leave.current=()=>gate?go(HOME,{state:home('star-calendar')}):go('/sanctuary');
 useEffect(()=>{const el=host.current;if(!el)return;let g:Game|null=null,gone=false;startStarCalendar(el,{store,account,restart:()=>anew.current(),onLeave:()=>leave.current()}).then(q=>{if(gone){q.stop();return}g=q;(el as HTMLDivElement&{starCalendar?:Game}).starCalendar=q;setGame(q)}).catch(e=>{if(!gone)setFailed(String(e?.message??e))});return()=>{gone=true;setGame(null);g?.stop();el.replaceChildren()}},[go,store,account]);
 useStoop();useWorldSide(starSide(game,()=>leave.current(),account,gate));
 // Inside a shared world: where this player is, whoever else is here, and the one story they all go through.
 const told=useRef<Omit<Pose,'place'>|null>(null),live=usePlace({place:PLACE,on:!!game&&!resting,yaw:()=>game?.S.look??0,pose:()=>game&&game.S.mode!=='title'&&told.current||{...AWAY},go:(x,z,y)=>game?.come(x,z,y)}),inside=Boolean(live?.inside);
 useEffect(()=>{if(!game||!live||!inside)return;game.setCompany(on=>starCompany(live,on,{set:p=>{told.current=p}}));return()=>{told.current=null;game.setCompany(null)}},[game,live,inside]);
 useEffect(()=>game?.rest(resting),[game,resting]);
 return <>{failed&&<p role="alert" className="p-6">The Lost Star Calendar could not start: {failed}.</p>}<div ref={host} hidden={!!failed} style={{position:'absolute',inset:0,'--shared-menu':'32px'} as React.CSSProperties/* the game's own Menu button stands under the thumb buttons */}/></>;
}
