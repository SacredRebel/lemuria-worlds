import {useRef} from 'react';
import {useFrame} from '@react-three/fiber';

/** The first child of a Canvas that rests while a menu is open over it. Changing `frameloop` sets the clock of the scene
 * back to zero, so everything that remembers a time ("again in 0.4 s") would wait as long as the visit had already
 * lasted, and wind and water would jump. This lets the clock go on from where it stopped. */
export function SteadyClock(){
 const seen=useRef(0);
 useFrame(({clock})=>{if(clock.elapsedTime<seen.current)clock.elapsedTime+=seen.current;seen.current=clock.elapsedTime},-1000);
 return null;
}
