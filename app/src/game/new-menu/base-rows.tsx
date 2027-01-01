// Everything the menu shows that does not belong to one world: the collection of buildings, the story and the practice as
// the device keeps them, the people, learning, building and the account. Each page of the old dashboard is one row here,
// with its own content unchanged (dashboard/pages.tsx and the lazily opened pages). Nothing is invented or estimated.
import {CREDITS} from '../../menu/credits.mjs';
import {lazy,Suspense,useEffect,useMemo,useState,type ReactNode} from 'react';
import {REGISTER} from '../../worlds/library/library';
import {useIdentity} from '../../plugs/identity';
import {useHumanAvatar} from '../../avatar-pack/HumanAvatarContext';
import {useChosenCharacter,cardForMap,noteBody} from '../../avatar-pack/chosen-character';
import {useOwn,wearOwn} from '../../avatar-pack/welcome';
import {people,personOf} from '../../avatar-pack/people';
import {picturesOf} from '../../avatar-pack/person-picture';
import {lookOf} from '../../worlds/living-earth/tale/looks';
import type {LookId} from '../../avatar-pack/wardrobe';
import {readEarth} from '../../worlds/living-earth/save';
import {accountSaveLine,type AccountSave} from '../../plugs/account-save';
import {CHAPTERS,MISSIONS,current,missionDone,stepDone} from '../../worlds/living-earth/missions';
import {DESTINATIONS,KEEPS,PEOPLE,TONES,person,type PersonId,type Tone} from '../../worlds/living-earth/tale/places';
import {LINE_INFO,NEVER,QUESTS,isOpen,leading,met} from '../../worlds/living-earth/tale/quests';
import {CHOICES,TONE_AT,finished,freshTale,trust,type Quest,type Tale,type World} from '../../worlds/living-earth/tale/tale';
import {DEEDS,deedDone,rank} from '../../worlds/living-earth/tale/deeds';
import {LESSONS} from '../../worlds/living-earth/tale/lessons';
import {SECRET} from '../../worlds/living-earth/tale/arrival';
import {worldOf} from '../../worlds/living-earth/tale/useTale';
import {PAGES} from '../dashboard/pages';
import {KINDS,Massing,STANDING,type PlaceItem} from '../dashboard/PlacesPanel';
import {AccountLinks,PlaygroundLink} from '../../plugs/playground-links';
import {playgroundHome} from '../../plugs/missions';
import type {Row,Spot,Wheel} from './side';
import type {Shelf} from '../../worlds/library/Library.tsx';

const Library=lazy(()=>import('../../worlds/library/Library.tsx')),Turntable=lazy(()=>import('../../worlds/library/Library.tsx').then(m=>({default:m.Turntable}))),CommunityPage=lazy(()=>import('../../pages/CommunityPage')),ActivityStudio=lazy(()=>import('../ActivityStudio')),RegenerativeBridge=lazy(()=>import('../RegenerativeBridge')),AvatarStudio=lazy(()=>import('../../avatar-pack/AvatarStudio')),Journal=lazy(()=>import('../dashboard/Journal')),AccountPage=lazy(()=>import('../../pages/SignIn').then(m=>({default:m.AccountPage})));
export const PIC='/menu/';
export const NOTE_ICON:Record<Tone,string>={soil:'leaf',table:'fire',hand:'wave',water:'water',breath:'line',mind:'book',shelter:'home'};
const BODY={aarav:'aarav',ananya:'ananya',feminine:'lemurian-linen-feminine',masculine:'lemurian-linen-masculine'} as const;
const LINE_ICON:Record<string,string>={story:'journey',village:'home',garden:'leaf',water:'water',makers:'wave',learning:'book',wellness:'line',homes:'home',far:'hill',commons:'fire',together:'people',arrival:'journey',temple:'sound'};
/** The neighbour as they stand on the land. Not drawn yet: nothing, never somebody else's face. Not on this device: the body that stands in there too. */
export const face=(id:PersonId)=>{const p=picturesOf(lookOf(id));return p?p.face:p===null?PIC+'face-'+BODY[person(id).body]+'.webp':undefined};
const figure=(id:PersonId)=>{const p=picturesOf(lookOf(id));return p?p.figure:p===null?PIC+'person-'+person(id).body+'.webp':undefined};
export const pageOf=(id:string):ReactNode=>{const p=PAGES.find(q=>q.id===id);return p?.Content?<>{p.about&&<p className="small">{p.about}</p>}<p.Content/></>:null};

