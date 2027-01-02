// One walker for open land and buildings. Outside, movement.ts reads the land; inside a building's core the existing
// residence contract (doors, furniture, stairs, floors, rooms) takes over in the building's own frame, and hands back.
import {heightAt,inRect,residenceWorld,restingWalk,roomAt,stepResidence,type Rect,type ResidenceInteraction,type ResidenceRoom,type ResidenceWorld,type WalkState} from '../residences/residence-walk';
import {gaitOf,GRAVITY,JUMP,standing,stepBody,type Body,type Land,type Move,type Solid} from './movement';
import {canWalk} from '../sanctuary/sanctuary';
import {toLocal,toWorld,type Placed} from './terrain';

export type House={at:Placed;ix:ResidenceInteraction;world:ResidenceWorld;core:Rect;top:number;solids:Solid[]};
export type Inside={house:string;walk:WalkState;lift:number};
export type Walker={body:Body;inside:Inside|null};

/** The part of a building that needs its own floors and walls: plinths, terraces and walls, with a margin. */
export function coreOf(ix:ResidenceInteraction):Rect{
 const boxes=[...ix.raised,...ix.colliders.filter(c=>c.kind!=='tree').map(c=>({x0:c.min[0],x1:c.max[0],z0:c.min[2],z1:c.max[2]}))];
 const m=.95;return{x0:Math.min(...boxes.map(b=>b.x0))-m,x1:Math.max(...boxes.map(b=>b.x1))+m,z0:Math.min(...boxes.map(b=>b.z0))-m,z1:Math.max(...boxes.map(b=>b.z1))+m};
}
export function placeHouse(at:Placed,ix:ResidenceInteraction):House{
 const core=coreOf(ix),wide=40;
 // Same building, wider yard: the core decides where its floor ends, not the study's own site line.
 const world=residenceWorld({...ix,site:{x0:core.x0-wide,x1:core.x1+wide,z0:core.z0-wide,z1:core.z1+wide}});
 const solids=[...ix.colliders,...ix.obstacles].flatMap(b=>{const p={x:(b.min[0]+b.max[0])/2,z:(b.min[2]+b.max[2])/2};if(inRect(core,p)||b.min[1]>1.8)return[];return[{...toWorld(p,at),r:Math.min(1.2,Math.max(b.max[0]-b.min[0],b.max[2]-b.min[2])/2)}]});
 return{at,ix,world,core,top:Math.max(...ix.colliders.map(c=>c.max[1]))+1.6,solids};
}
/** Buildings whose walls and doors have not arrived (Buildings.tsx keeps this list). Nobody walks onto their ground, and
 * whoever would be put down there stands in front instead, so nobody is ever caught inside a building as it appears. */
export const shut=new Map<string,Placed>();
export const shutAt=(p:{x:number;z:number})=>{for(const b of shut.values()){if(Math.abs(b.x-p.x)>60||Math.abs(b.z-p.z)>60)continue;const q=toLocal(p,b);if(Math.abs(q.x)<b.w/2&&Math.abs(q.z)<b.d/2)return b}return null};
export const outdoors=(body:Body):Walker=>({body,inside:null});
export function roomOf(w:Walker,houses:readonly House[]):{house:House;room:ResidenceRoom|null;level:number}|null{
 const i=w.inside,h=i&&houses.find(q=>q.at.id===i.house);if(!i||!h)return null;
 return{house:h,room:roomAt(h.ix,i.walk.level,i.walk.loco.position)??null,level:i.walk.level};
}
/** The room a point in the world is in, for voices through walls; null outdoors. */
export function roomNameAt(q:{x:number;y:number;z:number},houses:readonly House[]):string|null{
 for(const h of houses){const p=toLocal(q,h.at);if(!inRect(h.core,p))continue;
  const level=h.ix.levels.reduce((best,l,i)=>Math.abs(h.at.pad+l.y-q.y)<Math.abs(h.at.pad+h.ix.levels[best].y-q.y)?i:best,0),room=roomAt(h.ix,level,p);return room?h.at.id+'/'+level+'/'+room.name:null}
 return null;
}

/** How high the seat is that the game's sitting move was recorded on (rocketbox-clips.mjs, sit_chair_idle). */
export const CHAIR=.45;
/** The chair, sofa or bench place within reach of a body indoors, in the world: where the sitter's feet are level with the floor and which
 * way they look. Floor cushions have their places in the model too, but there is no move yet with the legs folded, so nobody is put on one. */
export function seatNear(w:Walker,houses:readonly House[],reach=1.3){
 const h=w.inside&&houses.find(q=>q.at.id===w.inside!.house);if(!h?.ix.seats)return null;const p=toLocal(w.body,h.at),floor=w.body.y-h.at.pad;let best=reach,found=null;
 for(const[x,y,z,dx,dz]of h.ix.seats){const up=y-floor,d=Math.hypot(x-p.x,z-p.z);if(Math.abs(up-CHAIR)>.05||d>=best)continue;best=d;const q=toWorld({x,z},h.at),f=toWorld({x:dx,z:dz},{x:0,z:0,yaw:h.at.yaw});found={x:q.x,y:w.body.y+up-CHAIR,z:q.z,yaw:Math.atan2(f.x,f.z)}}
 return found;
}

