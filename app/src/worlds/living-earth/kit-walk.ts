// One walker for open land, water and houses, on the movement kit (src/movement). The land says only where its floor and its water
// are and what is in the way; walk, run, sprint, jump, stops, turns and swimming come from the kit, the same as in every world.
// world-walk.ts and movement.ts keep the walker from before (?walker=old) and the rules of the place that both use: where a house
// begins, where nobody may stand, how steep is too steep.
import {createMover,place as put,stepMover,TABLE,type Ground as Floor,type Mover,type Place} from '../../movement/index.mjs';
import {carryMover} from '../../game/carry';
import {treadAt} from '../../game/kit-walk';
import {heightAt,inRect,stairLevel} from '../residences/residence-walk';
import {glide} from '../sanctuary/sanctuary';
import {CLIMB,gaitOf,pushOut,RADIUS,SLIDE,type Body,type Land,type Move} from './movement';
import {toLocal,toWorld} from './terrain';
import {enter,placeWalker,shut,shutAt,type House,type Walker} from './world-walk';

/** The bare ground, also under the lake, and the height of the lake where there is one (else -Infinity). */
export type Bed={height:(x:number,z:number)=>number;water:(x:number,z:number)=>number};
/** `run`: a stick pushed all the way. `look`: a yaw to turn to while standing (somebody talks). `face`: a yaw to keep, whatever way the feet go (a headset). */
export type KitMove=Move&{run?:boolean;look?:number;face?:number};
export type KitWalker=Walker;
const houseOf=(w:Walker,houses:readonly House[])=>w.inside?houses.find(h=>h.at.id===w.inside!.house)??null:null;
const turned=(x:number,z:number,h:House)=>toLocal({x,z},{x:0,z:0,yaw:h.at.yaw});

/** The floor for the feet: every step of a stair, the ground beside the porch. */
export const feetOn=(bed:Bed,houses:readonly House[],w:Walker):Floor=>{const h=houseOf(w,houses);
 return h?(x,z)=>{const p=toLocal({x,z},h.at);return inRect(h.core,p)?h.at.pad+treadAt(h.ix,w.inside!.walk.level,p):bed.height(x,z)}:(x,z)=>bed.height(x,z)};

function indoors(h:House,level:number):Place{
 return{ground:(x,z)=>h.at.pad+heightAt(h.ix,level,toLocal({x,z},h.at)),
  move:(from,by)=>{const p=toLocal(from,h.at),d=turned(by.x,by.z,h),q=glide(h.world.floors[level],p,d.x,d.z);return toWorld({x:q.x-p.x,z:q.z-p.z},{x:0,z:0,yaw:h.at.yaw})}};
}
function outdoors(land:Land,bed:Bed,m:Mover):Place{
 const free=(x:number,z:number)=>land.ready(x,z)&&!(shut.size&&shutAt({x,z}));
 return{ground:bed.height,water:bed.water,
  move:(from,by)=>{
   const x=from.x+by.x,z=from.z+by.z,p=pushOut(x,z,land.solids(x,z));let nx=p.x,nz=p.z;
   // Ground that has not arrived, a house that has not, or the edge of the map, is a wall.
   // Dropping one axis may undo the push out of a trunk: only where that still stands clear of it.
   if(!free(nx,nz)){const clear=(a:number,c:number)=>free(a,c)&&land.solids(a,c).every(q=>Math.hypot(a-q.x,c-q.z)>=q.r+RADIUS-1e-7);if(clear(nx,from.z))nz=from.z;else if(clear(from.x,nz))nx=from.x;else{nx=from.x;nz=from.z}}
   const run=Math.hypot(nx-from.x,nz-from.z);
   if(m.mode==='ground'&&run>1e-6){const up=bed.height(nx,nz)-from.y;if(up/run>CLIMB&&up>.02){ // too steep to walk up: only the part that does not climb
    const g=land.slope(from.x,from.z),s=Math.hypot(g.x,g.z)||1,cx=-g.z/s,cz=g.x/s,along=(nx-from.x)*cx+(nz-from.z)*cz;nx=from.x+cx*along;nz=from.z+cz*along;
    if(!free(nx,nz)||bed.height(nx,nz)-from.y>.05+Math.abs(along)*CLIMB){nx=from.x;nz=from.z}}}
   return{x:nx-from.x,z:nz-from.z}}};
}

