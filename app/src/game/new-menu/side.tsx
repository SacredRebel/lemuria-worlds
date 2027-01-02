// What a world hands to the one game menu while the player is in it: what stays on the screen, the camera views, the
// movements, and its own pages as rows of the menu's parts. A world that hands over nothing still has the whole menu.
import {createContext,useCallback,useContext,useEffect,useLayoutEffect,useRef,type MutableRefObject,type ReactNode} from 'react';
import {useNavigate} from 'react-router-dom';
import type {Place} from '../../place-acts/place-acts.mjs';

/** Where a row stands: the part and its second row. */
export type Spot='map/places'|'map/travel'|'map/layers'|'map/study'|'journey/story'|'journey/people'|'journey/missions'|'journey/found'|'journey/learn'|'journey/done'|'character/look'|'character/way'|'character/moves'|'character/pack'|'character/pet'|'settings/graphics'|'settings/camera'|'settings/controls'|'settings/sound'|'settings/comfort'|'settings/account';
export type Act={name:string;icon?:string;gold?:boolean;run?:()=>void;href?:string;target?:string};
export type Step=string|{name:string;done?:boolean;now?:boolean};
/** One entry of a list. `slot` is a piece of the game's own page, shown in the menu's reading panel. */
export type Row={id:string;icon?:string;face?:string;name:string;line?:string;group?:string;later?:boolean;slot?:ReactNode;text?:string;source?:string;nums?:[string,string][];acts?:Act[];tale?:{role?:string;steps?:Step[];finds?:{name?:string;got?:boolean}[];learn?:string;hint?:string;wheel?:Wheel;medal?:{icon:string;of:number;got:number};figure?:string};main?:Act;run?:()=>void};
export type Wheel={label:string;notes:{name:string;icon:string;on?:boolean;next?:boolean}[]};
export type Option={type:'pick'|'range'|'text'|'do'|'key';id?:string;icon:string;name:string;line?:string;value?:unknown;options?:{id:string;name:string}[];set?:(v:never)=>void;run?:()=>void;href?:string;target?:string;redraw?:boolean};
export type Options={rows:Option[];hint?:string;reset?:()=>void};
export type Hud={goal?:{icon:string;name:string;line?:string}|null;heading?:number;marks?:{icon:string;at:number;goal?:boolean}[];act?:Act|null;extra?:(Act&{on?:boolean;live?:boolean})[];/** What the thumb buttons do now: lit, renamed, or away where they would do nothing. */hands?:Record<string,{on?:boolean;off?:boolean;/** Shown even where the player hid it: without it there is no way on. */need?:boolean;name?:string;icon?:string}>;/** A page to read lies under the menu, not a land. */sheet?:boolean;/** A card of the world's own is open: on a phone the small buttons step aside for it. */card?:boolean;/** Thumb buttons that do nothing just now (no jumping on a horse): they step aside. */idle?:string[]};
export type View={icon:string;name:string};
export type Move={id:string;icon:string;name:string};
/** A world's own colours ('#rrggbb') and letters for the shared menu. What it leaves out stays Lemuria's. */
export type Wear={/** Lines, marks and what is chosen. */gold?:string;/** Letters. */ink?:string;/** Quiet letters. */dim?:string;/** The darkest ground. */deep?:string;/** Panels and buttons. */glass?:string;/** Lighter grounds. */lift?:string;/** Letters on gold. */on?:string;serif?:string;sans?:string;/** The corners of a button, as '22px'. */round?:string};
export type Side={
 wear?:Wear;/** The row a page opens on. Named for the looks, this world's own forms stand before Lemuria's. */first?:Partial<Record<Spot,string>>;
 /** For a world with menu pages of its own design: opens the page asked for and says true. False leaves it to the shared menu. The world then also brings its own Menu button. */
 own?:(part:string,tab?:string,id?:string)=>boolean;/** True while such a page of its own is open: the shared menu then leaves the keys to it. */busy?:()=>boolean;
 /** The world's name, for the arrival and the way back. */
 name:string;/** Its first real picture stands: until then the portal's own picture stays. A world without this is there once it has handed itself over. */drawn?:()=>boolean;hud?:()=>Hud;views?:View[];view?:()=>number;setView?:(i:number)=>void;ownCamera?:()=>boolean;escape?:()=>boolean;
 moves?:Move[];move?:(id:string)=>void;
 /** What can be done at the very spot where the player stands, or null. The game shows it there, a few buttons at most, and takes it away again; a world only names it. */
 place?:()=>Place|null;
 /** The player can do the activities of avatar-pack/acts.ts here (dances, yoga, breathing …). `only`: which, where the figure cannot show them all, and `why` the rest is missing. `not`: why it cannot be done just now (in the saddle). `start`: what the world does first. From the own eyes the view steps back behind the body while it lasts. */
 acts?:{only?:readonly string[];why?:string;not?:()=>string|null;start?:(id:string)=>void};
 /** The ways of moving here. `made`: the line under "As this world was made", where the world has a walking of its own; `only` and `why` as with the activities. */
 ways?:{made?:string;only?:readonly string[];why?:string};
 thumbs?:{id:string;icon:string;name:string;short?:string}[];thumb?:(id:string,down:boolean)=>void;
 /** The names of this world's own controller buttons, where they differ from the menu's. A world without this has its hand on RB. */
 pad?:Record<string,string>;
 /** The small round map: draws itself on a square canvas, about three times a second. */
 mini?:(canvas:HTMLCanvasElement)=>void;
 /** Gives an action of this world another key; false when that key is not free to take. */
 setKey?:(id:string,code:string)=>boolean;/** The task on the screen in larger words. */largeWords?:boolean;/** Pushing the left stick to its edge runs. */rimRuns?:boolean;
 rows?:Partial<Record<Spot,Row[]>>;options?:Partial<Record<Spot,Options>>;
 /** The land itself as the picture behind the map. */
 mapSlot?:ReactNode};
