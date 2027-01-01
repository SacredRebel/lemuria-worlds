// Every world walks with the movement kit (src/movement). `?walker=old` in the address brings back the walkers of before, for everybody,
// to compare. A player who chose "As this world was made" (ways.ts) gets the old walking for themselves, at once and wherever a world
// has one; the people of the world keep the steps they have.
import {useEffect,useState} from 'react';
import {MADE,readWay,watchWay} from './ways';
let old:boolean|undefined;
export const oldWalker=()=>old??=typeof location!=='undefined'&&new URLSearchParams(location.search).get('walker')==='old';
let busy=()=>false;
/** doing.ts says here whether an activity is on. */
export const whileBusy=(f:()=>boolean)=>{busy=f};
const chosen=()=>oldWalker()||readWay()===MADE;
/** The player walks as this world was made. Asked every frame: the choice counts at once. An activity is the kit's; the first walk steps back in when it ends. */
export const asMade=()=>oldWalker()||readWay()===MADE&&!busy();
/** The same for a component that has to be another one then. */
export function useAsMade():boolean{const[made,set]=useState(chosen);useEffect(()=>{const look=()=>set(chosen());look();return watchWay(look)},[]);return made}
