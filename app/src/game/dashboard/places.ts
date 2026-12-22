// Which panel an address opens in the game screen, how big it is and which bar item it belongs to.
import {Box,Building2,DraftingCompass,Footprints,Globe2,GraduationCap,Hammer,Info,Leaf,LogIn,Map as MapIcon,Mountain,Sparkles,Sprout,Store,TentTree,Trees,Users,type LucideIcon} from 'lucide-react';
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
 {id:'gallery',path:'/worlds',label:'World gallery',Icon:Globe2,size:'wide',ownWorld:true},
 {id:'future-earth',path:'/worlds/future-earth',label:'Future Earth',Icon:TentTree,size:'wide',ownWorld:true},
 {id:'black-mountain',path:'/worlds/black-mountain',label:'Black Mountain',Icon:Mountain,size:'wide',ownWorld:true},
 {id:'residences',path:'/worlds/residences',label:'Founders Collection',Icon:Building2,size:'wide',ownWorld:true},
 {id:'village',path:'/worlds/village',label:'Lemuria Village',Icon:Store,size:'wide',ownWorld:true},
 {id:'drawn',path:'/worlds/drawn',label:'Drawn buildings',Icon:DraftingCompass,size:'wide',ownWorld:true},
 {id:'sacred',path:'/worlds/sacred',label:'Sacred Collection',Icon:Sparkles,size:'wide',ownWorld:true},
 {id:'avatar',path:'/avatar',label:'My look',Icon:Sparkles,size:'wide',ownWorld:true},
 {id:'account',path:'/account',label:'Account',Icon:LogIn,size:'wide'},
];
const wide=['about','world'],full=['map'];
export const PLACES:Place[]=[
 ...PAGES.filter(p=>p.id).map(p=>({id:p.id,path:pagePath(p.id),label:p.label,Icon:p.Icon,about:p.about,size:(full.includes(p.id)?'full':wide.includes(p.id)?'wide':'side') as PanelSize})),
 ...extra,
];
export const place=(id:string)=>PLACES.find(p=>p.id===id)!;

export type Group={id:string;label:string;Icon:LucideIcon;pages:string[]};
/** The bar, in order. Home and More are drawn by the bar itself; the first page of a group is what its button opens. */
export const GROUPS:Group[]=[
 {id:'map',label:'Map',Icon:MapIcon,pages:['map','land']},
 {id:'missions',label:'Missions',Icon:Leaf,pages:['missions','challenges','journey']},
 {id:'community',label:'Community',Icon:Users,pages:['community','communities','members','steward','onboarding']},
 {id:'learn',label:'Learn',Icon:GraduationCap,pages:['academy','activities','regenerate']},
 {id:'build',label:'Build',Icon:Box,pages:['create','builder','build-future-earth']},
];
/** Everything behind More, in two groups. */
export const MORE:Group[]=[
 // One game: the other worlds are places inside Living Earth or views opened from its map, not separate tabs.
 {id:'worlds',label:'Worlds',Icon:Globe2,pages:['living-earth','ar-vr']},
 {id:'you',label:'You and settings',Icon:Footprints,pages:['avatar','wallet','settings','account','about']},
];
/** The worlds that live inside Living Earth: walked to there, or opened over the game from its map. */
export const IN_GAME=['worlds','gallery','sanctuary','future-earth','black-mountain','residences','village','drawn','sacred','world'];
export const groupOf=(id:string)=>[...GROUPS,...MORE].find(g=>g.pages.includes(id));

const ON_PLAYGROUND:Place={id:'playground',path:'',label:'On Playground',Icon:Info,size:'side'};
/** Home is null. An address this site does not have opens the panel that points to Playground. */
export function placeFor(pathname:string):Place|null{
 const path=pathname.replace(/\/+$/,'')||'/';
 if(path==='/'||path==='/portal')return null;
 if(path==='/world-builder')return place('builder');
 if(path.startsWith('/worlds/residences/'))return place('residences');
 const found=PLACES.find(p=>p.path===path);
 if(found)return found;
 return path.startsWith('/portal/')?null:ON_PLAYGROUND;
}
