import {useMemo} from 'react';
import * as THREE from 'three';

export type WorldLight='day'|'golden'|'dawn';
type Palette={horizon:string;zenith:string;ridge:string;near:string;sun:string;ground:string};
const palettes:Record<string,Palette>={
 'lemurian-sanctuary':{horizon:'#cbded8',zenith:'#678ea8',ridge:'#527c75',near:'#718d6b',sun:'#fff0d4',ground:'#65785a'},
 'living-gardens':{horizon:'#e1e9ce',zenith:'#8bb8cb',ridge:'#65885c',near:'#829956',sun:'#fff2c4',ground:'#73814c'},
 'water-sanctuary':{horizon:'#c2e7e3',zenith:'#669ab4',ridge:'#547c88',near:'#64978a',sun:'#e7f7ff',ground:'#597e70'},
 'house-of-wisdom':{horizon:'#ebd9bd',zenith:'#9daac1',ridge:'#8e816b',near:'#a99470',sun:'#ffe2b5',ground:'#93866a'},
 'community-circle':{horizon:'#efd9bd',zenith:'#9aa9bb',ridge:'#7a896e',near:'#88915c',sun:'#ffdcac',ground:'#727e5a'},
 'black-mountain-ranch':{horizon:'#f0dfc6',zenith:'#7eafcb',ridge:'#927e66',near:'#a49567',sun:'#ffdfae',ground:'#927a56'},
 'future-earth':{horizon:'#c9e5da',zenith:'#729dbd',ridge:'#507e79',near:'#719b76',sun:'#fff8d9',ground:'#6d8f78'}
};
export function worldAtmosphere(id:string,light:WorldLight){
 const p=palettes[id]??palettes['lemurian-sanctuary'];
 if(light==='golden')return {...p,horizon:'#f3cba2',zenith:'#777eaa',sun:'#ffd099',intensity:2.6,ambient:1.0,position:[-34,18,12] as [number,number,number]};
 if(light==='dawn')return {...p,horizon:'#e9cbce',zenith:'#637d9f',sun:'#ffdec8',intensity:1.65,ambient:1.1,position:[31,13,-24] as [number,number,number]};
 return {...p,intensity:2.2,ambient:1.45,position:[20,35,10] as [number,number,number]};
}
// Distant atmospheric scenery only: no geometry in the 32 m navigation envelope,
// no replacement GLB, no geographic or exported-asset claim.
export function ridgeGeometry(radius:number,height:number,phase:number){
 const positions:number[]=[],indices:number[]=[];
 const n=96;
 for(let i=0;i<=n;i++){
  const a=i/n*Math.PI*2;
  const wave=.55+.23*Math.sin(a*5+phase)+.15*Math.sin(a*9+phase*2)+.07*Math.cos(a*17);
  positions.push(Math.cos(a)*radius,-2,Math.sin(a)*radius,Math.cos(a)*(radius+5),height*wave,Math.sin(a)*(radius+5),Math.cos(a)*(radius+17),-2,Math.sin(a)*(radius+17));
  if(i<n){const j=i*3,k=j+3;indices.push(j,k,j+1,k,k+1,j+1,j+1,k+1,j+2,k+1,k+2,j+2)}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
const vertex='varying vec3 skyDirection; void main(){skyDirection=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}';
// Cinematic daylight (P4): a soft sun disc and halo toward the world's sun, and warm haze at the horizon.
const fragment='varying vec3 skyDirection; uniform vec3 horizon; uniform vec3 zenith; uniform vec3 sunColor; uniform vec3 sunDir; void main(){vec3 d=normalize(skyDirection); float h=d.y; float t=smoothstep(0.0,0.85,max(0.0,h)); float s=max(0.0,dot(d,sunDir)); vec3 c=mix(horizon,zenith,t); c=mix(c,sunColor,.22*pow(1.0-abs(h),6.0)*(.5+.5*s)); c+=sunColor*(.30*pow(s,10.0)+.9*smoothstep(.9993,.9997,s)); gl_FragColor=vec4(c,1.0); #include <tonemapping_fragment>\n #include <colorspace_fragment>\n }'.replace('; #include',';\n #include');
export function WorldAtmosphere({id,light,battery}:{id:string;light:WorldLight;battery:boolean}){
 const p=worldAtmosphere(id,light),phase=Array.from(id).reduce((n,c)=>n+c.charCodeAt(0),0)*.035;
 const height=id==='black-mountain-ranch'?23:id==='water-sanctuary'?10:id==='house-of-wisdom'?17:14;
 const far=useMemo(()=>ridgeGeometry(76,height,phase),[height,phase]),near=useMemo(()=>ridgeGeometry(48,height*.47,phase+2),[height,phase]);
 const [sx,sy,sz]=p.position;const uniforms=useMemo(()=>({horizon:{value:new THREE.Color(p.horizon)},zenith:{value:new THREE.Color(p.zenith)},sunColor:{value:new THREE.Color(p.sun)},sunDir:{value:new THREE.Vector3(sx,sy,sz).normalize()}}),[p.horizon,p.zenith,p.sun,sx,sy,sz]);
 return <group>
  <mesh renderOrder={-100}><sphereGeometry args={[145,24,12]}/><shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} side={THREE.BackSide} depthWrite={false}/></mesh>
  <mesh geometry={far}><meshStandardMaterial color={p.ridge} roughness={1} side={THREE.DoubleSide}/></mesh>
  {!battery&&<mesh geometry={near}><meshStandardMaterial color={p.near} roughness={1} side={THREE.DoubleSide}/></mesh>}
 </group>;
}
