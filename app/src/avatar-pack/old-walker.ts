// Every world walks with the movement kit (src/movement). `?walker=old` in the address brings back the walkers of before, for everybody,
// to compare. A player who chose "As this world was made" (ways.ts) gets the old walking for themselves, at once and wherever a world
// has one; the people of the world keep the steps they have.
import {useEffect,useState} from 'react';
import {MADE,readWay,watchWay} from './ways';
let old:boolean|undefined;
export const oldWalker=()=>old??=typeof location!=='undefined'&&new URLSearchParams(location.search).get('walker')==='old';
/** The player walks as this world was made. Asked every frame: the choice counts at once. */
export const asMade=()=>oldWalker()||readWay()===MADE;
/** The same for a component that has to be another one then. */
export function useAsMade():boolean{const[made,set]=useState(asMade);useEffect(()=>{const look=()=>set(asMade());look();return watchWay(look)},[]);return made}
