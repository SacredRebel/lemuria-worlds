// The React door to the Celestial Kingdom. The game itself is plain three.js in game.ts, shared with the standalone page.
// No route points here yet: docs/design/celestial-kingdom.md says which lines to add once that is approved.
import {useContext,useEffect,useRef,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {WorldRest} from '../../game/world-rest';
import {tabsCompany} from './company';
import {startCelestial,type Celestial as Game} from './game';
import './celestial.css';
export default function Celestial(){
 const host=useRef<HTMLDivElement>(null),go=useNavigate(),[failed,setFailed]=useState(''),[game,setGame]=useState<Game|null>(null);
 useEffect(()=>{
  const el=host.current;if(!el)return;let g:Game|null=null,gone=false;
  startCelestial(el,{shelf:f=>'/worlds/celestial/'+f,tabs:typeof BroadcastChannel==='undefined'?undefined:()=>tabsCompany(),onLeave:()=>go('/')})
   .then(q=>{if(gone){q.stop();return}g=q;setGame(q)}).catch(e=>{if(!gone)setFailed(String(e?.message??e))});
  return()=>{gone=true;setGame(null);g?.stop();el.replaceChildren()};
 },[go]);
 const resting=useContext(WorldRest);useEffect(()=>game?.rest(resting),[game,resting]);
 return <>{failed&&<p role="alert" className="p-6">The Celestial Kingdom could not start: {failed}.</p>}<div ref={host} hidden={!!failed} style={{position:'absolute',inset:0}}/></>;
}
