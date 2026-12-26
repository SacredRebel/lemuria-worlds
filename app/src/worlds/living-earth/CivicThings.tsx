// The community's projects on the land. One mesh each, rebuilt only when a stage or a season of growth changes.
import {signPlace} from './sign-place';
import {Paving} from './Paving';
import {memo,useEffect,useMemo} from 'react';
import {Html} from '@react-three/drei';
import {stageOf,strength,workOf,type Civic,type WorkId} from './civic';
import {commonsGeometry,stakesGeometry,workGeometry} from './civic-models';
import type {CivicSite,Ground} from './terrain';

function Site({site,y,stage,grown,near}:{site:CivicSite;y:number;stage:number;grown:number;near:boolean}){
 const id=site.id as WorkId,shape=useMemo(()=>stage?workGeometry(id,stage,grown):stakesGeometry(site.r),[id,stage,grown,site.r]);useEffect(()=>()=>shape.dispose(),[shape]);
 return<group position={[site.x,y,site.z]} rotation={[0,site.yaw,0]}><mesh geometry={shape} castShadow receiveShadow><meshLambertMaterial vertexColors flatShading/></mesh>
  {near&&stage<3&&<Html position={[0,2.4,0]} center zIndexRange={[4,0]} calculatePosition={signPlace}><div className="earth-sign"><strong>{workOf(id).name}</strong><span>{stage?stage+' of 3 stages done':'A community project in this game'}</span></div></Html>}</group>;
}
function Commons({site,y,parts,near,open}:{site:CivicSite;y:number;parts:number;near:boolean;open:boolean}){
 const shape=useMemo(()=>commonsGeometry(parts),[parts]);useEffect(()=>()=>shape.dispose(),[shape]);
 return<group position={[site.x,y,site.z]} rotation={[0,site.yaw,0]}><mesh geometry={shape} castShadow receiveShadow><meshLambertMaterial vertexColors flatShading/></mesh><Paving y={.147} radius={4.94}/>
  {near&&parts<8&&<Html position={[0,3.6,0]} center zIndexRange={[4,0]} calculatePosition={signPlace}><div className="earth-sign"><strong>The commons</strong><span>{open?parts+' of 8 parts · take turns':'Raised together: start a shared session'}</span></div></Html>}</group>;
}
/** `at` moves in coarse steps, so walking does not redraw the village. */
export const CivicThings=memo(function CivicThings({ground,civic,parts,open,at}:{ground:Ground;civic:Civic;parts:number;open:boolean;at:{x:number;z:number}}){
 return<>{(ground.world.civic??[]).map(s=>{const d=Math.hypot(s.x-at.x,s.z-at.z);if(d>900)return null;const y=s.pad??ground.height(s.x,s.z),near=d<34;
  return s.id==='commons'?<Commons key={s.id} site={s} y={y} parts={parts} near={near} open={open}/>:<Site key={s.id} site={s} y={y} stage={stageOf(civic,s.id as WorkId)} grown={Math.round(strength(civic,s.id as WorkId)*5)/5} near={near}/>})}</>;
},(a,b)=>a.at===b.at&&a.parts===b.parts&&a.open===b.open&&a.ground===b.ground&&a.civic.works===b.civic.works&&a.civic.day===b.civic.day);
