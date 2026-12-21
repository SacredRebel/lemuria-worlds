// Gates, bed plants and the pavilion ring for the flat-screen courtyard. Positions come from the callers.
import {useEffect,useMemo} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {greyTexture,Instances,noiseField} from './CourtyardNature';
import type {Placed} from './courtyard-land';
import type {Point} from './sanctuary';

/** Turned stone with crisp edges: one band per pair of [radius, height]. List the outside going up. */
export function turned(profile:readonly (readonly [number,number])[],sides:number){
 const bands=profile.slice(1).map((to,i)=>new THREE.LatheGeometry([new THREE.Vector2(...profile[i]),new THREE.Vector2(...to)],sides));
 const g=mergeGeometries(bands);bands.forEach(b=>b.dispose());return g;
}
const merged=(parts:THREE.BufferGeometry[])=>{const flat=parts.map(p=>p.index?p.toNonIndexed():p),g=mergeGeometries(flat);flat.forEach(p=>p.dispose());parts.forEach(p=>p.dispose());return g};

function gateGeometry(){
 const post=(x:number)=>turned([[.2,.1],[.2,.24],[.165,.28],[.135,.32],[.115,1.34],[.14,1.37],[.18,1.44],[.18,1.52],[0,1.52]],14).translate(x,0,0);
 const arch=(outer:number,inner:number,depth:number)=>{const s=new THREE.Shape();s.absarc(0,0,outer,0,Math.PI,false);s.absarc(0,0,inner,Math.PI,0,true);return new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:18}).translate(0,1.51,-depth/2)};
 return {
  // The ring stands in a small cradle on the step.
  stone:merged([turned([[.94,0],[.94,.07],[.84,.07],[.84,.14],[0,.14]],32),post(-.88),post(.88),arch(1.03,.75,.3),arch(1.1,1.03,.38),new THREE.TorusGeometry(.68,.075,8,28).translate(0,.95,0),new THREE.BoxGeometry(.52,.14,.24).translate(0,.2,0)]),
  gold:merged([arch(.905,.875,.316),new THREE.CylinderGeometry(.075,.075,.4,20).rotateX(Math.PI/2).translate(0,2.42,0),...[-.88,.88].map(x=>new THREE.CylinderGeometry(.146,.146,.035,14).translate(x,1.3,0))]),
  glow:new THREE.TorusGeometry(.605,.016,4,32).translate(0,.95,0),
  veil:new THREE.CircleGeometry(.605,40).translate(0,.95,0),
 };
}
const veilVertex='varying vec2 vAt;\nvoid main(){ vAt=position.xy-vec2(0.,.95); gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }';
const veilFragment=`uniform float time; uniform sampler2D waves; varying vec2 vAt;
void main(){ float r=length(vAt)/.605, s=texture2D(waves,vAt*.8+vec2(time*.02,time*.035)).r*.6+texture2D(waves,vAt*1.7-vec2(time*.03,-time*.02)).r*.4;
 float ring=.5+.5*sin(r*16.-time*1.1); float a=mix(.1,.46,r*r)+smoothstep(.45,.8,s)*.3*(.6+.4*ring);
 gl_FragColor=vec4(mix(vec3(.16,.5,.46),vec3(.8,.97,.9),smoothstep(.4,.85,s)*.8+.2*ring*r),a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const STONE=['#e2d2b4','#cfbd9e'],GOLD=['#e9c67c'],GLOW=['#7fe0cf'];
export function CourtyardGates({places,calm}:{places:readonly Point[];calm:boolean}){
 const made=useMemo(()=>{
  const field=noiseField(128,5,4,61),grain=greyTexture(128,field,.2,1),waves=greyTexture(128,noiseField(128,4,4,67));
  return {...gateGeometry(),grain,waves,
   stoneMaterial:new THREE.MeshStandardMaterial({roughness:.9,map:greyTexture(128,field,.8,1),bumpMap:grain,bumpScale:1.4}),
   goldMaterial:new THREE.MeshStandardMaterial({roughness:.38,metalness:.35,emissive:'#7a5a24',emissiveIntensity:.25}),
   glowMaterial:new THREE.MeshBasicMaterial({toneMapped:false}),
   veilMaterial:new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:veilVertex,fragmentShader:veilFragment,uniforms:{time:{value:3},waves:{value:waves}}}),
  };
 },[]);
 useEffect(()=>()=>{for(const v of Object.values(made))v.dispose();made.stoneMaterial.map?.dispose()},[made]);
 useFrame((_,delta)=>{if(!calm)made.veilMaterial.uniforms.time.value+=Math.min(delta,.1)});
 const items=useMemo(()=>places.map((p,i):Placed=>({x:p.x,y:0,z:p.z,s:1,turn:0,tone:(i*.37)%1})),[places]);
 return <>
  <Instances items={items} geometry={made.stone} material={made.stoneMaterial} colors={STONE} cast receive/>
  <Instances items={items} geometry={made.gold} material={made.goldMaterial} colors={GOLD}/>
  <Instances items={items} geometry={made.glow} material={made.glowMaterial} colors={GLOW}/>
  <Instances items={items} geometry={made.veil} material={made.veilMaterial} colors={GLOW}/>
 </>;
}

const lanternPlaces=[-2.3,2.3].flatMap(x=>[-2.2,1.2].map((z,i):Placed=>({x,y:0,z,s:1,turn:0,tone:i*.6})));
/** Low stone lanterns along the path, where the plain posts stand. */
export function CourtyardLanterns(){
 const made=useMemo(()=>({
  stone:merged([turned([[.19,0],[.19,.07],[.13,.1],[.1,.36],[.15,.4],[.15,.43],[0,.43]],12),turned([[.17,.64],[.19,.66],[.05,.76],[.035,.8],[0,.82]],12),...[0,1,2,3].map(i=>new THREE.CylinderGeometry(.013,.013,.23,5).translate(Math.cos(i*Math.PI/2)*.12,.535,Math.sin(i*Math.PI/2)*.12))]),
  light:new THREE.CylinderGeometry(.075,.085,.19,12).translate(0,.53,0),
  stoneMaterial:new THREE.MeshStandardMaterial({roughness:.92}),lightMaterial:new THREE.MeshStandardMaterial({color:'#ffd79a',emissive:'#ffa848',emissiveIntensity:1.5,roughness:.5}),
 }),[]);
 useEffect(()=>()=>{for(const v of Object.values(made))v.dispose()},[made]);
 return <><Instances items={lanternPlaces} geometry={made.stone} material={made.stoneMaterial} colors={STONE} cast receive/><Instances items={lanternPlaces} geometry={made.light} material={made.lightMaterial} colors={['#ffffff']}/></>;
}

/** `leaves` curved leaves round one stem, 1 unit tall at most. Heads are small flower tips. */
function plantGeometry(leaves:number,spread:number,width:number,heads:number){
 const position:number[]=[],color:number[]=[],index:number[]=[];
 const put=(x:number,y:number,z:number,r:number,g:number,b:number)=>{position.push(x,y,z);color.push(r,g,b)};
 for(let i=0;i<leaves;i++){
  const a=i*2.39996,inner=i/leaves,lean=spread*(1-.65*inner),tall=.6+.4*inner,c=Math.cos(a),s=Math.sin(a),start=position.length/3;
  [[0,.25],[.4,1],[.78,.75],[1,0]].forEach(([t,w])=>{
   const out=lean*t,up=tall*(t-.45*lean*t*t),half=w*width/2,k=.45+.55*t;
   for(const side of w?[-1,1]:[0])put(c*out-s*half*side,up+(side?.06*w:0),s*out+c*half*side,k,k,k*.92);
  });
  index.push(start,start+1,start+2,start+1,start+3,start+2,start+2,start+3,start+4,start+3,start+5,start+4,start+4,start+5,start+6);
 }
 for(let i=0;i<heads;i++){
  const a=i*2.39996+.7,r=.08+.1*(i%3),x=Math.cos(a)*r,z=Math.sin(a)*r,y=.92+.1*(i%2),w=.05,start=position.length/3;
  for(const [dx,dy,dz] of [[0,-.14,0],[w,0,0],[0,0,w],[-w,0,0],[0,0,-w],[0,.12,0]])put(x+dx,y+dy,z+dz,1.5,1.05,1.45);
  for(const [p,q] of [[1,2],[2,3],[3,4],[4,1]])index.push(start,start+p,start+q,start+5,start+q,start+p);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));g.setIndex(index);g.computeVertexNormals();return g;
}
const LEAF=['#5f9a4a','#8db75a','#a9b96a'],HERB=['#6f9c63','#8fae84'];
/** Leafy plants in beds; every third one is a flowering herb. */
export function BedPlants({items}:{items:readonly Placed[]}){
 const made=useMemo(()=>({leafy:plantGeometry(11,.62,.3,0),herb:plantGeometry(12,.4,.09,5),material:new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.8})}),[]);
 useEffect(()=>()=>{made.leafy.dispose();made.herb.dispose();made.material.dispose()},[made]);
 const [leafy,herb]=useMemo(()=>[items.filter((_,i)=>i%3!==2),items.filter((_,i)=>i%3===2)],[items]);
 return <>
  {leafy.length>0&&<Instances key={'l'+leafy.length} items={leafy} geometry={made.leafy} material={made.material} colors={LEAF} cast receive/>}
  {herb.length>0&&<Instances key={'h'+herb.length} items={herb} geometry={made.herb} material={made.material} colors={HERB} cast receive/>}
 </>;
}
