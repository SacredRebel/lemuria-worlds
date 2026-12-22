// Lets a local script film the real game one exact frame at a time. It exists only on localhost with ?film=1 in the
// address, so no published copy of the game carries it.
import {useLayoutEffect} from 'react';
import {useThree} from '@react-three/fiber';
import type {MutableRefObject} from 'react';
import type {Sim} from './Play';
import type {Action} from './input';
import {Raycaster,Vector3} from 'three';
import {decodeShot,sample} from './director';
import {wantedTiles,type Ground} from './terrain';

export const filmingAllowed=(l:Pick<Location,'hostname'|'search'>)=>(l.hostname==='localhost'||l.hostname==='127.0.0.1')&&new URLSearchParams(l.search).get('film')==='1';
export type FilmHook={
 /** Time moves only with `step`, `settle` and `frame`: the free-running clock is stopped as soon as the game opens. */
 step:(dt:number,n?:number)=>Promise<void>;
 /** Steps until land and buildings near the camera have arrived, always in whole blocks of steps, so the wind is at the same point every time. */
 settle:(radius?:number)=>Promise<{steps:number;tiles:number;houses:number}>;
 shot:(json:string|null)=>boolean;seek:(t:number)=>void;
 place:(x:number,z:number,yaw:number)=>void;aim:(yaw:number,pitch:number,zoom?:number)=>void;hold:(actions:Action[])=>void;jump:()=>void;
 height:(x:number,z:number)=>number;
 /** Metres to the nearest thing in front of the camera at second `t` of a shot, so a script can find a lens inside a wall or a tree. */
 clear:(json:string,t:number)=>number;
 /** Moves time by `dt`, draws once and returns that picture. dt 0 draws the same moment again. */
 frame:(dt:number,type?:string,quality?:number)=>Promise<string>;
};
declare global{interface Window{__livingEarthFilm?:FilmHook}}
const turn=()=>new Promise<void>(r=>setTimeout(r,0));

export function useFilmHook(sim:MutableRefObject<Sim>,ground:Ground,houses:()=>number){
 const get=useThree(s=>s.get),set=useThree(s=>s.set);
 useLayoutEffect(()=>{
  if(!filmingAllowed(window.location))return;let clock=0;
  // The canvas component puts its own loop back whenever the page draws; the empty setter keeps it stopped.
  get().setFrameloop('never');set({setFrameloop:()=>{}});
  const step=async(dt:number,n=1)=>{for(let i=0;i<n;i++){clock+=dt;get().advance(clock,true);await turn();await turn()}};
  window.__livingEarthFilm={
   step,
   settle:async(radius=600)=>{let steps=0,calm=0,last='';for(;;){
     await step(.35);steps++;await new Promise(r=>setTimeout(r,25));
     const c=(sim.current.film&&sim.current.focus)||sim.current.walker.body,ok=(Boolean(sim.current.film)||sim.current.arrived)&&wantedTiles(ground.world,c.x,c.z,radius).every(k=>ground.has(k)),now=ground.loaded+'/'+houses();
     calm=ok&&now===last?calm+1:0;last=now;if(steps%48===0&&calm>=16)return{steps,tiles:ground.loaded,houses:houses()};
     if(steps>=960)throw Error('The land did not finish loading: '+now)}},
   shot:json=>{if(json===null){sim.current.film=null;return true}const s=decodeShot(json);if(!s)return false;sim.current.film={shot:s,t:0,playing:false};return true},
   seek:t=>{if(sim.current.film)sim.current.film={...sim.current.film,t,playing:false}},
   place:(x,z,yaw)=>{sim.current.goto={x,z,yaw};sim.current.arrived=false},
   aim:(yaw,pitch,zoom)=>{sim.current.yaw=yaw;sim.current.pitch=pitch;if(zoom)sim.current.zoom=zoom},
   hold:a=>{sim.current.held.clear();for(const q of a)sim.current.held.add(q)},jump:()=>{sim.current.jump=true},
   height:(x,z)=>ground.height(x,z),
   clear:(json,t)=>{const s=decodeShot(json);if(!s)return 0;const f=sample(s,t),eye=new Vector3(f.eye.x,f.eye.y,f.eye.z),to=new Vector3(f.look.x,f.look.y,f.look.z).sub(eye).normalize(),side=new Vector3(-to.z,0,to.x).normalize(),up=new Vector3().crossVectors(side,to),k=Math.tan(f.fov*Math.PI/360);
     let near=f.eye.y-ground.height(f.eye.x,f.eye.z);for(const[a,b]of[[0,0],[1.4,.8],[-1.4,.8],[1.4,-.8],[-1.4,-.8]]){const hit=new Raycaster(eye,to.clone().addScaledVector(side,a*k).addScaledVector(up,b*k).normalize(),.05,3).intersectObjects(get().scene.children,true)[0];if(hit)near=Math.min(near,hit.distance)}return near},
   // Read in the same turn as the draw, while the picture is still in the buffer.
   frame:async(dt,type='image/png',quality)=>{clock+=dt;get().advance(clock,true);const url=get().gl.domElement.toDataURL(type,quality);await turn();await turn();return url},
  };
  return()=>{delete window.__livingEarthFilm};
 },[get,set,sim,ground]);// eslint-disable-line react-hooks/exhaustive-deps -- `houses` reads a ref
}
