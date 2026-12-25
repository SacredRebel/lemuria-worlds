// Where a player stands who asks to be taken to a goal: a few steps in front of it, facing it, never in a wall or deep water.
import {toLocal,toWorld,type Placed} from './terrain';
import {depthAt,type Water} from './water';
type P={x:number;z:number};
type Land={world:{buildings:readonly Placed[];waters?:readonly Water[]};height:(x:number,z:number)=>number};
/** Nearer than this nobody is carried: the player only turns to face the goal. */
export const ON_FOOT=30;
const STEPS=4.5;
export function standBy(goal:P,from:P,land:Land):{x:number;z:number;to:P}{
 // A building's goal lies in front of its door: a little further out, the whole front is in view.
 const home=land.world.buildings.find(b=>{const q=toLocal(goal,b);return Math.abs(q.x)<.5&&Math.abs(q.z-b.d/2-4)<.5});
 if(home)return{...toWorld({x:0,z:home.d/2+9},home),to:home};
 const base=Math.atan2(from.x-goal.x,from.z-goal.z),at=(a:number,r:number)=>({x:goal.x+Math.sin(a)*r,z:goal.z+Math.cos(a)*r});
 const shut=(p:P)=>depthAt(land,p.x,p.z)>.5||land.world.buildings.some(b=>{const q=toLocal(p,b);return Math.abs(q.x)<b.w/2+.8&&Math.abs(q.z)<b.d/2+.8});
 for(let i=0;i<12;i++){const a=base+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/6;if(![STEPS,STEPS/2].some(r=>shut(at(a,r))))return{...at(a,STEPS),to:goal}}
 return{...at(base,STEPS),to:goal};
}
