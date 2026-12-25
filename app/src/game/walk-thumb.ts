// What the thumb says: nothing in the middle, slow to brisk on the way out, running once it is pulled past the ring.
import type {Point} from '../worlds/sanctuary/sanctuary';

/** Pixels the knob travels, and how far the thumb must be pulled before the body runs. */
export const TRAVEL=46,RUN_AT=62;
/** A thumb's pull in pixels as a direction 0…1. Full length means run; walking ends at .95. */
export function thumb(dx:number,dy:number):Point{
 const r=Math.hypot(dx,dy);if(!Number.isFinite(r)||r<6)return{x:0,z:0};
 const n=r>=RUN_AT?1:Math.min(.95,(r-6)/(TRAVEL-6)*.95);
 return{x:dx/r*n,z:dy/r*n};
}
export const runs=(v:Point)=>Math.hypot(v.x,v.z)>.97;
/** The nearest of the four ways, for rooms that move in whole shared steps. */
export const quarterStep=(v:Point):readonly [number,number]=>Math.abs(v.x)>Math.abs(v.z)?[Math.sign(v.x),0]:[0,Math.sign(v.z)];
/** Walking to the side with the thumb brings the view gently round, so one thumb is enough to go anywhere. Radians to take off the yaw. */
export const comeRound=(side:number,dt:number)=>Math.abs(side)<.25?0:side*.85*dt;
/** Milliseconds after the last look before a walking body's view goes level again. */
export const LEVEL_AFTER=1400;
/** Eases a tilted view back while walking: nobody is left staring at the sky. */
export const level=(pitch:number,home:number,dt:number)=>pitch+(home-pitch)*(1-Math.exp(-1.6*dt));
