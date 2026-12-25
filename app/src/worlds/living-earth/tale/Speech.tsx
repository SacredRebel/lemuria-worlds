// Somebody speaks: the words and the answers go to the game menu's strip along the bottom, so the person and the land stay
// in view. Without that menu the same words stand in this world's own panel.
import {useEffect,useRef} from 'react';
import {face} from '../../../game/new-menu/base-rows';
import {useDesk} from '../../../game/new-menu/side';
import type {PersonId} from './places';
export type Answer={icon?:string;name:string;line?:string;run:()=>void};
export type Spoken={id:string;node?:string;who?:PersonId;name:string;role?:string;text:string[];/** Said by nobody: a small line under the words. */note?:string;answers:Answer[];close:()=>void};
export function Speech(p:Spoken){
 const menu=useDesk()?.menu.current??null,now=useRef(p),first=useRef<HTMLButtonElement>(null),key=JSON.stringify([p.id,p.node,p.name,p.role,p.text,p.note,p.answers.map(a=>[a.name,a.line])]);now.current=p;
 useEffect(()=>{if(!menu){first.current?.focus({preventScroll:true});return}const s=now.current;
  menu.talk({name:s.name,role:s.role,face:s.who&&face(s.who),text:s.text.join(' '),answers:s.answers.map((a,i)=>({icon:a.icon,name:a.name,line:a.line,run:()=>now.current.answers[i]?.run()})),close:()=>now.current.close()});
  const box=menu.root.querySelector<HTMLElement>('.talk'),words=box?.querySelector('p');if(!box||!words)return;box.dataset.testid=s.id;box.dataset.node=s.node??'';words.setAttribute('aria-live','polite');
  if(s.note){const n=document.createElement('small');n.textContent=s.note;n.style.cssText='display:block;margin-top:10px;font-size:14px;color:var(--dim)';words.append(n)}
 },[menu,key]);
 useEffect(()=>{if(!menu)return;const stop=talkPad();return()=>{stop();if(menu.root.querySelector('.talk'))menu.closeOver()}},[menu]);
 if(menu)return null;
 return<div data-testid={p.id} data-node={p.node}><p className="earth-dim">{p.role}</p>{p.text.map(t=><p key={t}>{t}</p>)}{p.note&&<p className="earth-dim">{p.note}</p>}<div className="tale-stack" role="group" aria-label="Your answer">{p.answers.map((a,i)=><button key={a.name} ref={i?undefined:first} type="button" onClick={a.run}>{a.name}{a.line&&<small> · {a.line}</small>}</button>)}</div></div>;
}
/** shortcut: the menu's strip hears A and B only; until it hears the D-pad and stick itself, they move its answers as arrow keys. */
function talkPad(){
 let held=0,again=0;const t=window.setInterval(()=>{const pad=document.hidden?null:[...(navigator.getGamepads?.()??[])].find(g=>g?.connected);if(!pad)return;
  const y=pad.axes[1]??0,way=pad.buttons[12]?.pressed||y<-.6?-1:pad.buttons[13]?.pressed||y>.6?1:0,now=performance.now();if(!way||(way===held&&now<again)){if(!way)held=0;return}again=now+(way===held?160:420);held=way;
  window.dispatchEvent(new KeyboardEvent('keydown',{code:way>0?'ArrowDown':'ArrowUp',key:way>0?'ArrowDown':'ArrowUp',cancelable:true}))},50);
 return()=>window.clearInterval(t);
}
