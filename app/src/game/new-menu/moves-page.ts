// Character → Moves and Character → Way of moving: the same two pages in every world. What a world itself brings stands on top
// (its greetings, calling the stag); below it the activities anybody can do anywhere (avatar-pack/doing.ts). What does not fit a world
// is left out of its list, and the line under the list says why.
import {careOf,doing,LISTS,listed,startAct,stopAct,watchAct} from '../../avatar-pack/doing';
import {MADE,readWay,saveWay,WAYS} from '../../avatar-pack/ways';
import type {Row,Side} from './side';

const GROUP_ICON:Record<string,string>={Strong:'hill',Gentle:'leaf',Moods:'heart',Playful:'dance',Fantasy:'gem'};
/** Before a world is entered, or in one that says nothing about it: it is offered, and the world that comes will show it. */
export function wayPage(side:Side|null,o:{show:()=>void;draw:()=>void}){
 const ways=side?.ways,made=ways?.made,only=ways?.only,list=WAYS.filter(w=>!only||only.includes(w.id)),now=readWay();
 const rows:Row[]=[{id:MADE,icon:'worlds',name:'As this world was made',line:made||(side?'This place was made with the shared movement: here it is Normal':'Each world walks the way it was first made'),group:'This world'},
  ...list.map(w=>({id:w.id,icon:w.id==='normal'?'character':GROUP_ICON[w.group]??'foot',name:w.name,line:w.line,group:w.group}))];
 // What was chosen elsewhere and cannot be shown here stays chosen for the other worlds.
 if(now!==MADE&&!list.some(w=>w.id===now)){const w=WAYS.find(w=>w.id===now)!;rows.push({id:w.id,icon:'foot',name:w.name,line:'Chosen for the other worlds; here it is Normal',group:'Not in this world',later:true})}
 return{kind:'list',loose:true,chosen:now,rows,hint:[ways?.why,'How you stand, walk and run, in every world. Choose one to see it.'].filter(Boolean).join(' '),choose:(id:string)=>{o.show();saveWay(id);o.draw()}};
}
/** Nobody sees their own yoga through their own eyes: the view goes behind the body, and back when it is over. */
let back=()=>{};
function stepBack(side:Side|null){
 const to=side?.views?.findIndex(v=>v.icon==='character')??-1,was=side?.view?.()??to;if(!side||to<0||was===to)return;side.setView?.(to);back();
 const off=watchAct(()=>{if(doing())return;back()});back=()=>{off();back=()=>{};if(side.view?.()===to)side.setView?.(was)};
}
const kept={chip:''};
/** own: the moves of this world; `look` shows one on the figure of the menu. */
export function movesPage(side:Side|null,own:readonly {id:string;icon:string;name:string}[],o:{chosen:string|null;look:(id:string,act:string|null)=>void;out:()=>void;draw:()=>void;say:(t:string,ms?:number)=>void}){
 const acts=side?.acts,here=listed.map(l=>({...l,acts:l.acts.filter(a=>!acts?.only||acts.only.includes(a.id))})).filter(l=>l.acts.length),open=side?!!acts:true,chips=[{id:'',icon:'worlds',name:'Everything'},...(open?here.map(l=>({id:l.name,icon:l.icon,name:l.name})):[])];
 if(!chips.some(c=>c.id===kept.chip))kept.chip='';
 const mine=kept.chip?[]:own.map(m=>({...m,group:open?side?.name?'In '+side.name:'Greetings':undefined})),rows:Row[]=[...mine,...(open?here.filter(l=>!kept.chip||l.name===kept.chip).flatMap(l=>l.acts.map(a=>({id:'do-'+a.id,icon:l.icon,name:a.name,group:l.name}))):[])];
 const actOf=(id:string)=>id.startsWith('do-')?listed.flatMap(l=>l.acts).find(a=>'do-'+a.id===id)??null:null;
 const go=(id:string)=>{const a=actOf(id);o.out();if(!a){side?.move?.(id);return}const no=acts?.not?.();if(no){o.say(no,4200);return}side?.acts?.start?.(a.id);startAct(a.id);stepBack(side);const care=careOf(a);if(care)o.say(care,5200)};
 return{kind:'list',loose:true,chosen:o.chosen,rows,...(chips.length>1?{chip:kept.chip,chips,chipSet:(c:string)=>{kept.chip=c}}:{}),hint:[acts?.why,own.length||open?side?'Choose one to see it. On the land you stop by walking on.':'Choose one to see it.':''].filter(Boolean).join(' '),
  choose:(id:string)=>o.look(id,actOf(id)?.id??null),
  // on a phone this card holds the only button, so a greeting has one as well
  detail:(id:string)=>{const a=id?actOf(id):null,r=rows.find(r=>r.id===id);return side&&(a||r&&side.move)?{type:'info',icon:a?LISTS.find(l=>l.groups.includes(a.group))?.icon??'sit':r!.icon??'sit',name:a?.name??r!.name,text:(a&&careOf(a))??'You do it where you stand. Any step ends it.',acts:[{icon:'foot',gold:true,name:'Do it here',run:()=>go(id)}]}:null},
  main:(id:string)=>id&&side&&(actOf(id)||side.move)?{name:'Do it on the land',run:()=>go(id)}:null};
}
export {doing,stopAct};
