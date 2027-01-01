import {describe,expect,it} from 'vitest';
import {Euler,Vector3} from 'three';
import {comeBehind,getOff,getOn,lean,lie,RIDE,rider,stepRide,type Ride} from '../src/worlds/living-earth/kit/ride';
import {still,type Move} from '../src/worlds/living-earth/movement';

const flat=()=>0,open=()=>true,go=(z:number,more:Partial<Move>={}):Move=>({...still,z,...more});
const run=(r:Ride,m:Move,seconds:number,hz=60,ok:(x:number,z:number)=>boolean=open,h:(x:number,z:number)=>number=flat)=>{let q:Ride|null=r;for(let i=0;i<seconds*hz&&q;i++)q=stepRide(q,m,1/hz,ok,h);return q};
const on=()=>run(getOn({id:2,x:0,z:0,yaw:0},{x:1.5,z:0,yaw:-1.5}),still,1)!;

describe('riding',()=>{
 it('gets on smoothly: from where the player stood into the saddle, never a jump',()=>{
  let r:Ride|null=getOn({id:2,x:0,z:0,yaw:0},{x:1.5,z:0,yaw:-1.5}),was=rider(r);expect(was.x).toBeCloseTo(1.5);expect(was.up).toBeCloseTo(0);
  for(let i=0;i<60;i++){r=stepRide(r!,still,1/60,open,flat);const q=rider(r!);expect(Math.hypot(q.x-was.x,q.z-was.z,q.up-was.up)).toBeLessThan(.12);was=q}
  expect(was).toMatchObject({x:0,z:0,k:1});expect(was.up).toBeCloseTo(RIDE.seat);
 });
 it('walks, trots and gallops, at 20 and at 120 frames a second',()=>{for(const hz of[20,120]){
  expect(run(on(),go(1,{walk:true}),2,hz)!.v).toBeCloseTo(RIDE.walk,1);expect(run(on(),go(1),2,hz)!.v).toBeCloseTo(RIDE.trot,1);expect(run(on(),go(1,{sprint:true}),3,hz)!.v).toBeCloseTo(RIDE.gallop,1)}});
 it('stops when the key is let go: under a metre from a trot',()=>{const a=run(on(),go(1),2)!,b=run(a,still,2)!;expect(b.v).toBe(0);expect(b.z-a.z).toBeLessThan(1)});
 it('turns toward the asked direction and never spins on the spot',()=>{
  let r=on();for(let i=0;i<20;i++){const was=r.yaw;r=stepRide(r,go(-1),1/60,open,flat)!;expect(Math.abs(r.yaw-was)).toBeLessThan(3.1/60)}
  const end=run(on(),go(-1),3)!;expect(Math.cos(end.yaw)).toBeLessThan(-.99);expect(end.z).toBeLessThan(0)});
 it('stops at what is in the way and rides along it',()=>{const wall=(_x:number,z:number)=>z<5,a=run(on(),go(1),4,60,wall)!;expect(a.z).toBeLessThan(5);const b=run(a,{...still,x:.8,z:.6},3,60,wall)!;expect(b.z).toBeLessThan(5);expect(b.x-a.x).toBeGreaterThan(2)});
 /** Rides with the stick held and reads the hardest braking, in m/s a second. */
 const brake=(m:Move,seconds:number,ok:(x:number,z:number)=>boolean,hz=60)=>{let q=on(),worst=0,slowest=Infinity;for(let i=0;i<seconds*hz;i++){const n=stepRide(q,m,1/hz,ok,flat)!;worst=Math.max(worst,(q.v-n.v)*hz);if(i>hz*2)slowest=Math.min(slowest,n.v);q=n}return{q,worst,slowest}};
 it('gallops round a stone in its way, never into it',()=>{for(const hz of[20,60])for(const x of[0,.4,-.6]){const stone=(a:number,b:number)=>Math.hypot(a-x,b-30)>1.8,{q,worst,slowest}=brake(go(1,{sprint:true}),5,stone,hz);
  expect(worst).toBeLessThan(RIDE.brake+.5);expect(slowest).toBeGreaterThan(3);expect(q.z).toBeGreaterThan(33)}});
 it('comes to a wall with its own brakes and stands still there, without shaking',()=>{const nook=(x:number,z:number)=>z<40&&(z<30||Math.abs(x)<1),{q,worst}=brake(go(1,{sprint:true}),9,nook);expect(worst).toBeLessThan(RIDE.brake+.5);expect(q.z).toBeLessThan(40);
  let r=q;for(let i=0;i<60;i++){r=stepRide(r,go(1,{sprint:true}),1/60,nook,flat)!}expect(Math.hypot(r.x-q.x,r.z-q.z)).toBeLessThan(.3)});
 it('begins and ends a turn softly, wider at a gallop',()=>{for(const m of[go(1),go(1,{sprint:true})]){let q=run(on(),m,3)!,was=0,most=0;for(let i=0;i<90;i++){const n=stepRide(q,{...m,x:1,z:0},1/60,open,flat)!,w=(n.yaw-q.yaw)*60;expect(Math.abs(w-was)).toBeLessThan(.45);was=w;most=Math.max(most,w);q=n}expect(q.yaw).toBeCloseTo(Math.PI/2,1);expect(most).toBeLessThan(m.sprint?2.1:2.3)}});
 it('brings the view round behind the horse while the thumb points ahead, not when it calls the horse back',()=>{const r={...on(),yaw:.6,v:9};
  expect(comeBehind(r,Math.PI,{x:0,z:-1},1)).toBeGreaterThan(.3);expect(comeBehind(r,Math.PI,{x:0,z:1},1)).toBe(0);expect(comeBehind({...r,v:0},Math.PI,{x:0,z:-1},1)).toBe(0);expect(Math.abs(comeBehind(r,.8,{x:0,z:-1},1))).toBeLessThan(1);expect(comeBehind(r,.6+Math.PI,{x:0,z:-1},1)).toBeCloseTo(0)});
 it('does not climb what is too steep',()=>{expect(run(on(),go(1),4,60,open,(_x,z)=>z>5?(z-5)*2:0)!.z).toBeLessThan(5.3)});
 it('gets off beside the horse, on the free side, and only after it has stopped',()=>{
  const a=run(on(),go(1,{sprint:true}),2)!,left=getOff(a,open)!;expect(left).not.toBeNull();let r:Ride|null=left,n=0,last=rider(left);while(r&&n++<600){last=rider(r);r=stepRide(r,go(1,{sprint:true}),1/60,open,flat)}
  expect(r).toBeNull();expect(n).toBeGreaterThan(30);expect(last.up).toBeLessThan(.1);
  const right=on(),free=(x:number)=>x<=.1;let q:Ride|null=getOff(right,free),end=rider(right);while(q){end=rider(q);q=stepRide(q,still,1/60,free,flat)}expect(end.x).toBeLessThan(-1);
  expect(getOff(on(),(x,z)=>Math.hypot(x,z)<.5)).toBeNull();
  // seen from its right side the rider gets off there, where the horse does not hide him
  for(const [view,side] of[[Math.PI,1],[Math.PI/2,1],[-Math.PI/2,-1]] as const){let p:Ride|null=getOff(on(),open,view),last=rider(p!);while(p){last=rider(p);p=stepRide(p,still,1/60,open,flat)}expect(Math.sign(last.x),String(view)).toBe(side)}
 });
 it('takes a moment longer over pictures that come late, getting on and off, instead of leaping',()=>{
  for(const first of[getOn({id:2,x:0,z:0,yaw:0},{x:1.5,z:0,yaw:-1.5}),getOff(on(),open)!]){let r:Ride|null=first,was=rider(first),n=0;
   for(;r&&n<14;n++){r=stepRide(r,still,.25,open,flat);if(!r)break;const q=rider(r);expect(Math.hypot(q.x-was.x,q.z-was.z,q.up-was.up)).toBeLessThan(.3);was=q}
   if(first.leaving)expect(r).toBeNull();else expect(was.k).toBe(1)}});
 it('leans the rider with the horse, so the saddle stays under them uphill',()=>{const tilt={x:-.4,z:.15},yaw=1.1,want=new Vector3(0,.8,0).applyEuler(new Euler(tilt.x,yaw,tilt.z,'YXZ')),got=lean(tilt,yaw,.8);
  expect(got.x).toBeCloseTo(want.x);expect(got.y).toBeCloseTo(want.y);expect(got.z).toBeCloseTo(want.z)});
 it('lies on the slope it stands on',()=>{const up=lie((_x,z)=>z*.2,0,0,0,2.4,.8);expect(up.x).toBeCloseTo(-Math.atan(.2));expect(up.z).toBeCloseTo(0);const side=lie(x=>x*.2,0,0,0,2.4,.8);expect(side.z).toBeCloseTo(Math.atan(.2));expect(side.x).toBeCloseTo(0)});
});
