import {describe,expect,it} from 'vitest';
import {foresee,reached,walkOn,type Body,type Walker} from '../src/worlds/living-earth/kit/walkers';
type W=Walker&{path:[number,number][];at:number;done:number};
const dt=1/30,open=()=>true,wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
/** Walks everyone to the end of their path; gives back what a watcher would notice. */
function watch(all:W[],walkable:(x:number,z:number)=>boolean=open,seconds=40){
 let nearest=9,skate=0,inside=0,t=0;
 for(;t<seconds&&all.some(w=>w.at<w.path.length);t+=dt)for(const w of all){if(w.at>=w.path.length){w.pace=0;continue}
  const others:Body[]=all.filter(o=>o!==w).map(o=>({x:o.x,z:o.z,vx:Math.sin(o.yaw)*o.pace,vz:Math.cos(o.yaw)*o.pace,r:.4})),[tx,tz]=w.path[w.at],x=w.x,z=w.z,last=w.at===w.path.length-1;
  walkOn(w,tx,tz,1.3*Math.min(1,.35+Math.hypot(tx-w.x,tz-w.z)/1.4),others,walkable,dt);
  const mx=w.x-x,mz=w.z-z,m=Math.hypot(mx,mz);if(m>.012)skate=Math.max(skate,Math.abs(wrap(Math.atan2(mx,mz)-w.yaw)));
  if(!walkable(w.x,w.z))inside++;for(const o of others)nearest=Math.min(nearest,Math.hypot(o.x-w.x,o.z-w.z));if(reached(w,tx,tz,last)&&++w.at>=w.path.length)w.done=t}
 return{nearest,skate,inside,arrived:all.every(w=>w.at>=w.path.length),t};
}
const walker=(x:number,z:number,yaw:number,...path:[number,number][]):W=>({x,z,yaw,pace:0,path,at:0,done:0});

describe('villagers walk where they face',()=>{
 it('turns before setting off and never skates sideways',()=>{const w=walker(0,0,Math.PI,[0,8],[6,8]),r=watch([w]);expect(r.arrived).toBe(true);expect(r.skate).toBeLessThan(.02);expect(r.t).toBeLessThan(15)});
 it('two people meeting face to face both keep right',()=>{const a=walker(0,0,0,[0,14]),b=walker(0,14,Math.PI,[0,0]);let side=0;const r=(()=>{const step=watch([a,b],(x,z)=>{if(Math.abs(z-7)<.4)side=Math.max(side,Math.abs(x));return true});return step})();expect(r.arrived).toBe(true);expect(r.nearest).toBeGreaterThan(.75);expect(side).toBeGreaterThan(.2)});
 it('eight people cross one square without walking through each other',()=>{
  const all=Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return walker(Math.sin(a)*7,Math.cos(a)*7,a+Math.PI,[-Math.sin(a)*7,-Math.cos(a)*7])}),r=watch(all,open,60);
  expect(r.arrived).toBe(true);expect(r.nearest).toBeGreaterThan(.55);expect(r.skate).toBeLessThan(.75)});
 it('goes round a wall, not through it, even with company',()=>{
  const wall=(x:number,z:number)=>!(Math.abs(x)<4&&Math.abs(z-6)<.5),a=walker(3,0,0,[4.8,5],[4.8,7],[3,12]),b=walker(3,12,Math.PI,[4.8,7],[4.8,5],[3,0]),r=watch([a,b],wall);
  expect(r.inside).toBe(0);expect(r.arrived).toBe(true);expect(r.nearest).toBeGreaterThan(.6)});
 it('sees a crossing in time and lets the one on the right go first',()=>{
  const me={x:0,z:0,vx:0,vz:1.3,r:.4},right=foresee(me,[{x:-2.6,z:2.6,vx:1.3,vz:0,r:.4}]),left=foresee(me,[{x:2.6,z:2.6,vx:-1.3,vz:0,r:.4}]),gone=foresee(me,[{x:0,z:-3,vx:0,vz:-1,r:.4}]);
  expect(Math.min(right.ease,left.ease)).toBeLessThan(.9);expect(Math.max(right.ease,left.ease)).toBe(1);expect(gone).toEqual({x:0,z:0,ease:1})});
});
