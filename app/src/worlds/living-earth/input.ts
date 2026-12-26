// Every way to play, turned into one set of actions. Keyboard keys can be changed; gamepad and touch cannot clash with
// the game screen's own controls (number keys, Escape, shoulder buttons and Circle / B stay with it).
import {stick} from '../sanctuary/explore';
export const ACTIONS=[
 {id:'forward',label:'Walk forward',key:'KeyW'},{id:'back',label:'Walk back',key:'KeyS'},{id:'left',label:'Step left',key:'KeyA'},{id:'right',label:'Step right',key:'KeyD'},
 {id:'sprint',label:'Run',key:'ShiftLeft'},{id:'jump',label:'Jump',key:'Space'},{id:'crouch',label:'Crouch',key:'KeyZ'},{id:'walk',label:'Walk slowly',key:'KeyV'},
 {id:'use',label:'Use',key:'KeyE'},{id:'tool',label:'Next tool',key:'KeyQ'},{id:'seed',label:'Next seed or piece',key:'KeyG'},{id:'turn',label:'Turn piece',key:'KeyT'},
 {id:'view',label:'Change view',key:'KeyX'},{id:'note',label:'Field note',key:'KeyN'},{id:'wave',label:'Wave',key:'KeyH'},
 {id:'emote',label:'Dances',key:'KeyB'},
 {id:'journal',label:'Journal',key:'KeyJ'},{id:'map',label:'Map',key:'KeyM'},{id:'pack',label:'Pack',key:'KeyI'},{id:'guide',label:'Guide',key:'KeyY'},
] as const;
export type Action=typeof ACTIONS[number]['id'];
export type Keys=Record<Action,string>;
export const HELD:readonly Action[]=['forward','back','left','right','sprint','walk'];
export const defaultKeys=()=>Object.fromEntries(ACTIONS.map(a=>[a.id,a.key])) as Keys;
// C changes the view, R rests and Tab opens the menu in every world (menu/keys.mjs).
const RESERVED=/^(KeyC$|KeyR$|Digit|Numpad|Escape|Tab|Enter|Meta|Control|Alt|F\d|Arrow|CapsLock|ContextMenu|OS)/;
export const allowedKey=(code:string)=>/^[A-Za-z0-9]{1,16}$/.test(code)&&!RESERVED.test(code);
/** Until 25 December 2026 crouching sat on C, and a save that changed one key holds that whole old table: these two were not chosen. */
const OLD:Partial<Record<Action,string>>={walk:'KeyZ',view:'KeyV'},FREE=['KeyU','KeyO','KeyL','KeyK','KeyF'];
/** Saved changes over the defaults. An action whose key the player gave away takes a free one; two saved alike fall back to the defaults. */
export function keysFrom(saved:Record<string,string>):Keys{
 const out=defaultKeys(),own=ACTIONS.filter(a=>{const code=saved[a.id];return code&&allowedKey(code)&&!(saved.crouch==='KeyC'&&OLD[a.id]===code)}),used=new Set(own.map(a=>saved[a.id]));for(const a of own)out[a.id]=saved[a.id];
 for(const a of ACTIONS)if(!own.includes(a)){const taken=new Set([...used,...ACTIONS.filter(b=>b!==a).map(b=>out[b.id])]);if(used.has(out[a.id]))out[a.id]=FREE.find(c=>!taken.has(c))??out[a.id]}
 return new Set(Object.values(out)).size===ACTIONS.length?out:defaultKeys();
}
/** Binds a key; if another action has it, the two swap, so nothing is ever left without a key. */
export function rebind(keys:Keys,action:Action,code:string):Keys|null{
 if(!allowedKey(code))return null;const other=ACTIONS.find(a=>a.id!==action&&keys[a.id]===code);
 return{...keys,...(other?{[other.id]:keys[action]}:{}),[action]:code};
}
const ARROWS:Record<string,Action>={ArrowUp:'forward',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right',ShiftRight:'sprint'};
export const actionFor=(keys:Keys,code:string):Action|null=>ACTIONS.find(a=>keys[a.id]===code)?.id??ARROWS[code]??null;
export const keyName=(code:string)=>code.replace(/^Key/,'').replace('ShiftLeft','Shift').replace('Space','Space bar');

export type PadRead={move:{x:number;z:number};look:{x:number;z:number};sprint:boolean;walk:boolean;pressed:Action[];held:number};
type PadLike={axes:readonly number[];buttons:readonly{pressed:boolean;value?:number}[]};
/** Standard mapping. Not used here: 1 (Circle / B), 4, 5 (shoulders), 8 and 9 (View, Start), which belong to the game's menu. */
export const PAD:readonly[number,Action][]=[[0,'jump'],[2,'use'],[3,'view'],[11,'crouch'],[12,'note'],[13,'pack'],[14,'tool'],[15,'seed']];
export function readPad(pad:PadLike,before:number):PadRead{
 let held=0;const pressed:Action[]=[];for(const[i,a]of PAD)if(pad.buttons[i]?.pressed){held|=1<<i;if(!(before&1<<i))pressed.push(a)}
 return{move:stick(pad.axes[0],pad.axes[1]),look:stick(pad.axes[2],pad.axes[3]),sprint:Boolean(pad.buttons[7]?.pressed||pad.buttons[10]?.pressed),walk:Boolean(pad.buttons[6]?.pressed),pressed,held};
}
/** The right stick as a turn, radians across and up: slow and exact near the middle, quick at the rim, and quicker still when held there for a while. */
export type PadLook={x:number;y:number;/** Seconds at the rim. */rim:number};
export function padLook(look:{x:number;z:number},dt:number,rim=0):PadLook{
 const n=Math.min(1,Math.hypot(look.x,look.z));if(n<.001)return{x:0,y:0,rim:0};
 rim=n>.93?rim+dt:0;const curve=n*(.28+.72*n*n),fast=1+.65*Math.min(1,Math.max(0,rim-.12)/.35);return{x:look.x/n*curve*3.1*fast*dt,y:look.z/n*curve*2.1*dt,rim};
}
/** A short shake where the controller and the browser can; quietly nothing where they cannot. */
export function rumble(strong:number,weak:number,ms:number){try{const p=Array.from(navigator.getGamepads?.()??[]).find(g=>g?.connected);void p?.vibrationActuator?.playEffect?.('dual-rumble',{duration:ms,strongMagnitude:Math.min(1,strong),weakMagnitude:Math.min(1,weak)})?.catch(()=>undefined)}catch{/* no rumble */}}
export const PAD_HELP=[['Left stick','Move'],['Right stick','Look'],['Right trigger or L3','Run'],['Left trigger','Walk slowly'],['A / Cross','Jump'],['X / Square','Use'],['Y / Triangle','Change view'],['R3','Crouch'],['D-pad left / right','Next tool / next seed or piece'],['D-pad up / down','Field note / pack'],['Start / Select','Journal / map']] as const;
/** Pushing the touch stick to its rim sprints. */
export const RIM=.96;
