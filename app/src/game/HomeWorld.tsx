// The living courtyard behind Home. It shares the game's scenery but keeps no journey, reads no keys and joins no room,
// so looking at Home never counts as having played.
import {SteadyClock} from '../shared/spatial/SteadyClock';
import {Suspense,useRef,useState} from 'react';
import {Canvas,useFrame} from '@react-three/fiber';
import {Character} from '../avatar-pack/Character';
import {useHigherSelf} from '../avatar-pack/useHigherSelf';
import {WorldCanvasBoundary} from '../worlds/seven-worlds/WorldCanvasBoundary';
import {SanctuaryCourtyard} from '../worlds/sanctuary/SanctuaryCourtyard';
import {SanctuaryAssetScene} from '../worlds/sanctuary/SanctuaryAssetScene';
import {CourtyardNature,Pace,Shadowed,type Detail} from '../worlds/sanctuary/CourtyardNature';
import {CourtyardGates} from '../worlds/sanctuary/CourtyardDetails';
import {CourtyardLife} from '../worlds/sanctuary/CourtyardLife';
import {restingMotion} from '../worlds/sanctuary/courtyard-motion';
import {portalDestinations} from './portal-destinations';

/** A slow swing around the traveler, never a full turn, so the frame stays composed. */
function Drift({still}:{still:boolean}){
 useFrame(({camera,clock,size})=>{
  const t=still?0:clock.elapsedTime,narrow=size.width<size.height;
  const turn=.5+Math.sin(t*.05)*.34,far=(narrow?8.4:7.2)+Math.sin(t*.037)*.5;
  camera.position.set(Math.sin(turn)*far,2.5+Math.sin(t*.043)*.25,Math.cos(turn)*far);
  camera.lookAt(0,narrow?.6:1.5,0);
 });
 return null;
}

function Ready({onReady}:{onReady:()=>void}){
 const frames=useRef(0);
 useFrame(()=>{if(++frames.current===3)onReady()});
 return null;
}

export default function HomeWorld({asleep}:{asleep:boolean}){
 const {value}=useHigherSelf(),[calm]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches),[ready,setReady]=useState(false),[lighter,setLighter]=useState(0);
 const [small]=useState(()=>window.matchMedia('(pointer: coarse), (max-width: 640px)').matches);
 const detail:Detail=(['full','phone','saver'] as const)[Math.min(2,lighter+(small?1:0))];
 const [resting]=useState(()=>restingMotion({x:0,z:0})),motion=useRef(resting);
 return <div className="home-world" data-ready={ready} aria-hidden="true"><WorldCanvasBoundary>
  <Canvas shadows frameloop={asleep&&ready?'never':'always'} dpr={detail==='saver'?1:[1,1.25]} gl={{powerPreference:'low-power'}} camera={{fov:46,position:[3.4,2.5,6.3]}}><SteadyClock/>
   <CourtyardNature detail={detail} calm={calm} player={motion}/>
   <Shadowed><SanctuaryCourtyard natural reducedMotion={calm}/><SanctuaryAssetScene natural/><CourtyardGates places={portalDestinations} calm={calm}/>
    <Suspense fallback={null}><Character controlledInput appearance={value} position={{x:0,z:0}} animated/></Suspense></Shadowed>
   <CourtyardLife player={motion} detail={detail} calm={calm}/>
   <Pace level={detail} onSlow={()=>setLighter(n=>n+1)}/><Drift still={calm}/><Ready onReady={()=>setReady(true)}/>
  </Canvas></WorldCanvasBoundary></div>;
}
