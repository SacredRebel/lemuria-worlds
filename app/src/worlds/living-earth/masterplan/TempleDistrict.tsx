import {Suspense,useMemo,useState} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Mesh,Vector3} from 'three';
import {templeLevel} from './temple-lod.mjs';
import {Html} from '@react-three/drei';
import {useModel,useFinish,type Finish} from '../Buildings';
import type {SanctuarySite} from './resonance';

// Only opaque envelope groups need to block sunlight. Replaying the carved
// columns, foliage and bronze into every cascade dominated the first profile.
const envelope=new Set(['sandstone','plaster','roofstone']);
type SurfaceProps={finish:Finish|null};

function Model({id,fine,finish}:{id:string;fine:boolean}&SurfaceProps){
 const url='/worlds/resonance/'+id+(fine?'':'-lod1')+'.glb';
 const {scene}=useModel(url);
 const model=useMemo(()=>{
  const copy=scene.clone();
  if(fine&&finish)copy.traverse(o=>{
   if(o instanceof Mesh){
    o.castShadow=envelope.has(o.material.name)&&!o.material.transparent;
    o.receiveShadow=true;
   }
  });
  return copy;
 },[scene,fine,finish]);
 // Spatial supplies its stone textures. Use shared finishes for bare bronze and fabric.
 // No baked .light files exist for these buildings.
 const surface=useMemo(()=>fine&&finish?{...finish,rooms:false}:null,[fine,finish]);
 useFinish(model,url,surface,true);
 return <primitive object={model} dispose={null}/>;
}

function Landmark({site,where,words,finish}:{site:SanctuarySite;where:()=>{x:number;z:number};words:boolean}&SurfaceProps){
 const [level,set]=useState<0|1|2>(0),camera=useThree(s=>s.camera),eye=useMemo(()=>new Vector3(),[]);
 useFrame(()=>{
  // Visibility follows the real camera, not the avatar left behind in free-camera mode.
  camera.getWorldPosition(eye);
  const p=where(),d=Math.hypot(eye.x-site.x,eye.y-site.pad,eye.z-site.z);
  const next=templeLevel(site.id,level,Number.isFinite(d)?d:Math.hypot(p.x-site.x,p.z-site.z));
  if(next!==level)set(next);
 });
 if(!level)return null;
 return <group position={[site.x,site.pad,site.z]}>
  <Suspense fallback={null}>{level===2?<Suspense fallback={<Model finish={finish} id={site.id} fine={false}/>}><Model finish={finish} id={site.id} fine/></Suspense>:<Model finish={finish} id={site.id} fine={false}/>}</Suspense>
  {words&&level===2&&site.id==='grand-temple'&&<Html center position={[0,4,-21]} style={{pointerEvents:'none',whiteSpace:'nowrap',background:'#142322df',color:'#ffe7b2',padding:'4px 10px'}}>Temple of Resonance · concept</Html>}
 </group>;
}

export function TempleDistrict({sites,where,words,finish}:{sites:SanctuarySite[];where:()=>{x:number;z:number};words:boolean}&SurfaceProps){
 return <>{sites.map(site=><Landmark finish={finish} key={site.id} site={site} where={where} words={words}/>)}</>;
}
