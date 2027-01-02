// Lets a local script film the real game one exact frame at a time. It exists only on localhost with ?film=1 in the
// address, so no published copy of the game carries it.
import {useLayoutEffect} from 'react';
import {useThree,type RootState} from '@react-three/fiber';
import type {MutableRefObject} from 'react';
import type {Sim} from './Play';
import type {Action} from './input';
import {Raycaster,Vector3,type PerspectiveCamera} from 'three';
import {finishing} from './render/finishing';
import {decodeShot,sample} from './director';
import {wantedTiles,type Ground} from './terrain';

import {filmingAllowed} from './render/allowed';
export {filmingAllowed};
export type FilmHook={
 /** Time moves only with `step`, `settle` and `frame`: the free-running clock is stopped as soon as the game opens. */
 step:(dt:number,n?:number)=>Promise<void>;
 /** Steps until land and buildings near the camera have arrived, always in whole blocks of steps, so the wind is at the same point every time. */
 settle:(radius?:number)=>Promise<{steps:number;tiles:number;houses:number}>;
 shot:(json:string|null)=>boolean;seek:(t:number)=>void;
 place:(x:number,z:number,yaw:number)=>void;aim:(yaw:number,pitch:number,zoom?:number)=>void;hold:(actions:Action[])=>void;jump:()=>void;
 height:(x:number,z:number)=>number;
 /** Where the walker is now, read from the game's own body. */
 me:()=>{x:number;y:number;z:number;grounded:boolean;arrived:boolean};
 /** Moves time by `n` steps of `dt` without drawing: everything else in the game goes on as usual. */
 run:(dt:number,n:number)=>Promise<void>;
 /** Metres to the nearest thing in front of the camera at second `t` of a shot, so a script can find a lens inside a wall or a tree. */
 clear:(json:string,t:number)=>number;
 /** Moves time by `dt`, draws once and returns that picture. dt 0 draws the same moment again. */
 frame:(dt:number,type?:string,quality?:number)=>Promise<string>;
 /** What the last picture cost: draws and triangles of every pass together, and what is held on the graphics card. */
 info:()=>{draws:number;triangles:number;textures:number;geometries:number;programs:number};
 /** Draws this moment at `width` x `height` native pixels, in overlapping tiles the size of the canvas, and returns a PNG. Nothing is enlarged. */
 still:(width:number,height:number,lens?:Lens)=>Promise<{url:string;width:number;height:number;tiles:number;tile:[number,number]}>;
};
 /** A lens with a real opening. Every sample is the whole picture drawn again from another point of the glass, all of them aimed at the same
 * plane, and the samples are averaged as light: near and far soften as they do behind glass, with nothing smeared over an edge, and edges
 * are smoothed `samples` times over. Only for stills and films; no machine has time for it in play. */
export type Lens={/** Focal length over opening, as a photographer writes it: 2.8 is shallow, 11 is deep. */stop:number;/** Metres from the eye to what is sharp. */focus:number;samples:number};
/** Height of a full-frame negative, metres. The angle of view says how long the lens must be to give it. */
const NEGATIVE=.024;
/** Radius of the opening in metres. */
export const opening=(l:Pick<Lens,'stop'>,fov:number)=>NEGATIVE/2/Math.tan(fov*Math.PI/360)/l.stop/2;
/** Sample `i` of `n`: a point of the glass (radius 1) and a place inside the pixel (-.5 to .5). Spread evenly for any n, the same every time. */
export function glassAt(i:number,n:number){const a=i*2.399963229728653,r=Math.sqrt((i+.5)/n),f=(v:number)=>v-Math.floor(v);return{x:Math.cos(a)*r,y:Math.sin(a)*r,u:f((i+.5)*.7548776662466927)-.5,v:f((i+.5)*.5698402909980532)-.5}}
/** Moves the eye by (x, y) metres across the glass and turns the picture's frame so that the plane `focus` metres away stays where it was. */
export function throughGlass(cam:PerspectiveCamera,x:number,y:number,focus:number,u=0,v=0,w=1,h=1){
 const e=cam.projectionMatrix.elements;e[8]-=e[0]*x/focus-2*u/w;e[9]-=e[5]*y/focus-2*v/h;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
 cam.translateX(x);cam.translateY(y);cam.updateMatrixWorld();
}
declare global{interface Window{__livingEarthFilm?:FilmHook}}
const turn=()=>new Promise<void>(r=>setTimeout(r,0));

