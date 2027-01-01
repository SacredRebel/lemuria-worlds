// What people share, drawn inside the world: the meadow's things, where somebody points, where the group gathers, and the light two
// people lift. Fetched only inside a shared world with a room (live/RemotePlayers.tsx).
import {readShared} from '../../menu/shared.mjs';
import {useEffect,useMemo,useRef,useSyncExternalStore} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import {AdditiveBlending,DoubleSide,Group,Mesh,Vector3} from 'three';
import type {Live} from '../live/live';
import {Meadow,inMeadow,type At} from './meadow';
import {MEADOW} from './spots';
import type {Duo} from './kinds/people';
import type {Together} from './together';
type Ground=(x:number,z:number,from?:number)=>number;
/** Calm mode, in the game or on the device: marks stand still. */
const calm=()=>readShared().calm===true||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const Column=({at,name,color,small=false}:{at:{x:number;y:number;z:number};name:string;color:string;small?:boolean})=>{const o=useRef<Group>(null),began=useRef(0),still=useMemo(calm,[]);useFrame((_,dt)=>{const g=o.current;if(!g||still)return;began.current+=dt;const k=1+.08*Math.sin(began.current*4);g.children[0].scale.set(k,1,k);(g.children[1] as Mesh).scale.setScalar(.6+(began.current*.8%1)*1.2)});
 return<group ref={o} position={[at.x,at.y,at.z]}><mesh position={[0,small?1.1:3.5,0]}><cylinderGeometry args={[small?.03:.12,small?.1:.3,small?2.2:7,10,1,true]}/><meshBasicMaterial color={color} transparent opacity={small?.4:.13} blending={AdditiveBlending} depthWrite={false} side={DoubleSide}/></mesh><mesh position={[0,.06,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.5,.62,32]}/><meshBasicMaterial color={color} transparent opacity={.7} depthWrite={false} side={DoubleSide}/></mesh><Html center position={[0,small?2.5:2.9,0]} zIndexRange={[5,0]}><div className="live-tag" data-seen="" data-testid={small?'live-ping':'live-gather'}><b>{name}</b></div></Html></group>};
export default function SharedThings({live,together,place,ground,rich}:{live:Live;together:Together;place:string;ground?:Ground;rich:boolean}){
 useSyncExternalStore(together.subscribe,together.stamp);const{camera}=useThree(),floor=useRef(ground);floor.current=ground;const here=place===MEADOW.place,meadow=useMemo(()=>here?new Meadow((x,z)=>floor.current?.(x,z)??0,rich):null,[here,rich]),orb=useRef<Group>(null);
 useEffect(()=>()=>meadow?.dispose(),[meadow]);
 useEffect(()=>{const from=new Vector3(),to=new Vector3();together.aim=()=>{const g=floor.current;if(!g)return null;camera.getWorldPosition(from);camera.getWorldDirection(to);for(let d=2;d<120;d+=Math.max(.25,d*.03)){const x=from.x+to.x*d,y=from.y+to.y*d,z=from.z+to.z*d,h=g(x,z,y+2);if(y<=h)return{x,y:h,z}}const m=live.me(),x=m.x+Math.sin(m.yaw)*14,z=m.z+Math.cos(m.yaw)*14;return{x,y:g(x,z,m.y+4),z}};return()=>{together.aim=()=>null}},[camera,live,together]);
 const at=useMemo<At>(()=>a=>{if(a===live.snap.me){const m=live.me();return m.place===place?m:null}const p=live.snap.peers.find(q=>q.id===a),t=live.client.tracks.get(a)?.seen;return p?.place===place?{x:t?.x??p.x,y:t?.y??p.y,z:t?.z??p.z,yaw:p.yaw}:null},[live,place]);
 useFrame((_,raw)=>{const dt=Math.min(raw,.2),s=together.store,me=live.snap.me??'';if(!s)return;
  if(meadow){const eye=camera.getWorldPosition(V);meadow.root.visible=inMeadow(eye.x,eye.z,220);if(meadow.root.visible)meadow.tick(dt,together.time,s,me,at)}
  // The light two people lift rises between them and goes out again.
  const o=orb.current;if(o){const d=s.all<Duo>('duo').find(([,x])=>x.stage==='on'&&x.what==='lift'&&at(x.from!)&&at(x.to!))?.[1],a=d&&at(d.from!),b=d&&at(d.to!);o.visible=Boolean(a&&b);if(d&&a&&b){const k=Math.max(0,Math.min(1,(together.time-d.at)/5400));o.position.set((a.x+b.x)/2,(a.y+b.y)/2+.25+k*k*3.2,(a.z+b.z)/2);o.scale.setScalar(.4+.8*Math.sin(Math.PI*Math.min(1,k*1.02)))}}
 });
 const g=together.group()?.[1].gather;
 return<>{meadow&&<primitive object={meadow.root} dispose={null}/>}
  <group ref={orb} visible={false}><mesh><sphereGeometry args={[.13,18,12]}/><meshBasicMaterial color="#fff0c4"/></mesh><mesh><sphereGeometry args={[.27,18,12]}/><meshBasicMaterial color="#ffcf80" transparent opacity={.3} blending={AdditiveBlending} depthWrite={false}/></mesh></group>
  {g&&g.place===place&&<Column at={g} name={g.label} color="#ffd98f"/>}
  {together.pings.filter(p=>p.place===place).map(p=><Column key={p.id} at={p} name={p.name+': look here'} color="#8fe3d2" small/>)}</>;
}
const V=new Vector3();
