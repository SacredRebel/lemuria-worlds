import {useMemo} from 'react';
import {plots,type GardenState,type PlotId} from './garden-challenge';
import {BedPlants} from '../worlds/sanctuary/CourtyardDetails';
const ROWS=[-.42,-.14,.14,.42];
/** Seedlings after planting, full plants after watering. */
function PlotPlants({grown}:{grown:boolean}){
 const items=useMemo(()=>ROWS.flatMap((z,i)=>[-.2,.2].map((x,k)=>({x,y:.26,z:z+(k?.05:-.03),s:grown?.42+((i+k)%3)*.05:.12,turn:i*1.9+k,tone:(i*.3+k*.45)%1}))),[grown]);
 return <BedPlants items={items}/>;
}
export function GardenPlots({state,onUse,natural=false}:{natural?:boolean;state:GardenState;onUse:(id:PlotId)=>void}){return <>{plots.map(p=><group key={p.id} position={[p.x,0,p.z]}><mesh position={[0,.13,0]} onClick={e=>{e.stopPropagation();onUse(p.id)}}><boxGeometry args={[.8,.26,1.15]}/><meshStandardMaterial color={natural?'#8a6844':state[p.id]===2?'#5e8054':'#9b7854'}/></mesh>{natural&&<group onClick={e=>{e.stopPropagation();onUse(p.id)}}><mesh position={[0,.257,0]}><boxGeometry args={[.68,.02,1.03]}/><meshStandardMaterial roughness={1} color={state[p.id]===2?'#38281c':'#5a4230'}/></mesh>{state[p.id]>0&&<PlotPlants grown={state[p.id]===2}/>}</group>}{!natural&&state[p.id]>0&&[-.28,0,.28].map(z=><mesh key={z} position={[0,state[p.id]===2?.5:.32,z]} scale={state[p.id]===2?[.24,.35,.24]:[.07,.1,.07]} onClick={e=>{e.stopPropagation();onUse(p.id)}}><icosahedronGeometry args={[1,1]}/><meshStandardMaterial color="#5b965c"/></mesh>)}<mesh rotation={[-Math.PI/2,0,0]} position={[0,.015,0]}><ringGeometry args={[.72,.78,24]}/><meshBasicMaterial color={state[p.id]===2?'#64b49c':'#e0c17c'}/></mesh></group>)}</>}
