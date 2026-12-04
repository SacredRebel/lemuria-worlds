import type {Point} from '../sanctuary/sanctuary';
export const NETWORK_RADIUS=1.5;
export const networkRooms:Record<string,{room:string;origin:Point}>={
 'lemurian-sanctuary':{room:'sanctuary-circle-v02',origin:{x:0,z:8}},
 'living-gardens':{room:'gallery-living-gardens-v1',origin:{x:0,z:27}},
 'water-sanctuary':{room:'gallery-water-sanctuary-v1',origin:{x:0,z:27}},
 'house-of-wisdom':{room:'gallery-house-of-wisdom-v1',origin:{x:0,z:28}},
 'community-circle':{room:'gallery-community-circle-v1',origin:{x:0,z:27}},
 'black-mountain-ranch':{room:'gallery-black-mountain-ranch-v1',origin:{x:0,z:27}},
 'future-earth':{room:'gallery-future-earth-v1',origin:{x:0,z:28}}
};
export function toRoom(p:Point,origin:Point):Point{return{x:p.x-origin.x,z:p.z-origin.z}}
export function fromRoom(p:Point,origin:Point):Point{return{x:p.x+origin.x,z:p.z+origin.z}}
export function inRoom(p:Point){return Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<=NETWORK_RADIUS&&Math.abs(p.z)<=NETWORK_RADIUS}
export function clampRoom(p:Point):Point{return{x:Math.max(-NETWORK_RADIUS,Math.min(NETWORK_RADIUS,p.x)),z:Math.max(-NETWORK_RADIUS,Math.min(NETWORK_RADIUS,p.z))}}
