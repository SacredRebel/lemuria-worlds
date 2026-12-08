import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {GLTFLoader,type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {Box3,Mesh,MeshStandardMaterial,Vector3,LoadingManager,type Texture} from 'three';
import {useIdentity} from '../plugs/identity';
import {defaultStockPreset,parseStockPreset,type StockPreset} from './stock-preset.mjs';
import type {PilotClip} from './avatar-pilot.mjs';
import {downloadStockAvatar} from './stock-avatars';
import {inspectAvatarGlb,MAX_AVATAR_BYTES} from './avatar-glb';
import {fetchLook,saveLook,type LookId} from './wardrobe';
import {createAppearanceRig,readCharacterRegions,type AppearanceRig} from './character-appearance';
type Model={gltf:GLTF;name:string;rigged:boolean;animations:string[];pilotFile?:File;stockId?:string;lookId?:LookId;
 /** V17: colour layer on this model's own materials (null when the GLB carries no character regions). */
 appearance?:AppearanceRig|null};
type State={model:Model|null;loading:boolean;error:string;importModel:(file:File)=>Promise<void>;loadLook:(id:LookId,remember?:boolean)=>Promise<boolean>;importStock:(id:string)=>Promise<void>;clear:()=>void;previewAction:PilotClip;setPreviewAction:(action:PilotClip)=>void;stockPreset:StockPreset|null;setStockPreset:(preset:StockPreset)=>void};
const Context=createContext<State|undefined>(undefined);
function disposeModel(m:Model|null){if(!m)return;m.appearance?.dispose();const textures=new Set<Texture>();m.gltf.scene.traverse(o=>{if(o instanceof Mesh){o.geometry.dispose();for(const mat of Array.isArray(o.material)?o.material:[o.material]){for(const value of Object.values(mat))if(value&&typeof value==='object'&&'isTexture'in value&&value.isTexture)textures.add(value as Texture);mat.dispose()}}});textures.forEach(t=>t.dispose())}
export function HumanAvatarProvider({children}:{children:ReactNode}){
 const {session}=useIdentity();const uid=session?.user.id??null;
 const [model,setModel]=useState<Model|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const [stockPreset,setPreset]=useState<StockPreset|null>(null);
 function setStockPreset(preset:StockPreset){const next=parseStockPreset(preset);if(model?.stockId!==next.stockId||owner.current!==uid)throw Error('Load the matching stock avatar first');setPreset(next)}
 const [previewAction,setPreviewAction]=useState<PilotClip>('Idle');
 const generation=useRef(0),previous=useRef<Model|null>(null),owner=useRef(uid),download=useRef<AbortController|null>(null);
 function clear(){download.current?.abort();generation.current++;setModel(null);setPreset(null);setPreviewAction('Idle');setLoading(false);setError('')}
 useEffect(()=>{if(owner.current!==uid){owner.current=uid;clear()}},[uid]);
 useEffect(()=>{const old=previous.current;previous.current=model;if(old&&old!==model)disposeModel(old)},[model]);
 useEffect(()=>()=>{download.current?.abort();generation.current++;disposeModel(previous.current);previous.current=null},[]);
 async function importStock(id:string){
  download.current?.abort();const controller=new AbortController();download.current=controller;const request=++generation.current;setLoading(true);setError('');const timeout=setTimeout(()=>controller.abort(),30000);
  try{const file=await downloadStockAvatar(id,controller.signal);if(request===generation.current)await parseModel(file,request,id)}catch(e){if(request===generation.current)setError(e instanceof Error?e.message:'Stock model unavailable')}finally{clearTimeout(timeout);if(request===generation.current)setLoading(false);if(download.current===controller)download.current=null}
 }
 async function importModel(file:File){
  download.current?.abort();const request=++generation.current;setLoading(true);setError('');await parseModel(file,request);
 }
 // Reserve the generation before fetching, not after. Bootstrap and studio share this transaction.
 async function loadLook(id:LookId,remember=true):Promise<boolean>{
  download.current?.abort();const controller=new AbortController();download.current=controller;
  const request=++generation.current;setLoading(true);setError('');
  try{const file=await fetchLook(id,controller.signal);if(request!==generation.current)return false;return await parseModel(file,request,undefined,remember?id:undefined)}
  catch(e){if(request===generation.current)setError(e instanceof Error?e.message:'Could not load the look');return false}
  finally{if(request===generation.current)setLoading(false);if(download.current===controller)download.current=null}
 }
 async function parseModel(file:File,request:number,stockId?:string,lookId?:LookId):Promise<boolean>{
  if(request!==generation.current)return false;
  let candidate:Model|null=null;
  try{
   if(!file.name.toLowerCase().endsWith('.glb')||file.size>MAX_AVATAR_BYTES)throw Error('Choose a self-contained .glb file up to 20 MB.');
   const bytes=await file.arrayBuffer();inspectAvatarGlb(bytes);
   const manager=new LoadingManager();manager.setURLModifier(url=>{if(!url.startsWith('blob:')&&!url.startsWith('data:'))throw Error('External model resources denied');return url});
   const gltf=await new GLTFLoader(manager).parseAsync(bytes,'');
   candidate={gltf,name:file.name,rigged:false,animations:gltf.animations.map(a=>a.name),...(stockId?{pilotFile:file,stockId}:{}),...(lookId&&!stockId?{lookId}:{})};
   let vertices=0,tooLarge=false;gltf.scene.traverse(o=>{if(o instanceof Mesh){vertices+=o.geometry.getAttribute('position')?.count??0;if('isSkinnedMesh'in o&&o.isSkinnedMesh)candidate!.rigged=true;for(const mat of Array.isArray(o.material)?o.material:[o.material])for(const v of Object.values(mat)){if(v&&typeof v==='object'&&'isTexture'in v&&v.isTexture){const t=v as Texture;const image=t.image as {width?:number;height?:number}|undefined;if((image?.width??0)>4096||(image?.height??0)>4096)tooLarge=true}}}});
   const size=new Box3().setFromObject(gltf.scene).getSize(new Vector3());
   if(tooLarge||vertices<1||vertices>250000||!Number.isFinite(size.y)||size.y<0.001)throw Error('Model is too large or has invalid geometry.');
   if(request!==generation.current){disposeModel(candidate);return false}
   if(stockId)gltf.scene.traverse(o=>{if(o instanceof Mesh)for(const mat of Array.isArray(o.material)?o.material:[o.material])if(mat instanceof MeshStandardMaterial)mat.metalness=0});
   // V17: install the colour layer before acceptance, so no world ever renders this model without it.
   candidate.appearance=await createAppearanceRig(gltf.scene,readCharacterRegions(bytes)).catch(()=>null);
   if(request!==generation.current){disposeModel(candidate);return false}
   // Persist only the validated candidate from the current generation, atomically with model acceptance.
   if(lookId)saveLook(lookId);
   setModel(candidate);setPreset(stockId?defaultStockPreset(stockId):null);setPreviewAction('Idle');candidate=null;return true;
  }catch(e){disposeModel(candidate);if(request===generation.current)setError(e instanceof Error?e.message:'Could not load 3D model.');return false}
  finally{if(request===generation.current)setLoading(false)}
 }
 return <Context.Provider value={{model:owner.current===uid?model:null,loading,error,importModel,loadLook,importStock,clear,previewAction,setPreviewAction,stockPreset:owner.current===uid?stockPreset:null,setStockPreset}}>{children}</Context.Provider>
}
export function useHumanAvatar(){const c=useContext(Context);if(!c)throw Error('HumanAvatarProvider missing');return c}
