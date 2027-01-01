// Joins the story to the running game: what the player does goes to the rules, and what the rules say comes back as
// messages, sounds and saves. Everything that decides anything is in the pure files beside this one.
import {useCallback,useEffect,useMemo,useRef,useState,type MutableRefObject} from 'react';
import {hourOf,SUN_SECONDS} from '../climate';
import type {Earth} from '../save';
import {person,TONES,type PersonId,type SiteId} from './places';
import type {LessonId} from './lessons';
import {leading,nextOf,questOf,ready,isOpen,openQuests,met,tell,LINE_INFO} from './quests';
import {CHOICES,callParty,COSTS,give,make,mend,siteStage,partyHere,take,TONE_AT,type ChoiceId,type Done,type MadeId,type Quest,type Tale,type TaleEvent,type World} from './tale';
import {missing,taleTarget,taleWhere} from './reach';
import {SITES,site,item,KEEPS} from './places';
import {nodeOf,opening,optionsOf,said,THANKS,type Option} from './talk';
import {feels} from './feelings';
import {playSong,playTone} from './tones';
import {utter} from './voice';
export type TaleSheet={kind:'intro'}|{kind:'talk';who:PersonId;entry:string;at:string;note?:string}|{kind:'gift';who:PersonId}|{kind:'party'}|{kind:'lesson';id:LessonId}|{kind:'design'}|{kind:'song'}|{kind:'evening'};
export const worldOf=(e:Earth):World=>({learned:e.learned,areas:e.areas,seen:e.seen,day:e.garden.day,hour:hourOf(e.seconds),garden:e.garden});
type Io={earth:Earth;latest:MutableRefObject<Earth>;change:(f:(e:Earth)=>Earth)=>void;say:(t:string)=>void;save:()=>void;/** Opens and closes the game's own sheet. */show:(on:boolean)=>void;finished:(q:Quest,note:string)=>void;stepped:(big:boolean)=>void;/** In a headset there is no sheet to read: people speak in the message line. */headset:boolean;volume:number};
export function useTale(io:Io){
 const at=useRef(io);at.current=io;const [sheet,setSheet]=useState<TaleSheet|null>(null),speaking=useRef<{who:PersonId;entry:string;at:string}|null>(null);
 const tale=io.earth.tale,world=useMemo(()=>worldOf(io.earth),[io.earth]);
 const put=useCallback((f:(t:Tale)=>Tale)=>at.current.change(e=>{const t=f(e.tale);return t===e.tale?e:{...e,tale:t}}),[]);
 /** Tells the rules what happened. */
 const send=useCallback((e:TaleEvent|null)=>{
  const g=at.current,was=g.latest.current,r=tell(was.tale,worldOf(was),e);if(r.tale===was.tale)return;put(()=>r.tale);
  for(const q of r.done){const n=r.tale.quests.story??0,tone=q.line==='story'?TONES.find(t=>TONE_AT[t.id]===n):undefined;if(tone)playTone(tone.id,g.volume,.4,3);g.finished(q,tone?'You carry a note now: '+tone.name+', “'+tone.means+'”.':'')}
  if(!r.done.length&&r.stepped.length){const lead=leading(was.tale);const s=r.stepped.find(x=>x.quest.id===lead?.id)??r.stepped[0];if(!s.step.talk)g.say('Done: '+s.step.text+'.');g.stepped(false)}
  g.save();
 },[put]);
 const act=useCallback((d:Done)=>{at.current.say(d.text);if(!d.ok)return false;put(()=>d.tale);if(d.event)send(d.event);at.current.save();return true},[put,send]);
 const open=useCallback((s:TaleSheet)=>{setSheet(s);at.current.show(true)},[]);
 const close=useCallback(()=>{setSheet(null);at.current.show(false)},[]);
 const now=()=>({t:at.current.latest.current.tale,w:worldOf(at.current.latest.current)});
 const talk=useCallback((who:PersonId)=>{
  const c=now();if(!c.t.met.includes(who)){put(t=>({...t,met:[...t.met,who]}));if(who==='idris')at.current.say('Idris lends you gloves and a trowel.');if(who==='kofi')at.current.say('Kofi lends you the stone lever.')}
  const d=now(),entry=opening(who,d);
  if(at.current.headset){const s=speaking.current?.who===who?speaking.current:{who,entry,at:entry},node=nodeOf(s.at,d);at.current.say(person(who).name+': '+said(node,d));utter(who,said(node,d),feels(s.at));const o=optionsOf(node,d);if(o.some(q=>q.choose)){at.current.say('This choice is yours to read slowly: leave VR to make it.');return}const next=o.find(q=>!q.open)??o[0];if(next.trust)put(t=>({...t,trust:{...t.trust,[who]:Math.min(9,(t.trust[who]??0)+next.trust!)}}));if(next.to){speaking.current={...s,at:next.to};return}speaking.current=null;send({kind:'talk',who,node:s.entry});return}
  open({kind:'talk',who,entry,at:entry});
 },[open,put,send]);
 /** An answer in a conversation. Leaving half way says nothing and costs nothing. */
 const answer=useCallback((s:Extract<TaleSheet,{kind:'talk'}>,o:Option)=>{
  put(t=>{let n=t;if(o.choose)n={...n,choice:{...n.choice,[o.choose[0]]:o.choose[1]}};if(o.trust)n={...n,trust:{...n.trust,[s.who]:Math.min(9,(n.trust[s.who]??0)+o.trust)}};return n});
  if(o.open==='gift'){open({kind:'gift',who:s.who});return}if(o.to){setSheet({...s,at:o.to,note:undefined});return}
  if(o.open==='party')open({kind:'party'});else close();send({kind:'talk',who:s.who,node:s.entry});at.current.save();
 },[close,open,put,send]);
 const use=useCallback((id:string)=>{
  const g=at.current,{t,w}=now(),[kind,rest]=[id.split(':')[0],id.slice(id.indexOf(':')+1)];
  if(kind==='who')return talk(rest as PersonId);
  if(kind==='listen'){playTone('soil',g.volume,0,4);g.say('Mud, and wind in dry grass. And very low, if you are not imagining it, one note.');send({kind:'at',place:'spring'});return}
  if(kind==='take'){act(take(t,rest,w.day));return}
  if(kind==='site'){const s=site(rest as SiteId);if(siteStage(t,s.id)>=3){g.say(s.done);return}const d=mend(t,s.id),party=partyHere(t,s.id);if(act(d)){playTone((['hand','soil','water'] as const)[siteStage(d.tale,s.id)-1],g.volume,.1);if(party)send({kind:'party',site:s.id})}return}
  if(kind==='keep'){const k=KEEPS.find(q=>q.id===rest);if(!k||t.found.includes(k.id))return;put(x=>({...x,found:[...x.found,k.id]}));g.say(k.name+'. '+k.lore);playTone('shelter',g.volume,0,2);g.stepped(false);send({kind:'keep',id:k.id});g.save();return}
  if(kind==='dusk'){g.change(e=>({...e,seconds:e.seconds+((18.2-hourOf(e.seconds)+24)%24)/24*SUN_SECONDS}));g.say('You sit with Wren and peel things until the light goes gold.');send(null);return}
  if(g.headset){g.say('This one needs the screen. Leave VR to try it.');return}
  if(kind==='lesson')open({kind:'lesson',id:rest as LessonId});else if(kind==='board')open({kind:'design'});else if(kind==='song')open({kind:'song'});else if(kind==='evening')open({kind:'evening'});
 },[act,open,put,send,talk]);
 // Some steps are met by the state of the world (a site mended, a place reached, the hour): look once a second.
 const slow=Math.floor(io.earth.seconds);useEffect(()=>{send(null)},[slow,send,io.earth.areas,io.earth.seen,io.earth.learned]);
 const quest=tale.follow==='genesis'?null:leading(tale),next=nextOf(tale,world,quest),waiting=tale.party?.site;
 return{tale,world,sheet,setSheet,open,close,send,act,put,use,answer,quest,next,
  where:(p:{x:number;z:number})=>{if(!next)return null;const meet=waiting&&(next.id==='party'||next.id==='more')?SITES.find(q=>q.id===waiting):null;if(meet)return{x:meet.x,z:meet.z,label:meet.name};const s=next.where?.startsWith('site:')?SITES.find(q=>'site:'+q.id===next.where):null,want=s?missing(tale,next.where,siteStage(tale,s.id)<3&&next.id!=='song'&&next.id!=='listen'?COSTS[s.kind][siteStage(tale,s.id)]:{}):null;return taleWhere(want&&!partyHere(tale,s!.id)?want:next.where,tale,world.day,p)},
  hint:()=>{if(waiting&&(next?.id==='party'||next?.id==='more'))return'The neighbours are waiting for you there';const s=next?.where?.startsWith('site:')?SITES.find(q=>'site:'+q.id===next.where):null,n=s?siteStage(tale,s.id):3;if(!s||n>=3)return null;const m=missing(tale,next!.where,COSTS[s.kind][n]);return m?'Gather '+item(m.slice(5) as Parameters<typeof item>[0]).many+' first':null},
  target:(p:{x:number;z:number})=>taleTarget(tale,world,p),
  /** Who has something to say for a quest: a small marker floats over them. */
  wants:openQuests(tale).flatMap(q=>q.steps.filter(s=>s.talk&&!met(tale,world,q,s)&&ready(tale,world,q,s)).slice(0,1).map(s=>s.talk!.who)).join(' '),
  gift:(who:PersonId,id:MadeId)=>{const d=give(tale,who,id);if(act(d))setSheet({kind:'talk',who,entry:'gift',at:'gift',note:THANKS[who]})},
  make:(id:MadeId)=>act(make(at.current.latest.current.tale,id)),
  party:(s:SiteId)=>{const d=callParty(tale,s,world.day);if(act(d))close()},
  learnt:(id:LessonId)=>{put(t=>t.lessons.includes(id)?t:{...t,lessons:[...t.lessons,id]});send({kind:'lesson',id});io.save()},
  sing:()=>playSong(tale.song,io.volume),chose:(c:ChoiceId)=>CHOICES[c].find(o=>o.id===tale.choice[c])?.label??null,lines:LINE_INFO,questOf,isOpen};
}
export type TaleGame=ReturnType<typeof useTale>;
