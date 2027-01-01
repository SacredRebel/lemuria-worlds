// One line for every world that can be shared: where this player is in it, how they move, and how they arrive. The rest (who is
// here, what they wear, voice, the menu) is the same everywhere. A world with its own mover gives that; any other gives a pose.
//   usePlace({place:'sanctuary',on:ready,mover:()=>play.mover,drive:()=>play.drive,yaw:()=>view.yaw,ground,go:(x,z,y)=>…});
//   {live?.inside&&<RemotePlayers live={live} place="sanctuary" ground={ground}/>}
import {useEffect,useRef} from 'react';
import {useLive,useLiveState} from './LiveProvider';
import {moveNumber} from '../shared/moves';
import type {Mover} from '../../movement/index.mjs';
import type {KitDrive} from '../../avatar-pack/motion-kit';
import type {Live} from './live';
import type {Act,Pose} from './protocol';
export type PlaceOf={place:string;/** The player stands in it now, and it is not resting under the menu or the start screen. */on:boolean;yaw:()=>number;
 pose?:()=>Omit<Pose,'place'>;mover?:()=>Mover;drive?:()=>KitDrive['current'];ground?:(x:number,z:number)=>number;/** On what somebody rides: 'horse', or the id of a winged animal. */mount?:()=>string|null;
 /** Puts the player there: on arriving beside somebody, or when the shared world has them elsewhere. */go:(x:number,z:number,y?:number)=>void;room?:(q:{x:number;y:number;z:number})=>string|null};
/** What a mover of the movement kit is doing, in the words that travel. `did` remembers when a move began. */
export function poseOf(place:string,m:Mover,now:number,o:{drive?:KitDrive['current'];mount?:string|null;ground?:(x:number,z:number)=>number;wing?:(id:string)=>number},did:{id:number;move:number;since:number}):Pose{
 const at={place,x:m.x,y:m.y,z:m.z,yaw:m.yaw},v=Math.min(20,m.speed),d=o.drive;
 if(o.mount==='horse')return{...at,y:o.ground?.(m.x,m.z)??m.y,speed:v,act:'sit',ride:'horse'};if(o.mount)return{...at,speed:v,act:'sit',ride:'wings',move:o.wing?.(o.mount)??0,since:now};
 if(m.mode==='held'&&m.pose)return{...at,speed:0,act:'air',ride:'climb',move:moveNumber(m.pose.move),since:now-m.pose.time*1000};
 if(m.mode==='swim')return{...at,speed:v,act:v>.15?'walk':'idle',ride:'swim'};
 const act:Act=m.mode==='air'?'air':m.crouch?'crouch':v>3.1?'run':v>.15?'walk':'idle';
 if(d&&d.actId!==did.id){did.id=d.actId;did.move=moveNumber(d.act);did.since=now}const up=d?.how?.upper===true&&d.act!==null,move=v<.4&&!up?did.move:0;
 return{...at,speed:v,act:move&&/^sit/.test(d?.act??'')?'sit':act,...(move?{move,since:did.since}:{}),...(up?{carry:true}:{}),...(d?.act==='sit'&&move?{ride:'seat' as const}:{})};
}
/** A rider on the open land: the others see the horse where it stands and the rider on it. */
export const liveRide=(r:{x:number;z:number;yaw:number;v:number;leaving:boolean}|null|undefined,ground:{height:(x:number,z:number)=>number}):Partial<Pose>=>r&&!r.leaving?{x:r.x,y:ground.height(r.x,r.z),z:r.z,yaw:r.yaw,speed:Math.min(20,Math.abs(r.v)),act:'sit',ride:'horse'}:{};
export function usePlace(o:PlaceOf):Live|null{
 const{live}=useLive();useLiveState(live);const now=useRef(o);now.current=o;const{place,on}=o,arrival=live?.arrival?.place===place?live.arrival:null;
 useEffect(()=>{if(!live||!on)return;const did={id:now.current.drive?.().actId??0,move:0,since:0};
  return live.enterScene({yaw:()=>now.current.yaw(),room:q=>now.current.room?.(q)??null,pull:at=>now.current.go(at.x,at.z),pose:()=>{const q=now.current,m=q.mover?.();return m?poseOf(place,m,live.client.roomNow(),{drive:q.drive?.(),mount:q.mount?.(),ground:q.ground,wing:live.wing},did):{place,...q.pose!()}}})},[live,on,place]);
 useEffect(()=>{if(!live||!on||!arrival)return;const a=live.takeArrival(place);if(!a)return;const way=Math.random()*Math.PI*2;now.current.go(a.x+Math.sin(way)*1.6,a.z+Math.cos(way)*1.6,a.y);live.leapt()},[live,on,arrival,place]);
 return live;
}
