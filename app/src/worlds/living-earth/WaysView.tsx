// Draws what is built along the footpaths: walls, bridges, lanterns, signposts, the botanical garden, and the stones of the
// shore and of the drainage lines under the bridges. Where they stand and how they lie comes from ways.ts; plants go through the
// land's own planting (nature/replant.ts), so they share its shapes, seasons, wind and levels of detail.
import {useEffect,useMemo,useRef,useState} from 'react';
import {useFrame} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import {Group,InstancedMesh,Matrix4,Mesh,MeshBasicMaterial,MeshLambertMaterial,type BufferGeometry,type Material,type MeshStandardMaterial} from 'three';
import type {Air} from './air';
import {useFinish,type Finish} from './Buildings';
import {hash} from './hash';
import {BEDS,gardenPlants,gardenPoint} from './nature/botanical';
import {settle} from './nature/replant';
import {SPECIES_OF} from './nature/species';
import {glow} from './render/ways-paint';
import type {Plant} from './scatter';
import type {Ground} from './terrain';
import {lampsOf,LEFT,RIGHT} from './ways';
import {bridgeKit,gardenKit,Kit,lanternKit,signKit,wallKit,wallRuns} from './ways-models';
import {depthAt,shore} from './water';

type P={x:number;z:number};
/** Metres at which walls and bridges, lanterns, and words are drawn. */
const REACH={high:{built:640,lamps:260},low:{built:240,lamps:90},words:16} as const;

/** Slow computers get the same shapes with a plain surface. */
function plain(g:Group){g.traverse(o=>{if(o instanceof Mesh){const m=o.material as MeshStandardMaterial;const low=new MeshLambertMaterial({color:m.color,vertexColors:true});low.customProgramCacheKey=()=>'earth-ways-plain';o.material=low;m.dispose();o.castShadow=false}});return g}
const drop=(g:Group)=>g.traverse(o=>{if(o instanceof Mesh){(o.geometry as BufferGeometry).dispose();(o.material as Material).dispose()}});

/** One built piece, only drawn within reach. */
function Built({id,make,at,where,finish}:{id:string;make:()=>Kit;at:P;where:()=>P;finish:Finish|null}){
 const o=useMemo(()=>{const g=make().group();return finish?g:plain(g)},[make,finish]);useEffect(()=>()=>drop(o),[o]);useFinish(o,'ways:'+id,finish,false);
 const far=finish?REACH.high.built:REACH.low.built;useFrame(()=>{const p=where();o.visible=Math.hypot(p.x-at.x,p.z-at.z)<far});
 return<primitive object={o} dispose={null}/>;
}

/** All lanterns in a few draws. */
function Lanterns({ground,air,where,finish}:{ground:Ground;air:Air;where:()=>P;finish:Finish|null}){
 const own=useMemo(()=>{const all=lampsOf(ground.ways),from=lanternKit().group(),root=new Group(),glass=new MeshBasicMaterial({color:'#ffc27a'}),m=new Matrix4();
  const meshes=from.children.map(c=>{const s=c as Mesh,lamp=(s.material as Material).name==='lamp',q=new InstancedMesh(s.geometry as BufferGeometry,lamp?glass:s.material as Material,Math.max(1,all.length));q.count=0;q.frustumCulled=false;q.castShadow=false;q.receiveShadow=true;root.add(q);return q});
  return{all,root,meshes,glass,m,at:{x:1e9,z:1e9,n:-1}}},[ground]);
 useEffect(()=>()=>{own.meshes.forEach(q=>{q.geometry.dispose();(q.material as Material).dispose();q.dispose()});own.glass.dispose()},[own]);
 useFrame(()=>{const k=glow(air);own.glass.color.setRGB(.32+(finish?9:1)*k,.26+(finish?5.2:.72)*k,.17+(finish?2.1:.4)*k);
  const p=where();if(Math.hypot(p.x-own.at.x,p.z-own.at.z)<18&&own.at.n===ground.loaded)return;own.at={x:p.x,z:p.z,n:ground.loaded};const far=(finish?REACH.high:REACH.low).lamps;let n=0;
  for(const l of own.all){if(Math.hypot(l.x-p.x,l.z-p.z)>far)continue;own.m.makeRotationY(l.yaw).setPosition(l.x,ground.land(l.x,l.z),l.z);for(const q of own.meshes)q.setMatrixAt(n,own.m);n++}
  for(const q of own.meshes){q.count=n;q.visible=n>0;q.instanceMatrix.needsUpdate=true}});
 return<primitive object={own.root} dispose={null}/>;
}