/** The story as this device has it: the running game hands its own over, otherwise the save is read, never written. */
export function useStory(live?:{tale:Tale;world:World}|null){
 const {session}=useIdentity(),scope=session?.user.id??'guest';
 return useMemo(()=>{if(live)return live;let e=null;try{e=readEarth(localStorage,scope).earth}catch{/* nothing kept */}return e?{tale:e.tale,world:worldOf(e)}:{tale:freshTale(),world:null}},[scope,live]);
}
export function wheelOf(t:Tale,q?:Quest|null):Wheel{const n=finished(t,'story'),mine=q?.line==='story'?QUESTS.filter(x=>x.line==='story').indexOf(q)+1:0;return{label:'The seven notes of the story',notes:TONES.map(o=>({name:o.name,icon:NOTE_ICON[o.id],on:n>=TONE_AT[o.id],next:mine===TONE_AT[o.id]}))}}
const EMPTY={learned:[],areas:[],seen:[],day:1,hour:12,garden:{stores:{}}} as unknown as World;

export function storyRows(t:Tale,w:World|null,go:{follow?:(q:Quest)=>void;play:()=>void;map?:(q:Quest)=>void}):Row[]{
 const world=w??EMPTY,lead=leading(t),out:Row[]=[];
 for(const line of Object.keys(LINE_INFO) as (keyof typeof LINE_INFO)[]){const list=QUESTS.filter(q=>q.line===line),n=finished(t,line),open=isOpen(t,line);if(!list.length)continue;
  // A chapter that has not opened yet is one quiet line: what it needs, never what it holds.
  if(!open){out.push({id:'line-'+line,icon:LINE_ICON[line],name:LINE_INFO[line].title,line:'Later',later:true,group:LINE_INFO[line].title,tale:{role:LINE_INFO[line].who?'With '+person(LINE_INFO[line].who!).name:undefined,steps:[LINE_INFO[line].after>=NEVER?'Meet '+person(LINE_INFO[line].who!).name:'Finish '+LINE_INFO[line].after+(LINE_INFO[line].after===1?' quest':' quests')+' of the story'+(LINE_INFO[line].who?', or meet '+person(LINE_INFO[line].who!).name:'')],wheel:wheelOf(t)}});continue}
  list.forEach((q,i)=>{const done=i<n,now=i===n,later=i>n,steps=now?q.steps.map(s=>({name:s.text,done:Boolean(w)&&met(t,world,q,s)})):q.steps.map(s=>({name:s.text,done}));const next=now?steps.findIndex(s=>!s.done):-1;
   out.push({id:q.id,icon:done?'check':LINE_ICON[line],name:q.title,line:done?'Done':now?steps[next]?.name??'With '+person(q.by).name:'Later',later,group:LINE_INFO[line].title,text:later?'Comes after '+list[i-1].title+'.':q.why,
    tale:{steps:later?undefined:steps.map((s,k)=>({...s,now:k===next})),learn:done?q.learned:later?undefined:'With '+person(q.by).name,wheel:line==='story'?wheelOf(t,q):undefined,medal:line==='story'?undefined:{icon:LINE_ICON[line],of:list.length,got:Math.min(n,list.length)}},
    acts:now?[{icon:'foot',gold:true,name:go.follow?(q===lead?'Walk on':'Follow this'):'Play it in Living Earth',run:()=>go.follow?go.follow(q):go.play()},...(go.map?[{icon:'map',name:'On the map',run:()=>go.map!(q)}]:[])]:[],
    main:now?{name:go.follow?'Follow':'Play',run:()=>go.follow?go.follow(q):go.play()}:undefined})})}
 return out;
}
export function peopleRows(t:Tale,go:{meet:(id:PersonId)=>void}):Row[]{
 return PEOPLE.map(p=>{const tone=TONES.find(o=>o.id===p.tone),q=QUESTS.find(x=>x.by===p.id&&x.line==='story'),known=t.met.includes(p.id);
  return{id:p.id,icon:'character',face:face(p.id),name:p.name,line:p.role+(known?' · '+(trust(t,p.id)>=6?'Old friend':trust(t,p.id)>=2?'Friend':'Neighbour'):''),group:'In the story',text:p.about,tale:{role:p.role,steps:[{name:'You find '+p.name+' at '+p.place,done:known},...(tone?[{name:'Keeps the note '+tone.name+': '+tone.means,done:finished(t,'story')>=TONE_AT[tone.id]}]:[])],learn:q?'Their chapter: '+q.title:undefined,figure:figure(p.id)},acts:[{icon:'foot',gold:true,name:'Go and say hello',run:()=>go.meet(p.id)}],main:{name:'Go and say hello',run:()=>go.meet(p.id)}}});
}
export function foundRows(t:Tale,go:(line:string)=>void):Row[]{
 return DESTINATIONS.filter(d=>!SECRET.includes(d.line)||t.sights.includes(d.line)).map(d=>{const all=d.keeps.map(k=>KEEPS.find(q=>q.id===k)!),got=all.filter(k=>t.found.includes(k.id));
  return{id:d.line,icon:got.length===all.length&&all.length?'check':LINE_ICON[d.line]??'home',name:d.name,line:all.length?got.length+' of '+all.length+' found':'Quiet places, nothing hidden',text:d.about,tale:{finds:all.map(k=>t.found.includes(k.id)?{got:true,name:k.name}:{name:'Still hidden'}),learn:got.length?got.at(-1)!.name+': '+got.at(-1)!.lore:d.todo,medal:{icon:LINE_ICON[d.line]??'home',of:Math.max(1,all.length),got:got.length}},acts:[{icon:'foot',gold:true,name:'Go there',run:()=>go(d.line)}],main:{name:'Go there',run:()=>go(d.line)}}});
}
export function doneRows(t:Tale,w:World|null):Row[]{
 const r=rank(t),deeds=w?DEEDS.filter(d=>deedDone(d,t,w)):[],quests=QUESTS.filter(q=>QUESTS.filter(x=>x.line===q.line).indexOf(q)<finished(t,q.line));
 const chose=Object.entries(CHOICES).flatMap(([k,all])=>{const o=all.find(x=>x.id===t.choice[k as keyof typeof CHOICES]);return o?[o.label]:[]});
 return[{id:'rank',icon:'gem',name:r.name,line:r.next?r.next.more+' more to '+r.next.name:'All quests done',text:quests.length+' of '+QUESTS.length+' quests, '+deeds.length+' of '+DEEDS.length+' deeds.',tale:{steps:w?DEEDS.map(d=>{const[a,b]=d.at(t,w);return{name:d.name+(b>1?' · '+Math.min(a,b)+' of '+b:''),done:a>=b}}):undefined,wheel:undefined,medal:{icon:'gem',of:12,got:Math.round(quests.length/QUESTS.length*12)}}},
  {id:'journal',icon:'book',name:'Field journal',line:'What you found in every world',slot:<Journal/>},{id:'progress',icon:'line',name:'Verified progress',line:'From Playground',slot:pageOf('journey')},
  ...(chose.length?[{id:'chose',icon:'talk',name:'What you chose',line:chose.length+(chose.length===1?' choice':' choices')+' the story remembers',text:'What you said when it mattered. The people here remember it.',tale:{steps:chose.map(name=>({name,done:true}))}}]:[]),
  ...quests.reverse().map(q=>({id:'did-'+q.id,icon:'check',name:q.title,line:'With '+person(q.by).name,group:'Learned',text:q.why,tale:{learn:q.learned,wheel:q.line==='story'?wheelOf(t,q):undefined}}))];
}
/** The practice missions of Living Earth by chapter, then what Playground holds. */
export function missionRows(progress:Parameters<typeof missionDone>[0],followed:string|null,play:(id:string)=>void):Row[]{
 const now=current(progress,followed);
 return[{id:'real',icon:'link',name:'Missions on Playground',line:'Real missions, done outside',group:'Real missions',slot:pageOf('missions')},{id:'challenges',icon:'gem',name:'Challenges',line:'For a time, with others',group:'Real missions',slot:pageOf('challenges')},
  ...MISSIONS.map(m=>{const done=missionDone(progress,m),n=m.steps.filter(s=>stepDone(progress,m,s)).length;return{id:m.id,icon:done?'check':m===now?'foot':'leaf',name:m.title,line:done?'Done':n+' of '+m.steps.length+' steps',group:CHAPTERS[m.chapter].title,text:m.why,tale:{steps:m.steps.map(s=>({name:s.text,done:stepDone(progress,m,s)})),learn:done?m.learned:undefined,hint:'Practice in Living Earth. It gives no verified XP.',medal:{icon:'leaf',of:m.steps.length,got:n}},acts:done?[]:[{icon:'foot',gold:true,name:'Practise it',run:()=>play(m.id)}]}})];
}
const LESSON_LIST=(t:Tale)=><ul className="plain">{LESSONS.map(l=><li key={l.id} data-done={t.lessons.includes(l.id)||undefined}>{l.title}{t.lessons.includes(l.id)?' · done':''}</li>)}</ul>;
export function learnRows(t:Tale):Row[]{return[{id:'lessons',icon:'book',name:'Lessons of the land',line:t.lessons.length+' of '+LESSONS.length+' done',text:'Short lessons that the neighbours give you in Living Earth, each at its own place.',slot:LESSON_LIST(t)},{id:'activities',icon:'gem',name:'Games to learn with',line:'Short games about the land',slot:<ActivityStudio/>},{id:'academy',icon:'study',name:'Academy',line:'Courses and practice',slot:pageOf('academy')},{id:'regenerate',icon:'leaf',name:'Regenerate',line:'From practice to real places',slot:<RegenerativeBridge/>}]}
export const togetherRows=():Row[]=>[{id:'community',icon:'people',name:'The Lemuria community',line:'Membership and events',group:'Community',slot:<CommunityPage/>},{id:'members',icon:'character',name:'Members',line:'Who belongs to Lemuria',group:'Community',slot:pageOf('members')},{id:'communities',icon:'worlds',name:'Other communities',line:'And your messages',group:'Community',slot:pageOf('communities')}];
export const studyRows=(open:(path:string)=>void,shelf:Shelf,put:(s:Shelf)=>void):Row[]=>[{id:'about',icon:'map',name:'About Lemuria Worlds',slot:pageOf('about')},{id:'credits',icon:'heart',name:'Credits',line:'Whose work moves this game',slot:<dl className="credits">{CREDITS.map(c=><div key={c.what}><dt><b>{c.what}</b></dt><dd>{c.who}<br/><small className="text-sm">{c.terms}</small></dd></div>)}</dl>},{id:'land',icon:'hill',name:'The land and its phases',line:'A proposal, not acquired',slot:pageOf('land'),acts:[{icon:'home',name:'Phases and buildings',run:()=>open('/worlds/black-mountain')}]},{id:'library',icon:'book',name:'Every model and its source',line:'The full register',slot:<><p className="small">Each building with its model, its author and its licence, and the communities this land would belong to.</p><Library shelf={shelf} put={put}/></>,acts:[{icon:'book',gold:true,name:'Open the register',run:()=>put({view:'register'})},{icon:'people',name:'The communities',run:()=>put({view:'network'})}]}];

