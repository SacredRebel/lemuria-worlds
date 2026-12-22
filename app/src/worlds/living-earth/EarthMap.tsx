// The map: the recorded ground shaded from its own heights, the village, the proposed areas and the player. No
// photograph, parcel or coordinate is shown.
import {useEffect,useRef} from 'react';
import type {Ground} from './terrain';
export type Pin={id:string;x:number;z:number;label:string;kind:'you'|'goal'|'area'|'found'|'place'};
export function EarthMap({ground,pins,yaw}:{ground:Ground;pins:readonly Pin[];yaw:number}){
 const canvas=useRef<HTMLCanvasElement>(null),{grid:g,overview:o}=ground.world,w=(g.cols-1)*g.cell,h=(g.rows-1)*g.cell;
 useEffect(()=>{
  const c=canvas.current,x=c?.getContext('2d');if(!c||!x)return;c.width=o.cols*3;c.height=o.rows*3;const img=x.createImageData(c.width,c.height),sx=w/c.width,sz=h/c.height;
  for(let r=0;r<c.height;r++)for(let q=0;q<c.width;q++){const px=g.x0+q*sx,pz=g.z0+r*sz,v=ground.far(px,pz),light=Math.max(0,Math.min(1.35,.78+(v-ground.far(px-30,pz-30))*.03)),up=Math.max(0,Math.min(1,(v+190)/600)),line=Math.abs(v/40-Math.round(v/40))<.05?.88:1,i=(r*c.width+q)*4;
   img.data[i]=(96+92*up)*light*line;img.data[i+1]=(118+52*up)*light*line;img.data[i+2]=(74+48*up)*light*line;img.data[i+3]=255}
  x.putImageData(img,0,0);x.strokeStyle='#dfe9ef66';x.lineWidth=1;for(const l of ground.world.channels){x.beginPath();for(let i=0;i<l.length;i+=2)x.lineTo((l[i]-g.x0)/sx,(l[i+1]-g.z0)/sz);x.stroke()}
 },[ground,g,o,w,h]);
 const at=(p:{x:number;z:number})=>({left:(p.x-g.x0)/w*100+'%',top:(p.z-g.z0)/h*100+'%'});
 return<div className="earth-map" role="img" aria-label={'Map of the land, north up. '+pins.filter(p=>p.kind!=='you').length+' places marked.'} data-testid="earth-map" style={{aspectRatio:w+' / '+h}}>
  <canvas ref={canvas}/><b aria-hidden="true">N</b>
  {pins.map(p=><span key={p.kind+p.id} className="earth-pin" data-kind={p.kind} title={p.label} style={at(p)}><i style={p.kind==='you'?{transform:`rotate(${-yaw}rad)`}:undefined}/></span>)}
 </div>;
}
