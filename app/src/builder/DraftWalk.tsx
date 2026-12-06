import type {PieceFootprints} from './world-footprints';
import {WorldXR,type WorldXRMode} from '../shared/spatial/WorldXR';import type {WebGLRenderer} from 'three';
import {useMemo,useState,type ReactElement} from 'react';import {Canvas} from '@react-three/fiber';import {OrbitControls} from '@react-three/drei';import {Character} from '../avatar-pack/Character';import {useHigherSelf} from '../avatar-pack/useHigherSelf';import {Button} from '../shared/ui/button';import {spawnWorld,stepWorld} from '../shared/world-library';import type {Draft,Piece} from './world-builder';
import {SanctuaryXRStage} from '../worlds/sanctuary/SanctuaryXRStage';import {canWalk} from '../worlds/sanctuary/sanctuary';import {draftXRManifest} from './draft-xr';import {useComfortSettings} from '../shared/spatial/XRComfortControls';
export function DraftWalk({draft,renderPiece,onClose,footprints={}}:{draft:Draft;footprints?:PieceFootprints;renderPiece:(p:Piece)=>ReactElement;onClose:()=>void}){
 const {value}=useHigherSelf();const [pos,setPos]=useState(()=>spawnWorld(draft.pieces,footprints));const [renderer,setRenderer]=useState<WebGLRenderer|null>(null),[xr,setXR]=useState<WorldXRMode|null>(null),[status,setStatus]=useState('');
 const {comfort}=useComfortSettings();const xrManifest=useMemo(()=>draftXRManifest(draft,footprints),[draft,footprints]);const xrReady=canWalk(xrManifest,xrManifest.spawn);
 const move=(x:number,z:number)=>{if(!xr)setPos(p=>stepWorld(p,x,z,draft.pieces,footprints))};
 const scene=<><mesh rotation={[-Math.PI/2,0,0]}><planeGeometry args={[34,34]}/><meshStandardMaterial color="#799a72"/></mesh>{draft.pieces.map(renderPiece)}</>;
 return <section className="space-y-3 rounded-xl border bg-card p-4"><h2 className="text-xl font-semibold">Explore {draft.name}</h2><p className="text-sm">Private local walkthrough. Basic movement and conservative rotated asset footprints (interiors are not navigable in draft mode); not an online room or surveyed site.</p>
  <div className="h-[400px] rounded-lg overflow-hidden" tabIndex={0} aria-label="World movement area" onKeyDown={e=>{const map:Record<string,[number,number]>={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};const d=map[e.key];if(d){e.preventDefault();move(...d)}}}>
   <Canvas camera={{position:[16,23,26],fov:50}} dpr={[1,1.25]} onCreated={({gl})=>setRenderer(gl)}>{xr!=='immersive-ar'&&<color attach="background" args={['#c1d7c8']}/>}<hemisphereLight args={['#fff5de','#557060',2]}/><directionalLight position={[8,10,5]} intensity={2}/>
    {xr?<SanctuaryXRStage mode={xr} manifest={xrManifest} initialPosition={pos} onTeleport={setPos} onTrackingStatus={setStatus} comfort={comfort} arScale={.045} ruler>{scene}{xr==='immersive-ar'&&<Character appearance={value} position={pos} animated/>}</SanctuaryXRStage>
    :<><group>{scene}<Character appearance={value} position={pos} animated/></group><OrbitControls maxPolarAngle={Math.PI*.48}/></>}
   </Canvas></div>
  <p role="status">Position: {pos.x.toFixed(2)}, {pos.z.toFixed(2)}</p>{xr&&<p role="status" aria-label="Immersive tracking status" className="text-sm">{status}</p>}
  <div className="flex flex-wrap gap-2">{([['North',0,-1],['South',0,1],['West',-1,0],['East',1,0]] as const).map(([label,x,z])=><Button key={label} variant="outline" disabled={!!xr} onClick={()=>move(x,z)}>Move {label}</Button>)}<Button disabled={!!xr} onClick={onClose}>Return to editor</Button></div>
  <WorldXR renderer={xrReady?renderer:null} onMode={mode=>{setXR(mode);setStatus('')}} placement arLabel="Place draft in AR"/>
  <p className="text-xs text-muted-foreground">{xrReady?'Immersive walking uses your saved VR comfort settings, teleport and the same conservative footprints. AR places a 1:22 tabletop miniature on a level surface.':'Immersive walking is unavailable: this draft leaves no clear place to stand.'}</p>
 </section>;
}
