// No world may silently disappear: assets/world-registry.v1.json names every one, and each must still have its address, place, source and door.
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {placeFor} from '../src/game/dashboard/places';
import {ALL_GATES,REALMS} from '../src/game/multiverse/worlds';
import {WORLDS} from '../src/menu/worlds.mjs';
type World={id:string;name:string;live:boolean;path:string;source:string;door:'home'|'menu'|'realm'|'page';menu?:string;models?:string};
const root=new URL('../../',import.meta.url),read=(f:string)=>readFileSync(new URL(f,root),'utf8');
const list=JSON.parse(read('assets/world-registry.v1.json')) as {worlds:World[];wishes:{id:string}[]},app=read('app/src/App.tsx');
/** Raise it when a world joins. It never goes down without Paul and Mark. */
const AT_LEAST=20;
describe('The list of every world',()=>{
 it('only grows, and names each world once',()=>{expect(list.worlds.length).toBeGreaterThanOrEqual(AT_LEAST);const ids=[...list.worlds,...list.wishes].map(w=>w.id);expect(new Set(ids).size).toBe(ids.length)});
 it.each(list.worlds.map(w=>[w.name,w] as const))('%s has its address, its place and its source',(_,w)=>{
  expect(app).toContain(`path="${w.path}"`);expect(placeFor(w.path)?.id).toBe(w.id);
  expect(existsSync(new URL(w.source,root))&&readdirSync(new URL(w.source,root)).length>0).toBe(true);if(w.models)expect(existsSync(new URL(w.models,root))).toBe(true)});
 it.each(list.worlds.filter(w=>w.door!=='page').map(w=>[w.name,w] as const))('%s has its door',(_,w)=>{
  if(w.door==='realm'){expect(REALMS.find(r=>r.id===w.id)?.path).toBe(w.path);expect(ALL_GATES.find(g=>g.id===w.id)?.path).toBe(w.path)}
  else expect(WORLDS.some(m=>m.id===(w.menu??w.id))).toBe(true)});
 it('agrees with the menu, which says only what it shows and how: the same name, the same address',()=>{for(const w of list.worlds.filter(w=>w.door==='menu')){const m=WORLDS.find(m=>m.id===(w.menu??w.id))!;expect([w.id,w.name]).toEqual([w.id,m.name]);if(m.path)expect([w.id,w.path]).toEqual([w.id,m.path])}});
 it('leads on which worlds exist: every world of the menu stands in it',()=>{const known=new Set(list.worlds.map(w=>w.menu??w.id));expect(WORLDS.map(w=>w.id).filter(id=>!known.has(id))).toEqual([])});
 it('gives every live world an address that works: a route, a page to load and a place the game knows',()=>{const live=list.worlds.filter(w=>w.live);expect(live.length).toBeGreaterThan(10);for(const w of live){const route=app.split(`path="${w.path}"`);expect([w.id,route.length]).toEqual([w.id,2]);expect([w.id,/^\s*element=\{/.test(route[1])]).toEqual([w.id,true]);expect([w.id,placeFor(w.path)?.id]).toEqual([w.id,w.id])}});
 it('leaves out no world the game already offers',()=>{const known=new Set(list.worlds.flatMap(w=>[w.id,w.menu??w.id]));for(const o of[...WORLDS,...REALMS,...ALL_GATES])expect([o.id,known.has(o.id)]).toEqual([o.id,true])});
});
/** At the edge of a shape a value can pass 1 by a hair; the power of a negative number is no number, and the glow step spreads it as black blocks. */
it('no light beam can turn the picture black',()=>{const all=(readdirSync(new URL('app/src/worlds',root),{recursive:true}) as string[]).filter(f=>/\.tsx?$/.test(f));expect(all.filter(f=>/pow\(1\.-v[A-Z]\w*(\.[xy])?,/.test(read('app/src/worlds/'+f.replaceAll('\\','/'))))).toEqual([])});

// L88-07: protect the original nine world requests and the two approved committed realm packs.
describe('L88-07 multiverse recovery',()=>{
 it('preserves the six recovered IDs and three unresolved wishes without inventing routes',()=>{
  const registry=JSON.parse(read('assets/world-registry.v1.json')) as {worlds:Array<World & {also?:string[]}>;wishes:Array<{id:string}>};
  for(const id of ['black-mountain','skysea','lyra','infinite-dream','celestial','star-calendar'])expect(registry.worlds.some(w=>w.id===id),id).toBe(true);
  for(const id of ['golden-kingdom','atlantis','eternal-nature']){expect(registry.wishes.some(w=>w.id===id)||registry.worlds.some(w=>w.id===id),id).toBe(true)}
  const maya=registry.worlds.find(w=>w.id==='star-calendar');expect(maya?.also).toContain('Mayan Jungle World, the Maya brief');
  expect(REALMS.filter(w=>w.id==='star-calendar')).toHaveLength(1);expect(REALMS.find(w=>w.id==='star-calendar')?.line).toContain('Mayan Jungle');
  expect(ALL_GATES.find(w=>w.id==='star-calendar')?.line).toContain('Mayan Jungle');
 });
 it.each(['celestial','star-calendar'])('%s has every committed runtime file listed in the realm manifest',id=>{
  const manifest=JSON.parse(read('assets/realms.v1.json')) as {worlds:Record<string,{files:number;list:Record<string,{bytes:number}>}>};
  const pack=manifest.worlds[id];expect(Object.keys(pack.list)).toHaveLength(pack.files);
  for(const [file,meta] of Object.entries(pack.list)){const url=new URL('assets/export/worlds/'+id+'/'+file,root);expect(existsSync(url),file).toBe(true);expect(statSync(url).size,file).toBe(meta.bytes)}
 });
});
