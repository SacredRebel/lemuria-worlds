// The fallback for a model that streams in while a game is running.
// When a download finishes, React resumes the waiting part at its lowest priority, and starts over each time any other
// update arrives. A game posts updates all the time, so on a slow phone that moment may never come and the model never
// shows. While this fallback is up it asks for the part again at normal priority: one waiting part per frame, so several
// models that arrive together are not all built in the same frame.
import {useEffect,useState} from 'react';
import {useFrame} from '@react-three/fiber';

/** Whose turn it is among those waiting. */
export class Turns{
 private line:object[]=[];private frame=-1;
 join(who:object){this.line.push(who)}
 leave(who:object){this.line=this.line.filter(q=>q!==who)}
 /** True for one of those waiting, once per frame, each in turn. */
 mine(who:object,frame:number){if(frame===this.frame||this.line[0]!==who)return false;this.frame=frame;this.line.push(this.line.shift()!);return true}
}
const turns=new Turns();
export function AskAgain({ask}:{ask:()=>void}){
 const [me]=useState(()=>({}));
 useEffect(()=>{turns.join(me);return()=>turns.leave(me)},[me]);
 useFrame(({gl})=>{if(turns.mine(me,gl.info.render.frame))ask()});
 return null;
}
