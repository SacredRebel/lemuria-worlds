// Draws floor.ts around the player: four draw calls, laid flat on the real slope.
import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {BufferAttribute,BufferGeometry,Color,CylinderGeometry,DodecahedronGeometry,DoubleSide,InstancedMesh,Matrix4,MeshLambertMaterial,Quaternion,Vector3} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {Air} from '../air';
import {stoneSurface,type Library} from '../render/library';
import {hash,type Channels,type Plant} from '../scatter';
import {padWeight,type Ground} from '../terrain';
import {FLOOR,floorIn,type FloorKind} from './floor';
/** Curled fallen leaves, some thirty to a patch one metre wide. */
function litter(){const p:number[]=[],c:number[]=[],shade=['#8a6a41','#a98350','#6d5236','#b99a63'].map(h=>new Color(h));
 for(let i=0;i<34;i++){const a=hash(i,1,71)*6.283,r=.5*Math.sqrt(hash(i,2,71)),x=Math.cos(a)*r,z=Math.sin(a)*r,t=hash(i,3,71)*6.283,l=.022+.02*hash(i,4,71),w=l*.48,y=.012+.03*hash(i,5,71),u=Math.cos(t),v=Math.sin(t),q=shade[i%4];
  const pts=[[x-u*l,y+.012,z-v*l],[x-v*w,y,z+u*w],[x+u*l,y+.014,z+v*l],[x+v*w,y,z-u*w]];for(const k of[0,1,2,0,2,3]){p.push(...pts[k]);c.push(q.r,q.g,q.b)}}
 for(let i=0;i<3;i++){const g=new DodecahedronGeometry(.011,0),o=g.toNonIndexed().getAttribute('position'),x=hash(i,6,71)-.5,z=hash(i,7,71)-.5;for(let k=0;k<o.count;k++){p.push(o.getX(k)*.8+x*.7,o.getY(k)+.016,o.getZ(k)*1.7+z*.7);c.push(.16,.085,.035)}}
 const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.setAttribute('color',new BufferAttribute(new Float32Array(c),3));const n=new Float32Array(p.length);for(let i=1;i<n.length;i+=3)n[i]=1;g.setAttribute('normal',new BufferAttribute(n,3));return g}
const wood=(l:number,r0:number,r1:number,at:[number,number,number],turn:number,lift:number)=>{const g=new CylinderGeometry(r1,r0,l,6,3).toNonIndexed(),p=g.getAttribute('position');for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+.05*l*Math.sin(p.getY(i)/l*5));g.rotateZ(Math.PI/2-lift);g.rotateY(turn);g.translate(...at);g.computeVertexNormals();g.deleteAttribute('uv');return g};
const SHAPE:Record<FloorKind,()=>BufferGeometry>={litter,
 twig:()=>mergeGeometries([wood(1,.016,.008,[0,.018,0],0,0),wood(.42,.009,.004,[.22,.045,.1],-.7,.14),wood(.34,.008,.004,[-.12,.04,-.1],.8,.12)])!,
 log:()=>mergeGeometries([wood(1.5,.12,.085,[0,.08,0],0,.02),wood(.6,.05,.03,[.4,.17,.18],-.8,.35),wood(.45,.04,.02,[-.3,.15,-.16],.9,.3)])!,
 stone:()=>{const g=new DodecahedronGeometry(1,0).toNonIndexed(),p=g.getAttribute('position');for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)*1.2,p.getY(i)*.62+.2,p.getZ(i)*.9);g.computeVertexNormals();g.deleteAttribute('uv');g.setAttribute('color',new BufferAttribute(new Float32Array(p.count*3).fill(1),3));return g}};
const HUE:Record<FloorKind,string>={litter:'#ffffff',twig:'#6b5642',log:'#75604b',stone:'#a39b88'};
export function Floor({ground,channels,where,plants,air,lib,most,reach}:{lib:Library|null;ground:Ground;channels:Channels;where:()=>{x:number;z:number};plants:()=>readonly Plant[];air:Air;most:Record<FloorKind,number>;reach:number}){
 const set=useMemo(()=>FLOOR.map(kind=>{const m=new InstancedMesh(SHAPE[kind](),kind==='stone'&&lib?stoneSurface(lib,.9):new MeshLambertMaterial({vertexColors:kind==='litter',side:kind==='litter'?DoubleSide:undefined}),most[kind]);m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.setColorAt(0,new Color());return{kind,m}}),[most,lib]);
 const last=useRef({x:1e9,z:1e9,n:-1});useEffect(()=>{last.current.n=-1;return()=>{for(const{m}of set){m.geometry.dispose();(m.material as MeshLambertMaterial).dispose();m.dispose()}}},[set]);
 useFrame(()=>{
  for(const{m}of set)(m.material as MeshLambertMaterial).color.setScalar(1-.3*air.wet.value);
  const p=where(),l=last.current;if(!ground.ready(p.x,p.z)||(Math.hypot(p.x-l.x,p.z-l.z)<3&&l.n===ground.loaded))return;last.current={x:p.x,z:p.z,n:ground.loaded};
  const all=floorIn(ground,channels,plants(),p,reach,most),m4=new Matrix4(),q=new Quaternion(),turn=new Quaternion(),up=new Vector3(0,1,0),n=new Vector3(),v=new Vector3(),s=new Vector3(),c=new Color(),count={litter:0,twig:0,log:0,stone:0};
  for(const o of all){if(ground.pads.some(b=>padWeight(b,o.x,o.z)>.2))continue;const g=ground.slope(o.x,o.z,.6);q.setFromUnitVectors(up,n.set(-g.x,1,-g.z).normalize()).multiply(turn.setFromAxisAngle(up,o.yaw));const m=set[FLOOR.indexOf(o.kind)].m,i=count[o.kind]++;m.setMatrixAt(i,m4.compose(v.set(o.x,ground.height(o.x,o.z)-(o.kind==='stone'?.1*o.size:0),o.z),q,s.setScalar(o.size)));m.setColorAt(i,c.set(HUE[o.kind]).multiplyScalar(.75+.5*o.tone))}
  for(const{kind,m}of set){m.count=count[kind];m.instanceMatrix.needsUpdate=true;m.instanceColor!.needsUpdate=true}
 });
 return<>{set.map(({kind,m})=><primitive key={kind} object={m}/>)}</>;
}
