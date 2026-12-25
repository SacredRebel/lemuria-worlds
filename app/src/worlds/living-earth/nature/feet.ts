// Whoever stands in the grass presses it aside. The player and people nearby say where they are; the grass shader reads the list.
import {Vector4} from 'three';
export const FEET=8;
/** x, height, z, radius; radius 0 is nobody. */
export const pressed={value:Array.from({length:FEET},()=>new Vector4(0,-1e4,0,0))};
/** Place 0 is the player's; others take any of the rest each frame. */
export function press(i:number,x:number,y:number,z:number,r=.42){if(i<FEET)pressed.value[i].set(x,y,z,r)}
export function lift(i:number){if(i<FEET)pressed.value[i].w=0}
