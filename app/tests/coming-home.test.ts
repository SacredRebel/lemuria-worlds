// What Elowen does, played with the city's own code and no picture: a greeting once, one idea at every homecoming, and no waiting.
import {beforeEach,describe,expect,it,vi} from 'vitest';
import {Group} from 'three';
import {createMover} from '../src/movement/index.mjs';
import {ARRIVE,doorOf,ground} from '../src/worlds/city/plan';
const nothing=vi.hoisted(()=>class{group={isObject3D:true,parent:null,add(){},removeFromParent(){},dispatchEvent(){}};mounts=null;on=null;joined=null;constructor(..._:unknown[]){}});
vi.mock('../src/worlds/city/veil',()=>({Veils:class extends nothing{set(){}tick(){}},WIDE:1,inArch:()=>({beside:9,ahead:9})}));
vi.mock('../src/worlds/city/garden',()=>({Garden:nothing}));vi.mock('../src/worlds/city/mounts',()=>({Mounts:nothing}));vi.mock('../src/worlds/city/folk',()=>({Folk:nothing}));vi.mock('../src/worlds/city/wings',()=>({Wings:nothing}));
vi.mock('../src/worlds/city/own-tree',()=>({OwnTree:class extends nothing{show(){}}}));vi.mock('../src/worlds/city/sound',()=>({CitySound:nothing}));
import {Life} from '../src/worlds/city/life';
const disk=new Map<string,string>();
beforeEach(()=>{disk.clear();vi.stubGlobal('window',{localStorage:{getItem:(k:string)=>disk.get(k)??null,setItem:(k:string,v:string)=>{disk.set(k,v)},key:(i:number)=>[...disk.keys()][i]??null,get length(){return disk.size}},setTimeout:()=>0,location:{pathname:'/sanctuary'}});vi.stubGlobal('localStorage',(globalThis as unknown as {window:{localStorage:Storage}}).window.localStorage)});
const opened=(...ids:string[])=>disk.set('lemuria-doors-v1',JSON.stringify({v:1,open:Object.fromEntries(ids.map(i=>[i,'2026-12-29T00:00:00.000Z'])),part:{}}));
function city(at:{x:number;z:number;yaw:number},since=9){
 const said:string[]=[],play={mover:createMover(at.x,ground(at.x,at.z),at.z,at.yaw),since,goal:'',way:[],drive:{}},group=new Group();
 const life=new Life({play,group,shadow:false,phone:false,scope:'guest',enter:()=>{},menu:()=>({say:(t:string)=>said.push(t),hud(){}}),still:()=>false,lead:()=>{},body:()=>null} as never);
 const inner=life as unknown as {guide:{body:unknown;way:unknown[];tick:unknown};walkGuide:(dt:number)=>void;t:number;said:{goal:{name:string};until?:()=>boolean}|null;through:boolean;refresh:()=>void};inner.guide.body={breathe(){}};
 return{life,inner,play,said,run:(s:number)=>{for(let t=0;t<s;t+=.1){inner.t+=.1;inner.walkGuide(.1);if(inner.said?.until?.())inner.said=null}}};
}
const out=(id:string)=>{const d=doorOf(id)!;return{x:d.x+Math.sin(d.yaw)*4.6,z:d.z+Math.cos(d.yaw)*4.6,yaw:d.yaw}};
describe('coming home',()=>{
 it('a new player is greeted and led to the first keeper',()=>{const c=city(ARRIVE);c.run(.5);(c.inner.guide as unknown as {m:{x:number;z:number}}).m.x=ARRIVE.x;(c.inner.guide as unknown as {m:{x:number;z:number}}).m.z=ARRIVE.z-3;c.run(8);expect(c.said[0]).toMatch(/^Welcome to the Sanctuary/);expect(c.inner.said!.goal.name).toBe('Follow Elowen');expect(disk.get('lemuria-city-met-v1')).toBe('1')});
 it('out of a world: one idea, not the world one comes from, and said once',()=>{disk.set('lemuria-city-met-v1','1');opened('living-earth','skysea');const c=city(out('skysea'));c.run(5);expect(c.said).toHaveLength(1);expect(c.said[0]).toMatch(/^Welcome home\. .*Black Mountain/);expect(c.inner.said!.goal.name).toContain('Black Mountain');c.run(90);expect(c.said).toHaveLength(1);expect(c.inner.said).toBeNull()});
 it('the next time home she names the next one',()=>{disk.set('lemuria-city-met-v1','1');opened('living-earth','black-mountain');const c=city(out('black-mountain'));c.run(3);expect(c.said[0]).toMatch(/Skysea/)});
 it('first time here, by way of Black Mountain: greeted, then the idea',()=>{opened('black-mountain','living-earth');const c=city(out('black-mountain'));c.run(1);const g=(c.inner.guide as unknown as {m:{x:number;z:number}}).m;g.x=c.play.mover.x+2;g.z=c.play.mover.z;c.run(8);expect(c.said[0]).toMatch(/^Welcome to the Sanctuary/);expect(c.said[1]).toMatch(/Skysea/)});
 it('closing the menu is no homecoming',()=>{disk.set('lemuria-city-met-v1','1');const c=city(ARRIVE);c.run(3);c.inner.refresh();c.run(5);expect(c.said).toHaveLength(1);c.inner.through=true;c.inner.refresh();c.run(5);expect(c.said).toHaveLength(2)});
 it('whoever is on the way to a keeper is left alone',()=>{disk.set('lemuria-city-met-v1','1');const c=city(out('black-mountain'));c.play.goal='the keeper of Skysea';c.run(5);c.play.goal='';c.run(5);expect(c.said).toHaveLength(0)});
 it('with every door open she says nothing',()=>{disk.set('lemuria-city-met-v1','1');opened('living-earth','black-mountain','skysea','lyra','infinite-dream','seven-worlds','masterworks','sacred','residences');const c=city(ARRIVE);c.run(5);expect(c.said).toHaveLength(0)});
});
