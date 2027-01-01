import {describe,expect,it} from 'vitest';
import {packMine,packMoves,readFromGame,readFromRoom,readMine,readMoves,ROOM_PROTOCOL,WAYS_ABOUT,type Body} from '../src/multiplayer/shared/wire';
import {MOVES,moveName,moveNumber} from '../src/multiplayer/shared/moves';
import {LIBRARY} from '../src/movement/library';
const t=1_800_000_123_456,b:Body={x:-123.45,y:12.3,z:7999.99,yaw:-3.1,turns:-2,speed:9.4,act:'run',ride:'horse',carry:true,move:194,since:t-1230};
describe('positions on the wire',()=>{
 it('arrive as they were sent, in few bytes',()=>{const a=packMine(b,t,7),r=readMine(a,t+300)!;expect(a.length).toBeLessThanOrEqual(26);expect(r).toMatchObject({t,stage:7});for(const k of['x','y','z','yaw','speed','since'] as const)expect(r.b[k]).toBeCloseTo(b[k],1);expect(r.b).toMatchObject({turns:-2,act:'run',ride:'horse',carry:true,move:194});
  const m=readMoves(packMoves([{...b,i:3,t:t-80},{...b,move:0,i:200,t:t-16}],t),t+40)!;expect(m.list.map(x=>[x.i,x.t,x.move])).toEqual([[3,t-80,194],[200,t-16,0]])});
 it('a clock that turns over in between is put back',()=>{for(const at of[4294967296*419,4294967296*419-5]){expect(readMine(packMine(b,at,0),at+20)!.t).toBe(at);expect(readMine(packMine(b,at,0),at-20)!.t).toBe(at)}});
 it('anything that does not fit is dropped',()=>{const a=packMine(b,t,7);expect(readMine(a.slice(0,-1),t)).toBeNull();expect(readMine(new Uint8Array([...a,0]),t)).toBeNull();for(const[i,v]of[[0,9],[1,9],[20,255],[21,128]])expect(readMine(a.map((x,k)=>k===i?v:x),t)).toBeNull();
  let read=0;for(let n=0;n<20000;n++){const r=readMine(new Uint8Array(n%40).map(()=>Math.random()*256),t);if(r)read++}expect(read).toBeLessThan(5)});
 it('every way of getting about has a number',()=>expect(WAYS_ABOUT.length).toBeLessThanOrEqual(16));
});
describe('words on the wire',()=>{
 it('reads only what it knows, exactly',()=>{expect(readFromGame('{"type":"ping","t":1}')).toEqual({type:'ping',t:1});for(const s of['{"type":"ping","t":1,"x":2}','{"type":"ask","n":1,"action":"create","data":{}}','[]','null','{','{"type":"wish","id":"w","thing":"x:y","wish":1}','{"type":"place","stage":300,"place":"earth","x":1,"y":1,"z":1,"yaw":0,"travel":true}'])expect(readFromGame(s)).toBeNull();expect(readFromRoom('{"type":"thing","id":"x:y"}')).toBeNull()});
 it('a game of another version is heard well enough to be told to reload',()=>expect(readFromGame(JSON.stringify({type:'hello',v:ROOM_PROTOCOL+1,future:true}))).toEqual({type:'hello',v:ROOM_PROTOCOL+1}));
});
describe('the recorded moves',()=>{
 it('are the movement kit’s own list, in its order: a number never changes its meaning',()=>expect([...MOVES]).toEqual(Object.keys(LIBRARY)));
 it('an unknown number is a normal stand',()=>{expect(moveName(0)).toBeNull();expect(moveName(60000)).toBeNull();for(const n of MOVES)expect(moveName(moveNumber(n))).toBe(n)});
});
