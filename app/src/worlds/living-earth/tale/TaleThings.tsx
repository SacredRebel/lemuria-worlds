// The story's places in the land: what is being mended, what can be gathered, keepsakes, lessons and the pavilion.
// Drawn only when near, one mesh each, and rebuilt only when something about it changes.
import {signPlace} from '../sign-place';
import {memo,useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import type {BufferGeometry,Group} from 'three';
import type {Ground} from '../terrain';
import {BOARD,boardGeometry,eveningGeometry,keepGeometry,lessonGeometry,padGeometry,pavilionGeometry,pavilionYaw,pennantGeometry,siteGeometry,takeGeometry} from './models';
import {COMMONS,KEEPS,PAD,PEOPLE,SITES,TAKES,type P,type Site} from './places';
import {LESSONS} from './lessons';
import {readings} from './pavilion';
import {siteStage,takenToday,type Tale} from './tale';
function Shape({make,deps,at,y,yaw=0}:{make:()=>BufferGeometry;deps:string;at:P;y:number;yaw?:number}){
 const g=useMemo(make,[deps]);// eslint-disable-line react-hooks/exhaustive-deps -- `deps` names everything the shape is made from
 useEffect(()=>()=>g.dispose(),[g]);return<mesh geometry={g} position={[at.x,y,at.z]} rotation={[0,yaw,0]} castShadow receiveShadow><meshLambertMaterial vertexColors flatShading/></mesh>;
}
const Sign=({at,y,title,text}:{at:P;y:number;title:string;text:string})=><Html position={[at.x,y,at.z]} center zIndexRange={[4,0]} calculatePosition={signPlace}><div className="earth-sign"><strong>{title}</strong><span>{text}</span></div></Html>;
function Place({s,n,ground,near}:{s:Site;n:number;ground:Ground;near:boolean}){const y=ground.height(s.x,s.z);return<><Shape at={s} y={y} deps={s.id+n} make={()=>siteGeometry(s.kind,n,(x,z)=>ground.height(s.x+x,s.z+z)-y)}/>{near&&<Sign at={s} y={y+2.5} title={s.name} text={n>=3?s.done:n?n+' of 3 stages mended':'Could be mended'}/>}</>}
function Glint({at,y}:{at:P;y:number}){const g=useRef<Group>(null);useFrame(({clock})=>{if(g.current){g.current.rotation.y=clock.elapsedTime;g.current.position.y=y+.95+Math.sin(clock.elapsedTime*1.6)*.06}});return<group ref={g} position={[at.x,y,at.z]}><mesh><octahedronGeometry args={[.13,0]}/><meshBasicMaterial color="#ffe08a"/></mesh></group>}
export const TaleThings=memo(function TaleThings({ground,tale,day,evening,at}:{ground:Ground;tale:Tale;day:number;evening:boolean;at:P}){
 const d=(p:P)=>Math.hypot(p.x-at.x,p.z-at.z),h=(p:P)=>ground.height(p.x,p.z);
 const floor=useMemo(()=>{let m=-1e9;for(let i=0;i<17;i++){const a=i*Math.PI/8,r=i===16?0:3.6;m=Math.max(m,ground.height(PAD.x+Math.cos(a)*r,PAD.z+Math.sin(a)*r))}return m},[ground,Math.round(at.x/60),Math.round(at.z/60)]);// eslint-disable-line react-hooks/exhaustive-deps -- finer ground arrives as the player comes near
 return<>
  {SITES.filter(s=>d(s)<190).map(s=><Place key={s.id+(d(s)<90)} s={s} n={siteStage(tale,s.id)} ground={ground} near={d(s)<24}/>)}
  {TAKES.filter(k=>d(k)<85).map(k=>{const left=!takenToday(tale,k.id,day);return<Shape key={k.id} at={k} y={h(k)} deps={k.item+left} make={()=>takeGeometry(k.item,left)}/>})}
  {KEEPS.filter(k=>!tale.found.includes(k.id)&&d(k)<85).map(k=><group key={k.id}><Shape at={k} y={h(k)} deps="keep" make={keepGeometry}/><Glint at={k} y={h(k)}/></group>)}
  {LESSONS.filter(l=>d(l)<110).map(l=><group key={l.id}><Shape at={l} y={h(l)} deps="lesson" make={lessonGeometry}/>{d(l)<24&&<Sign at={l} y={h(l)+2.2} title={l.title} text={tale.lessons.includes(l.id)?'Learned · come again any time':'A short lesson'}/>}</group>)}
  {PEOPLE.filter(p=>d(p.at)<150).map(p=>{const s={x:p.at.x+1.1,z:p.at.z-.6};return<Shape key={p.id} at={s} y={h(s)} deps={p.colour} make={()=>pennantGeometry(p.colour)}/>})}
  {d(PAD)<220&&<><Shape at={BOARD} y={h(BOARD)} deps="board" make={boardGeometry} yaw={-Math.PI/2}/>{tale.pavilion?<><Shape at={PAD} y={floor} deps={JSON.stringify(tale.pavilion)} make={()=>pavilionGeometry(tale.pavilion!)} yaw={pavilionYaw(tale.pavilion)}/>{d(PAD)<30&&<Sign at={PAD} y={floor+6.6} title="Your pavilion" text={[...readings(tale.pavilion)].sort((a,b)=>b.score-a.score)[0].label+' · a game design, not a building plan'}/>}</>:<Shape at={PAD} y={h(PAD)} deps="pad" make={()=>padGeometry((x,z)=>ground.height(PAD.x+x,PAD.z+z)-h(PAD))}/>}</>}
  {evening&&<><Shape at={COMMONS} y={h(COMMONS)+.14} deps="evening" make={eveningGeometry}/><pointLight position={[COMMONS.x,h(COMMONS)+1.6,COMMONS.z]} color="#ffb870" intensity={26} distance={22} decay={2}/></>}
 </>;
},(a,b)=>a.at===b.at&&a.day===b.day&&a.evening===b.evening&&a.ground===b.ground&&a.tale.sites===b.tale.sites&&a.tale.taken===b.tale.taken&&a.tale.found===b.tale.found&&a.tale.lessons===b.tale.lessons&&a.tale.pavilion===b.tale.pavilion);
