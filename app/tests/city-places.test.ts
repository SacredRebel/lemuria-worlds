import {describe,it,expect} from 'vitest';
import {BY_EAGLE,BY_HORSE,EAGLE,HORSE} from '../src/worlds/city/tasks';
import {WAIT,shutWord,doorReady,readyDoor} from '../src/worlds/city/welcome';
import {doors,ground,solidsAt} from '../src/worlds/city/plan';
import {wayTo} from '../src/worlds/city/nav';
import {layout,cleanButtons} from '../src/menu/thumbs.mjs';
const free=(x:number,z:number)=>{const y=ground(x,z,5);return solidsAt(x,z).every((q:any)=>{if(y+1.7<q.y0||y+.3>q.y1)return true;const ex=(q.bx??q.x)-q.x,ez=(q.bz??q.z)-q.z,t=Math.max(0,Math.min(1,((x-q.x)*ex+(z-q.z)*ez)/(ex*ex+ez*ez||1)));return Math.hypot(x-q.x-ex*t,z-q.z-ez*t)>q.r+.3})};
describe('where the city leads somebody',()=>{
 it('beside the horse and the eagle, near enough to get on and never into the animal',()=>{for(const[at,o,min,max]of[[BY_HORSE,HORSE,1.1,2.3],[BY_EAGLE,EAGLE,1.6,3.2]] as const){const d=Math.hypot(at.x-o.x,at.z-o.z);expect(d).toBeGreaterThan(min);expect(d).toBeLessThan(max);expect(free(at.x,at.z)).toBe(true);const way=wayTo({x:0,z:60},at);expect(way.length).toBeGreaterThan(0);const e=way[way.length-1];expect(Math.hypot(e.x-at.x,e.z-at.z)).toBeLessThan(.6)}});
 it('Elowen waits beside every door where she can stand, not before the view of whoever talks to the keeper',()=>{for(const d of doors){const[a,b]=WAIT,s=Math.sin(d.yaw),c=Math.cos(d.yaw),x=d.x+s*a+c*b,z=d.z+c*a-s*b;expect([d.id,free(x,z),wayTo({x:0,z:60},{x,z}).length>0]).toEqual([d.id,true,true]);expect(a).toBeLessThan(4.75)}});
 it('a closed door says who opens it, and an opened one is remembered until somebody goes through',()=>{const m=new Map<string,string>(),box={getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>void m.set(k,v)};expect(shutWord({id:'skysea'},'Fly the eagle')).toBe('The door to Skysea is still closed. Alis stands beside it and opens it: fly the eagle.');expect(readyDoor(box)).toBe(null);doorReady('skysea',box);expect(readyDoor(box)).toBe('skysea');doorReady(null,box);expect(readyDoor(box)).toBe(null)});
 it('no thumb button can cover Menu, wherever it was put',()=>{for(const[w,h,menu]of[[390,844,108],[844,390,122]])for(const size of[1,1.3]){const at=layout({w,h,menu,thumbs:['run','jump'],tools:['map','bag','view','rest'],kept:cleanButtons({size,at:{tall:{jump:[900,30],view:[780,10]},wide:{jump:[930,60],view:[880,40]}}})});for(const id of['jump','view'])expect([id,at[id].y-at[id].d/2>=62||at[id].x+at[id].d/2<=w-menu-4]).toEqual([id,true])}});
});
