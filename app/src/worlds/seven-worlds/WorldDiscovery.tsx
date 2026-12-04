import {useCallback,useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {sevenWorlds} from './seven-worlds';
import {worldDetail} from './world-detail';

const key='lemuria.gallery.discovery.v1';
type Discovery={visited:string[];stations:string[]};
const empty:Discovery={visited:[],stations:[]};
export function sanitizeDiscovery(value:unknown):Discovery{
 const v=value as Partial<Discovery>|null;
 const known=new Set(sevenWorlds.map(w=>w.id));
 const filter=(a:unknown,station:boolean)=>Array.isArray(a)?Array.from(new Set(a.filter((id):id is string=>typeof id==='string'&&known.has(id)&&(!station||Boolean(worldDetail(id)))))):[];
 return {visited:filter(v?.visited,false),stations:filter(v?.stations,true)};
}
function read(){try{return sanitizeDiscovery(JSON.parse(localStorage.getItem(key)??'null'))}catch{return empty}}
export function useGalleryDiscovery(){
 const [progress,setProgress]=useState<Discovery>(read);
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(progress))}catch{/* session-only if unavailable */}},[progress]);
 const visit=useCallback((id:string)=>setProgress(v=>v.visited.includes(id)?v:sanitizeDiscovery({...v,visited:[...v.visited,id]})),[]);
 const inspect=useCallback((id:string)=>setProgress(v=>v.stations.includes(id)?v:sanitizeDiscovery({...v,stations:[...v.stations,id]})),[]);
 const clear=useCallback(()=>setProgress(empty),[]);
 return {progress,visit,inspect,clear};
}
export function WorldDiscovery({progress,clear}:{progress:Discovery;clear:()=>void}){
 return <details className="rounded-xl border p-3"><summary className="cursor-pointer font-medium">Explorer journal · {progress.visited.length}/7 worlds · {progress.stations.length}/6 stations</summary><p className="mt-2 text-xs text-muted-foreground">Practice discoveries on this device only. They are not verified contributions or account rewards.</p><ul className="mt-2 space-y-2 text-sm">{sevenWorlds.map(w=>{const d=worldDetail(w.id),seen=progress.visited.includes(w.id),explored=progress.stations.includes(w.id);return <li key={w.id} className="flex flex-wrap items-center justify-between gap-2"><span>{seen?'✓':'○'} {w.title}{d&&explored?' · station explored':''}</span>{d&&explored&&<Link className="underline" to={'/missions/'+d.mission}>Related field mission</Link>}</li>})}</ul><button type="button" className="mt-3 text-xs underline" onClick={clear}>Clear local discoveries</button></details>;
}
