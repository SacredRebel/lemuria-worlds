import {useEffect,useRef,useState} from 'react';
import {Group,LoadingManager} from 'three';
import {Button} from '../../shared/ui/button';
import {sanctuaryRoot} from './sanctuary';
import {disposeAsset} from '../../builder/world-asset';
import {buildPortableCraft} from '../seven-worlds/WorldCraft';
const mime='model/vnd.usdz+zip';
export function SanctuaryQuickLook({modelUrl=sanctuaryRoot+'sanctuary.glb',scale=1/65,yaw=0,filename='lemurian-sanctuary-miniature.usdz',detailUrl,landmarkUrl,craftWorldId}:{modelUrl?:string;scale?:number;yaw?:number;filename?:string;detailUrl?:string;landmarkUrl?:string;craftWorldId?:string}={}){
 const [url,setUrl]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');const alive=useRef(false),active=useRef(false),objectUrl=useRef(''),abort=useRef<AbortController|null>(null);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;abort.current?.abort();if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);objectUrl.current=''}},[]);
 async function prepare(){
  if(active.current)return;active.current=true;setBusy(true);setError('');const c=new AbortController();abort.current=c;let scene:Group|undefined;
  try{
   const [{GLTFLoader},{USDZExporter}]=await Promise.all([import('three/examples/jsm/loaders/GLTFLoader.js'),import('three/examples/jsm/exporters/USDZExporter.js')]);
   scene=new Group();const manager=new LoadingManager();manager.setURLModifier(v=>{if(!v.startsWith('blob:')&&!v.startsWith('data:'))throw Error('External model resources denied');return v});for(const path of [modelUrl,...(detailUrl?[detailUrl]:[]),...(landmarkUrl?[landmarkUrl]:[])]){if(!path.startsWith('/worlds/')||path.includes('..'))throw Error('Invalid model path');const response=await fetch(path,{signal:c.signal,credentials:'same-origin',redirect:'error'});if(!response.ok)throw Error('World model unavailable');const bytes=await response.arrayBuffer();if(bytes.byteLength>6000000)throw Error('World model too large');scene.add((await new GLTFLoader(manager).parseAsync(bytes,'')).scene);if(c.signal.aborted)return}
   if(craftWorldId)scene.add(buildPortableCraft(craftWorldId,scene.children[0]));const miniature=new Group();miniature.add(scene);if(!Number.isFinite(scale)||scale<=0||scale>.2||!Number.isFinite(yaw))throw Error('Invalid miniature transform');miniature.scale.setScalar(scale);miniature.rotation.y=yaw*Math.PI/180;miniature.updateMatrixWorld(true);
   // Installed Three.js runtime exports parseAsync; older @types/three lacks its declaration.
   const exporter=new USDZExporter() as unknown as {parseAsync:(scene:Group,options:{quickLookCompatible:boolean})=>Promise<Uint8Array>};if(typeof exporter.parseAsync!=='function')throw Error('USDZ exporter unavailable');const bytes=await exporter.parseAsync(miniature,{quickLookCompatible:true});
   if(!alive.current||c.signal.aborted)return;const data=new Uint8Array(bytes);if(data[0]!==80||data[1]!==75)throw Error('USDZ archive export failed');
   if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);objectUrl.current=URL.createObjectURL(new Blob([data],{type:mime}));setUrl(objectUrl.current)
  }catch(e){if(alive.current&&!c.signal.aborted)setError(e instanceof Error?e.message:'USDZ preparation failed.')}
  finally{if(scene)disposeAsset(scene);active.current=false;if(alive.current&&!c.signal.aborted)setBusy(false)}
 }
 return <section className="rounded-xl border p-3 space-y-2"><h2 className="font-semibold">Apple AR Quick Look · static model</h2><p className="text-sm">Prepare a private 1:{Math.round(1/scale)} scale USDZ miniature on this device. On compatible Apple devices open it in Quick Look to place it in your space. This is a static model, without avatar movement, missions or multiplayer. No external conversion service.</p><Button variant="outline" disabled={busy} onClick={()=>void prepare()}>{busy?'Preparing USDZ…':'Prepare Apple AR model'}</Button>{url&&<div className="flex flex-wrap gap-3 items-center"><a rel="ar" href={url} aria-label="Open model in Apple Quick Look"><img alt="Open model in Apple Quick Look" src="/worlds/lemurian-sanctuary/ar-preview.svg" width="112" height="72"/></a><a className="underline text-sm" href={url} download={filename}>Download USDZ</a></div>}{error&&<p role="alert" className="text-sm">{error}</p>}</section>
}
