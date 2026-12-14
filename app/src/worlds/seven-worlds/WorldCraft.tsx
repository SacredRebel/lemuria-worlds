import {useEffect,useMemo,useRef} from 'react';
import {useGLTF} from '@react-three/drei';
import * as THREE from 'three';

export type CraftPiece={x:number;y:number;z:number;sx:number;sy:number;sz:number;angle:number;color:string};
type Style={foliage:string[];flowers:string[];spread:number;vertical:number};
const styles:Record<string,Style>={
 'lemurian-sanctuary':{foliage:['#537d3c','#6c984b','#345b32'],flowers:['#f0dbb0','#d5a9c7'],spread:1.1,vertical:.8},
 'living-gardens':{foliage:['#6b923e','#3b7438','#9db45d'],flowers:['#e2aa55','#e6d8a4','#b983af'],spread:1.2,vertical:.75},
 'water-sanctuary':{foliage:['#447e58','#548d71','#8dbb77'],flowers:['#eee7d3','#8dcabf'],spread:.85,vertical:1.25},
 'house-of-wisdom':{foliage:['#788b50','#a3a36a','#4f7141'],flowers:['#d8b4a0','#efdfbb'],spread:.9,vertical:1.1},
 'community-circle':{foliage:['#5c8c45','#87a953','#386d3e'],flowers:['#d4a55d','#e3c4cf'],spread:1.1,vertical:.85},
 'black-mountain-ranch':{foliage:['#697b42','#8e9254','#465c32'],flowers:['#cfb867','#c8b3db'],spread:1.35,vertical:.65},
 'future-earth':{foliage:['#488a60','#78a568','#3f7454'],flowers:['#e0d7a4','#90cabe'],spread:1.05,vertical:.95}
};
function rng(seed:number){let s=seed>>>0;return()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}}
function Instances({pieces,kind}:{pieces:CraftPiece[];kind:'leaf'|'flower'|'trim'|'trunk'}){
 const ref=useRef<THREE.InstancedMesh>(null);
 useEffect(()=>{const mesh=ref.current;if(!mesh)return;const o=new THREE.Object3D(),c=new THREE.Color();pieces.forEach((p,i)=>{o.position.set(p.x,p.y,p.z);o.scale.set(p.sx,p.sy,p.sz);o.rotation.set(0,p.angle,0);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,c.set(p.color))});mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere()},[pieces]);
 if(!pieces.length)return null;
 return <instancedMesh ref={ref} args={[undefined,undefined,pieces.length]}>{kind==='trunk'?<cylinderGeometry args={[.7,1,1,7]}/>:kind==='trim'?<boxGeometry args={[1,1,1]}/>:<icosahedronGeometry args={[1,kind==='leaf'?1:0]}/>}<meshStandardMaterial roughness={kind==='trim'?.72:.94} metalness={kind==='trim'?.1:0}/></instancedMesh>;
}
// Geometry overlays are non-walkable crowns above existing trees, exterior flowers,
// and roof details within the original roof footprint. No navigation changes.
export function buildWorldCraftParts(id:string,scene:THREE.Object3D,battery:boolean){
  const style=styles[id]??styles['lemurian-sanctuary'],r=rng(Array.from(id).reduce((a,c)=>a+c.charCodeAt(0),0));
  const leaves:CraftPiece[]=[],flowers:CraftPiece[]=[],trim:CraftPiece[]=[],trunks:CraftPiece[]=[];
  const v=new THREE.Vector3();scene.updateMatrixWorld(true);
  const crowns:{x:number;y:number;z:number;size:number}[]=[];
  const roofTrim=(b:THREE.Box3)=>{const s=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());
   if(s.x>1&&s.z>1&&b.max.y>2){for(let i=0;i<7;i++){trim.push({x:b.min.x+s.x*(i+.5)/7,y:b.max.y+.035,z:center.z,sx:.045,sy:.055,sz:s.z*.88,angle:0,color:'#95724d'})}}};
  scene.traverse(node=>{
   // Material-batched worlds (batch-glb.mjs) no longer carry one node per tree or roof; their world
   // positions and bounds ride in an 'anchors' node, read here exactly as the per-node path below reads them.
   const anchors=(node.userData as {anchors?:{name:string;position:number[];min:number[];max:number[]}[]}).anchors;
   if(Array.isArray(anchors)){for(const a of anchors){const b=new THREE.Box3(new THREE.Vector3(...a.min),new THREE.Vector3(...a.max));
    if(/^canopy lower/i.test(a.name))crowns.push({x:a.position[0],y:Math.max(2.2,a.position[1]),z:a.position[2],size:Math.max(.6,Math.min(2,(a.max[0]-a.min[0])*.42))});
    else if(/^cedar.?roof/i.test(a.name))roofTrim(b)}return}
   if(node.name.replace(/_/g,' ').toLowerCase().startsWith('canopy lower')){
    node.getWorldPosition(v);const b=new THREE.Box3().setFromObject(node),s=b.getSize(new THREE.Vector3());
    crowns.push({x:v.x,y:Math.max(2.2,v.y),z:v.z,size:Math.max(.6,Math.min(2,s.x*.42))});
   }
   if(/cedar.?roof/i.test(node.name)&&node instanceof THREE.Mesh)roofTrim(new THREE.Box3().setFromObject(node));
  });
  // Sanctuary geometry is merged; decorate only outside its existing walkable envelope.
  if(!crowns.length)for(let i=0;i<24;i++){const a=i*Math.PI*2/24;const x=Math.cos(a)*42,z=Math.sin(a)*42;if(Math.hypot(x-39,z-9)<6||Math.hypot(x+39,z+13)<6)continue;crowns.push({x,y:3.1,z,size:1.25});trunks.push({x,y:1.55,z,sx:.18,sy:3.1,sz:.18,angle:0,color:'#76583c'})}
  crowns.forEach(t=>{for(let j=0;j<(battery?4:10);j++){
   const a=j*2.39996,rr=t.size*(.24+r()*.59)*style.spread,sz=t.size*(.28+r()*.24);
   leaves.push({x:t.x+Math.cos(a)*rr,y:t.y+.5+r()*1.2,z:t.z+Math.sin(a)*rr,sx:sz*style.spread,sy:sz*style.vertical,sz,angle:a,color:style.foliage[j%style.foliage.length]});
  }});
  if(!battery)for(let i=0;i<144;i++){const side=i%2?1:-1,x=side*(44+r()*3),z=-30+r()*60,y=.12+r()*.2;flowers.push({x,y,z,sx:.10+r()*.12,sy:.13+r()*.15,sz:.10+r()*.12,angle:r()*6.28,color:style.flowers[i%style.flowers.length]})}
  return {leaves,flowers,trim,trunks};
}
// Static geometry for portable GLB/USDZ exports. Merge per category using shared instance transforms for rendering; portable export uses ordinary meshes for compatibility.
export function buildPortableCraft(id:string,scene:THREE.Object3D){
 const parts=buildWorldCraftParts(id,scene,true),group=new THREE.Group();group.name='Lemuria portable landscape detail';
 const geometries={trunks:new THREE.CylinderGeometry(.7,1,1,7),leaves:new THREE.IcosahedronGeometry(1,1),flowers:new THREE.IcosahedronGeometry(1,0),trim:new THREE.BoxGeometry(1,1,1)};
 const materials=new Map<string,THREE.MeshStandardMaterial>();
 for(const category of ['trunks','leaves','flowers','trim'] as const){
  for(const p of parts[category]){let m=materials.get(p.color);if(!m){m=new THREE.MeshStandardMaterial({color:p.color,roughness:.94});materials.set(p.color,m)}const mesh=new THREE.Mesh(geometries[category],m);mesh.name=category;mesh.position.set(p.x,p.y,p.z);mesh.scale.set(p.sx,p.sy,p.sz);mesh.rotation.y=p.angle;group.add(mesh)}
  if(!parts[category].length)geometries[category].dispose();
 }
 return group;
}
export function WorldCraft({id,url,battery}:{id:string;url:string;battery:boolean}){
 const {scene}=useGLTF(url);
 const parts=useMemo(()=>buildWorldCraftParts(id,scene,battery),[id,scene,battery]);
 return <group name="Lemuria authored visual craft"><Instances pieces={parts.trunks} kind="trunk"/><Instances pieces={parts.leaves} kind="leaf"/><Instances pieces={parts.flowers} kind="flower"/>{!battery&&<Instances pieces={parts.trim} kind="trim"/>}</group>;
}
