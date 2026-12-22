// The React door to Skysea. The game itself is plain three.js in game.ts, shared with the single-file build.
import {useEffect,useRef,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {startSkysea,type Skysea as Game} from './game';
import './skysea.css';
export default function Skysea(){
 const host=useRef<HTMLDivElement>(null),go=useNavigate(),[failed,setFailed]=useState('');
 useEffect(()=>{
  const el=host.current;if(!el)return;let game:Game|null=null,gone=false;
  startSkysea(el,{onLeave:()=>go('/')}).then(g=>{if(gone)g.stop();else{game=g;(el as HTMLDivElement&{skysea?:Game}).skysea=g}}).catch(e=>{if(!gone)setFailed(String(e?.message??e))});
  return()=>{gone=true;game?.stop();el.replaceChildren()};
 },[go]);
 return <>{failed&&<p role="alert" className="p-6">Skysea could not start: {failed}.</p>}<div ref={host} hidden={!!failed} style={{position:'absolute',inset:0}}/></>;
}
