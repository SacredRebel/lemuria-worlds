// Skysea inside a shared world of Lemuria Live: the same people, chat, voice and calls, only somewhere else.
import type {Live} from '../../multiplayer/live/live';
import type {Act,Pose} from '../../multiplayer/live/protocol';
import {SKYSEA} from '../../multiplayer/live/places';
import {readRun} from './calls';
import type {Company,MateAct} from './company';
const ACT:Partial<Record<Act,MateAct>>={crouch:'idle',dance:'wave'};
/** The server follows ten metres a second and gently pulls back anyone faster, so the stag gallops a little under that. */
export const LIVE_PACE=9.5;
export function liveCompany(live:Live,view:{yaw:()=>number;pull:(at:{x:number;z:number})=>void}):Company{
 let pose:Pose|null=null;/** A jump is told together with the place it leads to. Told before, on a slow picture, the server would take it for the old place and pull the player back from the new one. */let jumped=false;
 const leaveScene=live.enterScene({pose:()=>pose??{place:SKYSEA,x:0,y:0,z:46,yaw:0,speed:0,act:'idle'},yaw:()=>view.yaw()+Math.PI,pull:view.pull});
 return{kind:'live',pace:LIVE_PACE,
  mates(){const now=Date.now();return live.snap.peers.filter(p=>p.place===SKYSEA).map(p=>{const t=live.client.tracks.get(p.id)?.at(now);return{id:p.id,name:p.name,x:t?.x??p.x,y:t?.y??p.y,z:t?.z??p.z,yaw:t?.yaw??p.yaw,speed:t?.speed??p.speed,act:ACT[p.act]??p.act as MateAct,run:p.run&&readRun(p.run)?p.run:null}})},
  move(p){const was=pose?.run;pose={place:SKYSEA,x:p.x,y:p.y,z:p.z,yaw:p.yaw,speed:p.speed,act:p.act,...(p.run?{run:p.run}:{})};if(jumped){jumped=false;live.leapt()}else if(was!==pose.run)live.client.nudge()},
  gesture:a=>live.gesture(a),leapt(){jumped=true},close:leaveScene};
}
