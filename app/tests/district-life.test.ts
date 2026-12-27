import {describe,it,expect} from 'vitest';
import {pathNetwork,nearestNode,routeBetween,createPopulation,intention,onRoute,nearbyResidents,WALK_SPEED,LIMITS} from '../src/worlds/living-earth/kit/district-life.mjs';
import type {EarthWorld} from '../src/worlds/living-earth/terrain';
const path=(id:string,x:number,z:number,y=0)=>({id,name:id,half:1.5,points:Array.from({length:13},(_,i)=>[x+i*5,z,y,0]).flat()});
const ways={credit:'fixture',note:'fixture',recorded:[],bridges:[],paths:[path('a',200,0),path('b',260,0),path('isolated',200,30),path('overpass',260,0,5)]};
const world={ways,masterplan:{districts:[{id:'orchards',name:'Orchard',at:{to:{x:200,z:0}},r:60},{id:'conservation',name:'Hold',at:{to:{x:400,z:0}},r:60}]}} as unknown as EarthWorld;
describe('district life',()=>{
 it('uses only connected generator edges',()=>{const g=pathNetwork(ways),a=nearestNode(g,{x:200,z:0},1),b=nearestNode(g,{x:320,z:0},1,g.byPath.get('b'));expect(routeBetween(g,a,b)?.length).toBe(120);expect(routeBetween(g,a,nearestNode(g,{x:200,z:30},1))).toBeNull();expect(routeBetween(g,a,g.byPath.get('overpass')![0])).toBeNull()});
 it('preserves identity, holds and walking speed',()=>{const a=createPopulation(world),b=createPopulation(world);expect(a).toEqual(b);expect(a.residents).toHaveLength(1);expect(a.skipped.some(s=>s.id==='conservation')).toBe(true);const r=a.residents[0];for(let h=0;h<24;h+=.01){const s=intention(r,h),t=intention(r,h+.01);expect(Math.abs(t.distance-s.distance)).toBeLessThanOrEqual(WALK_SPEED*.4+1e-7);expect(onRoute(r.route,s.distance).x).toBe(s.x)}});
 it('bounds loaded bodies and leaves old worlds untouched',()=>{const r=createPopulation(world).residents[0],many=Array.from({length:20},(_,i)=>({...r,id:String(i)}));expect(nearbyResidents(many,12,{x:220,z:0},false)).toHaveLength(LIMITS.low);expect(nearbyResidents(many,12,{x:220,z:0},true)).toHaveLength(LIMITS.high);expect(createPopulation({} as EarthWorld).residents).toEqual([])});
});
