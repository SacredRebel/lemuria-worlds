import {describe,it,expect} from 'vitest';
import * as S from '../src/worlds/city/stones';
import {createMover,createClimber,stepPerson} from '../src/movement/index.mjs';
import {MARKET,doors,ground,move,terrain,water,solidsAt} from '../src/worlds/city/plan';

// What looks like a floor is one, and what is a floor can be seen. The ramp of the round house stood in the ground's sums, but its stones
// faced down: from above there was only a wall with a railing, and nobody found the way up.
type Tri=[number,number,number,number,number,number,number,number,number];
const up:Map<string,Tri[]>=new Map(),key=(x:number,z:number)=>`${Math.floor(x/2)},${Math.floor(z/2)}`;
const take=(l:any)=>{for(const k of['paved','stone','plain','wood']){const c=l[k];if(!c?.size)continue;const g=c.geometry(),p=g.attributes.position,ix=g.index,n=ix?ix.count:p.count;
 for(let i=0;i<n;i+=3){const t:number[]=[];for(let j=0;j<3;j++){const v=ix?ix.getX(i+j):i+j;t.push(p.getX(v),p.getY(v),p.getZ(v))}const ny=(t[5]-t[2])*(t[6]-t[0])-(t[3]-t[0])*(t[8]-t[2]);if(ny<=1e-6)continue;
  const X=[t[0],t[3],t[6]],Z=[t[2],t[5],t[8]];for(let a=Math.floor(Math.min(...X)/2);a<=Math.floor(Math.max(...X)/2);a++)for(let b=Math.floor(Math.min(...Z)/2);b<=Math.floor(Math.max(...Z)/2);b++){const q=`${a},${b}`;(up.get(q)??up.set(q,[]).get(q)!).push(t as Tri)}}}};
const drawn=(x:number,z:number,y:number)=>(up.get(key(x,z))??[]).some(t=>{const d=(t[5]-t[8])*(t[0]-t[6])+(t[6]-t[3])*(t[2]-t[8]),a=((t[5]-t[8])*(x-t[6])+(t[6]-t[3])*(z-t[8]))/d,b=((t[8]-t[2])*(x-t[6])+(t[0]-t[6])*(z-t[8]))/d,c=1-a-b;return a>-.02&&b>-.02&&c>-.02&&Math.abs(a*t[1]+b*t[4]+c*t[7]-y)<.3});

describe('the floors of the Sanctuary',()=>{
 it('every step, ramp, bridge and upper floor one can stand on is drawn from above',()=>{
  for(const f of[S.crystalTemple,S.market,S.arrivalStones,S.wisdomHouse,S.waterHouse,S.craftHouse])take((f as any)(true));for(const f of[S.bridgeStones,S.homes,S.lookout,S.skyArch,S.rocket])take(f());for(const d of doors)take(S.doorTemple(d,true));
  const bare:string[]=[];let seen=0;for(let x=-90;x<=90;x+=.5)for(let z=-90;z<=90;z+=.5)for(const from of[1e9,terrain(x,z)+1.2]){const y=ground(x,z,from);if(y<terrain(x,z)+.35)continue;seen++;/* the very edge of a step counts with the stone beside it */if(![[0,0],[.35,0],[-.35,0],[0,.35],[0,-.35]].some(([a,b])=>drawn(x+a+.01,z+b+.01,y)))bare.push(`${x},${z} y${y.toFixed(2)}`)}
  expect(seen).toBeGreaterThan(2000);expect(bare).toEqual([])},60000);
 it('one walks and runs from the path up the round house, onto its roof and down again',()=>{
  const m=MARKET,g=m.ramp,at=(t:number,r:number)=>{const a=g.from+g.sweep*t;return{x:m.x+r*Math.sin(a),z:m.z+r*Math.cos(a)}},world={ground:(x:number,z:number,y:number)=>ground(x,z,y),move,water};
  for(const r of[m.r+.5,m.r+.85,m.r+1.2])for(const full of[false,true]){const way=[...Array.from({length:21},(_,i)=>at(-.04+i/20*1.05,r)),at(1.02,m.r-.9),{x:m.x,z:m.z}],trip=[...way,...way.slice(0,-1).reverse()],s=at(-.1,r),p=createMover(s.x,ground(s.x,s.z,2),s.z,0),c=createClimber();let i=0,high=0,n=0;
   for(;i<trip.length&&n<60*90;n++){const d=Math.hypot(trip[i].x-p.x,trip[i].z-p.z);if(d<.4){i++;continue}stepPerson(c,p,{x:(trip[i].x-p.x)/d,z:(trip[i].z-p.z)/d,full} as any,world as any,1/60);high=Math.max(high,p.y)}
   expect([r,full,i,high>m.floor-.05,Math.abs(p.y-ground(p.x,p.z,2))<.1]).toEqual([r,full,trip.length,true,true])}},60000);
 it('nobody falls from the roof or from the landing',()=>{const m=MARKET,world={ground:(x:number,z:number,y:number)=>ground(x,z,y),move,water};
  for(let k=0;k<72;k++){const a=k/72*2*Math.PI,t=((a-m.ramp.from)/m.ramp.sweep%(2/1.12)+2/1.12)%(2/1.12);if(t>.86&&t<1.03)continue;const p=createMover(m.x,m.floor,m.z,0),c=createClimber();for(let i=0;i<60*6;i++)stepPerson(c,p,{x:Math.sin(a),z:Math.cos(a),full:true} as any,world as any,1/60);expect([k,p.y>m.floor-.1]).toEqual([k,true])}});
 it('no cloth and no post stands on the way up',()=>{const m=MARKET,g=m.ramp;for(let t=0;t<=1;t+=.02){const a=g.from+g.sweep*t,y=ground(m.x+(m.r+.85)*Math.sin(a),m.z+(m.r+.85)*Math.cos(a)),x=m.x+(m.r+.85)*Math.sin(a),z=m.z+(m.r+.85)*Math.cos(a);expect(solidsAt(x,z).filter((s:any)=>s.bx===undefined&&Math.hypot(s.x-x,s.z-z)<s.r+.35&&s.y1>y+.3&&s.y0<y+1.7)).toEqual([])}});
});