/** The house itself, as the library shows it; its drawn size stands until the model is here, and where there is none.
 *  It waits a moment first, so going down the list does not load every house on the way. */
function HouseView({item}:{item:PlaceItem}){
 const m=REGISTER.models.find(q=>q.id===item.id),[at,setAt]=useState('');
 useEffect(()=>{const t=window.setTimeout(()=>setAt(item.id),500);return()=>window.clearTimeout(t)},[item.id]);
 return m&&at===item.id?<Suspense fallback={<Massing item={item}/>}><Turntable m={m} quiet waiting={<Massing item={item}/>}/></Suspense>:<Massing item={item}/>;
}
const KIND_ICON:Record<string,string>={residences:'home',estates:'home',village:'home',resort:'water',sacred:'sacred',masterworks:'gem',drawn:'line'};
export function placeRow(i:PlaceItem,open:(path:string)=>void,travel:(path:string)=>void,source:(id:string)=>void):Row{const kind=KINDS.find(k=>k.id===i.kind)!,round=(n:number)=>Math.round(n*10)/10;
 return{id:i.id,icon:KIND_ICON[i.kind]??'home',name:i.name,line:kind.label,text:i.line,nums:[...(i.size.length>=2?[[round(i.size[0])+' × '+round(i.size[1])+' m','footprint'] as [string,string]]:[]),[String(i.levels),i.levels===1?'level':'levels'],...(i.rooms.length?[[String(i.rooms.length),i.rooms.length===1?'room':'rooms'] as [string,string]]:[])],
  slot:<div className="place-facts"><HouseView item={i}/>{i.rooms.length>0&&<p><b>Rooms</b> {i.rooms.join(', ')}</p>}{i.materials.length>0&&<p><b>Materials</b> {i.materials.join(', ')}</p>}<p className="small">{STANDING}</p></div>,
  acts:[{icon:'worlds',gold:true,name:'Go inside',run:()=>open(i.walk)},...(i.land?[{icon:'map',name:'On the land',run:()=>travel(i.land!)}]:[]),{icon:'book',name:'Model and source',run:()=>source(i.id)}],main:{name:'Go inside',run:()=>open(i.walk)}};
}

