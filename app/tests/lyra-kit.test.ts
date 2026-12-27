import {describe,expect,it} from 'vitest';
import {createMover,stepMover,TABLE} from '../src/movement/index.mjs';
import {floorFor} from '../src/worlds/lyra/kit-floor';
import {ARRIVE,Land,REALMS,rise,type RealmId} from '../src/worlds/lyra/plan';

describe('the Lyran worlds on the movement kit',()=>{
 for(const id of REALMS.filter((r):r is Exclude<RealmId,'aurelia'>=>r!=='aurelia'))it(id+': a walk in every direction keeps to the ground, never falls through and never leaves the world',()=>{
  const g=new Land(id);let went=0;
  for(let a=0;a<16;a++){const me={y:rise(id,ARRIVE.x,ARRIVE.z)},{under}=floorFor(()=>g,me),m=createMover(ARRIVE.x,me.y,ARRIVE.z,0),x=Math.sin(a/16*6.283),z=Math.cos(a/16*6.283);let air=0;
   for(let i=0;i<20*30;i++){const was={x:m.x,y:m.y,z:m.z};stepMover(m,{x,z,sprint:a%2===0,run:true,jump:i%90===45},under,1/30);me.y=g.floor(m.x,m.z,me.y)??me.y;
    air=m.mode==='air'?air+1:0;expect(air,id+' lands again').toBeLessThan(60);expect(m.y).toBeGreaterThan(me.y-.01);expect(m.y-me.y).toBeLessThan(TABLE.jump+1.2);expect(Math.hypot(m.x-was.x,m.z-was.z)).toBeLessThan(.35);if(m.mode==='ground')expect(Math.abs(m.y-rise(id,m.x,m.z))).toBeLessThan(.02)}
   went=Math.max(went,Math.hypot(m.x-ARRIVE.x,m.z-ARRIVE.z))}
  expect(went,id+' is wide enough to walk').toBeGreaterThan(9);
 });
});
