// Which address is which place of the game.
import {Building2,CalendarDays,Orbit,DraftingCompass,Globe2,Hammer,Info,Leaf,Library,LogIn,MapPinned as Map2,Mountain,Sparkles,Sprout,Store,TentTree,Trees,UserRound,Users,Pyramid,Waves,type LucideIcon} from 'lucide-react';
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
 {id:'sanctuary',path:'/sanctuary',label:'Sanctuary',Icon:Trees,size:'full',ownWorld:true},
 {id:'sanctuary-village',path:'/sanctuary/village',label:'The first Sanctuary',Icon:Trees,size:'full',ownWorld:true},
 {id:'living-earth',path:'/worlds/living-earth',label:'Living Earth',Icon:Sprout,size:'full',ownWorld:true},
 {id:'skysea',path:'/worlds/skysea',label:'Skysea',Icon:Waves,size:'full',ownWorld:true},
 {id:'infinite-dream',path:'/worlds/infinite-dream',label:'The Infinite Dream',Icon:Sparkles,size:'full',ownWorld:true},
 {id:'lyra',path:'/worlds/lyra',label:'Lyra',Icon:Pyramid,size:'full',ownWorld:true},
 {id:'celestial',path:'/worlds/celestial-kingdom',label:'The Celestial Kingdom',Icon:Orbit,size:'full',ownWorld:true},
 {id:'star-calendar',path:'/worlds/star-calendar',label:'The Lost Star Calendar',Icon:CalendarDays,size:'full',ownWorld:true},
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
 {id:'try-world',path:'/worlds/try',label:'A world in the making',Icon:Sprout,size:'full',ownWorld:true},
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
 if(path.startsWith('/worlds/try/'))return place('try-world');
 const found=PLACES.find(p=>p.path===path);
 if(found)return found;
 return path.startsWith('/portal/')?null:ON_PLAYGROUND;
}
