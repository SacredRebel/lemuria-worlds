// The React door to The Lost Star Calendar, made like Skysea's. It is not on a route yet: see docs/design/star-calendar.
import {useContext,useEffect,useRef,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {WorldRest} from '../../game/world-rest';
import {startStarCalendar,type StarCalendar as Game} from './game';
import './star-calendar.css';
export default function StarCalendar(){
 const host=useRef<HTMLDivElement>(null),go=useNavigate(),resting=useContext(WorldRest),[game,setGame]=useState<Game|null>(null),[failed,setFailed]=useState('');
 useEffect(()=>{const el=host.current;if(!el)return;let g:Game|null=null,gone=false;startStarCalendar(el,{onLeave:to=>go(to==='lemuria'?'/worlds/living-earth':'/')}).then(q=>{if(gone){q.stop();return}g=q;setGame(q)}).catch(e=>{if(!gone)setFailed(String(e?.message??e))});return()=>{gone=true;setGame(null);g?.stop();el.replaceChildren()}},[go]);
 useEffect(()=>game?.rest(resting),[game,resting]);
 return <>{failed&&<p role="alert" className="p-6">The Lost Star Calendar could not start: {failed}.</p>}<div ref={host} hidden={!!failed} style={{position:'absolute',inset:0}}/></>;
}
