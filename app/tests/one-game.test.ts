// One continuous game: every world leads back to the Sanctuary one came from, and no door closes again.
import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {openWorld,openWorlds} from '../src/game/open-doors';
import {lyraSide} from '../src/worlds/lyra/LyraSide';
import {celestialSide} from '../src/worlds/celestial/CelestialSide';
import {starSide} from '../src/worlds/star-calendar/StarSide';
const text=(f:string)=>readFileSync(new URL('../src/'+f,import.meta.url),'utf8');
const store=(had:Record<string,string>={})=>{const m=new Map(Object.entries(had));return{getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)},key:(i:number)=>[...m.keys()][i]??null,get length(){return m.size}}};
/** A game that answers everything: only which ways out stand in the menu is asked here. */
const any:unknown=new Proxy(function(){},{get:(_,k)=>k===Symbol.toPrimitive?()=>0:k===Symbol.iterator?function*(){}:k==='length'?0:any,apply:()=>any});
describe('the way back',()=>{
 const sides={lyra:(gate:boolean)=>lyraSide(any as never,()=>{},gate),celestial:(gate:boolean)=>celestialSide(any as never,()=>{},false,gate),star:(gate:boolean)=>starSide(any as never,()=>{},false,gate)};
 for(const[id,side]of Object.entries(sides))it(`${id}: the gate in Living Earth is offered only to whoever came through it`,()=>{const out=(gate:boolean)=>(side(gate).rows?.['map/travel']??[]).filter(r=>/Living Earth/.test(r.line??'')).length;expect(out(true)).toBe(1);expect(out(false)).toBe(0)});
 it('the shared menu offers the Sanctuary in every world',()=>expect(text('game/new-menu/GameShell.tsx')).toMatch(/worldId!==HOME\?\[\{id:'to-sanctuary'/));
 it('leaving without a gate leads to the Sanctuary, never into another closed world',()=>{expect(text('worlds/lyra/Lyra.tsx')).toContain("go('/sanctuary?door=lyra')");expect(text('worlds/skysea/Skysea.tsx')).toContain("go('/sanctuary?door=skysea')");for(const f of['celestial/Celestial','star-calendar/StarCalendar'])expect(text('worlds/'+f+'.tsx')).toContain(":go('/sanctuary')")});
 it('houses entered from the first Sanctuary lead back into it',()=>{for(const f of['residences/FoundersCollection','village/LemuriaVillage'])expect(text('worlds/'+f+'.tsx')).toContain('/sanctuary/village?resume=village')});
});
it('the door to Black Mountain stays open when another world becomes the last one',()=>{
 const s=store({'lemuria-shared-v1':'{"last":"black-mountain"}'});expect(openWorlds('one-game',s).has('black-mountain')).toBe(true);
 for(const id of openWorlds('one-game',s))openWorld(id,s);s.setItem('lemuria-shared-v1','{"last":"skysea"}');
 expect(JSON.parse(s.getItem('lemuria-doors-v1')!).open['black-mountain']).toBeTruthy();
 expect(text('game/new-menu/GameShell.tsx')).toContain('for(const id of openWorlds(scope))openWorld(id)');
});
