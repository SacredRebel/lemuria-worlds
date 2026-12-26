import {describe,expect,it} from 'vitest';
import {REALMS,type Walk} from '../src/worlds/lyra/plan';
import {INK,capitalSheet,gatesOf,realmSheet,riverZ,type Sheet} from '../src/worlds/lyra/map';
import {CITY,wayTo} from '../src/worlds/lyra/city';
const at=(s:Sheet,x:number,z:number)=>{const i=(Math.floor((z-s.z0)/s.cell)*s.w+Math.floor((x-s.x0)/s.cell))*4;return'#'+[0,1,2].map(k=>s.rgba[i+k].toString(16).padStart(2,'0')).join('')};
describe('the round map of Lyra',()=>{
 it('draws a small capital: river, bridge, street wall and hall',()=>{
  // 80 x 80 metres of floor, a building in the middle of the south side, a bridge at x = 0, and nothing to stand on at the edge.
  const floor=(x:number,z:number):number[]=>{if(Math.abs(x)>38||z<0||z>78)return[];if(Math.abs(z-riverZ(x))<12.5)return Math.abs(x)<3?[1]:[];if(x>10&&x<20&&z>58&&z<68)return[];return[0]};
  const plan={walk:{x0:-40,z0:0,nx:160,nz:160,cell:.5,low:-16,extra:0,rooms:[[-20,0,58,-10,4,68]]}} as never,s=capitalSheet(plan,{floors:floor} as unknown as Walk,null);
  expect([s.w,s.h]).toEqual([80,80]);expect(at(s,20,riverZ(20))).toBe(INK.water);expect(at(s,0,36)).toBe(INK.street);expect(at(s,15,63)).toBe(INK.wall);expect(at(s,-15,63)).toBe(INK.hall);expect(at(s,30,70)).toBe(INK.sand);expect(at(s,-39.5,70)).toBe(INK.dune);
 });
 it('draws every smaller world with land, a rim and its gate on land',()=>{for(const r of REALMS)if(r!=='aurelia'){const s=realmSheet(r,[]),[g]=gatesOf(r,{x:0,z:0},{x:0,z:0}),edge=at(s,s.x0+1,s.z0+1);expect([INK.night,INK.deep]).toContain(edge);expect(at(s,g.x,g.z)).not.toBe(edge);expect(new Set(s.rgba).size).toBeGreaterThan(5)}});
});
it('says how far and which way a place of the capital lies',()=>{expect(new Set(CITY.map(c=>c.id)).size).toBe(CITY.length);const o={x:0,z:0};expect(wayTo(o,{x:0,z:-100})).toBe('100 m, north');expect(wayTo(o,{x:50,z:0})).toBe('50 m, east');expect(wayTo(o,{x:-71,z:71})).toBe('100 m, south-west');expect(wayTo(o,{x:3,z:3})).toBe('Here')});
