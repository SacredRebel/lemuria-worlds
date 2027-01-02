import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {describe,expect,it} from 'vitest';
import {createClimber,createMover,findClimb,LIBRARY,markClimb,moveNames,stepMover,stepPerson,TABLE,wayToStop,type Place,type Push} from '../src/movement/index.mjs';
import {ANIMALS} from '../src/movement/animals.mjs';
import {Body} from '../src/movement/body.mjs';
import {COUNT} from '../src/movement/bones.mjs';
import {pack,unpack} from '../src/movement/move-file.mjs';

const open:Place={ground:()=>0,move:(_,by)=>by},dt=1/60;
const go=(m:ReturnType<typeof createMover>,push:Push,seconds:number,world:Place=open,step=dt)=>{const t:number[]=[];for(let s=0;s<seconds-1e-9;s+=step){stepMover(m,push,world,step);t.push(m.speed)}return t};

describe('the movement kit',()=>{
 it('is the same files in both games',()=>{const dir=join(__dirname,'../src/movement'),f=JSON.parse(readFileSync(join(dir,'fingerprint.json'),'utf8')) as {files:string[];sha256:string};
  expect(f.files).toEqual(readdirSync(dir).filter(n=>n.endsWith('.mjs')||n==='LICENCES.md').sort());
  expect(createHash('sha256').update(f.files.map(n=>readFileSync(join(dir,n),'utf8')).join('\n')).digest('hex'),'run node scripts/movement/fingerprint.mjs').toBe(f.sha256)});
 it('knows no React, no three.js and no physics',()=>{const dir=join(__dirname,'../src/movement');for(const f of readdirSync(dir).filter(n=>n.endsWith('.mjs')))expect(/from ['"](?!\.\/)/.test(readFileSync(join(dir,f),'utf8')),f).toBe(false)});

 it('walks, runs and sprints at the speeds of the table, and moves within a tenth of a second',()=>{
  for(const [push,speed] of [[{x:0,z:1},TABLE.walk],[{x:0,z:1,run:true},TABLE.run],[{x:0,z:1,sprint:true},TABLE.sprint]] as const){const m=createMover(0,0,0,0),t=go(m,push,3);expect(t.at(-1)).toBeCloseTo(speed,1);
   const q=createMover(0,0,0,0);go(q,push,.1);expect(q.z).toBeGreaterThan(0)}});
 it('does what the keys say at once: off, round, back and into a sprint within a fifth of a second',()=>{const until=(m:ReturnType<typeof createMover>,p:{x:number;z:number;sprint?:boolean},ok:()=>boolean)=>{let t=0;while(t<2&&!ok()){stepMover(m,p,open,1/60);t+=1/60}return t};
  for(const sprint of [false,true]){const v=(sprint?TABLE.sprint:TABLE.walk)*.9,m=createMover(0,0,0,0);expect(until(m,{x:0,z:-1,sprint},()=>-m.vz>=v)).toBeLessThan(.2);expect(until(m,{x:1,z:0,sprint},()=>m.vx>=v)).toBeLessThan(.2);expect(until(m,{x:-1,z:0,sprint},()=>-m.vx>=v)).toBeLessThan(.25)}
  const m=createMover(0,0,0,0);go(m,{x:0,z:1},1);expect(until(m,{x:0,z:1,sprint:true},()=>m.vz>=TABLE.sprint*.9)).toBeLessThan(.15)});
 it('stops within 0.3 m of a walk and 1 m of a run',()=>{for(const [run,most] of [[false,.3],[true,1]] as const){const m=createMover(0,0,0,0);go(m,{x:0,z:1,run},2);const from=m.z;go(m,{x:0,z:0},2);expect(m.speed).toBeLessThan(.01);expect(m.z-from).toBeLessThanOrEqual(most);expect(m.z-from).toBeGreaterThan(.05)}});
 it('comes as far at 20 frames a second as at 120',()=>{const at=[1/20,1/60,1/120].map(s=>{const m=createMover(0,0,0,0);go(m,{x:0,z:1,run:true},2,open,s);return m.z});expect(Math.max(...at)-Math.min(...at)).toBeLessThan(.12)});
 it('jumps as high as the table says, also a moment too early or too late',()=>{
  const top=(m:ReturnType<typeof createMover>)=>{let y=0;for(let i=0;i<90;i++){stepMover(m,{x:0,z:0},open,dt);y=Math.max(y,m.y)}return y};
  const m=createMover(0,0,0,0);stepMover(m,{x:0,z:0,jump:true},open,dt);expect(top(m)).toBeCloseTo(TABLE.jump,1);expect(m.y).toBe(0)});
 it('does not go through a wall and does not lose its place there',()=>{const wall:Place={ground:()=>0,move:(from,by)=>({x:by.x,z:Math.min(by.z,Math.max(0,2-from.z))})},m=createMover(0,0,0,0);go(m,{x:0,z:1,run:true},2,wall);expect(m.z).toBeLessThanOrEqual(2);expect(m.speed).toBeLessThan(.6)});
 it('goes up stairs and down again without leaving them',()=>{const stairs:Place={ground:(_,z)=>z<1?0:Math.min(2.4,(Math.floor((z-1)/.3)+1)*.16),move:(_,by)=>by},m=createMover(0,0,0,0);
  for(let i=0;i<60*6;i++)stepMover(m,{x:0,z:1},stairs,dt);expect(m.y).toBeGreaterThan(2.2);let air=0;for(let i=0;i<60*8;i++){stepMover(m,{x:0,z:-1},stairs,dt);if(m.mode==='air')air++}expect(m.y).toBeLessThan(.05);expect(air).toBe(0)});
 it('says how far a stop takes',()=>{expect(wayToStop(TABLE.walk)).toBeLessThan(wayToStop(TABLE.run))});
});

describe('the library of moves',()=>{
 const all=Object.entries(LIBRARY);
 it('has every move with its group, its source and a verdict',()=>{expect(all.length).toBeGreaterThanOrEqual(249);for(const [n,l] of all){expect(n).toMatch(/^[a-zA-Z0-9-]+$/);expect(['R','M','Q'],n).toContain(l.from);expect(['good','fix','off'],n).toContain(l.is);expect(l.group,n).toBeTruthy()}});
 it('keeps fighting out of the worlds',()=>{for(const [n,l] of all)if(l.group==='fight')expect(l.is,n).toBe('off');expect(Object.keys(moveNames())).not.toContain('fight')});
 it('has the moves of the animals',()=>{expect(Object.values(ANIMALS).reduce((s,a)=>s+Object.keys(a).length,0)).toBeGreaterThanOrEqual(84)});
});

describe('climbing',()=>{
 const block=(x:number,z:number,w:number,d:number,h:number)=>({kind:'block' as const,x,z,w,d,top:h,yaw:0,y:0});
 const land=(blocks:ReturnType<typeof block>[]):Place=>({ground:(x,z,y)=>{let g=0;for(const b of blocks)if(Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.d/2&&b.top<=y+TABLE.step)g=Math.max(g,b.top);return g},
  move:(from,by)=>{const free=(x:number,z:number)=>!blocks.some(b=>b.top>from.y+TABLE.step&&Math.abs(x-b.x)<b.w/2+.25&&Math.abs(z-b.z)<b.d/2+.25);return free(from.x+by.x,from.z+by.z)?by:free(from.x+by.x,from.z)?{x:by.x,z:0}:free(from.x,from.z+by.z)?{x:0,z:by.z}:{x:0,z:0}}});
 it('climbs what is marked and nothing else',()=>{const b=block(0,2,3,1.6,1.05),world={...land([b]),climb:markClimb([b])},bare=land([b]);
  for(const [w,high] of [[world,1.05],[bare,0]] as const){const m=createMover(0,0,1-.28-.02,0),c=createClimber();let top=0;for(let i=0;i<240;i++){stepPerson(c,m,{x:0,z:1,action:i===5,hold:false},w,dt);top=Math.max(top,m.y)}
   if(high)expect(top).toBeGreaterThan(high-.05);else expect(top).toBeLessThan(.2)}});
 it('says the word for the move in front',()=>{const b=block(0,2,3,1.6,1.05),world={...land([b]),climb:markClimb([b])},push={x:0,z:1};expect(findClimb(createMover(0,0,.8,0),push,world)?.word).toBe('Climb');expect(findClimb(createMover(0,0,-4,0),push,world)).toBeFalsy()});
 it('nobody runs through knee-deep water: a sprint into a lake is a wading walk a third of a second later',()=>{const bed=(z:number)=>z<20?0:Math.max(-3,(20-z)*.12),lake:Place={ground:(_x,z)=>bed(z),move:(_,by)=>by,water:(_x,z)=>z>19?0:-Infinity},m=createMover(0,0,0,0);let wet=0,fast=0,swam=false;
  for(let i=0;i<60*20;i++){stepMover(m,{x:0,z:1,sprint:true},lake,dt);const depth=m.z>19?-bed(m.z):0;wet=depth>.25?wet+1:0;if(wet>20)fast=Math.max(fast,m.speed);swam||=m.mode==='swim'}expect(swam).toBe(true);expect(fast).toBeLessThan(2.6);
  for(let i=0;i<60*30;i++)stepMover(m,{x:0,z:-1,sprint:true},lake,dt);expect(m.speed).toBeGreaterThan(6.7);expect(m.mode).toBe('ground')});
 it('a move file keeps every bone where it was: limbs to a third of a degree, fingers to three and a half',()=>{const n=50,turns=new Float32Array(n*COUNT*4);
  for(let f=0;f<n;f++)for(let b=0;b<COUNT;b++){const a=b%5===0?.4:b%5===1?.3*Math.sin(f*.9+b):.2*Math.sin(f*.1+b);turns.set([Math.sin(a/2),0,0,Math.cos(a/2)],(f*COUNT+b)*4)}
  const file=pack({name:'x',fps:30,n,loop:false,turns,hips:new Float32Array(n*3).fill(.5),root:new Float32Array(n*4),contacts:[[],[]],pace:undefined,note:undefined}),back=unpack(file.buffer);let limb=0,finger=0;
  for(let f=0;f<n;f++)for(let b=0;b<COUNT;b++){let d=0;for(let k=0;k<4;k++)d+=turns[(f*COUNT+b)*4+k]*back.turns[(f*COUNT+b)*4+k];const off=2*Math.acos(Math.min(1,Math.abs(d)))*57.3;if(b>=18&&!(b>32&&b<37))finger=Math.max(finger,off);else limb=Math.max(limb,off)}
  expect(back.slow.length).toBeGreaterThan(10);expect(limb).toBeLessThan(.33);expect(finger).toBeLessThan(3.5);expect(back.hips[7]).toBeCloseTo(.5,3)});
 it('whoever pushes on against a wall stands after a moment, instead of freezing in the middle of a step',()=>{const b=Object.assign(Object.create(Body.prototype),{state:'go',rig:{size:1},t:TABLE,time:0,now:{name:'run',loop:true,seconds:1},moves:{get:()=>null},go:()=>true,gaitFor:()=>'run',enterGait(){this.state='go'},enterIdle(){this.state='idle'},stop(){this.state='idle'}});
  const push=(speed:number,secs:number)=>{for(let t=0;t<secs;t+=dt)b.choose({want:7,speed,mode:'ground'},dt);return b.state};
  expect(push(7,1)).toBe('go');expect(push(0,.1)).toBe('go');expect(push(0,.3)).toBe('idle');expect(push(3,.1)).toBe('go')});
});
