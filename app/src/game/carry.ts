import type {Mover,Place} from '../movement/index.mjs';
/** A step that a move itself takes (a cartwheel, a kata: avatar-pack/performer.ts): the same walls and floor as for walking. It goes up and down a slope or a stair, never off an edge or into the water. */
export function carryMover(m:Pick<Mover,'x'|'y'|'z'>,world:Place,x:number,z:number):boolean{
 const by=world.move?.(m,{x,z})??{x,z},y=world.ground(m.x+by.x,m.z+by.z,m.y);if(!Number.isFinite(y)||Math.abs(y-m.y)>.35||(world.water?.(m.x+by.x,m.z+by.z)??-Infinity)>y+.2)return false;
 m.x+=by.x;m.z+=by.z;m.y=y;return true;
}
