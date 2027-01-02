// The one game screen with the game menu. The address says where the player is: a world, a page with its own 3D,
// or the start. The menu lies over it and changes no address; an old address of a menu page opens the right part of it.
// The menu itself is shared with the map (src/menu, plain modules); this file is its adapter for Lemuria Worlds.
import {backdrop,makeStills,takeStill} from './still';
import {lazy,Suspense,useCallback,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {Route,Routes,useLocation,useNavigate,useOutlet,useSearchParams} from 'react-router-dom';
import {playgroundHome} from '../../plugs/missions';
import {leaveForPlayground} from '../../plugs/playground-links';
import {useIdentity} from '../../plugs/identity';
import {useAccountSave} from '../../plugs/account-save';
import {setLocalWorldInputPaused} from '../../plugs/world-input';
import {useHumanAvatar} from '../../avatar-pack/HumanAvatarContext';
import {cardForMap,useChosenCharacter} from '../../avatar-pack/chosen-character';
import {characterEntryHash} from '../../plugs/character-entry';
import {actWord,watchAct} from '../../avatar-pack/doing';
import {doing as doingNow,movesPage,stopAct,wayPage} from './moves-page';
import {PlaceActs} from '../../place-acts/PlaceActs';
import type {PilotClip} from '../../avatar-pack/avatar-pilot.mjs';
import {readEarth} from '../../worlds/living-earth/save';
import styles from '../../menu/menu.css?url';
import {createMenu} from '../../menu/menu.mjs';
import {HOME,WORLDS as SHARED,worldOf} from '../../menu/worlds.mjs';
import {builtRealms} from '../multiverse/worlds';
import {adoptOld,arrive,carry,readShared,writeShared} from '../../menu/shared.mjs';
import {backStep} from './back-step';
import {KEYS,PAD,nameOf,standard} from '../../menu/keys.mjs';
import {bmrMapUrl,comfortFrom,mapAddress,withComfort} from '../dashboard/map-address';
import {useMapVisit} from '../map-visit';
import {KINDS,useAll} from '../dashboard/PlacesPanel';
import {placeFor} from '../dashboard/places';
import {portalDestinations} from '../portal-destinations';
import {enterPlan,writeStart} from '../start-game';
import {GlobalWorldWalk,SCENES,fetchAhead} from '../scenes';
import {atStart,holdWorld,START,WorldRest,type Held} from '../world-rest';import {StartStage} from '../start-stage';
import {isOpenDoor,openWorld,openWorlds,watchDoors} from '../open-doors';
import {wishKeeper} from '../city-wish';
import {useLive,useLiveState} from '../../multiplayer/live/LiveProvider';
import {LivePanel} from '../../multiplayer/live/LivePanel';
import {askPictures,watchPictures} from '../../avatar-pack/person-picture';
import {wishMission} from '../../worlds/living-earth/missions';
import {NEIGHBOUR_LOOKS} from '../../worlds/living-earth/tale/looks';
import {accountRows,doneRows,foundRows,learnRows,missionRows,peopleRows,PIC,placeRow,storyRows,studyRows,togetherRows,useLooks,useStory} from './base-rows';
import {OPENS,wayOf} from './way';
import type {Shelf} from '../../worlds/library/Library.tsx';
import {askInGame,DeskContext,HereContext,type Act,type Desk,type Menu,type Option,type Row,type Side,type Spot} from './side';
import '@fontsource-variable/manrope';
import './new-menu.css';

const Hero=lazy(()=>import('./Hero'));

/** Pages with their own 3D or their own large list: they are the whole screen, the menu lies over them. */
/** The worlds of the menu, and the two whose models have a build step of their own where this build holds them. */
const FIRST=[HOME,'celestial','star-calendar','lyra','infinite-dream','skysea','living-earth','black-mountain'];
/** The worlds one walks in come first, right after the home; the houses to visit, the gallery and the globe follow. */
const LANDS=(all=>[...FIRST.flatMap(id=>all.filter(w=>w.id===id)),...all.filter(w=>!FIRST.includes(w.id))])([...SHARED,...builtRealms()]);
/** The practice course and the page of every move are places to walk in: opened by address, they stand in front, not behind the start. */
const PRACTICE=/[?&](course|moves|activities|fly)(&|=|$)/;
const FULL=new Set(['try-world','sanctuary-village','infinite-dream','gallery','future-earth','black-mountain','residences','village','drawn','estates','resort','sacred','masterworks','tabletop','library','builder','build-future-earth','playground']);
const PICTURE:Record<string,string>={'living-earth':'wide-living-earth',sanctuary:'sanctuary',skysea:'wide-skysea','seven-worlds':'wide-seven-worlds','future-earth':'wide-future-earth',lyra:'wide-lyra','infinite-dream':'wide-infinite-dream',celestial:'wide-celestial','star-calendar':'wide-star-calendar','black-mountain':'sign-map'};
const MOVES:[string,string,string,PilotClip][]=[['wave','wave','Wave','Wave'],['heart','heart','Heart greeting','HeartGreeting'],['sit','sit','Meditation','Meditation'],['dance','dance','Dance','Dance']];
type Comfort={calm:boolean;strong:boolean;text:number};
const readComfort=():Comfort=>{const s=readShared();return{calm:s.calm===true,strong:s.strong===true,text:s.text??1}};
/** What the player chose on the map comes along in the address when the map is on another site: kept as if it were chosen here, then taken out, so a later change here stays. */
const arriving=():Comfort=>{adoptOld();const brought=arrive(window.location.href),came=comfortFrom(window.location.search);if(came)writeShared(came);
 if(brought||came){const u=new URL(brought??window.location.href);for(const k of ['text','calm','contrast'])u.searchParams.delete(k);window.history.replaceState(window.history.state,'',u)}
 return readComfort()};
/** The phone's back button closes what lies on top: a talk or a card, the sheet, the menu. */
function hookBack(m:Menu){
 const over=m.root.querySelector('#over')!,talk=()=>over.querySelector<HTMLElement>('.talk,.won'),
  step=backStep({count:()=>(talk()?1:0)+(m.open&&(m.part!=='circle'||m.begun)?1:0)+(m.root.classList.contains('up')?1:0),
   close:()=>{const t=talk();if(!t)return void m.back();const b=t.querySelector<HTMLElement>(t.matches('.won')?'.btn':'.leave');if(b)b.click();else window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape',cancelable:true}))}},window);
 const seen=new MutationObserver(()=>step.changed());seen.observe(m.root,{attributes:true,attributeFilter:['class','data-s']});seen.observe(over,{childList:true});
 window.addEventListener('popstate',step.popped);step.changed();
 return()=>{seen.disconnect();window.removeEventListener('popstate',step.popped)};
}
const asksCalm=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pause=(ms:number)=>new Promise<void>(r=>window.setTimeout(r,ms));
const three=(a:[string,string,string][])=>a.map(([id,icon,name])=>({id,icon,name}));
const TABS:Record<string,[string,string,string][]>={
 map:[['places','map','Places'],['travel','foot','Travel'],['layers','layers','Layers'],['study','study','Study']],
 journey:[['story','journey','Story'],['people','people','Neighbours'],['missions','study','Playground missions'],['found','home','Places found'],['learn','book','Learn'],['done','check','Done']],
 character:[['look','linen','Look'],['way','foot','Way of moving'],['moves','dance','Movements'],['pack','bag','Bag'],['pet','paw','Companion']],
 settings:[['graphics','gem','Graphics'],['camera','eye','Camera'],['controls','keys','Controls'],['sound','sound','Sound'],['comfort','heart','Comfort'],['account','character','Account']],
};

/** What the thumbs do in this world, first on the page of the keys where there is a touch screen; then the buttons, which each player may place. */
const touchRows=(s:Side|null,m:Menu|null):Option[]=>{const own=(m as unknown as {thumbRows?:()=>Option[]}|null)?.thumbRows?.()??[],text=([['foot','Left thumb',s?.rimRuns?'Walk. To the edge: run':'Walk'],['eye','Right side, drag','Look around'],['hand','The gold button','Use, enter, talk'],...(s?[]:[['run','Run','The large button'],['jump','Jump','The one beside it']] as const)] as const).map(([icon,name,value])=>({type:'text' as const,icon,name,value}));return[...own.slice(0,1),...text,...own.slice(1)]};

/** Asked to save data: then the picture stands at the start, and the city comes on the first step. */
const saving=()=>!!(navigator as {connection?:{saveData?:boolean}}).connection?.saveData;
export default function GameShell(){
 const {session,loading,role}=useIdentity(),uid=session?.user.id??'preview',scope=session?.user.id??'guest',account=useAccountSave();
 const location=useLocation(),{pathname,search,hash}=location,navigate=useNavigate(),outlet=useOutlet(),depth=useSearchParams()[0].get('depth');
 // Addresses of the first Sanctuary (the headset, a kept visit, a district) still open it.
 const first=pathname==='/sanctuary'&&(/[?&](resume|district)=/.test(search)||hash==='#sanctuary-xr'),at=placeFor(first?'/sanctuary/village':pathname),courtyard=!at&&(depth==='world'||depth==='portal'),full=!!at&&(FULL.has(at.id)||at.id==='avatar'&&PRACTICE.test(search)),opens=at&&!full?OPENS[at.id]:undefined;
 const [heldNow,setHeld]=useState<Held|null>(()=>saving()?null:atStart(pathname,search)),held=courtyard?null:holdWorld(heldNow,at?.id,location);if(held!==heldNow)setHeld(held);
 const [stepped,setStepped]=useState(false);if(held?.here&&!stepped)setStepped(true);/** The city stands behind the start screen and nobody has walked yet. */const pre=held?.visit===START&&!held.here&&!stepped;
 const [entered,setEntered]=useState(false);if(courtyard&&!entered)setEntered(true);
 const [now,setNow]=useState<{part:string;tab?:string;id?:string}>({part:'none'}),open=now.part!=='hud'&&now.part!=='none';
 const scene=courtyard?'courtyard':full?at!.id:held&&!pre?held.id:entered?'courtyard':null,worldId=scene==='courtyard'||scene==='sanctuary-village'?'sanctuary':scene==='gallery'?'seven-worlds':scene,here=courtyard||full||!!held?.here;
 // Signing in or out starts a fresh visit, as reloading always did.
 const visitor=useRef(uid);useEffect(()=>{if(visitor.current===uid)return;visitor.current=uid;setEntered(false);setHeld(h=>h?.visit===START&&!h.here?h:null)},[uid]);

 // ---- what the lists hold ------------------------------------------------------------------------------------------------
 const side=useRef<Side|null>(null),menu=useRef<Menu|null>(null),[round,setRound]=useState(0),[ready,setReady]=useState(false);
 const {tale,world}=useStory(),looks=useLooks(),{card}=useChosenCharacter(),{model}=useHumanAvatar(),all=useAll(),visit=useMapVisit(),{live:others,why}=useLive();useLiveState(others);
 // Playing together is a page of Neighbours; the live session asks for it by name.
 useEffect(()=>{if(!others)return;others.present=()=>menu.current?.show('journey','people','live');return()=>{others.present=()=>{}}},[others]);
 const [shelf,setShelf]=useState<Shelf>({}),[broken,setBroken]=useState(false),[find,setFind]=useState({q:'',kind:'',most:24,every:false}),[comfort,setComfort]=useState(arriving),[clip,setClip]=useState<PilotClip>('Idle'),[doing,setDoing]=useState<string|null>(null),[look,setLook]=useState<string|null>(null),turn=useRef(0);
 const go=useCallback((to:string,name:string,picture?:string,state?:unknown)=>{const m=menu.current;if(!m)return navigate(to,{state});const was=side.current;
  void m.portal({name,picture:picture?PIC+picture+'.webp':null,line:picture?'The portal opens':'One moment',wait:picture?1500:300,until:async()=>{navigate(to,{state});m.begun=true;m.show('hud');
   // Stay until the new place is really there: a world has drawn its first real picture, a page stands, or something went wrong and says so.
   for(let i=0,seen=0;i<375&&seen<3;i++){await pause(120);const now=side.current,s=now!==was?now:null;
    if(document.querySelector('.nm-scene:not([data-rest]) [role=alert]')||i>8&&!s&&document.querySelector('.nm-page:not([data-rest])')&&!document.querySelector('.nm-page .nm-wait')||i>25&&now&&!s)break;
    seen=s&&(s.drawn?.()??true)?seen+1:0}}})},[navigate]);
 const enter=useCallback((id:string)=>{const w=LANDS.find(x=>x.id===id);if(id==='build')return go('/builder','Build your own',undefined);if(!w)return;
  if(id==='black-mountain'){const map=withComfort(mapAddress('?walk=1'+(worldId&&worldId!==id&&worldOf(worldId)?'&portal='+worldId:''),characterEntryHash(cardForMap(card,model))),comfort);void menu.current?.portal({name:w.name,picture:PIC+PICTURE[id]+'.webp',until:async()=>{window.location.href=carry(map);await pause(8000)}});return}
  if((held?.id===id&&held.here)||scene===id){menu.current?.show('hud');return}go(w.path+(id===HOME&&worldId&&worldId!==id?'?door='+worldId:''),w.name,PICTURE[id],{enter:'chosen'})},[go,held,scene,worldId,card,model,comfort]);
 // While the keepers keep their doors (menu/doors.mjs, GATEKEEPERS), a closed world is not entered from a list: the way to its keeper is walked. Until then every world is entered straight from here.
 const isOpen=useCallback((id:string)=>isOpenDoor(id,openWorlds(scope)),[scope]);
 const step=useCallback((id:string)=>{if(isOpen(id))return enter(id);wishKeeper(id);enter(HOME)},[enter,isOpen]);
 useEffect(()=>setFind(f=>f.every||f.kind||f.q?{...f,every:false,kind:'',q:''}:f),[worldId]);
 useEffect(()=>watchDoors(()=>setRound(r=>r+1)),[]);
 // Whoever is in a world, by whatever way, has it open from then on. Black Mountain is a page of its own and leaves only its name as the
 // world of last time: that is written down here before the next world takes its place, or its door would close again.
 useEffect(()=>{if(!loading)for(const id of openWorlds(scope))openWorld(id)},[loading,scope]);
 useEffect(()=>{if(!loading&&here&&worldId&&worldId!==HOME&&worldOf(worldId))openWorld(worldId)},[loading,here,worldId]);
 // Nothing throws the player out: a page of the game opens over the running world, another world through the portal, an address outside
 // asks first and opens beside the game. True when it took care of the address.
 const way=useCallback((href:string,/** The player has already said yes to this very place, as with a friend's meeting point. */chosen=false)=>{const m=menu.current,w=wayOf(href,{origin:window.location.origin,pathname},{playground:playgroundHome,map:bmrMapUrl});if(!m||!w)return false;
  if(w.kind==='menu'){if(!here)return false;if(w.show[1]==='places'){live.current.find.every=true;setFind(f=>({...f,every:true}))}m.show(...w.show);return true}
  if(w.kind==='world'&&w.id==='library'&&here){const q=new URL(w.to,window.location.origin).searchParams;setShelf({view:q.get('view'),building:q.get('building')});m.show('map','study','library');return true}
  if(w.kind==='world'){if(w.id===held?.id&&held.here&&w.to===held.location.pathname){m.show('hud');return true}
   // From a page of the menu the way to another world says where it goes and asks, as the arches do; a door in the land has said it already.
   if(m.open&&w.id!==scene&&!chosen){void askInGame({name:w.name,text:w.to==='/worlds'?'This takes you to the Seven Worlds. You arrive in the first of them, the Lemurian Sanctuary; its map leads to the other six.':'This takes you to '+w.name+'. The way back is in the menu, under Worlds.',yes:'Go to '+w.name,icon:'worlds'}).then(ok=>{if(ok)go(w.to,w.name,PICTURE[w.id==='courtyard'?'sanctuary':w.id==='gallery'?'seven-worlds':w.id],{enter:'chosen'})});return true}
   go(w.to,w.name,PICTURE[w.id==='courtyard'?'sanctuary':w.id==='gallery'?'seven-worlds':w.id],{enter:'chosen'});return true}
  if(w.kind==='map'){void m.portal({name:'Black Mountain',picture:PIC+PICTURE['black-mountain']+'.webp',until:async()=>{window.location.href=carry(withComfort(w.href,comfort));await pause(8000)}});return true}
  if(w.kind==='sign-in'){void askInGame({name:'Sign in',text:'This opens the sign-in page.',yes:'Go to sign in',icon:'character'}).then(ok=>{if(ok)navigate(w.to)});return true}
  void askInGame({name:w.name,text:'This opens '+w.name+' in a new tab. The game stays here as it is.',yes:'Open '+w.name,icon:'link'}).then(ok=>{if(!ok)return;if(w.name==='Playground')leaveForPlayground();const tab=window.open(w.url,'_blank');if(tab)tab.opener=null;else m.say('Your browser held the new tab back. Use a key, the mouse or a tap.')});return true},[pathname,here,held,scene,go,navigate,comfort]);
 useEffect(()=>{const click=(e:MouseEvent)=>{if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||window.parent!==window)return;
   const a=e.composedPath().find((n):n is HTMLAnchorElement=>n instanceof HTMLAnchorElement&&n.hasAttribute('href'));if(!a||a.hasAttribute('download')||a.rel==='ar'||!way(a.href))return;e.preventDefault()};
  document.addEventListener('click',click,true);return()=>document.removeEventListener('click',click,true)},[way]);
 useEffect(()=>{if(!others)return;others.way=r=>way(r,true);return()=>{others.way=()=>false}},[others,way]);
 const earth=useCallback(()=>enter('living-earth'),[enter]),openPage=useCallback((p:string)=>go(p,placeFor(p.split('?')[0])?.label??'Lemuria Worlds'),[go]),travel=useCallback((p:string)=>{if(!way(p))go(p,placeFor(p.split('?')[0])?.label??'Lemuria Worlds')},[way,go]),source=useCallback((building:string)=>{setShelf({building});menu.current?.show('map','study','library')},[]);
 const practice=useMemo(()=>{void round;try{return readEarth(localStorage,scope).earth}catch{return null}},[scope,round]);

 const rows=(spot:Spot):Row[]=>{const own=side.current?.rows?.[spot]??[];
  switch(spot){
   // One map for one world: inside a world only its own places. The list of every building waits under Study, and stands here before anyone walks.
   case'map/places':{const only=one(),q=find.q.trim().toLowerCase(),fit=(r:{name:string;line?:string})=>!q||(r.name+' '+(r.line??'')).toLowerCase().includes(q),list=find.kind?[]:own.filter(fit),built=all.items.filter(i=>(!find.kind||i.kind===find.kind)&&(!q||(i.name+' '+i.line+' '+i.rooms.join(' ')).toLowerCase().includes(q)));
    return[...list.map(r=>({...r,group:r.group??side.current?.name})),...(find.kind||only&&worldId!==HOME||q&&!'courtyard sanctuary'.includes(q)?[]:[{id:'courtyard',icon:'sacred',name:'The courtyard of the Sanctuary',line:'Alone or together',group:'Ways in',text:'The quiet courtyard with its four gates, its garden and its practice journey. A concept world.',acts:[{icon:'foot',gold:true,name:'Go there',run:()=>go('/portal?depth=world','Sanctuary','sanctuary')}],main:{name:'Go there',run:()=>go('/portal?depth=world','Sanctuary','sanctuary')}}]),...(only?[]:built.slice(0,find.most)).map(i=>({...placeRow(i,openPage,travel,source),group:find.kind?undefined:'Every building'}))]}
   case'map/study':return[...(visit?[{id:'from-map',icon:'map',name:visit.name,line:'From the Black Mountain map',slot:visit.body,acts:[{icon:'map',gold:true,name:'Back to the map',run:()=>{window.location.href=visit.href}}]}]:[]),...own,...(here||side.current?[{id:'every-building',icon:'home',name:'Every building of every world',line:'The whole list',text:'All buildings of all worlds in one list, with a search. The map of this world stays as it is.',acts:[{icon:'home',gold:true,name:'Open the list',run:()=>{live.current.find.every=true;setFind(f=>({...f,every:true}));menu.current?.show('map','places')}}]}]:[]),...studyRows(travel,shelf,setShelf)];
   case'map/travel':{const home:Row[]=here&&worldId&&worldId!==HOME?[{id:'to-sanctuary',icon:'sacred',name:'Back to the Sanctuary',line:worldOf(worldId)?'Out of this world’s own door':'To the city, where every door is',text:'You leave this world. What you did here stays as it is.',acts:[{icon:'foot',gold:true,name:'Go back',run:()=>enter(HOME)}],main:{name:'Go back',run:()=>enter(HOME)}}]:[];/* a long list would hide the way home below its edge: there it stands first */return[...(own.length>4?home.map(r=>({...r,group:'The way home'})):[]),...own,...(own.length>4?[]:home),...(visit?[{id:'back-to-map',icon:'map',name:'Back to the map',line:visit.name,text:'The Black Mountain map opens at this building.',acts:[{icon:'map',gold:true,name:'Go back',run:()=>{window.location.href=visit.href}}],main:{name:'Go back',run:()=>{window.location.href=visit.href}}}]:[])];}
   case'journey/story':return own.length?own:storyRows(tale,world,{play:earth});
   case'journey/people':return[...(own.length?own:peopleRows(tale,{meet:earth})),{id:'live',icon:'people',name:others?.inside?others.snap.shared?.title??'Your shared world':'Play together online',line:others?.inside?(others.snap.peers.length+1)+' here now':others?'Friends, invitations and shared worlds':'Not open yet',group:'Here now',slot:others?<LivePanel live={others}/>:<p>{why}</p>},...togetherRows()];
   case'journey/found':return own.length?own:foundRows(tale,earth);
   case'journey/done':return own.length?own:doneRows(tale,world);
   case'journey/missions':return own.length?own:[...(practice?missionRows(practice.progress as never,null,id=>{wishMission(id);earth()}):missionRows({} as never,null,earth).slice(0,2))];
   case'journey/learn':return[...own,...learnRows(tale)];
   case'character/look':return side.current?.first?.[spot]?[...own,...looks.rows]:[...looks.rows,...own];
   case'character/pack':return own.length?own:[{id:'empty',icon:'bag',name:'Your bag is empty here',line:'What you are given in a world lies here while you are in it',text:'Living Earth fills it first: seeds, gifts and what you make there.'}];
   case'settings/account':return[...accountRows(role,!!session,account),...own];
   default:return own}};
 const rowsNow=useRef(rows);rowsNow.current=rows;
 const base:Partial<Record<Spot,Option[]>>={
  'settings/controls':[...KEYS.map(([id,icon,name])=>({type:'text' as const,icon,name,value:nameOf(standard()[id])})).filter((_,i)=>i>=7||!side.current?.options?.['settings/controls'])],
  'settings/comfort':[{type:'pick',icon:'sit',name:'Less motion',line:asksCalm()?'Your device asks for it already':'Menus, signs and portals stand still, in every world',value:comfort.calm?'on':'off',options:[{id:'off',name:'Off'},{id:'on',name:'On'}],set:((v:string)=>setComfort(c=>({...c,calm:v==='on'}))) as never},
   {type:'pick',icon:'text',name:'Text size',line:'This menu and its pages, in every world',value:String(comfort.text),options:[{id:'1',name:'Normal'},{id:'1.15',name:'Large'},{id:'1.3',name:'Largest'}],set:((v:string)=>setComfort(c=>({...c,text:Number(v)}))) as never},
   {type:'pick',icon:'shadow',name:'Strong contrast',value:comfort.strong?'on':'off',options:[{id:'off',name:'Off'},{id:'on',name:'On'}],set:((v:string)=>setComfort(c=>({...c,strong:v==='on'}))) as never},
   {type:'do',icon:'gem',name:'The land on your table',line:'In your room, with a phone or a headset. Experimental',value:'Open',run:()=>openPage('/worlds/tabletop')},
   {type:'do',icon:'eye',name:'Headset',line:'The Sanctuary in AR or VR. Experimental',value:'Open',run:()=>openPage('/sanctuary#sanctuary-xr')}],
 };
 useEffect(()=>{writeShared(comfort);menu.current?.comfort(comfort);menu.current?.values?.()},[comfort,ready]);

 // ---- the adapter: made once, always reading the newest picture of the game ---------------------------------------------------
 const one=()=>!find.every&&(here||!!side.current?.rows?.['map/places']?.length);
 const latest={one,rows,base,looks,find,setFind,enter,step,isOpen,openPage,go,scene,here,held,pre,loading,account,tale,scope,navigate,comfort,clip,setClip,doing,setDoing,setLook,pathname,all,way};
 const live=useRef(latest);live.current=latest;
 const host=useRef<HTMLDivElement>(null);
 const paint=useRef<(()=>void)|null>(null);
 const desk=useMemo<Desk>(()=>{let t=0;return{side,menu,paint,way:(to:string)=>live.current.way(to),worlds:()=>[...LANDS.map(w=>({id:w.id,name:w.name,line:w.line,colour:w.colour,...(w.seeds?{seeds:w.seeds}:{})})),{id:'build',name:'Build your own',line:'The world builder',colour:'#ecd08f'}],enter:(id:string)=>live.current.enter(id),changed:()=>{window.clearTimeout(t);t=window.setTimeout(()=>{setRound(r=>r+1);const m=menu.current;if(m&&'refit' in m)(m as unknown as {refit:()=>void}).refit();m?.root.style.setProperty('--tl',side.current?.largeWords?'1.2':'1');if(m?.open){if(m.part==='settings')m.values();else m.draw()}},60)}}},[]);
 const behind=useRef<HTMLDivElement>(null),stills=useMemo(makeStills,[]),[asleep,setAsleep]=useState(false),stage=pre&&now.part==='circle',resting=open&&asleep&&!stage;
 // The world draws once more while the menu already opens; that picture, small and soft, stands behind the menu, and the world goes to sleep.
 useEffect(()=>{const box=behind.current;if(!open||stage||!box){setAsleep(false);return}box.prepend(stills.soft,stills.clear);const id=requestAnimationFrame(()=>{box.toggleAttribute('data-dark',!takeStill(stills,document.querySelector('.nm-scene:not([hidden]):not([data-away])')));setAsleep(true)});return()=>cancelAnimationFrame(id)},[open,stage,stills]);
 useEffect(()=>{let gone=false,frame=0,made:Menu|null=null,unhook=()=>{};const div=document.createElement('div'),back=backdrop();host.current!.append(div);behind.current?.append(back.box);
  // React keeps the pieces of the game's own pages as children of the outer element; the menu shows the one that is chosen.
  const L=()=>live.current,spotOf=(p:string,t?:string)=>(p+'/'+t) as Spot;
  const about=(r:Row|undefined)=>{if(!r)return null;const acts=(r.acts??[]).map((a:Act)=>({...a}));
   if(r.slot)return{type:'info',icon:r.icon??'character',name:r.name,slot:'chosen',text:r.text,nums:r.nums,acts,source:r.source};
   if(r.tale)return{type:'tale',name:r.name,text:r.text,acts,...r.tale};
   return r.text||acts.length||r.nums?{type:'info',icon:r.icon??'home',name:r.name,text:r.text,nums:r.nums,acts,source:r.source}:null};
  const list=(p:string,t:string)=>{const spot=spotOf(p,t),all=L().rows(spot),by=(id:string)=>L().rows(spot).find(r=>r.id===id);
   return{kind:'list',rows:all,live:true,detail:(id:string)=>about(by(id)),main:(id:string)=>by(id)?.main??null,choose:(id:string)=>by(id)?.run?.(),
    ...(p==='map'&&t==='places'?{search:{name:'Find a place',value:L().find.q,set:(q:string)=>{L().find.q=q;L().setFind(f=>({...f,q}))}},chip:L().find.kind,chips:L().one()?undefined:[...(L().here?[{id:'here',icon:'map',name:'Only this world'}]:[]),{id:'',icon:'worlds',name:'Everything'},...KINDS.map(k=>({id:k.id as string,icon:KIND[k.id],name:k.label}))],chipSet:(k:string)=>{const every=k!=='here',kind=every?k:'';Object.assign(L().find,{kind,every});L().setFind(f=>({...f,kind,every}))},empty:'Nothing here by that name.',
     more:!L().one()&&L().all.items.length>L().find.most&&!L().find.q?{name:'Show more',run:()=>{L().find.most+=48;L().setFind(f=>({...f,most:f.most+48}))}}:undefined}:{})}};
  const game={
   title:'Lemuria Worlds',line:'A place to walk, learn and grow',startLine:'Vision picture.',proposal:'Concept worlds and proposals. Not built, not entitled.',keys:()=>({...standard(),...readShared().keys}),setKey:(id:string,code:string)=>{if(side.current?.setKey?.(id,code))desk.changed()},get padNames(){return{...PAD,...side.current?.pad}},
   get still(){return L().comfort.calm||asksCalm()},slow:false,get mini(){return side.current?.mini?undefined:false},
   get wear(){return side.current?.wear},get ownPages(){return!!side.current?.own},own:(part:string,tab?:string,id?:string)=>side.current?.own?.(part,tab,id)??false,
   get views(){return side.current?.views},view:()=>side.current?.view?.()??0,setView:(i:number)=>side.current?.setView?.(i),ownCamera:()=>side.current?.ownCamera?.()??false,escape:()=>side.current?.escape?.()??false,
   get thumbs(){return side.current?.thumbs},thumbsReady:(els:HTMLElement[],box?:HTMLElement)=>{for(const el of els){const id=el.dataset.thumb!;for(const n of ['pointerdown','pointerup','pointercancel','pointerleave'] as const)el.addEventListener(n,e=>{e.preventDefault();side.current?.thumb?.(id,n==='pointerdown')})}
    drawing=null;if(box&&side.current?.mini){drawing=Object.assign(document.createElement('canvas'),{width:232,height:232});box.append(drawing)}},
   hud:()=>{const h=side.current?.hud?.(),d=doingNow();
    // Something is being done: its name, the word of the breath, and a way to end it without a step.
    if(h&&d)return{...h,goal:{icon:d.act.breath?'sit':'dance',name:d.act.name,line:actWord()||'Any step ends it'},extra:[{icon:'foot',name:'Stop',run:()=>{stopAct();made?.hud()}},...(h.extra??[])]};if(h)return h;return{sheet:!!document.querySelector('.nm-page')&&!document.querySelector('.nm-page :is(.whole-view,.whole-screen,.gallery-world)')}},
   tabs:(p:string)=>three((TABS[p]??[]).filter(([id])=>p==='character'&&(id==='pet'||id==='moves'||id==='look'||id==='way')||(p==='settings'&&id!=='account'?!!side.current?.options?.[spotOf(p,id)]?.rows.length||!!L().base[spotOf(p,id)]?.length:L().rows(spotOf(p,id)).length>0))),
   page:(p:string,t:string)=>{
    if(p==='worlds')return{kind:'arc',chosen:L().held?.id,rows:[...LANDS.map(w=>({id:w.id,name:w.name,line:L().isOpen(w.id)?w.line:'Its keeper waits in the Sanctuary'+(/A proposal/.test(w.line)?'. A proposal':''),colour:w.colour,...(L().isOpen(w.id)?{}:{later:true}),...(w.seeds&&!PICTURE[w.id]?{seeds:w.seeds}:{picture:PIC+(w.id==='black-mountain'?'sign-map':w.id)+'.webp'})})),{id:'build',name:'Build your own',line:'The world builder',colour:'#ecd08f',seeds:['#fff3cf','#7fc77a','#6cc4e8','#ecd08f','#e9a06c','#b49cff','#5fd3b4']}],
     detail:(id:string)=>({type:'inside',parts:LANDS.find(w=>w.id===id)?.inside??[['home','Your own sanctuary'],['people','Together, in a room'],['leaf','Future Earth']]}),main:(id:string)=>id?{name:L().scene===id||L().held?.id===id&&!L().pre?'Go on':L().isOpen(id)?'Walk through':'Walk me there',run:()=>L().step(id)}:null};
    if(p==='settings'&&t!=='account'){const o=side.current?.options?.[spotOf(p,t)],calm=t==='comfort',hands=t==='controls'&&(made?.by()==='touch'||window.matchMedia('(pointer: coarse)').matches);const rows:Option[]=[...(o?.rows??[]),...(L().base[spotOf(p,t)]??[])],key=(r:Option)=>r.type==='key'||r.type==='text';
     // Fingers read about fingers; the keys of a keyboard wait in a fold of their own.
     return{kind:'settings',rows:hands?[...touchRows(side.current,made),...rows.filter(r=>!key(r)),{type:'do',icon:'keys',name:'Keys of a keyboard',line:'For a keyboard beside the phone or tablet',value:keysOpen?'Hide':'Show',run:()=>{keysOpen=!keysOpen;made?.draw()}},...(keysOpen?rows.filter(key):[])]:rows,hint:hands?'What your thumbs do.':o?.hint??(t==='controls'?'The keys of the menu. Walking keys are listed here inside a world.':undefined),reset:o?.reset||calm?()=>{o?.reset?.();if(calm)setComfort({calm:false,strong:false,text:1});desk.changed()}:undefined}}
    if(p==='character'&&t==='look')return{...list(p,t),chosen:side.current?.first?.['character/look']??L().looks.now,hint:'Your look goes with you into every world. Drag to turn around.',choose:(id:string)=>{L().setClip('Idle');L().looks.wear(id)}};
    if(p==='character'&&t==='moves')return movesPage(side.current,side.current?.moves??MOVES.map(([id,icon,name])=>({id,icon,name})),{chosen:L().doing,look:(id,act)=>{L().setDoing(id);L().setLook(act);L().setClip(act?'Idle':MOVES.find(m=>m[0]===id)?.[3]??'Gesture')},out:()=>made?.show('hud'),draw:()=>made?.draw(),say:(s,ms)=>made?.say(s,ms)});
    if(p==='character'&&t==='way')return wayPage(side.current,{show:()=>L().setClip('Walk'),draw:()=>made?.draw()});
    if(p==='character'&&t==='pet')return{kind:'list',rows:[],empty:'',detail:()=>({type:'soon',name:'Companion',text:'An animal friend that walks with you. It is planned and not built yet, so there is nothing to choose here.'})};
    return list(p,t)},
   signs:(begun:boolean)=>{const plan=enterPlan(localStorage,L().scope,readShared().last),last=begun?null:plan.last,name=side.current?.name??null,goOn=begun?'Walk on'+(name?' in '+name:''):plan.returning?'Walk on in '+plan.title:'Arrive in '+plan.title,to=(p:string)=>()=>made?.show(p);
    return[{id:'go',icon:'play',name:begun||plan.returning?'Continue':'Begin',line:goOn,picture:PIC+(begun&&L().scene!=='sanctuary'?'sign-walk.webp':'sanctuary.webp'),run:()=>{if(begun){made?.show('hud');return}L().enter('sanctuary')}},
     ...(last?[{id:'last',icon:'worlds',name:last.name,line:'Go back to where you were',picture:PIC+(PICTURE[last.id]==='sign-map'||last.id==='black-mountain'?'sign-map':worldOf(last.id)&&!worldOf(last.id)!.seeds?last.id:'sign-worlds')+'.webp',run:()=>{if(worldOf(last.id))L().enter(last.id);else L().openPage(last.href)}}]:[]),
     {id:'map',icon:'map',name:'Map',line:'Every place and building',picture:PIC+'sign-map.webp',run:to('map')},{id:'journey',icon:'journey',name:'Journey',line:'Follow the seven notes',picture:PIC+'sign-journey.webp',run:to('journey')},{id:'character',icon:'character',name:'Character',line:'Choose how you look and move',picture:PIC+'sign-character.webp',run:to('character')},{id:'worlds',icon:'worlds',name:'Worlds',line:'Step through a portal',picture:PIC+'sign-worlds.webp',run:to('worlds')},{id:'settings',icon:'settings',name:'Settings',line:'Light, camera, keys and sound',picture:PIC+'seven-worlds.webp',run:to('settings')}]},
   look:(s:{part:string;tab?:string;id?:string})=>{if(!made)return;const r=made.root,small=window.innerWidth<=760&&window.innerHeight>window.innerWidth,hand=small||window.matchMedia('(pointer: coarse) and (max-height: 500px)').matches,p=s.part,cover=p==='journey'?'journey':p==='worlds'?'mist-'+(PICTURE[s.id??'']&&s.id!=='black-mountain'?s.id:'sanctuary'):p==='circle'&&!made.begun?L().pre?'':small?'start-small':'start':p==='map'&&!L().scene&&hand?'sign-map':p==='map'&&!L().scene&&!L().pre?'mist-living-earth':'';
    r.toggleAttribute('data-start',!!cover);back.show(cover?`${PIC}${cover}.webp`:'',p==='circle'&&small?'87% 86%':p==='map'&&small?'50% 0':'50% 50%',p==='circle'&&small?'auto 118%':p==='map'&&small?'auto 56%':'cover');
    setNow(n=>n.part===p&&n.tab===s.tab&&n.id===s.id?n:{part:p,tab:s.tab,id:s.id})},
   drag:(p:string,dx:number)=>{if(p==='character'||p==='settings'||p==='circle')turn.current+=dx*.012},
   // While somebody talks on the land, the line about the arriving character makes room.
   opened:(on:boolean)=>document.documentElement.toggleAttribute('data-speaking',on&&made?.part==='hud'),
   // A sheet of the world itself is open (somebody talks, the film desk): its keys are its own.
   dialog:()=>side.current?.busy?.()||[...document.querySelectorAll('.nm-scene:not([data-rest]) :is([role=dialog],[role=alertdialog])')].some(d=>!d.closest('[hidden]')&&d.getClientRects().length>0),
   tip:()=>{try{if(localStorage.getItem('lemuria-menu-tip'))return null;localStorage.setItem('lemuria-menu-tip','1')}catch{return null}return side.current?.views?{touch:'Left thumb walks, right thumb looks',keys:[['W A S D','Walk'],['Mouse','Look'],['Shift','Run']]}:null},
  };
  let drawing:HTMLCanvasElement|null=null,drawn=0,keysOpen=false;
  void createMenu({host:div,game,style:styles}).then(m=>{if(gone){m.stop();return}made=m;menu.current=m;(window as unknown as {__lemuriaMenu?:Menu}).__lemuriaMenu=m;m.comfort(live.current.comfort);setReady(true);unhook=hookBack(m);
   // The start sign is read for a few seconds: the first world's code comes meanwhile, unless the player asked their device to save data.
   const first='sanctuary';if(!m.begun&&!(navigator as {connection?:{saveData?:boolean}}).connection?.saveData)window.setTimeout(()=>{if(!gone)fetchAhead(first)},1200);
   let held=false;const step=(t:number)=>{frame=requestAnimationFrame(step);m.tick(t);
    // A world without its own controller hand: RB presses the hand button, as its label says.
    if(m.part==='hud'&&!side.current?.pad&&!document.hidden){const on=[...(navigator.getGamepads?.()??[])].some(p=>p?.connected&&p.buttons[5]?.pressed);if(on&&!held&&!m.over)(m.root.querySelector('.prompt:not([hidden])') as HTMLElement|null)?.click();held=on}
    if(drawing&&m.part==='hud'&&t-drawn>330){drawn=t;side.current?.mini?.(drawing)}};frame=requestAnimationFrame(step)},
   // Without its style sheet the menu would be unreadable: say so, with a way to try again.
   ()=>{if(!gone)setBroken(true)});
  return()=>{gone=true;unhook();cancelAnimationFrame(frame);made?.stop();menu.current=null;div.remove();back.box.remove()}},[]);

 // The one line belongs to walking: over the open menu it lay on the signs and took their taps.
 useEffect(()=>{if(open)menu.current?.say?.('',0)},[open]);

 // Coming from the map, a line says where the way back is.
 const told=useRef('');useEffect(()=>{if(!ready||!visit?.fresh||told.current===visit.building)return;told.current=visit.building;menu.current?.say?.('From the map: '+visit.name+'. The way back is in the menu, under Map')},[ready,visit]);

 // ---- the address and the menu keep up with each other ---------------------------------------------------------------------------
 const key=location.key+pathname+search,shownFor=useRef('');
 useEffect(()=>{const m=menu.current;if(!ready||!m||shownFor.current===key)return;shownFor.current=key;
  if(here){m.begun=true;m.show('hud');return}
  m.begun=!!scene;
  // An address of the map with a building on it goes straight there; an address of the places keeps its search.
  if(at?.id==='map'&&/[?&](building|scenario)=/.test(search)){window.location.replace(carry(withComfort(mapAddress(search,characterEntryHash(cardForMap(card,model))),comfort)));return}
  if(at?.id==='buildings'){const p=new URLSearchParams(search),kind=KINDS.find(k=>k.id===p.get('kind'))?.id??'',q=(p.get('q')??'').slice(0,60),place=p.get('place');live.current.find.kind=kind;live.current.find.q=q;setFind(f=>({...f,kind,q}));m.show('map','places',place??undefined);return}
  if(opens){m.show(opens[0],opens[1],opens[2]);return}
  m.show('circle')},[ready,key,here,opens,scene]);
 // Back to the land from an old menu address: the address goes back to where the player stands.
 useEffect(()=>{if(now.part!=='hud'||menu.current?.part!=='hud'||here||shownFor.current!==key)return;const back=held?held.location.pathname:entered?'/portal?depth=world':'/';navigate(back,{replace:true})},[now.part,here,held,entered,navigate,key]);
 useEffect(()=>{document.documentElement.classList.toggle('menu-open',open);if(!open)return;setLocalWorldInputPaused(true,'menu');return()=>setLocalWorldInputPaused(false,'menu')},[open]);
 useEffect(()=>()=>document.documentElement.classList.remove('menu-open'),[]);
 // What is being done on the land shows at once, and so does the word of a breath.
 useEffect(()=>watchAct(()=>menu.current?.hud()),[]);
 useEffect(()=>{if(now.part==='character'&&now.tab==='way')setClip('Walk');else if(now.part!=='character'||now.tab!=='moves'){setClip('Idle');setDoing(null);setLook(null)}},[now.part,now.tab]);
 // The looks change the list while a model is on its way.
 useEffect(()=>{const m=menu.current;if(m?.open&&m.part==='character'&&m.tab==='look')m.draw()},[looks.busy,looks.now]);
 // The neighbours' pictures are drawn when their page is opened, and stand in the list as they come.
 useEffect(()=>{if(now.part!=='journey'||now.tab!=='people')return;askPictures(NEIGHBOUR_LOOKS);return watchPictures(()=>desk.changed())},[now.part,now.tab,desk]);
 useEffect(()=>{const m=menu.current;if(m?.open&&m.part==='map'&&m.tab==='places')m.draw()},[all.loading]);
 // Playground hands over /portal#character=…: that player has chosen and came to play, so they go straight in.
 const handed=pathname==='/portal'&&!depth&&!hash&&(location.state as {handed?:boolean}|null)?.handed===true;
 useEffect(()=>{if(!handed||loading)return;navigate(enterPlan(localStorage,scope).href,{replace:true,state:{enter:'chosen'}})});

 // Where this player last was, for the first sign and for the account. Living Earth writes its own when a game begins.
 useEffect(()=>{if(loading||!here||!scene)return;const last=worldId==='sanctuary'?'sanctuary':scene==='gallery'?'seven-worlds':scene==='future-earth'?'future-earth':null;if(last)writeStart(localStorage,scope,last);
  // The world itself, by its name, for the sign that leads back: on this device, for both games.
  if(worldId!=='sanctuary'&&worldOf(worldId??''))writeShared({last:worldId!})},[scene,worldId,here,loading,scope]);
 // The account's answer can change where the first sign leads.
 useEffect(()=>{const m=menu.current;if(m?.part==='circle')m.draw()},[account.state,account.revision,loading,scope]);
 const page=useCallback(()=>rowsNow.current((now.part+'/'+now.tab) as Spot).find(r=>r.id===now.id)?.slot,[now]);
 const chosen=open&&now.tab&&now.id?page():null;
 const person=now.part==='character'||now.part==='settings'&&!chosen||now.part==='circle'&&!!scene;
 // The figure is made once, a moment after the menu first opened, and stays: made anew for every visit it stopped the menu for half a second.
 const[figure,setFigure]=useState(false);useEffect(()=>{if(figure||!open||!scene&&!person)return;const id=window.setTimeout(()=>setFigure(true),person?0:900);return()=>window.clearTimeout(id)},[figure,open,scene,person]);
 const wait=(label:string)=><p role="status" className="nm-wait">Opening {label}</p>;
 const Scene=held?SCENES[held.id]:null;
 return <DeskContext.Provider value={desk}><div className="nm-screen" data-part={now.part} data-scene={scene??undefined} data-asleep={resting&&(scene||pre)?'':undefined}>
  {held&&Scene&&<section key={held.visit} className="nm-scene nm-world" data-place={held.id} data-rest={(held.here||pre)&&!resting?undefined:''} data-away={held.here||pre?undefined:''} aria-label={placeFor(held.location.pathname)?.label} {...(held.here&&!open?{}:{inert:''})}>
   <HereContext.Provider value={held.here||!pre&&!full&&!courtyard}><WorldRest.Provider value={!held.here&&!stage||resting}><StartStage.Provider value={!!pre}><Suspense fallback={pre?null:wait('the world')}><Routes location={held.location}><Route path="*" element={<Scene/>}/></Routes></Suspense></StartStage.Provider></WorldRest.Provider></HereContext.Provider></section>}
  {entered&&<section className="nm-scene nm-courtyard" data-rest={courtyard&&!resting?undefined:''} data-away={courtyard?undefined:''} hidden={!courtyard&&!!(held||full)} {...(courtyard&&!open?{}:{inert:''})}><HereContext.Provider value={courtyard||!held&&!full}><div className="whole-screen"><Suspense fallback={wait('the Sanctuary')}>
   <GlobalWorldWalk portals={portalDestinations} color="#759b75" room="lemuria-sanctuary" sanctuary asleep={!courtyard||resting} stowed={!courtyard&&(!!held||full)} keysOff={!courtyard||open} startShared={false} onDiscover={()=>{}}/></Suspense></div></HereContext.Provider></section>}
  {full&&<section className="nm-scene nm-page lm-dark" data-place={at!.id} data-rest={resting?'':undefined} aria-label={at!.label} {...(open?{inert:''}:{})}><WorldRest.Provider value={resting}><h1 className="nm-title">{at!.label}</h1><Suspense fallback={wait(at!.label)}>{outlet}</Suspense></WorldRest.Provider></section>}
  <PlaceActs side={side} on={!!here&&!open&&!stage}/>
  <div ref={behind} className="nm-behind" aria-hidden="true"/>
  {(person||figure)&&<Suspense fallback={null}><Hero shown={person} turn={turn} clip={clip} act={now.part==='character'&&now.tab==='moves'?look:null} low={now.part==='character'} beside={now.part==='circle'} flower={now.part!=='settings'}/></Suspense>}
  {broken&&<p role="alert" className="nm-wait"><span>The menu did not load. <button type="button" onClick={()=>window.location.reload()}>Try again</button></span></p>}
  <div ref={host} className="nm-menu"/>
  <Slot host={host} ready={ready} on={open&&!!chosen} page={page} paint={paint}/>
 </div></DeskContext.Provider>;
}
const KIND:Record<string,string>={residences:'home',estates:'hq',village:'people',resort:'water',sacred:'sacred',masterworks:'gem',drawn:'line'};

/** The chosen row's own page: a light child of the menu's element, which the menu places in its reading panel. */
function Slot({host,ready,on,page,paint}:{host:React.RefObject<HTMLDivElement>;ready:boolean;on:boolean;page:()=>ReactNode;paint:React.MutableRefObject<(()=>void)|null>}){
 const [,again]=useState(0);useEffect(()=>{if(!on)return;const f=()=>again(n=>n+1);paint.current=f;return()=>{if(paint.current===f)paint.current=null}},[on,paint]);
 const el=ready?host.current?.firstElementChild:null;if(!el||!on)return null;
 return createPortal(<div slot="chosen" className="nm-read lm-dark"><Suspense fallback={<p role="status">One moment</p>}>{page()}</Suspense></div>,el);
}
