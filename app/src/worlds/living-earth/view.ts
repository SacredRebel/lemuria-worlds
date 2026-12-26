// Camera maths: a boom that never enters the ground, a wall or a building, and the travelling shots.
import {inRect,type Box} from '../residences/residence-walk';
import {toLocal} from './terrain';
import type {House,Inside} from './world-walk';

export const VIEWS=['third','far','first','drone','cinematic','flyover','free'] as const;
export type View=typeof VIEWS[number];
export const VIEW_NAMES:Record<View,string>={third:'Behind',far:'Further back',first:'Your eyes',drone:'From above',cinematic:'Cinematic walk',flyover:'Flyover',free:'Free fly'};
/** The camera button steps through the four walking views; cinematic, flyover and photo camera are chosen from the menu. */
export const nextView=(v:View):View=>v==='third'?'far':v==='far'?'first':v==='first'?'drone':'third';
export type V3={x:number;y:number;z:number};
/** Where the camera sits from its pivot: behind the look direction. Yaw 0 looks north (−z). */
export const back=(yaw:number,pitch:number):V3=>({x:Math.sin(yaw)*Math.cos(pitch),y:-Math.sin(pitch),z:Math.cos(yaw)*Math.cos(pitch)});
const hit=(b:Box,x:number,y:number,z:number,r:number)=>x>b.min[0]-r&&x<b.max[0]+r&&y>b.min[1]-r&&y<b.max[1]+r&&z>b.min[2]-r&&z<b.max[2]+r;

/** Longest clear boom from `pivot` along `dir`, up to `want` metres. Ground, walls and whole buildings block it. */
/** Metres across, both ways, under which a post, pole or lamp is thin: the camera fades it (kit/Fade.tsx) rather than stopping for it. */
export const THIN=.6;
export const thin=(b:Box)=>Math.max(b.max[0]-b.min[0],b.max[2]-b.min[2])<THIN;
export function boom(pivot:V3,dir:V3,want:number,height:(x:number,z:number)=>number,houses:readonly House[],inside:Inside|null){
 const n=Math.max(1,Math.ceil(want/.12)),home=inside&&houses.find(h=>h.at.id===inside.house);
 const near=houses.filter(h=>Math.hypot(h.at.x-pivot.x,h.at.z-pivot.z)<want+30);
 const room=home?[...home.ix.colliders,...home.ix.obstacles].filter(b=>b.kind!=='tree'&&!thin(b)):[];
 const ceiling=home?home.at.pad+home.ix.levels[inside!.walk.level].y+2.45:Infinity;
 let clear=0;
 for(let i=1;i<=n;i++){
  const t=want*i/n,x=pivot.x+dir.x*t,y=pivot.y+dir.y*t,z=pivot.z+dir.z*t;
  if(y>ceiling||y<height(x,z)+.25)break;
  if(near.some(h=>{const p=toLocal({x,z},h.at);
   if(h===home)return room.some(b=>hit(b,p.x,y-h.at.pad,p.z,.14));
   return y<h.at.pad+h.top&&inRect(h.core,p,-.3)}))break;
  clear=t;
 }
 return clear;
}
/** The boom shortens at once and lengthens gently, so walls never flash and the view never pumps; a picture that comes late does not count for more than 50 ms. */
export const easeBoom=(now:number,clear:number,dt:number)=>clear<now?clear:now+(clear-now)*(1-Math.exp(-4*Math.min(.05,Math.max(0,dt))));

/** A slow aerial loop through real points, always at least `above` metres over the ground beneath it. */
export function flyover(points:readonly{x:number;z:number}[],seconds:number,height:(x:number,z:number)=>number,above=70,speed=38){
 if(points.length<2)throw Error('A flyover needs two points');
 const legs=points.map((p,i)=>{const q=points[(i+1)%points.length];return Math.hypot(q.x-p.x,q.z-p.z)}),total=legs.reduce((a,b)=>a+b,0);
 const at=(s:number)=>{let d=((s%total)+total)%total,i=0;while(d>legs[i]&&i<legs.length-1)d-=legs[i++];
  const n=points.length,a=points[(i+n-1)%n],b=points[i],c=points[(i+1)%n],e=points[(i+2)%n],t=legs[i]?d/legs[i]:0;
  const f=(p:number,q:number,r:number,u:number)=>.5*(2*q+(r-p)*t+(2*p-5*q+4*r-u)*t*t+(3*q-p-3*r+u)*t*t*t);
  return{x:f(a.x,b.x,c.x,e.x),z:f(a.z,b.z,c.z,e.z)}};
 const s=seconds*speed,here=at(s),ahead=at(s+190);
 let floor=-Infinity;for(let k=-2;k<=6;k++){const p=at(s+k*45);floor=Math.max(floor,height(p.x,p.z)-Math.max(0,k-2)*9)}
 return{eye:{x:here.x,y:floor+above,z:here.z},look:{x:ahead.x,y:height(ahead.x,ahead.z)+12,z:ahead.z}};
}
/** The photo camera stays near the player and above the ground. */
export function holdFree(p:V3,centre:V3,height:(x:number,z:number)=>number,reach=60):V3{
 const dx=p.x-centre.x,dz=p.z-centre.z,d=Math.hypot(dx,dz),k=d>reach?reach/d:1,x=centre.x+dx*k,z=centre.z+dz*k;
 return{x,z,y:Math.max(height(x,z)+.4,Math.min(centre.y+45,p.y))};
}
