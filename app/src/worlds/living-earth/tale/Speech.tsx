// Somebody speaks: the words and the answers go to the game menu's strip along the bottom, so the person and the land stay
// in view. Without that menu the same words stand in this world's own panel.
import {useEffect,useRef,useSyncExternalStore} from 'react';
import {askPictures,watchPictures} from '../../../avatar-pack/person-picture';
import type {Mood} from '../../../avatar-pack/moods';
import {face} from '../../../game/new-menu/base-rows';
import {talkPad,useDesk} from '../../../game/new-menu/side';
import {lookOf} from './looks';
import type {PersonId} from './places';
import {utter} from './voice';
export type Answer={icon?:string;name:string;line?:string;run:()=>void};
export type Spoken={id:string;node?:string;who?:PersonId;name:string;role?:string;text:string[];/** Said by nobody: a small line under the words. */note?:string;/** `who` says these words aloud, feeling this (null: nothing special). Left out, the words are about them. */mood?:Mood|null;calm?:boolean;answers:Answer[];close:()=>void};
export function Speech(p:Spoken){
 const menu=useDesk()?.menu.current??null,now=useRef(p),first=useRef<HTMLButtonElement>(null),pic=useSyncExternalStore(watchPictures,()=>p.who&&face(p.who)),key=JSON.stringify([p.id,p.node,p.name,p.role,p.text,p.note,p.answers.map(a=>[a.name,a.line])]);now.current=p;
 useEffect(()=>{if(p.who)askPictures([lookOf(p.who)])},[p.who]);
 const words=p.text.join(' ');useEffect(()=>p.who&&p.mood!==undefined?utter(p.who,words,p.mood,p.calm):undefined,[p.who,p.node,words,p.mood,p.calm]);
 useEffect(()=>{if(!menu){first.current?.focus({preventScroll:true});return}const s=now.current;
  menu.talk({name:s.name,role:s.role,face:pic,text:s.text.join(' '),answers:s.answers.map((a,i)=>({icon:a.icon,name:a.name,line:a.line,run:()=>now.current.answers[i]?.run()})),close:()=>now.current.close(),leave:Boolean(s.who)});
  const box=menu.root.querySelector<HTMLElement>('.talk'),words=box?.querySelector('p');if(!box||!words)return;box.dataset.testid=s.id;box.dataset.node=s.node??'';words.setAttribute('aria-live','polite');
  if(s.note){const n=document.createElement('small');n.textContent=s.note;n.style.cssText='display:block;margin-top:10px;font-size:14px;color:var(--dim)';words.append(n)}
 },[menu,key,pic]);
 useEffect(()=>{if(!menu)return;const stop=talkPad();return()=>{stop();if(menu.root.querySelector('.talk'))menu.closeOver()}},[menu]);
 if(menu)return null;
 return<div data-testid={p.id} data-node={p.node}><p className="earth-dim">{p.role}</p>{p.text.map(t=><p key={t}>{t}</p>)}{p.note&&<p className="earth-dim">{p.note}</p>}<div className="tale-stack" role="group" aria-label="Your answer">{p.answers.map((a,i)=><button key={a.name} ref={i?undefined:first} type="button" onClick={a.run}>{a.name}{a.line&&<small> · {a.line}</small>}</button>)}</div></div>;
}
