// The Celestial Kingdom inside a shared world: who is here comes from Lemuria Live instead of from another tab. The gate
// somebody is waking, and the last note they played, travel in the tail of the place name: 'celestial-kingdom:g3:5--4-12'.
import type {Live} from '../../multiplayer/live/live';
import type {Act,Pose} from '../../multiplayer/live/protocol';
import type {Company,MateAct,MatePose,Note} from './company';
import {readRun} from './gates';
export const PLACE='celestial-kingdom';
export const writeTail=(run:string|null,note:Note|null)=>(run??'free')+(note?`--${note.n}-${(note.k%1296).toString(36)}`:'');
export function readTail(raw:unknown):{run:string|null;note:Note|null}{
 if(typeof raw!=='string')return{run:null,note:null};const[run,rest]=raw.split('--'),m=/^(\d{1,2})-([0-9a-z]{1,2})$/.exec(rest??''),n=m?+m[1]:-1;
 return{run:readRun(run)?run:null,note:n>=0&&n<=18?{n,k:parseInt(m![2],36)+1}:null};
}
/** A heart and a wave are this world's own; the other gestures of the wheel have no figure here. */
const ACT:Record<Act,MateAct>={idle:'idle',walk:'walk',run:'run',air:'air',crouch:'idle',sit:'idle',wave:'wave',heart:'heart',dance:'heart'};
/** A long fall is faster than any line follows: it is told at this pace, and ends where it ends. */
const FALL=26,JUMPED=9;
export function celestialCompany(live:Live,clock:()=>number=Date.now):{company:Company;pose:()=>Omit<Pose,'place'>|null}{
 let pose:Omit<Pose,'place'>|null=null,told=0;
 return{pose:()=>pose,company:{kind:'live',pace:40,
  mates(){const now=Date.now();return live.snap.peers.filter(p=>p.place===PLACE).map(p=>{const t=live.client.tracks.get(p.id)?.at(now),ride=p.ride,act=p.act==='air'&&ride==='glide'?'glide':p.act==='air'&&ride==='wings'?'fly':ACT[p.act];return{id:p.id,name:p.name,x:t?.x??p.x,y:t?.y??p.y,z:t?.z??p.z,yaw:t?.yaw??p.yaw,speed:t?.speed??p.speed,act,...readTail(p.run)}})},
  move(p:MatePose){const now=clock(),was=pose,run=writeTail(p.run,p.note),up=p.act==='air'||p.act==='glide'||p.act==='fly',low=was&&up?was.y-FALL*Math.min(.5,(now-told)/1000):-Infinity;told=now;
   pose={x:p.x,y:Math.max(p.y,low),z:p.z,yaw:p.yaw,speed:Math.min(20,p.speed),act:up?'air':p.act as Act,run,ride:p.act==='fly'||p.act==='air'&&p.speed>9?'wings':p.act==='glide'?'glide':undefined};
   if(was&&Math.hypot(p.x-was.x,p.z-was.z)>JUMPED)live.leapt();if(was&&was.run!==run)live.client.nudge()},
  gesture:a=>live.gesture(a),leapt:()=>live.leapt(),close(){}}};
}
