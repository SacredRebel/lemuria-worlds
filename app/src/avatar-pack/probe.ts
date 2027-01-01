// What the player's body does this very moment, for the check that walks through every world (scripts/movement/every-world.mjs).
import {asMade} from './old-walker';
import {doing} from './doing';
import {readWay} from './ways';
export type Probe={way:string;/** Walks with the steps this world was made with. */made:boolean;/** The move the body shows now; '' where a figure has no recorded moves. */move:string;doing:string;x:number;y:number;z:number;yaw:number;speed:number;frames:number};
declare global{interface Window{__lemuriaBody?:Probe}}
export function probe(at:{x:number;y:number;z:number;yaw:number;speed:number},move:string){
 const w=window,b=w.__lemuriaBody??={} as Probe;b.way=readWay();b.made=asMade();b.move=move;b.doing=doing()?.act.id??'';b.x=at.x;b.y=at.y;b.z=at.z;b.yaw=at.yaw;b.speed=at.speed;b.frames=(b.frames??0)+1;
}