export type Desk={/** Goes where a link of the game would: true when the game took it. */way:(to:string)=>boolean;side:MutableRefObject<Side|null>;changed:()=>void;/** Draws the open page of a row again, without touching the menu around it. */paint:MutableRefObject<(()=>void)|null>;/** The menu itself, once it stands. */menu:MutableRefObject<Menu|null>;/** Every world there is a way to, and the way: for a world that draws its own page of worlds. */worlds:()=>{id:string;name:string;line:string;colour:string;seeds?:string[]}[];enter:(id:string)=>void};
export type Menu={back:()=>void;show:(part:string,tab?:string,id?:string)=>void;draw:()=>void;/** Puts what the open settings page holds now on its rows, without drawing it again. */values:()=>void;tick:(now?:number)=>void;say:(t:string,ms?:number)=>void;arrive:(name:string,line?:string)=>void;busy:(t:string,share?:number)=>void;portal:(o:{name:string;picture?:string|null;line?:string;wait?:number;until?:()=>Promise<unknown>|void})=>Promise<void>;won:(o:{name:string;text:string;notes?:number;now?:number;icon?:string;button?:string;then?:()=>void})=>Promise<void>;talk:(o:{name:string;/** A button that ends the talk, with its key. */leave?:boolean;role?:string;face?:string;text:string;answers?:{icon?:string;name:string;line?:string;run:()=>void}[];close?:()=>void})=>void;comfort:(o:{calm?:boolean;strong?:boolean;text?:number})=>void;closeOver:()=>void;hud:()=>void;readonly part:string;readonly tab:string|undefined;readonly chosen:string|undefined;readonly open:boolean;begun:boolean;readonly over:boolean;root:HTMLElement;/** What the player last used. */by:()=>'key'|'pad'|'touch';stop:()=>void};
export const DeskContext=createContext<Desk|null>(null);
/** False for a world that only rests behind another page: it keeps its place and hands nothing over. */
export const HereContext=createContext(true);
/** Null while the old interface is shown: a world then keeps its own panels. */
export const useDesk=()=>useContext(DeskContext);
/** Goes to an address the way a link inside the game does; without the menu it is plain navigation. */
export function useWay(){const desk=useDesk(),navigate=useNavigate();return useCallback((to:string)=>{if(desk?.way(to))return;if(/^https?:/.test(to))window.open(to,'_blank','noopener,noreferrer');else navigate(to)},[desk,navigate])}
/** One short question on the menu's own strip instead of the browser's box. The safe answer stands first when `careful`. */
export function askInGame({name,text,yes,no='Stay in the game',icon='check',careful=false}:{name:string;text:string;yes:string;no?:string;icon?:string;careful?:boolean}):Promise<boolean>{
 const m=(window as unknown as {__lemuriaMenu?:Menu}).__lemuriaMenu;if(!m)return Promise.resolve(window.confirm(text));
 return new Promise(done=>{const from=document.activeElement as HTMLElement|null,behind=[...m.root.querySelectorAll<HTMLElement>('#m,#foot')],stop=talkPad();let open=true;
  // The page behind steps back, and returns however the question goes away: an answer, Esc, B, or another strip in its place.
  const end=(ok:boolean)=>()=>{if(!open)return;open=false;stop();gone.disconnect();for(const e of behind)e.style.visibility='';if(box?.isConnected)m.closeOver();from?.focus?.({preventScroll:true});done(ok)},gone=new MutationObserver(()=>{if(!box?.isConnected)end(false)()});
  const a={icon,name:yes,run:end(true)},b={icon:'foot',name:no,run:end(false)};m.talk({name,text,answers:careful?[b,a]:[a,b],close:end(false)});
  const box=m.root.querySelector<HTMLElement>('.talk');if(!box)return end(false)();box.dataset.testid='ask';for(const e of behind)e.style.visibility='hidden';gone.observe(box.parentElement!,{childList:true})})}
