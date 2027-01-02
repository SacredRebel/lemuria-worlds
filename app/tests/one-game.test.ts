// One continuous game: every world leads back to the Sanctuary one came from, and no door closes again.
import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {openWorld,openWorlds} from '../src/game/open-doors';
import {lyraSide} from '../src/worlds/lyra/LyraSide';
import {celestialSide} from '../src/worlds/celestial/CelestialSide';
import {starSide} from '../src/worlds/star-calendar/StarSide';
import {doors,ground} from '../src/worlds/city/plan';
import {wayTo} from '../src/worlds/city/nav';
import {awaits,met,sees,unmet,word} from '../src/worlds/city/welcome';
import {allKeepers as keepers} from '../src/worlds/city/keepers';
import {beenIn,GOOD_NEXT,GATEKEEPERS,isFreed,isOpenDoor,KEEPERS,LOCKS,nextDoor,openDoors} from '../src/menu/doors.mjs';
const text=(f:string)=>readFileSync(new URL('../src/'+f,import.meta.url),'utf8');
const store=(had:Record<string,string>={})=>{const m=new Map(Object.entries(had));return{getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)},key:(i:number)=>[...m.keys()][i]??null,get length(){return m.size}}};
/** A game that answers everything: only which ways out stand in the menu is asked here. */
const any:unknown=new Proxy(function(){},{get:(_,k)=>k===Symbol.toPrimitive?()=>0:k===Symbol.iterator?function*(){}:k==='length'?0:any,apply:()=>any});
describe('the way back',()=>{
 const sides={lyra:(gate:boolean)=>lyraSide(any as never,()=>{},gate),celestial:(gate:boolean)=>celestialSide(any as never,()=>{},false,gate),star:(gate:boolean)=>starSide(any as never,()=>{},false,gate)};
 for(const[id,side]of Object.entries(sides))it(`${id}: the gate in Living Earth is offered only to whoever came through it`,()=>{const out=(gate:boolean)=>(side(gate).rows?.['map/travel']??[]).filter(r=>/Living Earth/.test(r.line??'')).length;expect(out(true)).toBe(1);expect(out(false)).toBe(0)});
 it('the shared menu offers the Sanctuary in every world',()=>expect(text('game/new-menu/GameShell.tsx')).toMatch(/worldId!==HOME\?\[\{id:'to-sanctuary'/));
 it('leaving without a gate leads to the Sanctuary, never into another closed world',()=>{expect(text('worlds/lyra/Lyra.tsx')).toContain("go('/sanctuary?door=lyra')");expect(text('worlds/skysea/Skysea.tsx')).toContain("go('/sanctuary?door=skysea')");expect(text('worlds/celestial/Celestial.tsx')).toContain("go('/sanctuary?door=celestial')");expect(text('worlds/star-calendar/StarCalendar.tsx')).toContain(":go('/sanctuary')")});
});
it('the door to Black Mountain stays open when another world becomes the last one',()=>{
 const s=store({'lemuria-shared-v1':'{"last":"black-mountain"}'});expect(openWorlds('one-game',s).has('black-mountain')).toBe(true);
 for(const id of openWorlds('one-game',s))openWorld(id,s);s.setItem('lemuria-shared-v1','{"last":"skysea"}');
 expect(JSON.parse(s.getItem('lemuria-doors-v1')!).open['black-mountain']).toBeTruthy();
 expect(text('game/new-menu/GameShell.tsx')).toContain('for(const id of openWorlds(scope))openWorld(id)');
});
describe('Elowen',()=>{
 it('greets once, whichever doors are open already',()=>{const s=store({'lemuria-shared-v1':'{"last":"black-mountain"}'});expect(unmet(s)).toBe(true);met(s);expect(unmet(s)).toBe(false)});
 const at=(x:number,z:number)=>({m:{x,y:ground(x,z,5),z,yaw:0},home:{x,z,yaw:0},to(p:{x:number;z:number}){return Math.hypot(p.x-this.m.x,p.z-this.m.z)}});
 it('stays at her place for whoever begins at the start',()=>{const g=at(-2.55,64.6);awaits(g as never,{x:.5,z:75.1,yaw:Math.PI});expect(g.m.x).toBe(-2.55)});
 for(const d of doors)it(`waits in front of whoever steps out of the door of ${d.id}`,()=>{const g=at(-2.55,64.6),p={x:d.x+Math.sin(d.yaw)*4.6,z:d.z+Math.cos(d.yaw)*4.6,yaw:d.yaw};awaits(g as never,p);const far=g.to(p);expect(far).toBeGreaterThan(2);expect(far).toBeLessThan(7);expect(sees(g as never,p)).toBe(true);expect(wayTo(g.m as never,p).length).toBeGreaterThan(0);const a=Math.atan2(g.m.x-p.x,g.m.z-p.z);expect(Math.cos(a-p.yaw)).toBeGreaterThan(.7)});
});
describe('free, with a guide',()=>{
 it('knows the keepers of the city by their names',()=>expect(KEEPERS).toEqual(Object.fromEntries(keepers.map(k=>[k.id,k.who]))));
 it('names every world with a lock once, the nearest to begin with first, and never one that is open',()=>{
  expect([...GOOD_NEXT,'future-earth'].sort()).toEqual([...LOCKS].sort());const open=new Set<string>(),named:string[]=[];
  for(let w=word(open);w;w=word(open)){expect(open.has(w.id)).toBe(false);expect(w.text.length).toBeLessThan(105);named.push(w.id);open.add(w.id)}
  expect(named).toEqual(GOOD_NEXT.filter(id=>id!=='star-calendar'));expect(named.slice(0,2)).toEqual(['living-earth','black-mountain']);expect(nextDoor(new Set([...open,'star-calendar']))).toBeNull()});
 it('goes on with the rest when somebody went their own way',()=>expect(word(new Set(['living-earth','lyra','skysea']))!.id).toBe('black-mountain'));
 it('the map goes by the same record, and counts old saves, links and every player of this device',()=>{
  const s=store({'playground:sanctuary-campaign:v1:somebody':'{"journey":{"residence":true,"worlds":["x"]}}','lemuria:lyra:v1':'{}'});expect([...openDoors(undefined,s)].sort()).toEqual(['lyra','residences','seven-worlds']);expect([...openDoors('guest',s)]).toEqual(['lyra']);
  beenIn('black-mountain',s);expect(openWorlds('guest',s).has('black-mountain')).toBe(true);openWorld('skysea',s);expect(openDoors(undefined,s).has('skysea')).toBe(true);
  for(const id of['sanctuary','future-earth','build'])expect([isOpenDoor(id,new Set()),isFreed(id,new Set())]).toEqual([true,true]);expect(isFreed('masterworks',openDoors(undefined,s))).toBe(false)});
 it('one switch: every door open for testing, or behind the keepers for the launch; what was opened counts in both',()=>{const was=GATEKEEPERS.on,open=new Set(['lyra']);
  try{GATEKEEPERS.on=false;for(const id of LOCKS)expect(isOpenDoor(id,new Set())).toBe(true);expect(nextDoor(new Set())).toBe('living-earth');expect(word(open)!.id).toBe('living-earth');
   GATEKEEPERS.on=true;for(const id of LOCKS)expect(isOpenDoor(id,open)).toBe(id==='lyra'||id==='future-earth');expect(isOpenDoor('celestial',new Set())).toBe(true);expect(nextDoor(new Set())).toBe('living-earth')}finally{GATEKEEPERS.on=was}});
 it('city, menu and map ask the one rule, and nothing else closes a door',()=>{expect(text('worlds/city/life.ts')).toContain('isOpen(id:string){return isOpenDoor(id,this.open)}');expect(text('game/new-menu/GameShell.tsx')).toContain('isOpenDoor(id,openWorlds(scope))');expect(text('menu/doors.mjs').match(/GATEKEEPERS\.on/g)).toHaveLength(1)});
});
