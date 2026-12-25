// The film panel: set camera keys in the real world, play them, and keep the result as a picture, a shot file or a
// video. It docks at the edge and never pauses the game, so the camera can be flown while it is open.
import {fill} from '../../game/new-menu/look';
import {useEffect,useRef,useState,type MutableRefObject} from 'react';
import {X} from 'lucide-react';
import type {Report,Sim} from './Play';
import {addKey,clockText,decodeShot,encodeShot,freshShot,length,LENS,moveKey,problem,removeKey,retimeKey,sample,type Edit,type Shot} from './director';
import './cinema.css';

const KEEP='lemuria:living-earth:shot:v1';
const load=():Shot=>{try{return decodeShot(localStorage.getItem(KEEP))??freshShot()}catch{return freshShot()}};
const save=(blob:Blob,name:string)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();window.setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
const videoType=()=>typeof MediaRecorder==='undefined'?null:['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t))??null;

export function Cinema({sim,report,canvas,picture,say,played,close}:{played:()=>void;sim:MutableRefObject<Sim>;report:Report;canvas:()=>HTMLCanvasElement|null;picture:()=>Promise<void>|undefined;say:(t:string)=>void;close:()=>void}){
 const[shot,setShot]=useState(load),[lens,setLens]=useState(LENS.normal),[sun,setSun]=useState<number|null>(null),[gap,setGap]=useState(4),[bars,setBars]=useState(true),[hidden,setHidden]=useState(false),[folded,setFolded]=useState(false),[recording,setRecording]=useState(false),[msg,setMsg]=useState('');
 const root=useRef<HTMLElement>(null),recorder=useRef<MediaRecorder|null>(null),wrong=problem(shot),end=length(shot),t=report.filmT??0,playing=Boolean(report.filmPlaying),onFilm=report.filmT!==null&&report.filmT!==undefined;
 const video=videoType(),canRecord=Boolean(video)&&typeof HTMLCanvasElement.prototype.captureStream==='function';
 useEffect(()=>{sim.current.lens=lens},[sim,lens]);
 useEffect(()=>{const s=sim.current;return()=>{s.film=null;s.lens=undefined;if(recorder.current?.state==='recording')recorder.current.stop()}},[sim]);
 // The page itself is told what to hide, so nothing else needs to know the panel exists.
 useEffect(()=>{const page=root.current?.closest('.earth');page?.toggleAttribute('data-film-hide',hidden);page?.toggleAttribute('data-film-bars',bars);return()=>{page?.removeAttribute('data-film-hide');page?.removeAttribute('data-film-bars')}},[hidden,bars]);
 useEffect(()=>{if(!hidden)return;const on=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();setHidden(false)}};window.addEventListener('keydown',on,true);return()=>window.removeEventListener('keydown',on,true)},[hidden]);
 useEffect(()=>{if(recording&&!playing&&onFilm&&t>=end&&recorder.current?.state==='recording')recorder.current.stop()},[recording,playing,onFilm,t,end]);

 // Only a shot that ran to its last key counts as played; dragging the position does not.
 const ran=useRef(false),tell=useRef(played);tell.current=played;
 useEffect(()=>{if(ran.current&&!playing&&onFilm&&t>=end)tell.current();ran.current=playing},[playing,onFilm,t,end]);
 const edit=(e:Edit)=>{setMsg(e.why);if(!e.ok)return;setShot(e.shot);if(sim.current.film)sim.current.film=e.shot.keys.length?{shot:e.shot,t:Math.min(sim.current.film.t,length(e.shot)),playing:false}:null;
  try{if(problem(e.shot))localStorage.removeItem(KEEP);else localStorage.setItem(KEEP,encodeShot(e.shot))}catch{setMsg(e.why+' This device is not keeping the shot; export it to keep it.')}};
 const here=()=>{const p=sim.current.pose;return p?{eye:p.eye,look:p.look,fov:Math.max(LENS.min,Math.min(LENS.max,p.fov)),...(sun===null?{}:{hour:sun})}:null};
 const set=()=>{const k=here();if(k)edit(addKey(shot,k,gap))},seek=(at:number)=>{if(!wrong)sim.current.film={shot,t:at,playing:false}};
 const play=()=>{if(wrong){setMsg(wrong);return}sim.current.film={shot,t:onFilm&&t<end?t:0,playing:true}},leave=()=>{sim.current.film=null};
 const record=()=>{
  const c=canvas();if(wrong){setMsg(wrong);return}if(!c||!video||!canRecord)return;
  try{
   const stream=c.captureStream(30),r=new MediaRecorder(stream,{mimeType:video,videoBitsPerSecond:12_000_000}),parts:Blob[]=[];
   r.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
   r.onstop=()=>{stream.getTracks().forEach(q=>q.stop());recorder.current=null;setRecording(false);if(!parts.length){setMsg('The browser made an empty video.');return}save(new Blob(parts,{type:video}),'living-earth-shot.'+(video.includes('mp4')?'mp4':'webm'));say('Video saved to your device.')};
   r.onerror=()=>{setMsg('The browser stopped recording.');setRecording(false)};
   recorder.current=r;sim.current.film={shot,t:0,playing:true};r.start(500);setRecording(true);setMsg('Recording. It follows this device’s own speed, so a slow device makes a jerky video.');
  }catch{setMsg('This browser could not start recording.')}
 };
 const file=(f:File)=>void f.text().then(raw=>{const s=decodeShot(raw);if(!s){setMsg('That file is not a Living Earth shot. Nothing was changed.');return}sim.current.film=null;edit({shot:s,ok:true,why:'Shot opened: '+s.name+'.'})}).catch(()=>setMsg('That file could not be read.'));
 const hourNow=onFilm&&!wrong?sample(shot,t).hour:sun;

 if(hidden)return<section ref={root} className="earth-cinema" data-tucked aria-label="Film"><button type="button" onClick={()=>setHidden(false)}>Show interface{recording?' · recording':''}</button></section>;
 return<section ref={root} className="earth-cinema" data-folded={folded||undefined} aria-label="Film" data-testid="earth-cinema">
  <header><h2>Film</h2><button type="button" className="earth-cinema-fold" aria-pressed={folded} onClick={()=>setFolded(f=>!f)}>{folded?'All tools':'Move camera'}</button><button type="button" aria-label="Close film" onClick={close}><X size={18}/></button></header>
  <p className="earth-dim">Fly with the photo camera, then set a key. Your camera moves through the keys in order.</p>
  <div className="earth-row"><button type="button" className="earth-cinema-key" onClick={set} disabled={onFilm}>Set key</button><label>after <input type="number" min={.5} max={30} step={.5} value={gap} onChange={e=>setGap(Math.max(.25,Math.min(30,Number(e.target.value)||4)))}/> s</label></div>
  {shot.keys.length>0&&<ol className="earth-cinema-keys">{shot.keys.map((k,i)=><li key={i}><button type="button" aria-label={'Go to key '+(i+1)} disabled={Boolean(wrong)} onClick={()=>seek(k.at)}>{i+1}</button>
   {i?<label><span className="sr-only">Seconds to reach key {i+1}</span><input type="number" min={.25} max={60} step={.5} value={Math.round((k.at-shot.keys[i-1].at)*100)/100} onChange={e=>edit(retimeKey(shot,i,Number(e.target.value)))}/> s</label>:<span>start</span>}
   <small>{Math.round(k.fov)}°{k.hour===undefined?'':' · '+clockText(k.hour)}</small>
   <button type="button" disabled={onFilm} aria-label={'Replace key '+(i+1)+' with this view'} onClick={()=>{const h=here();if(h)edit(moveKey(shot,i,h))}}>Replace</button><button type="button" aria-label={'Delete key '+(i+1)} onClick={()=>edit(removeKey(shot,i))}><X size={14}/></button></li>)}</ol>}
  <div className="earth-row"><button type="button" onClick={()=>playing?seek(t):play()} disabled={Boolean(wrong)}>{playing?'Pause':'Play'}</button>{onFilm&&<button type="button" onClick={leave}>Back to the camera</button>}<output data-testid="earth-film-time">{t.toFixed(1)} of {end.toFixed(1)} s</output></div>
  <label>Position <input type="range" style={fill(Math.min(t,end),0,Math.max(.1,end))} min={0} max={Math.max(.1,end)} step={.05} value={Math.min(t,end)} disabled={Boolean(wrong)} onChange={e=>seek(Number(e.target.value))}/></label>
  <label>Lens <input type="range" style={fill(lens,LENS.min,LENS.max)} min={LENS.min} max={LENS.max} step={1} value={lens} onChange={e=>setLens(Number(e.target.value))}/> {lens}°</label>
  <label className="earth-check"><input type="checkbox" checked={sun!==null} onChange={e=>setSun(e.target.checked?hourNow??8:null)}/>Choose the time of day in new keys</label>
  {sun!==null&&<label>Time <input type="range" style={fill(sun,0,23.75)} min={0} max={23.75} step={.25} value={sun} onChange={e=>setSun(Number(e.target.value))}/> {clockText(sun)}</label>}
  <label className="earth-check"><input type="checkbox" checked={bars} onChange={e=>setBars(e.target.checked)}/>Letterbox</label>
  <div className="earth-row"><button type="button" onClick={()=>setHidden(true)}>Hide interface</button><button type="button" onClick={()=>void picture()?.catch(()=>setMsg('This browser could not save the picture.'))}>Save picture</button>
   <button type="button" disabled={shot.keys.length<2} onClick={()=>save(new Blob([encodeShot(shot)],{type:'application/json'}),'living-earth-shot.json')}>Export shot</button><label className="earth-file">Import shot<input type="file" accept="application/json,.json" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)file(f)}}/></label></div>
  {canRecord?<button type="button" className="earth-main" disabled={Boolean(wrong)} onClick={()=>recording?recorder.current?.stop():record()}>{recording?'Stop recording':'Record video'}</button>:<p className="earth-note">This browser cannot record video. Pictures and shot files still work.</p>}
  <p role="status">{msg||wrong}</p>
 </section>;
}
