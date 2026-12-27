// The map: the recorded ground shaded from its own heights, the village, the proposed areas and the player. No
// photograph, parcel or coordinate is shown. It zooms and moves by drag, pinch, wheel or button, and pins can be chosen.
import {useEffect,useMemo,useRef,useState,type PointerEvent as Pe} from 'react';
import type {Ground} from './terrain';
export type Pin={id:string;x:number;z:number;label:string;kind:'you'|'goal'|'area'|'found'|'place'|'guide'|'who'|'site'};
type View={k:number;x:number;y:number};const ZOOM=8;
export function EarthMap({ground,pins,yaw,pick}:{ground:Ground;pins:readonly Pin[];yaw:number;pick?:(p:Pin)=>void}){
 const canvas=useRef<HTMLCanvasElement>(null),box=useRef<HTMLDivElement>(null),{grid:g,overview:o}=ground.world,w=(g.cols-1)*g.cell,h=(g.rows-1)*g.cell,[view,setView]=useState<View>({k:1,x:0,y:0}),fingers=useRef(new Map<number,{x:number;y:number}>()),moved=useRef(0);
 useEffect(()=>{
  const c=canvas.current,x=c?.getContext('2d');if(!c||!x)return;c.width=o.cols*3;c.height=o.rows*3;const img=x.createImageData(c.width,c.height),sx=w/c.width,sz=h/c.height;
  for(let r=0;r<c.height;r++)for(let q=0;q<c.width;q++){const px=g.x0+q*sx,pz=g.z0+r*sz,v=ground.far(px,pz),light=Math.max(0,Math.min(1.35,.78+(v-ground.far(px-30,pz-30))*.03)),up=Math.max(0,Math.min(1,(v+190)/600)),line=Math.abs(v/40-Math.round(v/40))<.05?.88:1,i=(r*c.width+q)*4;
   img.data[i]=(96+92*up)*light*line;img.data[i+1]=(118+52*up)*light*line;img.data[i+2]=(74+48*up)*light*line;img.data[i+3]=255}
  x.putImageData(img,0,0);x.strokeStyle='#dfe9ef66';x.lineWidth=1;for(const l of ground.world.channels){x.beginPath();for(let i=0;i<l.length;i+=2)x.lineTo((l[i]-g.x0)/sx,(l[i+1]-g.z0)/sz);x.stroke()}
  // Ways: recorded roads and tracks thin and dark, the proposed footpaths light and dashed.
  const ways=ground.world.ways,draw=(p:readonly number[],step:number,colour:string,wide:number,dash:number[])=>{x.beginPath();x.setLineDash(dash);x.strokeStyle=colour;x.lineWidth=wide;for(let i=0;i<p.length;i+=step)x.lineTo((p[i]-g.x0)/sx,(p[i+1]-g.z0)/sz);x.stroke()};
  for(const l of ways?.recorded??[])draw(l.line,2,l.kind==='road'?'#3b3a36aa':'#5a4c38aa',1.2,[]);for(const p of ways?.paths??[])draw(p.points,4,'#fff3d0',2,[5,2.5]);x.setLineDash([]);
 },[ground,g,o,w,h]);
 /** Keeps the land filling its frame at every zoom. */
 const fit=(v:View):View=>{const b=box.current,k=Math.max(1,Math.min(ZOOM,v.k)),W=b?.clientWidth??0,H=b?.clientHeight??0;return{k,x:Math.min(0,Math.max(W-W*k,v.x)),y:Math.min(0,Math.max(H-H*k,v.y))}};
 const zoom=(by:number,cx?:number,cy?:number)=>setView(v=>{const b=box.current!,x=cx??b.clientWidth/2,y=cy??b.clientHeight/2,k=Math.max(1,Math.min(ZOOM,v.k*by));return fit({k,x:x-(x-v.x)*k/v.k,y:y-(y-v.y)*k/v.k})});
 const you=pins.find(p=>p.kind==='you'),find=()=>{const b=box.current;if(b&&you)setView(fit({k:4,x:b.clientWidth/2-(you.x-g.x0)/w*b.clientWidth*4,y:b.clientHeight/2-(you.z-g.z0)/h*b.clientHeight*4}))};
 const wheel=useRef(zoom),far=useRef(true);wheel.current=zoom;far.current=view.k===1;
 useEffect(()=>{const b=box.current;if(!b)return;/* the whole land in view: there is nothing left to draw back from, so the wheel moves the page */const on=(e:WheelEvent)=>{if(e.deltaY>0&&far.current)return;e.preventDefault();const r=b.getBoundingClientRect();wheel.current(Math.exp(-e.deltaY*.0016),e.clientX-r.x,e.clientY-r.y)};b.addEventListener('wheel',on,{passive:false});return()=>b.removeEventListener('wheel',on)},[]);
 const move=(e:Pe)=>{const f=fingers.current,was=f.get(e.pointerId);if(!was)return;const now={x:e.clientX,y:e.clientY};
  if(f.size===2){const other=[...f].find(([id])=>id!==e.pointerId)![1],r=box.current!.getBoundingClientRect(),d=(p:{x:number;y:number})=>Math.hypot(p.x-other.x,p.y-other.y);if(d(was)>8)zoom(d(now)/d(was),(now.x+other.x)/2-r.x,(now.y+other.y)/2-r.y);moved.current=9}
  else{moved.current+=Math.abs(now.x-was.x)+Math.abs(now.y-was.y);if(moved.current>6)setView(v=>fit({...v,x:v.x+now.x-was.x,y:v.y+now.y-was.y}))}f.set(e.pointerId,now)};
 const drop=(e:Pe)=>{fingers.current.delete(e.pointerId)};
 const shown=useMemo(()=>[...pins].sort((a,b)=>+(a.kind==='you')-+(b.kind==='you')),[pins]);
 return<div ref={box} className="earth-mapbox" style={{touchAction:view.k===1?'pan-y':'none'}} onPointerDown={e=>{moved.current=0;fingers.current.set(e.pointerId,{x:e.clientX,y:e.clientY})}} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop} onPointerLeave={drop}>
  <div className="earth-map" role="group" aria-label={'Map of the land, north up. '+pins.filter(p=>p.kind!=='you').length+' places marked.'} data-testid="earth-map" data-zoom={view.k.toFixed(2)} style={{aspectRatio:w+' / '+h,transform:`translate(${view.x}px,${view.y}px) scale(${view.k})`,['--pin' as string]:1/view.k}}>
   <canvas ref={canvas}/>
   {shown.map(p=>{const style={left:(p.x-g.x0)/w*100+'%',top:(p.z-g.z0)/h*100+'%'},dot=<i style={p.kind==='you'?{transform:`rotate(${-yaw}rad)`}:undefined}/>;return pick&&p.kind!=='you'?<button key={p.kind+p.id} type="button" className="earth-pin" data-kind={p.kind} title={p.label} aria-label={p.label} style={style} onClick={()=>{if(moved.current<7)pick(p)}}>{dot}</button>:<span key={p.kind+p.id} className="earth-pin" data-kind={p.kind} title={p.label} style={style}>{dot}</span>})}
  </div><b className="earth-north" aria-hidden="true">N</b>
  <div className="earth-zoom" role="group" aria-label="Map zoom"><button type="button" aria-label="Zoom in" onClick={()=>zoom(1.6)}>+</button><button type="button" aria-label="Zoom out" onClick={()=>zoom(1/1.6)}>−</button><button type="button" aria-label="Show where I am" onClick={find}>◎</button></div>
 </div>;
}
