// The Lost Star Calendar in a build that holds it: one more door in a free place, a keeper, a wish that can be finished, its place in
// Elowen's order, and old saves. The Celestial Kingdom has its door on the roof of the round house, without a keeper and without a lock.
import {describe,expect,it,vi} from 'vitest';
vi.hoisted(()=>{(globalThis as unknown as {__REALMS__:string[]}).__REALMS__=['celestial','star-calendar']});
vi.mock('../src/worlds/city/look',async o=>({...await o<object>(),puff:()=>null}));
import {Group} from 'three';
import {createMover} from '../src/movement/index.mjs';
import {DOOR,doors,ground,placeOf,solids,terrain} from '../src/worlds/city/plan';
import {wayTo} from '../src/worlds/city/nav';
import {keepers} from '../src/worlds/city/keepers';
import {DIAL,tasks} from '../src/worlds/city/tasks';
import {word} from '../src/worlds/city/welcome';
import {isOpenDoor,openDoors,readDoors} from '../src/menu/doors.mjs';
import {DOORS,WORLDS} from '../src/menu/worlds.mjs';
const NEW=['star-calendar'];
const store=(had:Record<string,string>)=>{const m=new Map(Object.entries(had));return{getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)},key:(i:number)=>[...m.keys()][i]??null,get length(){return m.size}}};
describe('the door of the Lost Star Calendar',()=>{
 it('are added after the ten, which keep their places, and never named twice',()=>{expect(doors.map(d=>d.id)).toEqual([...DOORS,...NEW]);expect(keepers.map(k=>k.id).sort()).toEqual(doors.map(d=>d.id).sort());expect(doors[0].x).toBeCloseTo(-56*Math.sin(Math.PI/6));for(const id of NEW){expect(placeOf(id)!.name).toBeTruthy();expect(WORLDS.some(w=>w.id===id)).toBe(false)}});
 it('stand clear of each other and of everything, on level ground, and are reached on foot',()=>{const out=DOOR.r+.35+DOOR.steps*DOOR.run;
  for(const d of doors.filter(d=>NEW.includes(d.id))){for(const o of doors)if(o!==d)expect(Math.hypot(o.x-d.x,o.z-d.z)).toBeGreaterThan(2*out+2);
   for(const s of solids){const dist=Math.hypot(s.x-d.x,s.z-d.z);if(dist>DOOR.r)expect(dist-s.r,'solid at '+s.x+','+s.z).toBeGreaterThan(out)}
   for(let i=0;i<24;i++){const a=i/24*Math.PI*2;expect(Math.abs(terrain(d.x+out*Math.sin(a),d.z+out*Math.cos(a))-1)).toBeLessThan(.25)}
   const front={x:d.x+Math.sin(d.yaw)*3.9,z:d.z+Math.cos(d.yaw)*3.9};expect(wayTo({x:0,z:11.6},front).length).toBeGreaterThan(0);for(const p of DIAL())expect(wayTo(front,p).length).toBeGreaterThan(0)}});
 for(const id of NEW)it(`the wish of ${id} can be finished, also after leaving it half done`,()=>{let part=0,done=false;const me=createMover(0,1,0,0),scene=new Group();
  const ctx=()=>({me,scene,part,keep:(b:number)=>{part=b},done:()=>{done=true},say(){},still:()=>false,act:(_:string,o:{then?:()=>void})=>o.then?.()}) as never;
  const go=(n:number)=>{const t=tasks[id](ctx());for(let i=0;i<n&&!done;i++){const p=t.target()!;me.x=p.x;me.z=p.z;me.y=ground(p.x,p.z,3);t.tick(.1);t.offer()!.run();t.tick(.1)}};go(1);expect(done).toBe(false);expect(part).toBeGreaterThan(0);go(2);expect(done).toBe(true)});
 it('have their place in Elowen’s order, before the two biggest',()=>{const open=new Set<string>(),named:string[]=[];for(let w=word(open);w;w=word(open)){expect(w.text.length).toBeLessThan(105);named.push(w.id);open.add(w.id)}expect(named).toHaveLength(10);expect(named.slice(-3)).toEqual(['star-calendar','lyra','infinite-dream'])});
 it('keep old saves: an old record stays as it was, who played a realm before finds it open, and a reset alone opens nothing',()=>{
  const old={'lemuria-doors-v1':'{"v":1,"open":{"lyra":"2026-12-29T00:00:00.000Z"},"part":{"sacred":3}}'};expect(readDoors(store(old))).toEqual(JSON.parse(old['lemuria-doors-v1']));
  expect([...openDoors(undefined,store(old))]).toEqual(['lyra']);for(const id of NEW)expect(isOpenDoor(id,new Set())).toBe(false);expect(isOpenDoor('celestial',new Set())).toBe(true);
  expect([...openDoors('guest',store({'lemuria.celestial.v1':'{}','lemuria.star-calendar.v1:somebody':'{}'}))].sort()).toEqual(NEW);
  expect([...openDoors('guest',store({'lemuria.star-calendar.v1:guest:epoch':'x'}))]).toEqual([])});
});
