// What Elowen does when somebody comes home. She greets everybody once on this device, whichever way they came into the city: from the start, out of a world's door, from the
// Black Mountain map or by a link. Who steps out of a door the first time finds her waiting a few steps ahead of them.
import {nextDoor} from '../../game/open-doors';
import {KEEPERS,LOCKS} from '../../menu/doors.mjs';
import {wayTo} from './nav';
import {doorOf,ground,solidsAt,type Door,type P2,placeOf} from './plan';
import type {Soul} from './people';
const KEY='lemuria-city-met-v1';type Store=Pick<Storage,'getItem'|'setItem'>;
const device=():Store|null=>{try{return window.localStorage}catch{return null}};
/** False once she has greeted this player. */
export const unmet=(store=device())=>{try{return store?.getItem(KEY)!=='1'}catch{return true}};
export const met=(store=device())=>{try{store?.setItem(KEY,'1')}catch{/* she will say it again next time */}};
/** How far she still sees somebody who arrives. */
const SIGHT=16;
const clear=(x:number,z:number,y:number)=>solidsAt(x,z).every(q=>{if(y+1.7<q.y0||y+.3>q.y1)return true;const ex=(q.bx??q.x)-q.x,ez=(q.bz??q.z)-q.z,t=Math.max(0,Math.min(1,((x-q.x)*ex+(z-q.z)*ez)/(ex*ex+ez*ez||1)));return Math.hypot(x-q.x-ex*t,z-q.z-ez*t)>q.r+.4});
/** Called once, while nobody is drawn yet: from her place at the arrival to the player, when they came out of a door instead. */
export function awaits(g:Pick<Soul,'m'|'home'|'to'>,p:P2&{yaw:number}){
 if(g.to(p)<=SIGHT)return;
 /* beside the way first: straight ahead the player's own body hides her */for(const side of [2,-2,.9,-.9,0])for(const ahead of [5.5,4.2,3]){const x=p.x+Math.sin(p.yaw)*ahead+Math.cos(p.yaw)*side,z=p.z+Math.cos(p.yaw)*ahead-Math.sin(p.yaw)*side,y=ground(x,z,5);if(Math.abs(y-ground(p.x,p.z,5))<1.2&&clear(x,z,y)&&wayTo({x,z},p).length){g.m.x=x;g.m.z=z;g.m.y=y;g.m.yaw=p.yaw+Math.PI;return}}
}
/** She can greet whoever stands near her; to somebody far off she does not call across the city. */
export const sees=(g:Pick<Soul,'to'>,p:P2)=>g.to(p)<=SIGHT;
/** Each time a player comes home she names one good next door, and only names it: every other keeper can be asked just as well. */
const NEXT:Record<string,string>={
 'living-earth':'Mira has a seed put by for you. Living Earth is a good place to begin.',
 'black-mountain':'Rook has a horse ready. Black Mountain would be a good next ride.',
 skysea:'There is a good wind up there. Alis would take you to Skysea.',
 'seven-worlds':'Jory has hidden seven signs in the city. They lead to the Seven Worlds.',
 residences:'Reed could use a hand with the lanterns. The homes are behind that door.',
 masterworks:'Alder is still looking for three stones. The Masterworks are behind that arch.',
 sacred:'Coral has drawn a flower on the ground. It opens the Sacred Collection.',
 lyra:'You are ready for the stars, I think. Sol keeps the road to Lyra.',
 'star-calendar':'Tansy has three stones to turn. They lead to the Lost Star Calendar.',
 'infinite-dream':'Willa sits by the pool. The Infinite Dream is a fine place to go last.',
};
/** The door a keeper opened and nobody has gone through yet, kept on this device: a page that is loaded again still says so. */
const READY='lemuria-door-ready-v1';
export const readyDoor=(store=device())=>{try{return store?.getItem(READY)||null}catch{return null}};
export const doorReady=(id:string|null,store=device())=>{try{store?.setItem(READY,id??'')}catch{/* it only says less */}};
export type Word={id:string;text:string;goal:{icon:string;name:string;line:string}};
/** Her word for this player; null when they have opened every door, then she lets them be. */
export function word(open:ReadonlySet<string>):Word|null{const id=nextDoor(new Set([...open,...LOCKS.filter(i=>!doorOf(i))]));return id?{id,text:NEXT[id],goal:{icon:'worlds',name:'Elowen’s idea: '+placeOf(id)!.name,line:KEEPERS[id]+' keeps the door. Or go wherever you like'}}:null}
/** How long the idea stays on the screen (s). */
export const IDEA=75;
/** Where she waits at a door she showed: nearer to it than the player who talks to its keeper, so that she never stands before the view. */
export const WAIT=[3.9,-2.3] as const;
/** What a closed door says to whoever walks into its light. */
export const shutWord=(d:Pick<Door,'id'>,ask:string)=>`The door to ${placeOf(d.id)!.name} is still closed. ${KEEPERS[d.id]} stands beside it and opens it${ask?': '+ask.toLowerCase():''}.`;