type Store=Pick<RootState,'get'|'set'>;
/** Opens the hook for one canvas; the answer shuts it again. */
export function openFilm(get:Store['get'],set:Store['set'],sim:MutableRefObject<Sim>,ground:Ground,houses:()=>number){
  if(!filmingAllowed(window.location))return;
  // The effect can run again on the same canvas, whose own clock has moved on. Starting from 0 made the next step negative
  // and left the body stuck in its landing pose, so time carries on from where the canvas is.
  let clock=get().clock.elapsedTime;
  // The canvas component puts its own loop back whenever the page draws; the empty setter keeps it stopped.
  get().setFrameloop('never');set({setFrameloop:()=>{}});
  // The canvas also has a stopwatch of its own. Whoever starts it again (a resize, a new panel) would add real time to film
  // time and turn every step negative, so it is stopped and put back to the last film moment before each step.
  const tick=(dt:number)=>{const c=get().clock;c.running=false;c.autoStart=false;c.elapsedTime=clock;clock+=dt;get().advance(clock,true)};
  const step=async(dt:number,n=1)=>{for(let i=0;i<n;i++){tick(dt);await turn();await turn()}};
  // Counted over all passes of a frame: shadows, sky, mirror and finishing, not only the last.
  const gl0=get().gl;gl0.info.autoReset=false;let cost={draws:0,triangles:0};
  const draw=(dt=0)=>{gl0.info.reset();tick(dt);cost={draws:gl0.info.render.calls,triangles:gl0.info.render.triangles}};
  window.__livingEarthFilm={
   info:()=>({...cost,textures:gl0.info.memory.textures,geometries:gl0.info.memory.geometries,programs:gl0.info.programs?.length??0}),
   still:async(width,height,lens)=>{
     if(lens&&!(lens.stop>0&&lens.focus>.05&&lens.samples>=1))throw Error('A lens needs a stop, a distance and at least one sample');const n=lens?Math.round(lens.samples):1,linear=Float32Array.from({length:256},(_,i)=>{const q=i/255;return q<=.04045?q/12.92:((q+.055)/1.055)**2.4}),shown=(q:number)=>255*(q<=.0031308?q*12.92:1.055*q**(1/2.4)-.055);
     const cam=get().camera as PerspectiveCamera,el=gl0.domElement,w=el.width,h=el.height,edge=Math.round(w*.05),edgeY=Math.round(h*.05),iw=w-edge*2,ih=h-edgeY*2,to=document.createElement('canvas');to.width=width;to.height=height;const pen=to.getContext('2d')!;let tiles=0;
     if(Math.abs(w/h-width/height)>.01)throw Error('The canvas must have the shape of the still');
     // Exposure is read from the whole view once and then held, so every tile is exposed alike.
     for(let i=0;i<3;i++){draw();await turn()}if(finishing.air)finishing.air.held=true;
     try{for(let y=0;y<height;y+=ih)for(let x=0;x<width;x+=iw){cam.setViewOffset(width,height,x-edge,y-edgeY,w,h);draw();
       if(!lens){draw();pen.drawImage(el,edge,edgeY,iw,ih,x,y,iw,ih)}
       else{const pad=document.createElement('canvas');pad.width=iw;pad.height=ih;const p=pad.getContext('2d',{willReadFrequently:true})!,sum=new Float32Array(iw*ih*3),r=opening(lens,cam.fov);let one=p.createImageData(1,1);
        for(let i=0;i<n;i++){const g=glassAt(i,n);finishing.lens=c=>throughGlass(c,g.x*r,g.y*r,lens.focus,g.u,g.v,w,h);try{draw()}finally{finishing.lens=null;cam.updateProjectionMatrix()}
         p.drawImage(el,edge,edgeY,iw,ih,0,0,iw,ih);one=p.getImageData(0,0,iw,ih);for(let a=0,b=0;a<sum.length;a+=3,b+=4){sum[a]+=linear[one.data[b]];sum[a+1]+=linear[one.data[b+1]];sum[a+2]+=linear[one.data[b+2]]}await turn()}
        for(let a=0,b=0;a<sum.length;a+=3,b+=4)for(let k=0;k<3;k++)one.data[b+k]=shown(sum[a+k]/n);p.putImageData(one,0,0);pen.drawImage(pad,x,y)}
       tiles++;await turn()}}
     finally{cam.clearViewOffset();if(finishing.air)finishing.air.held=false}
     const blob=await new Promise<Blob|null>(r=>to.toBlob(r,'image/png'));if(!blob)throw Error('No picture');
     return{url:await new Promise<string>(r=>{const f=new FileReader();f.onload=()=>r(String(f.result));f.readAsDataURL(blob)}),width,height,tiles,tile:[w,h]}},
   step,
   // While land arrives nobody looks: the game runs on, but the scene itself is not drawn.
   settle:async(radius=600)=>{const real=gl0.render;gl0.render=()=>undefined;finishing.idle=true;try{let steps=0,calm=0,last='';for(;;){
     await step(.35);steps++;await new Promise(r=>setTimeout(r,25));
     const c=(sim.current.film&&sim.current.focus)||sim.current.walker.body,ok=(Boolean(sim.current.film)||sim.current.arrived)&&wantedTiles(ground.world,c.x,c.z,radius).every(k=>ground.has(k)),now=ground.loaded+'/'+houses();
     calm=ok&&now===last?calm+1:0;last=now;if(steps%48===0&&calm>=16)return{steps,tiles:ground.loaded,houses:houses()};
     if(steps>=960)throw Error('The land did not finish loading: '+now)}}finally{gl0.render=real;finishing.idle=false}},
   shot:json=>{if(json===null){sim.current.film=null;return true}const s=decodeShot(json);if(!s)return false;sim.current.film={shot:s,t:0,playing:false};return true},
   seek:t=>{if(sim.current.film)sim.current.film={...sim.current.film,t,playing:false}},
   place:(x,z,yaw)=>{sim.current.goto={x,z,yaw};sim.current.arrived=false},
   aim:(yaw,pitch,zoom)=>{sim.current.yaw=yaw;sim.current.pitch=pitch;if(zoom)sim.current.zoom=zoom},
   hold:a=>{sim.current.held.clear();for(const q of a)sim.current.held.add(q)},jump:()=>{sim.current.jump=true},
   height:(x,z)=>ground.height(x,z),
   me:()=>{const s=sim.current,b=s.walker.body;return{x:b.x,y:b.y,z:b.z,grounded:b.grounded,arrived:s.arrived}},
   run:async(dt,n)=>{const real=gl0.render;gl0.render=()=>undefined;finishing.idle=true;try{for(let i=0;i<n;i++){tick(dt);await turn()}}finally{gl0.render=real;finishing.idle=false}},
   clear:(json,t)=>{const s=decodeShot(json);if(!s)return 0;const f=sample(s,t),eye=new Vector3(f.eye.x,f.eye.y,f.eye.z),to=new Vector3(f.look.x,f.look.y,f.look.z).sub(eye).normalize(),side=new Vector3(-to.z,0,to.x).normalize(),up=new Vector3().crossVectors(side,to),k=Math.tan(f.fov*Math.PI/360);
     let near=f.eye.y-ground.height(f.eye.x,f.eye.z);for(const[a,b]of[[0,0],[1.4,.8],[-1.4,.8],[1.4,-.8],[-1.4,-.8]]){const hit=new Raycaster(eye,to.clone().addScaledVector(side,a*k).addScaledVector(up,b*k).normalize(),.05,3).intersectObjects(get().scene.children,true)[0];if(hit)near=Math.min(near,hit.distance)}return near},
   // Read in the same turn as the draw, while the picture is still in the buffer.
   frame:async(dt,type='image/png',quality)=>{draw(dt);const url=get().gl.domElement.toDataURL(type,quality);await turn();await turn();return url},
  };
  return()=>{gl0.info.autoReset=true;delete window.__livingEarthFilm};
}

export function useFilmHook(sim:MutableRefObject<Sim>,ground:Ground,houses:()=>number){
 const get=useThree(s=>s.get),set=useThree(s=>s.set);
 useLayoutEffect(()=>openFilm(get,set,sim,ground,houses),[get,set,sim,ground]);// eslint-disable-line react-hooks/exhaustive-deps -- `houses` reads a ref
}
