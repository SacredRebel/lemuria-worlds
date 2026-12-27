import {Suspense,useMemo,useState} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Vector3} from 'three';
import {templeLevel} from './temple-lod.mjs';
import {Html,useGLTF} from '@react-three/drei';
import type {SanctuarySite} from './resonance';

function Model({id,fine}:{id:string;fine:boolean}){
 const {scene}=useGLTF('/worlds/resonance/'+id+(fine?'':'-lod1')+'.glb');
 const model=useMemo(()=>scene.clone(),[scene]);
 return <primitive object={model} dispose={null}/>;
}

function Landmark({site,where,words}:{site:SanctuarySite;where:()=>{x:number;z:number};words:boolean}){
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
  <Suspense fallback={null}>{level===2?<Suspense fallback={<Model id={site.id} fine={false}/>}><Model id={site.id} fine/></Suspense>:<Model id={site.id} fine={false}/>}</Suspense>
  {words&&level===2&&site.id==='grand-temple'&&<Html center position={[0,4,-21]} style={{pointerEvents:'none',whiteSpace:'nowrap',background:'#142322df',color:'#ffe7b2',padding:'4px 10px'}}>Temple of Resonance · concept</Html>}
 </group>;
}

export function TempleDistrict({sites,where,words}:{sites:SanctuarySite[];where:()=>{x:number;z:number};words:boolean}){
 return <>{sites.map(site=><Landmark key={site.id} site={site} where={where} words={words}/>)}</>;
}
