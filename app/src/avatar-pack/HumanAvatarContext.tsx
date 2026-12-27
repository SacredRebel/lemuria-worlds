import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {GLTFLoader,type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {Mesh,MeshStandardMaterial,Vector3,LoadingManager,type Texture} from 'three';
import {useIdentity} from '../plugs/identity';
import {defaultStockPreset,parseStockPreset,type StockPreset} from './stock-preset.mjs';
import type {PilotClip} from './avatar-pilot.mjs';
import {downloadStockAvatar} from './stock-avatars';
import {inspectAvatarGlb,MAX_AVATAR_BYTES} from './avatar-glb';
import {fetchLook,type LookId} from './wardrobe';
import {noteLook} from './chosen-character';
import {dropOwn,openOwn,ownNow} from './welcome';
import {dressOwn} from './own-moves';
import {posedBox} from './posed-box';
import {personOf} from './people';
import {PILOT_MOVES,pilotClipsFor} from './person-clips';
import {oldWalker} from './old-walker';
type Model={gltf:GLTF;name:string;rigged:boolean;animations:string[];pilotFile?:File;stockId?:string;lookId?:LookId;/** The id of a partner's sealed character (welcome.ts). */own?:string};
/** The stock body on its way (or the one that did not make it). */
type Arrival={id:string;percent:number;failed:boolean};
type State={/** The player's own body is still being looked for or fetched: the simple figure does not stand in meanwhile. */awaited:boolean;setAwaited:(on:boolean)=>void;arrival:Arrival|null;model:Model|null;loading:boolean;error:string;importModel:(file:File)=>Promise<void>;loadLook:(id:LookId,remember?:boolean)=>Promise<boolean>;loadOwn:()=>Promise<boolean>;importStock:(id:string)=>Promise<void>;clear:()=>void;previewAction:PilotClip;setPreviewAction:(action:PilotClip)=>void;stockPreset:StockPreset|null;setStockPreset:(preset:StockPreset)=>void};
const Context=createContext<State|undefined>(undefined);
function disposeModel(m:Model|null){if(!m)return;const textures=new Set<Texture>();m.gltf.scene.traverse(o=>{if(o instanceof Mesh){o.geometry.dispose();for(const mat of Array.isArray(o.material)?o.material:[o.material]){for(const value of Object.values(mat))if(value&&typeof value==='object'&&'isTexture'in value&&value.isTexture)textures.add(value as Texture);mat.dispose()}}});textures.forEach(t=>t.dispose())}
export function HumanAvatarProvider({children}:{children:ReactNode}){
 const {session}=useIdentity();const uid=session?.user.id??null;
 const [model,setModel]=useState<Model|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const [stockPreset,setPreset]=useState<StockPreset|null>(null);
 const [arrival,setArrival]=useState<Arrival|null>(null),[awaited,setAwaited]=useState(true);
 function setStockPreset(preset:StockPreset){const next=parseStockPreset(preset);if(model?.stockId!==next.stockId||owner.current!==uid)throw Error('Load the matching stock avatar first');setPreset(next)}
 const [previewAction,setPreviewAction]=useState<PilotClip>('Idle');
 const generation=useRef(0),previous=useRef<Model|null>(null),owner=useRef(uid),download=useRef<AbortController|null>(null);
 function clear(){download.current?.abort();generation.current++;setArrival(null);setModel(null);setPreset(null);setPreviewAction('Idle');setLoading(false);setError('')}
 useEffect(()=>{if(owner.current!==uid){owner.current=uid;clear()}},[uid]);
 useEffect(()=>{const old=previous.current;previous.current=model;if(old&&old!==model)disposeModel(old)},[model]);
 useEffect(()=>()=>{download.current?.abort();generation.current++;disposeModel(previous.current);previous.current=null},[]);
 async function importStock(id:string){
  download.current?.abort();const controller=new AbortController();download.current=controller;const request=++generation.current;setLoading(true);setError('');let percent=0;setArrival({id,percent,failed:false});
  const show=(next:number,failed=false)=>{if(request===generation.current)setArrival({id,percent:percent=next,failed})};
  try{const file=await downloadStockAvatar(id,controller.signal,p=>{if(p!==percent)show(p)});if(request===generation.current){if(!await parseModel(file,request,id))show(percent,true);else if(request===generation.current)setArrival(null)}}catch(e){if(request===generation.current){setError(e instanceof Error?e.message:'Stock model unavailable');show(percent,true)}}finally{if(request===generation.current)setLoading(false);if(download.current===controller)download.current=null}
 }
 async function importModel(file:File){
  download.current?.abort();const request=++generation.current;setLoading(true);setError('');setArrival(null);await parseModel(file,request);
 }
 // Reserve the generation before fetching, not after. Bootstrap and studio share this transaction.
 const loadLook=(id:LookId,remember=true)=>fetched(signal=>fetchLook(id,signal),{lookId:id,remember});
 async function loadOwn(){const mine=generation.current+1,ok=await fetched(openOwn,{own:ownNow().id??undefined});if(!ok&&mine===generation.current&&ownNow().worn)dropOwn();return ok}
 async function fetched(get:(signal:AbortSignal)=>Promise<File>,as:{lookId?:LookId;remember?:boolean;own?:string}):Promise<boolean>{
  download.current?.abort();const controller=new AbortController();download.current=controller;
  const request=++generation.current;setLoading(true);setError('');setArrival(null);
  try{const file=await get(controller.signal);if(request!==generation.current)return false;return await parseModel(file,request,undefined,as.lookId,as.remember,as.own)}
  catch(e){if(request===generation.current)setError(e instanceof Error?e.message:'Could not load the look');return false}
  finally{if(request===generation.current)setLoading(false);if(download.current===controller)download.current=null}
 }
 async function parseModel(file:File,request:number,stockId?:string,lookId?:LookId,remember=true,own?:string):Promise<boolean>{
  if(request!==generation.current)return false;
  let candidate:Model|null=null;
  try{
   if(!file.name.toLowerCase().endsWith('.glb')||file.size>MAX_AVATAR_BYTES)throw Error('Choose a self-contained .glb file up to 20 MB.');
   const bytes=await file.arrayBuffer();inspectAvatarGlb(bytes);
   const manager=new LoadingManager();manager.setURLModifier(url=>{if(!url.startsWith('blob:')&&!url.startsWith('data:'))throw Error('External model resources denied');return url});
   const gltf=await new GLTFLoader(manager).parseAsync(bytes,'');
   if(own)await dressOwn(gltf);
   const person=personOf(stockId),onKit=person&&!oldWalker();if(onKit)gltf.animations=[];else if(person)gltf.animations=await pilotClipsFor(gltf.scene,person.sex);
   candidate={gltf,name:file.name,rigged:false,animations:onKit?Object.keys(PILOT_MOVES):gltf.animations.map(a=>a.name),...(stockId?{pilotFile:file,stockId}:{}),...(lookId&&!stockId?{lookId}:{}),...(own?{own}:{})};
   let vertices=0,tooLarge=false;gltf.scene.traverse(o=>{if(o instanceof Mesh){vertices+=o.geometry.getAttribute('position')?.count??0;if('isSkinnedMesh'in o&&o.isSkinnedMesh)candidate!.rigged=true;for(const mat of Array.isArray(o.material)?o.material:[o.material])for(const v of Object.values(mat)){if(v&&typeof v==='object'&&'isTexture'in v&&v.isTexture){const t=v as Texture;const image=t.image as {width?:number;height?:number}|undefined;if((image?.width??0)>4096||(image?.height??0)>4096)tooLarge=true}}}});
   const size=posedBox(gltf.scene).getSize(new Vector3());
   if(tooLarge||vertices<1||vertices>250000||!Number.isFinite(size.y)||size.y<0.001)throw Error('Model is too large or has invalid geometry.');
   if(request!==generation.current){disposeModel(candidate);return false}
   if(own||stockId&&!person)gltf.scene.traverse(o=>{if(o instanceof Mesh)for(const mat of Array.isArray(o.material)?o.material:[o.material])if(mat instanceof MeshStandardMaterial)mat.metalness=0});
   // Persist only the validated candidate from the current generation, atomically with model acceptance.
   if(lookId&&remember)noteLook(lookId);
   setModel(candidate);setPreset(stockId&&!personOf(stockId)?defaultStockPreset(stockId):null);setPreviewAction('Idle');candidate=null;return true;
  }catch(e){disposeModel(candidate);if(request===generation.current)setError(e instanceof Error?e.message:'Could not load 3D model.');return false}
  finally{if(request===generation.current)setLoading(false)}
 }
 return <Context.Provider value={{awaited,setAwaited,arrival,model:owner.current===uid?model:null,loading,error,importModel,loadLook,loadOwn,importStock,clear,previewAction,setPreviewAction,stockPreset:owner.current===uid?stockPreset:null,setStockPreset}}>{children}</Context.Provider>
}
export function useHumanAvatar(){const c=useContext(Context);if(!c)throw Error('HumanAvatarProvider missing');return c}
