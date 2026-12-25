// What the hand can do at a bed, a plot or on your own ground: one low row in the game's look, under the sign with the use key.
import {Ico} from '../../game/new-menu/look';
export type HandTool<T extends string>={id:T|null;label:string;icon:string;count?:number};
export type HandChoice={label:string;value:string;options:readonly{id:string;name:string;note?:string}[];set:(id:string)=>void};
export const BEST={id:null,label:'Best',icon:'spark'} as const;
/** The sign of each thing the hand does, the same in the garden and on the farm. */
export const HAND={plant:'leaf',water:'water',compost:'hill',mulch:'layers',harvest:'sun',clear:'out',remove:'up'} as const;
/** `away`: not at a bed. The row steps aside; its chooser stays for a keyboard or a screen reader. */
export function HandBar<T extends string>({label,line,tools=[],picked=null,pick,choice,away=false,testid,children}:{label:string;line?:string;tools?:readonly HandTool<T>[];picked?:T|null;pick?:(id:T|null)=>void;choice:HandChoice;away?:boolean;testid?:string;children?:React.ReactNode}){
 const k=choice.options.findIndex(o=>o.id===choice.value),o=choice.options[k],n=choice.options.length,turn=(by:number)=>choice.set(choice.options[(k+by+n)%n].id);
 return<div className="earth-tools" role="group" aria-label={label} data-away={away||undefined} data-testid={testid}>
  {line&&!away&&<p className="earth-place">{line}</p>}
  {!away&&tools.map(t=><button key={t.id??'best'} type="button" aria-pressed={picked===t.id} aria-description={t.count===undefined?undefined:t.count+' left'} onClick={()=>pick?.(t.id)}><Ico name={t.icon}/><span>{t.label}</span>{t.count!==undefined&&<i aria-hidden="true">{t.count}</i>}</button>)}
  <div className="earth-pick">
   <label>{choice.label}<select value={choice.value} onChange={e=>{choice.set(e.target.value);e.target.blur()}}>{choice.options.map(q=><option key={q.id} value={q.id}>{q.name}{q.note?' ('+q.note+')':''}</option>)}</select></label>
   {!away&&<div aria-hidden="true"><button type="button" tabIndex={-1} onClick={()=>turn(-1)}><Ico name="prev"/></button><b>{o?.name}{o?.note&&<i>{o.note}</i>}</b><button type="button" tabIndex={-1} onClick={()=>turn(1)}><Ico name="next"/></button></div>}
  </div>
  {!away&&children}
 </div>;
}