const stone=(x:number,y:number,z:number,size:number,a:number,b:number):Plant=>({kind:'rock',x,y,z,size,yaw:hash(a,b,531)*6.283,tone:hash(a,b,532)});
/** A stone that would come up through the boards of a bridge or lookout. */
const underDeck=(ground:Ground,x:number,z:number,size:number)=>{for(const[a,b]of[[0,0],[.9,0],[-.9,0],[0,.9],[0,-.9]]){const d=ground.ways.deck(x+a,z+b);if(d!==null&&ground.land(x,z)+size*1.2>d-.35)return true}return false};
/** Cobbles and a few boulders along the lake's edge, in stretches, clear of the lookout. */
export function shoreStones(ground:Ground):Plant[]{
 const out:Plant[]=[],look=ground.ways.bridges.find(b=>b.closed)?.line[0];
 for(const w of ground.world.waters??[]){for(let i=0;i<w.ring.length;i+=2){const ax=w.ring[i],az=w.ring[i+1],bx=w.ring[(i+2)%w.ring.length],bz=w.ring[(i+3)%w.ring.length],l=Math.hypot(bx-ax,bz-az)||1,n=Math.round(l/.85);
  for(let k=0;k<n;k++){const some=Math.sin((i*7.3+k/n*7.3)*.9)*.5+.5;if(hash(i,k,533)>.16+.6*some*some)continue;const t=(k+hash(i,k,534))/n,off=(hash(i,k,535)-.42)*2.6,x=ax+(bx-ax)*t+(bz-az)/l*off,z=az+(bz-az)*t-(bx-ax)/l*off;
   const v=hash(i,k,536);if(look&&Math.hypot(x-look[0],z-look[1])<4||ground.ways.edge(x,z)<.5||underDeck(ground,x,z,v)||depthAt(ground,x,z)>.7||shore(w.ring,x,z)>4)continue;out.push(stone(x,ground.land(x,z)-.06,z,.24+.5*v*v+(v>.93?.5:0),i,k))}}}
 return out;
}
/** Stones washed into the dip under one bridge. */
const creekStones=(ground:Ground,b:Ground['ways']['bridges'][number],which:number):Plant[]=>Array.from({length:44},(_,i)=>i).flatMap(i=>{const q=b.line[Math.floor(b.line.length/2)],a=b.line[0],l=Math.hypot(q[0]-a[0],q[1]-a[1])||1,u=(q[0]-a[0])/l,v=(q[1]-a[1])/l,along=(hash(i,which,540)-.5)*15,over=(hash(i,which,541)-.5)*3.4,x=q[0]+v*along+u*over,z=q[1]-u*along+v*over,s=hash(i,which,542);return underDeck(ground,x,z,.14+.5*s*s)?[]:[stone(x,ground.land(x,z)-.05,z,.14+.5*s*s,i,which+60)]});

/** The living part: beds of the garden, and stones by the water. */
function Planted({ground}:{ground:Ground}){
 const [at,set]=useState(-1);
 // The ground may still be the coarse one: stones are laid again when better ground arrives.
 const clock=useRef(0);useFrame((_,dt)=>{clock.current-=dt;if(clock.current>0)return;clock.current=1.5;if(ground.loaded!==at)set(ground.loaded)});
 useEffect(()=>{const g=ground.world.ways?.botanical;if(!g)return;const plants=gardenPlants(g).map(({bed:_,...p})=>({...p,y:g.pad-.03}));settle('botanical',{plants,lawn:null,x:g.x,z:g.z});return()=>settle('botanical',null)},[ground]);
 const near=useRef('');
 useEffect(()=>{const sets:[string,P,()=>Plant[]][]=[...(ground.world.waters??[]).map((w):[string,P,()=>Plant[]]=>['shore-'+w.id,{x:(w.ring[0]+w.ring[Math.floor(w.ring.length/4)*2])/2,z:(w.ring[1]+w.ring[Math.floor(w.ring.length/4)*2+1])/2},()=>shoreStones(ground)]),...ground.ways.bridges.flatMap((b,i):[string,P,()=>Plant[]][]=>b.closed?[]:[['creek-'+i,{x:b.line[0][0],z:b.line[0][1]},()=>creekStones(ground,b,i)]])].filter(([,p])=>ground.ready(p.x,p.z));
  const sign=sets.map(s=>s[0]).join();if(sign===near.current)return;const gone=near.current.split(',').filter(k=>k&&!sets.some(s=>s[0]===k));near.current=sign;for(const k of gone)settle(k,null);for(const[k,p,make]of sets)settle(k,{plants:make(),lawn:null,...p})},[ground,at]);
 useEffect(()=>()=>{for(const k of near.current.split(','))if(k)settle(k,null);near.current=''},[]);
 return null;
}

