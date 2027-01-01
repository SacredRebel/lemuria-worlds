// Every kind of shared thing, registered once. The game, the room and the tests read this same list.
import type {AnyThing} from '../contract';
import {door,lamp,plant,seat,soil,stone} from './simple';
import {bag,duo,group,trade} from './people';
import {mission} from './mission';
export const KINDS:readonly AnyThing[]=[stone,door,seat,lamp,plant,soil,group,duo,bag,trade,mission];
