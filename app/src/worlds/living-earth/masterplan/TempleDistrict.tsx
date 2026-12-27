import {Suspense,useMemo,useState} from 'react';
import {useFrame} from '@react-three/fiber';
import {Html,useGLTF} from '@react-three/drei';
import type {SanctuarySite} from './resonance';

function Model({id,fine}:{id:string;fine:boolean}){
 const {scene}=useGLTF('/worlds/resonance/'+id+(fine?'':'-lod1')+'.glb');
 const model=useMemo(()=>scene.clone(),[scene]);
 return <primitive object={model} dispose={null}/>;
}

function Landmark({site,where,words}:{site:SanctuarySite;where:()=>{x:number;z:number};words:boolean}){
 const [level,set]=useState(0);
 useFrame(()=>{
  const p=where(),distance=Math.hypot(p.x-site.x,p.z-site.z);
  const next=distance<(level===2?85:72)?2:distance<(site.id==='grand-temple'?1100:440)?1:0;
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
