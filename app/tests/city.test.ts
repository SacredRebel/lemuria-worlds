// The Sanctuary city: every door, place and seat is reached on foot, there and back, with the game's own steps; nothing floats and
// nobody ends inside a wall. And the record of the opened doors only ever grows.
import {existsSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {ARRIVE,doors,ground,place,solids,solidsAt,spots,type P2} from '../src/worlds/city/plan';
import {walkTime,wayTo} from '../src/worlds/city/nav';
import {keepers} from '../src/worlds/city/keepers';
import {createMover,LIBRARY,stepMover,towards} from '../src/movement/index.mjs';
import {GESTURES} from '../src/worlds/city/CitySide';
import {cleanDoors,DOORS_KEY,joinDoors,openWorld,openWorlds,readDoors,visitedBefore} from '../src/game/open-doors';
const front=(d:typeof doors[number])=>({x:d.x+Math.sin(d.yaw)*3.9,z:d.z+Math.cos(d.yaw)*3.9}),MIDDLE={x:0,z:11.6};
/** Walks there step by step as a player who is led; returns the seconds, or null when stuck. */
function walk(from:P2,to:P2,run=true){const way=wayTo(from,to);if(!way.length)return null;const m=createMover(from.x,ground(from.x,from.z),from.z,0);let t=0,still=0;
 while(way.length&&t<150){const g=way[0],d=Math.hypot(g.x-m.x,g.z-m.z);if(d<(way.length>1?.9:.35)){way.shift();continue}const p=towards(m,g,{near:.2}) as {x:number;z:number};stepMover(m,{x:p.x,z:p.z,run:run&&way.length>1,sprint:false,crouch:false,jump:false},place,1/30);t+=1/30;still=m.speed<.1?still+1/30:0;if(still>2)return null;
  if(Math.abs(m.y-ground(m.x,m.z,m.y+.3))>.6&&m.mode==='ground')return null;for(const s of solidsAt(m.x,m.z))if(s.bx===undefined&&m.y+1<s.y1&&m.y+1>s.y0&&Math.hypot(m.x-s.x,m.z-s.z)<s.r)return null}
 return way.length?null:t}
describe('the city on foot',()=>{
 it('has ten doors, each with its keeper',()=>{expect(doors).toHaveLength(10);expect(keepers.map(k=>k.id).sort()).toEqual(doors.map(d=>d.id).sort());for(const k of keepers){expect(k.words.lines).toHaveLength(3);for(const l of [...k.words.lines,k.words.again])expect(l.length).toBeLessThan(120)}});
 for(const d of doors)it(`reaches the door to ${d.id} from the middle in under 40 seconds, and comes back`,()=>{const t=walk(MIDDLE,front(d));expect(t).not.toBeNull();expect(t!).toBeLessThan(40);expect(walk(front(d),MIDDLE)).not.toBeNull()});
 for(const s of spots)it(`reaches ${s.name} from the arrival and comes back`,()=>{expect(walk(ARRIVE,s.at)).not.toBeNull();expect(walk(s.at,{x:ARRIVE.x,z:ARRIVE.z})).not.toBeNull()});
 it('keeps the ids of the first Sanctuary',()=>{for(const id of ['sanctuary','market','circle','soil','wisdom','water','workshops','orchard','homesteads'])expect(spots.some(s=>s.id===id)).toBe(true)});
 it('measures a way',()=>{expect(walkTime({x:0,z:0},[{x:0,z:3},{x:4,z:3}],1)).toBeCloseTo(7)});
});
const store=(start:Record<string,string>={})=>{const m=new Map(Object.entries(start));return{getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)},key:(i:number)=>[...m.keys()][i]??null,get length(){return m.size}}};
describe('the opened doors',()=>{
 it('open once and stay open',()=>{const s=store();expect(openWorld('lyra',s,new Date('2026-12-29T00:00:00Z'))).toBe(true);expect(openWorld('lyra',s)).toBe(false);expect(readDoors(s).open.lyra).toBe('2026-12-29T00:00:00.000Z')});
 it('refuse a world there is no door to and broken records',()=>{const s=store({[DOORS_KEY]:'{"v":1,"open":{"nowhere":"2026-12-29T00:00:00Z","skysea":5},"part":{"sacred":-3,"lyra":6}}'});expect(openWorld('sanctuary',s)).toBe(false);expect(readDoors(s)).toEqual({v:1,open:{},part:{lyra:6}});expect(readDoors(store({[DOORS_KEY]:'no'}))).toEqual(cleanDoors(null))});
 it('are joined by adding only',()=>{const a=cleanDoors({open:{lyra:'2026-12-29T00:00:00Z'},part:{sacred:3}}),b=cleanDoors({open:{lyra:'2026-12-28T00:00:00Z',skysea:'2026-12-29T01:00:00Z'},part:{sacred:4}});expect(joinDoors(a,b)).toEqual({v:1,open:{lyra:'2026-12-28T00:00:00Z',skysea:'2026-12-29T01:00:00Z'},part:{sacred:7}})});
 it('count a world visited before there were doors',()=>{const s=store({'lemuria:living-earth:v1:guest':'{}','lemuria:skysea:v1':'{}','lemuria-shared-v1':'{"last":"black-mountain"}'});expect(visitedBefore('guest',s).sort()).toEqual(['black-mountain','living-earth','skysea']);expect(openWorlds('guest',s).has('skysea')).toBe(true);expect(visitedBefore('guest',store())).toEqual([])});
});

describe('the ring path',()=>{
 it('is open all the way round, wide enough for a horse',()=>{const shut:number[]=[];for(let i=0;i<360;i++){const a=i*Math.PI/180;const open=[48.4,49.6,50.8].some(r=>{const x=r*Math.sin(a),z=r*Math.cos(a);return !solids.some(s=>'r'in s&&s.y1>1.3&&s.y0<2.6&&Math.hypot(s.x-x,s.z-z)<s.r+.5)&&Math.abs(ground(x,z,3)-1)<.8});if(!open)shut.push(i)}expect(shut).toEqual([])});
});
describe('the gestures of the city',()=>{
 it('each has a move that exists',()=>{for(const g of GESTURES)expect((LIBRARY as Record<string,{is:string}>)[g.act]?.is==='good'||g.act==='HeartGreeting'||existsSync('../assets/source/moves-2026-12-28/acts/'+g.act+'.move'),g.name).toBe(true)});
});
