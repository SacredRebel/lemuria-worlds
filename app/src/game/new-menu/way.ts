// Where a link leads, seen from inside the game. Pure. A page of the game opens over the running world, another world opens through
// the portal, an outside address asks first. Nothing here opens anything: GameShell does.
import {FORWARD,placeFor} from '../dashboard/places';
import {mapPage} from '../dashboard/map-address';

/** Where an old address of a menu page opens now. */
export const OPENS:Record<string,[string,string?,string?]>={
 map:['worlds',undefined,'black-mountain'],land:['map','study','land'],about:['map','study','about'],worlds:['worlds'],buildings:['map','places'],world:['worlds',undefined,'sanctuary'],
 missions:['journey','missions','real'],challenges:['journey','missions','challenges'],journey:['journey','done','progress'],
 community:['journey','people','community'],communities:['journey','people','communities'],members:['journey','people','members'],
 academy:['journey','learn','academy'],activities:['journey','learn','activities'],regenerate:['journey','learn','regenerate'],
 create:['worlds',undefined,'build'],avatar:['character','look','studio'],you:['character','look'],wallet:['settings','account','playground'],settings:['settings'],account:['settings','account','account'],
 steward:['settings','account','steward'],onboarding:['settings','account','onboarding'],'ar-vr':['settings','comfort'],
};
/** Old addresses of this site; App.tsx moves them the same way. */
const MOVED:Record<string,string>={'/worlds/lemurian-sanctuary':'/sanctuary','/worlds/gallery':'/worlds','/world-portal':'/portal','/play':'/portal','/activity-studio':'/activities','/higher-self':'/avatar'};
export type Way={kind:'menu';show:[string,string?,string?]}|{kind:'world';to:string;id:string;name:string}|{kind:'map';href:string}|{kind:'sign-in';to:string}|{kind:'out';url:string;name:string};
/** Only the filters Playground knows travel on, never anything else in the address. */
export function playgroundPage(pathname:string,search:string,home:string){
 const asked=new URLSearchParams(search),out=new URLSearchParams(),category=asked.get('category'),version=asked.get('version');
 if(category&&/^[a-z0-9-]{1,64}$/.test(category))out.set('category',category);if(version&&/^[1-9][0-9]{0,8}$/.test(version))out.set('version',version);
 return home+pathname+(out.size?'?'+out:'');
}
/** Null: an address in the same place, which the page itself answers. */
export function wayOf(href:string,at:{origin:string;pathname:string},homes:{playground:string;map:string}):Way|null{
 const u=new URL(href,at.origin+at.pathname);if(!/^https?:$/.test(u.protocol))return null;
 {const map=mapPage(u.href,homes.map);if(map)return{kind:'map',href:map}}
 if(u.origin!==at.origin){
  return{kind:'out',url:u.href,name:u.origin===new URL(homes.playground).origin?'Playground':u.hostname.replace(/^www\./,'')}}
 const tail=u.search+u.hash;let path=u.pathname.replace(/\/+$/,'')||'/';path=MOVED[path]??path;
 if(path==='/sign-in')return{kind:'sign-in',to:path+tail};
 if(FORWARD[path])path=FORWARD[path].replace(/#.*/,'');
 if(path===at.pathname.replace(/\/+$/,''))return null;
 if(path==='/'||path==='/portal'){const depth=u.searchParams.get('depth');return depth==='world'||depth==='portal'?{kind:'world',to:path+tail,id:'courtyard',name:'Sanctuary'}:{kind:'menu',show:['circle']}}
 const place=placeFor(path);if(!place)return{kind:'menu',show:['circle']};
 if(place.id==='playground')return{kind:'out',url:playgroundPage(u.pathname,u.search,homes.playground),name:'Playground'};
 const page=OPENS[place.id];if(page)return{kind:'menu',show:page};
 return{kind:'world',to:path+tail,id:place.id,name:place.label};
}