/** The nearest spot at a building's edge that nothing stands on. Walking straight at a porch post hands the body over while it overlaps the post, and from inside a post only one way leads out. */
export function clearOf(h:House,p:{x:number;z:number}){
 const m=h.world.floors[0];if(canWalk(m,p))return p;
 for(let r=.1;r<=1.5;r+=.1)for(let i=0;i<16;i++){const q={x:p.x+Math.cos(i*Math.PI/8)*r,z:p.z+Math.sin(i*Math.PI/8)*r};if(canWalk(m,q))return q}
 return p;
}
/** Step a body from open land into a building's own floors (the kit walker hands over here at a building's core). */
export function enter(b:Body,h:House):Walker{
 const p=clearOf(h,toLocal(b,h.at)),v=toLocal({x:b.vx,z:b.vz},{x:0,z:0,yaw:h.at.yaw}),speed=Math.hypot(v.x,v.z),k=speed>4.6?4.6/speed:1;
 const walk=restingWalk({level:0,p});walk.loco={...walk.loco,velocity:{x:v.x*k,z:v.z*k}};
 return{body:b,inside:{house:h.at.id,walk,lift:Math.max(0,b.y-h.at.pad-heightAt(h.ix,0,p))}};
}

export function stepWalker(land:Land,houses:readonly House[],w:Walker,m:Move,dt:number):Walker{
 let left=Number.isFinite(dt)&&dt>0?(dt>2.5?.1:dt):0,s=w,jump=m.jump;
 while(left>1e-9){const t=Math.min(left,1/60);s=once(land,houses,s,{...m,jump},t);jump=false;left-=t}
 return s;
}
function once(land:Land,houses:readonly House[],w:Walker,m:Move,dt:number):Walker{
 const i=w.inside;
 if(!i){
  // Nobody walks into a building's ground from outside without going through `enter`, so whoever is already there when
  // it arrives (a saved place, a slow connection) is set down at its door instead of inside a wall.
  if(shutAt(w.body)||houses.some(q=>inRect(q.core,toLocal(w.body,q.at))))return placeWalker(land,houses,w.body.x,w.body.z,w.body.yaw);
  const body=stepBody(shut.size?{...land,ready:(x,z)=>land.ready(x,z)&&!shutAt({x,z})}:land,w.body,m,dt),h=houses.find(q=>inRect(q.core,toLocal(body,q.at)));
  return h?enter(body,h):{body,inside:null};
 }
 // A building that is only being fetched again (a new picture setting) keeps its guest standing still until it is back.
 const h=houses.find(q=>q.at.id===i.house);if(!h)return shut.has(i.house)?w:{body:w.body,inside:null};
 const pace=m.crouch||m.walk?.6:1,turn=toLocal({x:m.x*pace,z:m.z*pace},{x:0,z:0,yaw:h.at.yaw});
 const walk=stepResidence(h.world,i.walk,{x:turn.x,z:turn.z,run:m.sprint&&!m.crouch},dt),p=walk.loco.position;
 const floor=h.at.pad+heightAt(h.ix,walk.level,p),at=toWorld(p,h.at),v=toWorld(walk.loco.velocity,{x:0,z:0,yaw:h.at.yaw});
 // A smaller hop indoors, so heads stay under the ceiling.
 let{vy}=w.body,lift=i.lift;if(m.jump&&lift<=0)vy=JUMP*.72;
 if(vy>0||lift>0){vy-=GRAVITY*dt;lift+=vy*dt;if(lift<=0){lift=0;vy=0}}
 const grounded=lift<=0,landed=grounded&&!w.body.grounded?0:w.body.landed+dt;
 let yaw=w.body.yaw;if(Math.hypot(v.x,v.z)>.25){const a=Math.atan2(v.x,v.z)-yaw;yaw+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-14*dt))}
 const body:Body={x:at.x,z:at.z,y:floor+lift,vx:v.x,vz:v.z,vy,yaw,grounded,sinceGround:grounded?0:w.body.sinceGround+dt,sinceJump:Infinity,gait:'idle',landed};
 body.gait=gaitOf(body,m,false);
 if(walk.level===0&&!inRect(h.core,p,.25))return{body,inside:null};
 return{body,inside:{house:i.house,walk,lift}};
}
/** Put a walker down at a saved or chosen spot; never inside a wall. */
export function placeWalker(land:Land,houses:readonly House[],x:number,z:number,yaw=0):Walker{
 const h=houses.find(q=>inRect(q.core,toLocal({x,z},q.at)));
 if(h){const p=toWorld(inRect(h.core,{x:h.ix.markers.exit[0],z:h.ix.markers.exit[2]},.4)?{x:h.ix.markers.exit[0],z:h.core.z1+.8}:{x:h.ix.markers.exit[0],z:h.ix.markers.exit[2]},h.at);return outdoors(standing(p.x,land.height(p.x,p.z),p.z,yaw))}
 const b=shutAt({x,z});if(b){const p=toWorld({x:0,z:b.d/2+2},b);return outdoors(standing(p.x,land.height(p.x,p.z),p.z,yaw))}
 return outdoors(standing(x,land.height(x,z),z,yaw));
}
