import {describe,expect,it} from 'vitest';
import {standBy} from '../src/worlds/living-earth/arrive';
import {toLocal,toWorld,type Placed} from '../src/worlds/living-earth/terrain';
const house={id:'h',name:'House',x:100,z:50,yaw:.7,w:12,d:8} as unknown as Placed,dry=(buildings:Placed[]=[])=>({world:{buildings},height:()=>0});
describe('being taken to a goal',()=>{
 it('stands on the near side of an open goal, a few steps away',()=>{const s=standBy({x:0,z:0},{x:0,z:200},dry());expect(s.x).toBeCloseTo(0);expect(s.z).toBeCloseTo(4.5);expect(s.to).toEqual({x:0,z:0})});
 it('stands before the door of a building and looks at it',()=>{const s=standBy(toWorld({x:0,z:8},house),{x:0,z:0},dry([house])),q=toLocal(s,house);expect(q.x).toBeCloseTo(0);expect(q.z).toBeCloseTo(13);expect(s.to).toBe(house)});
 it('goes round when a wall or water is in the way',()=>{
  const wall={...house,x:0,z:8,yaw:0} as Placed,s=standBy({x:0,z:0},{x:0,z:200},dry([wall])),q=toLocal(s,wall);expect(Math.abs(q.x)<6.8&&Math.abs(q.z)<4.8).toBe(false);
  const pond={id:'p',name:'p',level:2,ring:[-20,1,20,1,20,40,-20,40]} as never,w=standBy({x:0,z:-5},{x:0,z:200},{world:{buildings:[],waters:[pond]},height:(_:number,z:number)=>z>0?0:3});expect(w.z).toBeLessThan(0)});
});
