// Which panel an address opens in the game screen, how big it is and which menu it belongs to.
import {Box,Building2,DraftingCompass,Globe2,GraduationCap,Hammer,Info,Leaf,Library,LogIn,Map as MapIcon,MapPinned as Map2,Mountain,Sparkles,Sprout,Store,TentTree,Trees,UserRound,Users,Waves,type LucideIcon} from 'lucide-react';
import {PAGES,pagePath} from './pages';

/** side: a drawer beside the running world. wide: most of the screen. full: the whole screen above the bar. */
export type PanelSize='side'|'wide'|'full';
export type Place={id:string;path:string;label:string;Icon:LucideIcon;size:PanelSize;about?:string;/** Draws its own 3D world, so the one behind it rests: one live scene at a time. */ownWorld?:true};

const extra:Place[]=[
 {id:'community',path:'/community',label:'Community',Icon:Users,size:'wide'},
 {id:'activities',path:'/activities',label:'Activities',Icon:Sparkles,size:'wide'},
 {id:'regenerate',path:'/regenerate',label:'Regenerate',Icon:Leaf,size:'wide'},
 {id:'builder',path:'/builder',label:'World Builder',Icon:Hammer,size:'full'},
 {id:'build-future-earth',path:'/build-future-earth',label:'Build Future Earth',Icon:Building2,size:'full'},
 {id:'sanctuary',path:'/sanctuary',label:'Sanctuary',Icon:Trees,size:'full'},
 {id:'living-earth',path:'/worlds/living-earth',label:'Living Earth',Icon:Sprout,size:'full',ownWorld:true},
 {id:'skysea',path:'/worlds/skysea',label:'Skysea',Icon:Waves,size:'full',ownWorld:true},
 {id:'gallery',path:'/worlds',label:'Seven Worlds',Icon:Globe2,size:'wide',ownWorld:true},
 {id:'future-earth',path:'/worlds/future-earth',label:'Future Earth',Icon:TentTree,size:'wide',ownWorld:true},
 {id:'black-mountain',path:'/worlds/black-mountain',label:'Black Mountain',Icon:Mountain,size:'wide',ownWorld:true},
 {id:'residences',path:'/worlds/residences',label:'Founders Collection',Icon:Building2,size:'wide',ownWorld:true},
 {id:'village',path:'/worlds/village',label:'Lemuria Village',Icon:Store,size:'wide',ownWorld:true},
 {id:'drawn',path:'/worlds/drawn',label:'Drawn buildings',Icon:DraftingCompass,size:'wide',ownWorld:true},
 {id:'estates',path:'/worlds/estates',label:'Founding estates',Icon:DraftingCompass,size:'wide',ownWorld:true},
 {id:'resort',path:'/worlds/resort',label:'Resort and healing center',Icon:TentTree,size:'wide',ownWorld:true},
 {id:'sacred',path:'/worlds/sacred',label:'Sacred Collection',Icon:Sparkles,size:'wide',ownWorld:true},
 {id:'masterworks',path:'/worlds/masterworks',label:'Masterworks',Icon:Mountain,size:'full',ownWorld:true},
 {id:'tabletop',path:'/worlds/tabletop',label:'Land on a table',Icon:Map2,size:'full',ownWorld:true},
 {id:'library',path:'/worlds/library',label:'Library',Icon:Library,size:'wide',ownWorld:true},
 {id:'avatar',path:'/avatar',label:'Your character',Icon:Sparkles,size:'wide',ownWorld:true},
 {id:'account',path:'/account',label:'Account',Icon:LogIn,size:'wide'},
 {id:'buildings',path:'/portal/buildings',label:'Places',Icon:Building2,size:'wide'},
 {id:'you',path:'/portal/you',label:'You',Icon:UserRound,size:'side'},
];
const wide=['about','world','worlds'],full=['map'];
export const PLACES:Place[]=[
 ...PAGES.filter(p=>p.id).map(p=>({id:p.id,path:pagePath(p.id),label:p.label,Icon:p.Icon,about:p.about,size:(full.includes(p.id)?'full':wide.includes(p.id)?'wide':'side') as PanelSize})),
 ...extra,
];
export const place=(id:string)=>PLACES.find(p=>p.id===id)!;

/** A menu is one bar item (or the badge). Its tabs are the only tab row on screen: a tab opens its first page, and a tab
 * with more pages lists them on that first page as cards or rows (dashboard/Shelf.tsx, MapPanel.tsx, You.tsx). */