/** Names of beds and paths, close by only. */
function Words({ground,where,signs}:{ground:Ground;where:()=>P;signs:readonly Sign[]}){
 const g=ground.world.ways?.botanical,posts=useMemo(()=>g?bedPosts(g):[],[g]),[near,setNear]=useState(''),clock=useRef(0);
 useFrame((_,dt)=>{clock.current-=dt;if(clock.current>0)return;clock.current=.3;const p=where();let id='',d:number=REACH.words;for(const q of posts){const e=Math.hypot(q.x-p.x,q.z-p.z)*2.4;if(e<d){d=e;id='bed:'+q.id}}for(const q of signs){const e=Math.hypot(q.x-p.x,q.z-p.z);if(e<d){d=e;id=q.id}}if(id!==near)setNear(id)});
 const bed=near.startsWith('bed:')?BEDS.find(b=>b.id===near.slice(4)):undefined,post=bed&&posts.find(q=>q.id===bed.id),sign=signs.find(q=>q.id===near);
 return<>{bed&&post&&g&&<Html position={[post.x,g.pad+1.35,post.z]} center zIndexRange={[4,0]}><div className="earth-sign"><strong>{bed.name}</strong><span>{bed.line}</span><span>{[...new Set(bed.kinds.map(([k])=>SPECIES_OF[k].name))].join(', ')}</span></div></Html>}
  {sign&&<Html position={[sign.x,ground.land(sign.x,sign.z)+2.5,sign.z]} center zIndexRange={[4,0]}><div className="earth-sign"><strong>{sign.name}</strong><span>{sign.line}</span></div></Html>}</>;
}
const bedPosts=(g:{x:number;z:number;r:number;pad:number;yaw:number})=>BEDS.map(b=>({id:b.id,...gardenPoint(g,b.r0-.05,(b.a0+b.a1)/2)}));
export type Sign={id:string;name:string;line:string;x:number;z:number;yaw:number};
const SAID:Record<string,[start:string,end:string]>={'garden-walk':['To the Botanical Garden','To Lemuria Village'],'sanctuary-walk':['To Lemuria Village','To the Lemurian Sanctuary'],'lake-trail':['To the village','To the Lake'],'valley-trail':['To the village','To the Healing Gardens']};
/** A finger post at each end of the named walks. */
export function signsOf(ground:Ground):Sign[]{
 return ground.ways.paths.flatMap(p=>{const said=SAID[p.id];if(!said)return[];const q=p.points,n=q.length/4;let long=0;for(let i=1;i<n;i++)long+=Math.hypot(q[i*4]-q[i*4-4],q[i*4+1]-q[i*4-3]);const far=long>950?(long/1000).toFixed(1)+' km':Math.round(long/10)*10+' m';
  return([[Math.min(3,n-2),1,0],[Math.max(1,n-4),-1,1]] as const).map(([i,way,k])=>{const dx=(q[i*4+4]-q[i*4-4])*way,dz=(q[i*4+5]-q[i*4-3])*way,l=Math.hypot(dx,dz)||1,o=p.half+.75;return{id:'sign:'+p.id+k,name:said[k],line:p.name+', '+far+' · concept, not a surveyed trail',x:q[i*4]+dz/l*o,z:q[i*4+1]-dx/l*o,yaw:Math.atan2(-dz,dx)}})});
}

export function WaysView({ground,air,where,finish,words}:{ground:Ground;air:Air;where:()=>P;finish:Finish|null;words:boolean}){
 const signs=useMemo(()=>signsOf(ground),[ground]),g=ground.world.ways?.botanical;
 // What a wall or bridge stands on is read from the detailed ground, so each is made once that has arrived.
 const all=useMemo(()=>[...ground.ways.bridges.map((b,i)=>({id:'bridge-'+i,at:{x:b.line[0][0],z:b.line[0][1]},make:()=>bridgeKit(ground,b)})),
  ...ground.ways.paths.flatMap(p=>([LEFT,RIGHT] as const).flatMap(side=>wallRuns(p,side).map(([a,b])=>({id:p.id+side+'-'+a,at:{x:p.points[(a+b>>1)*4],z:p.points[(a+b>>1)*4+1]},make:()=>wallKit(ground,p,side,a,b)})))),
  ...signs.map(s=>({id:s.id,at:s,make:signKit,sign:s})),
  ...(g?[{id:'botanical',at:g,make:()=>gardenKit(g,bedPosts(g))}]:[])] as {id:string;at:P;make:()=>Kit;sign?:Sign}[],[ground,signs,g]);
 const [near,setNear]=useState<readonly string[]>([]),clock=useRef(0),far=(finish?REACH.high:REACH.low).built;
 // A few new pieces at a time, nearest first.
 useFrame((_,dt)=>{clock.current-=dt;if(clock.current>0)return;clock.current=.12;const p=where(),d=(q:P)=>Math.hypot(q.x-p.x,q.z-p.z),keep=all.filter(q=>near.includes(q.id)&&d(q.at)<far+80),more=all.filter(q=>!near.includes(q.id)&&d(q.at)<far&&ground.ready(q.at.x,q.at.z)).sort((a,b)=>d(a.at)-d(b.at)).slice(0,3);if(more.length||keep.length!==near.length)setNear([...keep,...more].map(q=>q.id))});
 const shown=useMemo(()=>all.filter(q=>near.includes(q.id)),[all,near]);
 return<group name="ways">
  {shown.map(q=>{const piece=<Built id={q.id} make={q.make} at={q.at} where={where} finish={finish}/>;return q.sign?<group key={q.id} position={[q.sign.x,ground.land(q.sign.x,q.sign.z),q.sign.z]} rotation={[0,q.sign.yaw,0]}>{piece}</group>:<group key={q.id}>{piece}</group>})}
  <Lanterns ground={ground} air={air} where={where} finish={finish}/>
  <Planted ground={ground}/>
  {words&&<Words ground={ground} where={where} signs={signs}/>}
 </group>;
}
