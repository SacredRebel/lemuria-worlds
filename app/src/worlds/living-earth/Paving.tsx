// The round floor of the commons: flowers in sand-coloured stone, lake green between them, gold on the lines. Drawn with Material Maker
// (assets/materials/village-paving.ptex); how the pictures are made from it is written in assets/materials/README.md.
import {useEffect,useMemo,useState} from 'react';
import {useThree} from '@react-three/fiber';
import {CircleGeometry,MeshLambertMaterial,RepeatWrapping,SRGBColorSpace,TextureLoader,Vector2} from 'three';
import {kitRoot} from './terrain';

/** Metres one repeat of the pattern covers. */
const TILE=2.4;
export function Paving({y,radius}:{y:number;radius:number}){
 const gl=useThree(s=>s.gl),invalidate=useThree(s=>s.invalidate),[ready,setReady]=useState(false);
 const [disc,stone]=useMemo(()=>{const g=new CircleGeometry(radius,48).rotateX(-Math.PI/2),uv=g.attributes.uv,p=g.attributes.position;
  for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/TILE,-p.getZ(i)/TILE);return[g,new MeshLambertMaterial({normalScale:new Vector2(.7,.7)})]},[radius]);
 useEffect(()=>{let live=true;const load=(n:string)=>new TextureLoader().loadAsync(kitRoot+'paving/'+n+'.webp').then(t=>{t.wrapS=t.wrapT=RepeatWrapping;t.anisotropy=Math.min(4,gl.capabilities.getMaxAnisotropy());return t});
  void Promise.all([load('stone'),load('relief')]).then(([a,b])=>{if(!live){a.dispose();b.dispose();return}a.colorSpace=SRGBColorSpace;stone.map=a;stone.normalMap=b;stone.needsUpdate=true;setReady(true);invalidate()}).catch(()=>{/* without it the plain stone floor stays */});
  return()=>{live=false;stone.map?.dispose();stone.normalMap?.dispose();stone.dispose();disc.dispose()}},[disc,stone,gl,invalidate]);
 return ready?<mesh geometry={disc} material={stone} position={[0,y,0]} receiveShadow/>:null;
}
