import type {Solid} from '../movement';
import {clue,nextSeal,PRACTICE_MARK,PRACTICE_PLACE,PRACTICE_ROOMS,SHAPES} from '../../masterworks/resonance-practice';
import {placeRecord,readPlaceProgress,encodePlaceProgress,recordVisit,updatePlaceProgress} from '../../../game/place-interactions';

export type SanctuarySite={id:string;name:string;x:number;z:number;pad:number;w:number;d:number;boxes:number[][]};
type Point={x:number;z:number};

// Sample each original oriented box in local coordinates for the land's circle solver.
export function templeSolids(site:SanctuarySite,put:(s:Solid)=>void){
 for(const [x,z,w,d,yaw,bottom,top] of site.boxes){
  if(bottom>1.8||top<.18)continue;
  const c=Math.cos(yaw),s=Math.sin(yaw),r=Math.min(.4,w/2,d/2);
  const nx=Math.ceil((w-2*r)/.32),nz=Math.ceil((d-2*r)/.32);
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
   const u=(w-2*r)*(i/(nx||1)-.5),v=(d-2*r)*(j/(nz||1)-.5);
   put({x:site.x+x+c*u+s*v,z:site.z+z+c*v-s*u,r});
  }
 }
}

// The five actual bowl centres and the gong from L72-06 source/buildings.mjs.
export function instrument(sites:SanctuarySite[]|undefined,p:Point){
 const hall=sites?.find(b=>b.id==='grand-temple');
 if(!hall)return null;
 const x=p.x-hall.x,z=p.z-hall.z;
 if(Math.hypot(x-3.6,z+3.6)>3)return null;
 let best=1.6,index=-1;
 for(let i=0;i<6;i++){
  const b=(i-2)*.8*.9*Math.SQRT1_2;
  const distance=i===5?Math.hypot(x-4.6,z+4.6):Math.hypot(x-3.6-b,z+3.6-b);
  if(distance<best){best=distance;index=i}
 }
 return index<0?null:{kind:'explore' as const,id:'resonance-'+index,
  label:'Play '+(index===5?'gong':index===4?'fifth bowl':SHAPES[index]),
  detail:'Temple of Resonance · Triangle → Hexagon → Circle → Fourfold'};
}

export function strike(scope:string,step:{current:number},index:number,volume:number){
 if(volume>0&&typeof AudioContext!=='undefined'){
  const ctx=new AudioContext(),tone=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;
  tone.frequency.value=[220,277,330,440,554,110][index];
  gain.gain.setValueAtTime(0,t).linearRampToValueAtTime(.18*volume,t+.015).exponentialRampToValueAtTime(.0001,t+2);
  tone.connect(gain).connect(ctx.destination);tone.onended=()=>void ctx.close();tone.start();tone.stop(t+2);
 }
 step.current=nextSeal(step.current,index);
 if(step.current!==4)return clue(step.current);
 step.current=0;
 const ok=updatePlaceProgress(scope,p=>{
  const next=recordVisit(p,PRACTICE_PLACE,{room:PRACTICE_MARK,inside:true},PRACTICE_ROOMS).progress;
  return encodePlaceProgress(next).length<=16384?next:p;
 });
 return ok&&placeRecord(readPlaceProgress(scope),PRACTICE_PLACE)?.rooms.includes(PRACTICE_MARK)?'Resonance seal complete. Fictional practice kept.':'Seal solved. Check save capacity.';
}
