// What the player is doing just now of their own choice: a dance, a yoga class, a breathing practice (acts.ts). The menu of every world
// starts it, the player's body shows it (performer.ts, or the world's own figure), and the first step ends it.
import {useEffect,useState} from 'react';
import {ACTS,type Act} from './acts';
import {whileBusy} from './old-walker';
import {BREATHS} from '../movement/breath.mjs';

export type Doing={readonly act:Act;/** Counts up, so that the same one can be asked for twice. */readonly n:number};
let now:Doing|null=null,n=0,word='';const ears=new Set<()=>void>(),tell=()=>ears.forEach(f=>f());
export const doing=()=>now;
whileBusy(()=>!!now);
export function startAct(id:string):boolean{const act=ACTS.find(a=>a.id===id);if(!act)return false;now={act,n:++n};word='';tell();return true}
export function stopAct(){if(!now)return;now=null;word='';tell()}
/** For a component that has to be another one meanwhile. */
export function useDoing():boolean{const[on,set]=useState(()=>!!now);useEffect(()=>watchAct(()=>set(!!now)),[]);return on}
export const watchAct=(f:()=>void)=>{ears.add(f);return()=>{ears.delete(f)}};
/** The word of a breath: In, Hold, Out. */
export const actWord=()=>word;
export function sayWord(w:string){if(w===word||!now)return;word=w;tell()}

/** The lists of the menu, in this order, each with the groups of acts.ts it is made of. */
export const LISTS:readonly {name:string;icon:string;groups:readonly string[]}[]=[
 {name:'Dance',icon:'dance',groups:['Dance']},
 {name:'Yoga',icon:'leaf',groups:['Yoga class']},
 {name:'Tai chi',icon:'sun',groups:['Tai chi']},
 {name:'Qigong',icon:'sun',groups:['Qigong: Eight Brocades']},
 {name:'Kung fu and karate',icon:'hill',groups:['Kung fu and karate']},
 {name:'Ninja',icon:'shadow',groups:['Ninja']},
 {name:'Breathing',icon:'sit',groups:['Breathwork']},
 {name:'Training without equipment',icon:'run',groups:['Gym and training','Exercise']},
 {name:'Practice and breath',icon:'sit',groups:['Practice and breath']},
 {name:'Music and gatherings',icon:'people',groups:['Music and gatherings']},
];
/** Needs something that stands in its own place: a bar, a bench, a swing, a drum. Those stay where they are (the practice rooms). */
const PLACED=new Set(['swing','drumming','guitar-playing','gym-treadmill']);
/** Can it be done anywhere, on bare ground? A mat may be missing, a weight may not. */
export const anywhere=(a:Act)=>!PLACED.has(a.id)&&!a.climb&&!(a.gear&&(a.gear.carry||a.gear.hands||a.gear.feet||a.gear.place?.some(p=>!/^yoga-/.test(p.name))));
export const listed=LISTS.map(l=>({...l,acts:ACTS.filter(a=>l.groups.includes(a.group)&&anywhere(a))}));
/** Gone through once and then over; the rest goes round until the player walks on. */
export const once=(a:Act)=>/^(Kung fu and karate|Ninja)$/.test(a.group)||['front_flip','cartwheel','hopscotch','formal_bow','thankful','blow_a_kiss','two_hand_wave'].includes(a.id);
export const careOf=(a:Act)=>BREATHS.find(b=>b.id===a.breath)?.care;