/** The looks: one entry in a list each, so a better character replaces one line. */
const LOOKS:[string,string,string][]=[['aarav','Aarav','Everyday clothes'],['ananya','Ananya','Everyday clothes'],['lemurian-linen-feminine','Linen, feminine','Lemurian look'],['lemurian-linen-masculine','Linen, masculine','Lemurian look'],...people.map((q):[string,string,string]=>[q.id,q.label,'A person of Lemuria']),['figure','Simple figure','Loads at once, for a slow connection']];
export function useLooks(){
 const {model,loading,importStock,loadLook,loadOwn,clear}=useHumanAvatar(),own=useOwn(),{card}=useChosenCharacter(),shown=cardForMap(card,model),now=own.worn?'own':!model&&card?.body==='figure'?'figure':model&&!model.stockId&&!model.lookId?'own':personOf(model?.stockId)?model!.stockId!:shown.outfit??shown.body??'aarav';
 const wear=(id:string)=>{if(id===now&&model||loading)return;if(id==='own'){wearOwn(true);void loadOwn()}else if(id==='figure'){noteBody('stylized');clear()}else if(id.startsWith('lemurian-linen-'))void loadLook(id.slice(15) as LookId);else if(id==='aarav'||id==='ananya'||personOf(id)){noteBody(id);void importStock(id)}};
 const rows:Row[]=[...(own.id?[{id:'own',icon:'character',name:'Your own',line:loading&&now==='own'?'Getting dressed':'Only on this device'}]:now==='own'?[{id:'own',icon:'character',name:model!.name.replace(/\.glb$/i,''),line:'Your own model, only on this device'}]:[]),...LOOKS.map(([id,name,line])=>({id,name,line:loading&&id===now?'Getting dressed':line,...(id==='figure'||personOf(id)?{icon:'character'}:{face:PIC+'face-'+id+'.webp'})})),{id:'studio',icon:'gem',name:'Your character studio',line:'Colours, your own model, your name',slot:<AvatarStudio/>}];
 return{rows,now,wear,busy:loading};
}
export const accountRows=(role:string|null,signedIn:boolean,save?:AccountSave):Row[]=>[{id:'account',icon:'character',name:signedIn?'Your account':'Sign in',line:signedIn?'Saves, sign out':'Worlds also works without',slot:<>{signedIn&&save&&<p role="status" data-testid="account-save">{accountSaveLine(save.state)??'Saved on this device'}</p>}{save?.guest&&<p className="guest"><span>This device has a journey you played as a guest.</span> <button type="button" className="dash-link" onClick={save.addGuest}>Add it to my account</button></p>}<AccountPage/></>},{id:'playground',icon:'link',name:'Playground',line:'Profile, wallet and missions live there',slot:<div className="links"><AccountLinks/><PlaygroundLink page="wallet" className="dash-link">Your Playground wallet</PlaygroundLink><a className="dash-link" href={playgroundHome} target="_blank" rel="noopener noreferrer">Open Playground</a><p className="small">Nothing about money happens inside the game.</p></div>},{id:'onboarding',icon:'foot',name:'Your first steps',line:'Five steps',slot:pageOf('onboarding')},
 ...(role&&/steward|admin|reviewer/i.test(role)?[{id:'steward',icon:'check',name:'Steward',line:'Review and care',slot:pageOf('steward')}]:[])];
export type Rows=Partial<Record<Spot,Row[]>>;
