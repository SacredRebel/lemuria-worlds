// Where the shared examples stand: the Together Meadow, on open grass east of the shared ground of Living Earth, clear of
// every building, tree, path and door there (found by measuring the land, docs/tasks/MULTIPLAYER.md). They are
// drawn only inside a shared world. Another world adds a line here and nothing else.
import type {Where} from './contract';
export const MEADOW={place:'earth',x:64,z:-126,r:30} as const;
/** Where somebody arrives who wants to go there. */export const MEADOW_GATE={place:MEADOW.place,x:MEADOW.x,y:0,z:MEADOW.z+18} as const;
const at=(x:number,z:number):Where=>({place:MEADOW.place,x:MEADOW.x+x,y:0,z:MEADOW.z+z});
export const STONES:Readonly<Record<string,Where>>={meadow:at(-9,6),brook:at(-12,9)};
export const DOORS:Readonly<Record<string,Where>>={garden:at(0,14)};
export const SEATS:Readonly<Record<string,Where&{yaw:number}>>={'bench-1':{...at(7.4,9),yaw:Math.PI},'bench-2':{...at(8.6,9),yaw:Math.PI},'log-1':{...at(9,4),yaw:-Math.PI/2},'log-2':{...at(9,5.4),yaw:-Math.PI/2}};
export const LAMPS:Readonly<Record<string,Where>>={gate:at(-1.9,14),bench:at(6.2,9.6),barn:at(-5,-6)};
export const BEDS:Readonly<Record<string,Where>>={'apple-1':at(13,0),'apple-2':at(13,-4),'sage-1':at(15.5,-2)};
/** One tile of ground that may be dug: 8 by 8 metres. Duet's land kit will bring its own list. */
export const SOIL={place:MEADOW.place,x:MEADOW.x+14,z:MEADOW.z+8,size:8,cells:16} as const;
