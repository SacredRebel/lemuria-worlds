import {afterEach,expect,it,vi} from 'vitest';
import {openFilm} from '../src/worlds/living-earth/film-hook';

/** The part of the canvas store the hook uses; time steps are worked out as React Three Fiber does with its loop stopped. */
function store(elapsed=0){
 const steps:number[]=[],clock={elapsedTime:elapsed},gl={info:{autoReset:true,reset(){},render:{calls:0,triangles:0},memory:{textures:0,geometries:0},programs:[]},domElement:{toDataURL:()=>'data:'},render(){}};
 const state={clock,gl,setFrameloop(){},advance(t:number){steps.push(t-clock.elapsedTime);clock.elapsedTime=t}};
 return{steps,get:()=>state as never,set:(()=>{}) as never};
}
const args=[{current:{film:null}} as never,{} as never,()=>0] as const;
afterEach(()=>vi.unstubAllGlobals());

it('film time never runs backwards when the effect runs again',async()=>{
 vi.stubGlobal('window',{location:{hostname:'localhost',search:'?film=1'}});
 const s=store(),shut=openFilm(s.get,s.set,...args)!;
 await window.__livingEarthFilm!.step(.1,20);await window.__livingEarthFilm!.frame(1/30);
 shut();expect(window.__livingEarthFilm).toBeUndefined();
 openFilm(s.get,s.set,...args);await window.__livingEarthFilm!.step(.1,3);await window.__livingEarthFilm!.frame(1/30);
 expect(Math.min(...s.steps)).toBeGreaterThan(0);expect(s.steps.at(-2)).toBeCloseTo(.1,6);
});
it('film time carries on from a game that was already running',async()=>{
 vi.stubGlobal('window',{location:{hostname:'localhost',search:'?film=1'}});
 const s=store(7.5);openFilm(s.get,s.set,...args);await window.__livingEarthFilm!.step(.1);expect(s.steps[0]).toBeCloseTo(.1,6);
});
it('film time stays exact when the canvas starts its own stopwatch again',async()=>{
 vi.stubGlobal('window',{location:{hostname:'localhost',search:'?film=1'}});
 const s=store(),clock=(s.get() as unknown as {clock:{elapsedTime:number;running:boolean}}).clock;openFilm(s.get,s.set,...args);
 for(let i=0;i<4;i++){clock.running=true;clock.elapsedTime+=14;await window.__livingEarthFilm!.step(.05)}clock.elapsedTime+=14;await window.__livingEarthFilm!.frame(.05);
 for(const d of s.steps)expect(d).toBeCloseTo(.05,6);expect(clock.running).toBe(false);
});
it('stays shut outside a local film',()=>{
 vi.stubGlobal('window',{location:{hostname:'worlds.lemuria.life',search:'?film=1'}});const s=store();
 expect(openFilm(s.get,s.set,...args)).toBeUndefined();expect(window.__livingEarthFilm).toBeUndefined();
});
