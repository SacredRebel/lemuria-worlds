// A soft shape of light, standing where somebody is until their own figure has arrived. One small picture, one sprite, no light source.
import {useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {AdditiveBlending,CanvasTexture,SpriteMaterial,type Sprite} from 'three';
import type {BodyMotion} from '../../avatar-pack/Character';
/** How long a figure may take before the drawn one stands in for it. */
export const LIGHT_MS=15_000;
let soft:SpriteMaterial|null=null;
function glow(){
 if(soft)return soft;const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d')!;
 const blob=(x:number,y:number,rx:number,ry:number,a:number)=>{g.save();g.translate(x,y);g.scale(rx,ry);const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,`rgba(255,232,184,${a})`);q.addColorStop(.55,`rgba(255,222,160,${a*.45})`);q.addColorStop(1,'rgba(255,214,140,0)');g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()};
 blob(32,26,15,17,.8);blob(32,72,24,52,.8);return soft=new SpriteMaterial({map:new CanvasTexture(c),transparent:true,opacity:0,depthWrite:false,blending:AdditiveBlending,fog:false});
}
export function LightFigure({motion}:{motion:BodyMotion}){
 const at=useRef<Sprite>(null),mine=useMemo(()=>glow().clone(),[]),t=useRef(0);
 useFrame((_,dt)=>{const s=at.current,m=motion.current;if(!s)return;t.current+=Math.min(dt,.1);mine.opacity=Math.min(.5,t.current)*(1+.12*Math.sin(t.current*2));s.position.set(m.x,m.y+.95,m.z)});
 return<sprite ref={at} material={mine} scale={[.95,1.9,1]} raycast={()=>{}}/>;
}