/** The world a player is in hands itself over; `here` is false while it only rests behind another page. */
export function useWorldSide(side:Side){
 const desk=useDesk(),here=useContext(HereContext),mine=useRef(side);mine.current=side;
 useEffect(()=>{if(!desk||!here)return;const s:Side=new Proxy({} as Side,{get:(_,k)=>mine.current[k as keyof Side]});desk.side.current=s;desk.changed();return()=>{if(desk.side.current===s){desk.side.current=null;desk.changed()}}},[desk,here]);
 // A world that is ready later than its page brings its views and thumbs then: the View button was missing in Skysea until the menu had been opened.
 const has=(side.views?.length??0)+'/'+(side.thumbs?.length??0);useEffect(()=>{if(desk&&here)desk.changed()},[has]);// eslint-disable-line react-hooks/exhaustive-deps -- only what stands there matters
 // What the lists show can change while the menu is open: a step done, a place found.
 const mark=desk&&here&&desk.menu.current?.open?JSON.stringify([side.rows,side.options],(k,v)=>k==='slot'||typeof v==='function'?undefined:typeof v==='object'&&v&&'$$typeof' in v?undefined:v):'';
 useEffect(()=>{if(desk&&here)desk.changed()},[mark]);// eslint-disable-line react-hooks/exhaustive-deps -- only the words matter
 // The page of the open row is this world's own: it follows the world at once, the menu around it stays as it is.
 useLayoutEffect(()=>{if(desk&&here&&desk.menu.current?.open)desk.paint.current?.()});
 return desk;
}
/** A short word or a new goal on the menu's own screen comes in: transform and opacity only, once, and not at all with less motion. */
export const slideIn=(m:Menu,what:string,from:string,to:string,still:boolean,delay=0)=>{if(!still)m.root.querySelector(what)?.animate([{opacity:0,transform:from},{opacity:1,transform:to}],{duration:240,delay,fill:'backwards',easing:'cubic-bezier(.2,.8,.25,1)'})};
/** A step is done: the quest's mark draws itself and a gold line runs under its name. Short, at the edge of the screen; with less motion it only lights up. */
export const gleam=(m:Menu,still:boolean)=>{const g=m.root.querySelector<HTMLElement>('.goal');if(!g||g.hidden)return;const line=document.createElement('i');line.className='gleam';g.append(line);
 const a=line.animate(still?[{opacity:0},{opacity:1},{opacity:0}]:[{opacity:1,transform:'scaleX(0)'},{opacity:1,transform:'scaleX(1)',offset:.6},{opacity:0,transform:'scaleX(1)'}],{duration:480,easing:'cubic-bezier(.2,.8,.25,1)'});a.onfinish=a.oncancel=()=>line.remove();
 if(!still)g.querySelectorAll('.gic :is(path,circle,line,polyline,rect,ellipse)').forEach(p=>{p.setAttribute('pathLength','1');p.animate([{strokeDasharray:'1 1',strokeDashoffset:1},{strokeDasharray:'1 1',strokeDashoffset:0}],{duration:420,easing:'ease-out'})})};
/** From a row or a page of the menu back to the land, and then do it: only once the world is really awake again, which takes a slow device a moment. */
export const goLand=(f:()=>void)=>()=>{(window as unknown as {__lemuriaMenu?:Menu}).__lemuriaMenu?.show('hud');let n=0;const t=window.setInterval(()=>{if(document.documentElement.classList.contains('menu-open')&&n++<200)return;window.clearInterval(t);f()},25)};
// A page that waits for a key (Living Earth's own key list) hears it before the menu does: this listener is there first.
let ear:((e:KeyboardEvent)=>void)|null=null;
if(typeof window!=='undefined')window.addEventListener('keydown',e=>{
 // shortcut: a held key would run through a whole conversation; goes when the menu's strip leaves repeats alone itself.
 if(e.repeat&&!/^Arrow/.test(e.code)&&(window as unknown as {__lemuriaMenu?:Menu}).__lemuriaMenu?.root.querySelector('.talk')){e.preventDefault();e.stopImmediatePropagation();return}
 if(!ear)return;e.preventDefault();e.stopImmediatePropagation();ear(e)},true);
export const hearKey=(f:(e:KeyboardEvent)=>void)=>{ear=f;return()=>{if(ear===f)ear=null}};
/** shortcut: the menu's strip hears A and B only; until it hears the D-pad and stick itself, they move its answers as arrow keys. */
export function talkPad(){
 let held=0,again=0;const t=window.setInterval(()=>{const pad=document.hidden?null:[...(navigator.getGamepads?.()??[])].find(g=>g?.connected);if(!pad)return;
  const y=pad.axes[1]??0,way=pad.buttons[12]?.pressed||y<-.6?-1:pad.buttons[13]?.pressed||y>.6?1:0,now=performance.now();if(!way||(way===held&&now<again)){if(!way)held=0;return}again=now+(way===held?160:420);held=way;
  window.dispatchEvent(new KeyboardEvent('keydown',{code:way>0?'ArrowDown':'ArrowUp',key:way>0?'ArrowDown':'ArrowUp',cancelable:true}))},50);
 return()=>window.clearInterval(t);
}