export type Tab={id:string;label:string;pages:string[]};
export type Menu={id:string;label:string;Icon:LucideIcon;tabs:Tab[]};
const each=(...ids:string[]):Tab[]=>ids.map(id=>({id,label:place(id).label,pages:[id]}));
/** The bar, in order, after Home. */
export const BAR:Menu[]=[
 {id:'map',label:'Map',Icon:MapIcon,tabs:[
  {id:'land',label:'Land',pages:['map','land','black-mountain']},
  {id:'worlds',label:'Worlds',pages:['worlds','living-earth','sanctuary','skysea','gallery','future-earth','tabletop','world']},
  {id:'buildings',label:'Places',pages:['buildings','residences','village','estates','resort','drawn','sacred','masterworks','library']},
 ]},
 {id:'missions',label:'Missions',Icon:Leaf,tabs:each('missions','challenges','journey')},
 {id:'community',label:'Community',Icon:Users,tabs:[{id:'community',label:'Community',pages:['community','communities']},...each('members','steward','onboarding')]},
 {id:'learn',label:'Learn',Icon:GraduationCap,tabs:each('academy','activities','regenerate')},
 {id:'build',label:'Build',Icon:Box,tabs:[{id:'create',label:'Create',pages:['create']},{id:'builder',label:'Builder',pages:['builder']},{id:'build-future-earth',label:'Future Earth',pages:['build-future-earth']}]},
];
/** Behind the character badge, top left. One tab, so no tab row: the first page lists the rest. */
export const YOU:Menu={id:'you',label:'You',Icon:UserRound,tabs:[{id:'you',label:'You',pages:['you','avatar','wallet','settings','account','ar-vr','about']}]};
export const MENUS=[...BAR,YOU];
export const menuOf=(id:string)=>MENUS.find(m=>m.tabs.some(t=>t.pages.includes(id)));
export const tabOf=(id:string)=>menuOf(id)?.tabs.find(t=>t.pages.includes(id));

/** What the cards on Worlds and Buildings say. */
export const CARDS:Record<string,{text:string;chip:string}>={
 'living-earth':{text:'Walk the whole land of the proposal, enter its village, grow a garden and shape a sanctuary.',chip:'Walk · proposal'},
 sanctuary:{text:'The quiet courtyard and its four village districts. The guided start.',chip:'Walk · concept'},
 skysea:{text:'An invented dream world above Lemuria: twelve things to find, and calls to answer.',chip:'Ride · dream world'},
 gallery:{text:'Seven landscapes of Lemuria, from forest to coast, each with stations to visit.',chip:'Walk · concepts'},
 'future-earth':{text:'Regenerative projects and places on the living globe.',chip:'Globe'},
 tabletop:{text:'The whole plan as a model: pick up a building, or stand it on your own table with AR.',chip:'Model · proposal'},
 world:{text:'The way into the 3D Sanctuary, alone or in a shared room.',chip:'Way in'},
 residences:{text:'Ten homes in rammed earth, limestone, timber and living roofs. Walk in, room by room.',chip:'Homes · concepts'},
 village:{text:'A farm stand, a visitor centre and commons, and a row of shops under studios.',chip:'Village · concept'},
 estates:{text:'The large homes designed for the founders, built from their own drawings.',chip:'Homes · proposal'},
 resort:{text:'Arrive, bathe, gather, dine and rest. Every room can be walked into.',chip:'Resort · concept'},
 drawn:{text:"Buildings straight from the project's architectural drawings, wall for wall.",chip:'Drawings · proposal'},
 sacred:{text:'Homes drawn from proportion: octagons, golden ratios and light from above.',chip:'Homes · concept'},
 masterworks:{text:'Ten quiet places shaped by geometry. Take the tour, move the sun, listen.',chip:'Walk · concepts'},
 library:{text:'Every building with a 3D model, the full register behind it, and the communities.',chip:'Everything'},
};

/** Playground's own addresses that the game answers itself: each opens the panel that holds the same thing here, and
 * that panel links on to Playground's full page. Anchors are opened inside the panel. */
export const FORWARD:Record<string,string>={
 '/missions':'/portal/missions','/today':'/portal/missions','/my-missions':'/portal/missions#yours','/challenges':'/portal/challenges',
 '/progress':'/portal/journey','/wallet':'/portal/wallet','/settings':'/portal/settings','/connect':'/portal/communities','/community-design':'/portal/create',
 '/steward-review':'/portal/steward','/tools':'/portal/academy','/help':'/portal/about','/land-atlas':'/portal/land','/spatial':'/portal/world','/dashboard':'/',
};
const ON_PLAYGROUND:Place={id:'playground',path:'',label:'Not found',Icon:Info,size:'side'};
/** Home is null. An address this site does not have opens a small "Not found" panel with the way home. */
export function placeFor(pathname:string):Place|null{
 let path=pathname.replace(/\/+$/,'')||'/';
 if(FORWARD[path])path=FORWARD[path].replace(/#.*/,'');
 if(path==='/'||path==='/portal')return null;
 if(path==='/world-builder')return place('builder');
 if(path.startsWith('/worlds/residences/'))return place('residences');
 const found=PLACES.find(p=>p.path===path);
 if(found)return found;
 return path.startsWith('/portal/')?null:ON_PLAYGROUND;
}