/** A step that a move itself takes (avatar-pack/performer.ts), with the walls, slopes and floors of walking. */
export function carryKit(land:Land,bed:Bed,houses:readonly House[],w:KitWalker,x:number,z:number):KitWalker{
 const k=w.mover,h=houseOf(w,houses);if(!k||w.inside&&!h||!carryMover(k,h?indoors(h,w.inside!.walk.level):outdoors(land,bed,k),x,z))return w;const p=h?toLocal(k,h.at):null;
 return{...w,body:{...w.body,x:k.x,y:k.y,z:k.z},inside:h&&p?{...w.inside!,walk:{...w.inside!.walk,loco:{...w.inside!.walk.loco,position:p}}}:null};
}
/** In place of `stepWalker`. */
export function stepKit(land:Land,bed:Bed,houses:readonly House[],w:KitWalker,m:KitMove,dt:number):KitWalker{
 let left=Number.isFinite(dt)&&dt>0?(dt>2.5?.1:Math.min(dt,.5)):0,s=w,jump=m.jump;const events:string[]=[];
 while(left>1e-9){const t=Math.min(left,1/30);s=once(land,bed,houses,s,jump===m.jump?m:{...m,jump},t);if(s.mover)events.push(...s.mover.events);jump=false;left-=t}
 if(s.mover)s.mover.events=events;return s;
}
function once(land:Land,bed:Bed,houses:readonly House[],w0:KitWalker,m:KitMove,dt:number):KitWalker{
 let w=w0;const was=w.body;let h=houseOf(w,houses);
 // A house that is only being fetched again keeps its guest standing still until it is back.
 if(w.inside&&!h){if(shut.has(w.inside.house))return w;w={...w,inside:null}}
 if(!w.inside&&(shutAt(was)||houses.some(q=>inRect(q.core,toLocal(was,q.at)))))return placeWalker(land,houses,was.x,was.z,was.yaw);
 const k=w.mover??createMover(was.x,was.y,was.z,was.yaw);
 if(Math.abs(k.x-was.x)+Math.abs(k.z-was.z)>1e-6)put(k,was.x,was.y,was.z,was.yaw);else if(!was.vx&&!was.vz&&k.speed>0&&k.mode==='ground')k.vx=k.vz=k.speed=0;
 const depth=h?0:bed.water(k.x,k.z)-bed.height(k.x,k.z),wade=depth>.25&&k.mode!=='swim',level=w.inside?.walk.level??0,world=h?indoors(h,level):outdoors(land,bed,k);
 stepMover(k,{x:Number.isFinite(m.x)?m.x:0,z:Number.isFinite(m.z)?m.z:0,run:m.run&&!wade,sprint:m.sprint&&!wade,crouch:m.crouch,jump:m.jump,look:m.look,...(m.face===undefined?{}:{face:m.face}),...(m.walk&&!m.sprint&&!m.run?{pace:.9}:{})},world,dt);
 // Ground too steep to stand on carries the body down.
 let slip=0;if(!h&&k.mode==='ground'){const g=land.slope(k.x,k.z),s=Math.hypot(g.x,g.z);if(s>SLIDE){slip=Math.min(6,(w.slip??0)+9*dt);const q=world.move!(k,{x:-g.x/s*slip*dt,z:-g.z/s*slip*dt});k.x+=q.x;k.z+=q.z;k.y=bed.height(k.x,k.z)}}
 let inside=w.inside;
 if(h){
  const p=toLocal(k,h.at),next=stairLevel(h.ix,level,p),up=h.ix.levels[next+1],over=h.at.pad+(up&&(up.floors??[]).some(f=>inRect(f,p))?up.y:h.ix.levels[next].y+3.2)-.12-TABLE.tall;
  if(k.mode==='air'&&k.y>over){k.y=Math.max(h.at.pad+h.ix.levels[next].y,over);k.vy=Math.min(0,k.vy)}// a jump ends at the ceiling
  const v=turned(k.vx,k.vz,h);inside=next===0&&!inRect(h.core,p,.25)?null:{...inside!,lift:Math.max(0,k.y-h.at.pad-heightAt(h.ix,next,p)),walk:{...inside!.walk,level:next,loco:{...inside!.walk.loco,position:p,velocity:v}}};
 }else if((h=houses.find(q=>inRect(q.core,toLocal(k,q.at)))??null)){
  // Over the edge of a house's own floor. Whoever comes in through a porch post is set beside it.
  const e=enter({...was,x:k.x,y:k.y,z:k.z,vx:k.vx,vz:k.vz},h).inside!,to=toWorld(e.walk.loco.position,h.at);k.x=to.x;k.z=to.z;inside=e;
 }
 const grounded=k.mode!=='air',body:Body={x:k.x,y:k.y,z:k.z,vx:k.vx,vy:grounded?0:k.vy,vz:k.vz,yaw:k.yaw,grounded,sinceGround:grounded?0:was.sinceGround+dt,sinceJump:m.jump?0:was.sinceJump+dt,gait:'idle',landed:grounded&&!was.grounded?0:was.landed+dt};
 body.gait=gaitOf(body,m,slip>.5);return{body,inside,mover:k,slip};
}
