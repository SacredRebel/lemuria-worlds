import {describe,expect,it} from 'vitest';
import {bendLeg,createMover,Legs,Robe,stepMover,TABLE} from '../src/movement/index.mjs';

/** A figure walks, turns and stops on flat ground: how far does a foot that is down move, and how far does its ankle miss it? */
function film(push:(t:number)=>{x:number;z:number;run?:boolean;sprint?:boolean},seconds:number){
 const m=createMover(),r=new Robe(),l=new Legs({hip:.82,wide:.1,thigh:.39,shin:.35});let slid=0,most=0,miss=0,steps=0;const was=[0,1].map(()=>({x:0,z:0,down:false}));
 for(let i=0;i<seconds*60;i++){stepMover(m,push(i/60),{ground:()=>0},1/60);const at={x:m.x,y:m.y,z:m.z,ry:m.yaw};r.step(at,1/60);l.step(at,r,1/60);
  l.foot.forEach((f,k)=>{const down=f.y<.002,p=was[k];if(down&&p.down){const d=Math.hypot(f.x-p.x,f.z-p.z);slid+=d;most=Math.max(most,d)}if(down&&!p.down)steps++;
   if(down&&i>30){// where the drawn ankle really is
    const a=l.angles[k],y=.82-l.drop-Math.cos(a.thigh)*.39-Math.cos(a.shin)*.35,z=Math.sin(a.thigh)*.39+Math.sin(a.shin)*.35,dz=(f.x-m.x)*Math.sin(m.yaw)+(f.z-m.z)*Math.cos(m.yaw);miss=Math.max(miss,Math.hypot(z-dz,Math.max(0,.08-y)))}
   p.x=f.x;p.z=f.z;p.down=down})}
 return{slid,most,miss,steps,m,l,r};
}
describe('figures without a skeleton',()=>{
 it('put a foot down and leave it there, walking, running and sprinting',()=>{
  for(const[o,v]of[[{},TABLE.walk],[{run:true},TABLE.run],[{sprint:true},TABLE.sprint]] as const){const f=film(()=>({x:0,z:1,...o}),4);expect(f.m.speed).toBeCloseTo(v,1);expect(f.slid).toBeLessThan(.001);expect(f.steps).toBeGreaterThan(5);expect(f.miss,'the leg reaches its foot at '+v).toBeLessThan(.16)}});
 it('stand as they were drawn once they have stopped, also after a turn',()=>{
  const f=film(t=>t<1.5?{x:0,z:1}:t<3?{x:1,z:-.4,run:true}:{x:0,z:0},7);expect(f.m.speed).toBe(0);expect(f.r.still).toBe(true);for(const a of f.l.angles){expect(Math.abs(a.thigh)+Math.abs(a.shin)).toBeLessThan(.32);expect(Math.abs(a.side)).toBeLessThan(.07)}});
 it('bend a leg at the knee and leave a standing one alone',()=>{
  const rest=new Float32Array([0,0,0,.05,-.2,0,.05,-.39,0,.05,-.74,0,.04,-.79,.1]),up=new Float32Array([0,0,1,0,0,1,0,0,1,0,0,1,0,1,0]),out=new Float32Array(15),n=new Float32Array(15);
  bendLeg({thigh:0,shin:0,foot:0,side:0},.39,.35,rest,up,out,n);out.forEach((v,i)=>expect(v).toBeCloseTo(rest[i],5));
  bendLeg({thigh:.6,shin:-.5,foot:0,side:0},.39,.35,rest,up,out,n);expect(out[5]).toBeGreaterThan(.09);expect(out[11]).toBeLessThan(out[8]);expect(out[10]).toBeGreaterThan(-.74)});
});
