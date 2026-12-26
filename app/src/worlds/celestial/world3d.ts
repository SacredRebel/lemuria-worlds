// Puts the islands in the sky: loads the far shapes first, trades them for the near ones as the player comes close,
// raises islands out of the cloud when a gate opens, and plants the gardens.
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {DRESS,dressed,setSkins,type Skins} from './materials';
import {dice,ease,ground,ISLES,NAV,type Land} from './plan';
export type Shelf=(file:string)=>string;
export type Models={props:Map<string,THREE.Object3D>;hero:Map<string,THREE.Object3D>;flora:Map<string,THREE.Mesh[]>;moon:THREE.Texture};
const two=(n:number)=>String(n).padStart(2,'0');
/** Dresses a loaded model: names in, materials out. */
export function dress(o:THREE.Object3D,shadow=true){o.traverse(q=>{const m=q as THREE.Mesh;if(!m.isMesh)return;const n=(m.material as THREE.Material).name.replace(/\.\d+$/,''),d=DRESS[n];m.material=dressed(n);m.receiveShadow=!d?.glow;m.castShadow=shadow&&!d?.glow&&d?.opacity===undefined;if(!m.geometry.attributes.color){m.geometry.setAttribute('color',new THREE.BufferAttribute(new Float32Array(m.geometry.attributes.position.count*3).fill(1),3))}if(d?.kind==='falls')m.renderOrder=4;if(d?.kind==='water')m.renderOrder=2;if(d?.kind==='crystal')m.renderOrder=3});return o}
/** Small moving things are bent in their own metres, so their packed positions are unpacked into real ones. */
function unpack(o:THREE.Object3D){o.traverse(q=>{const m=q as THREE.Mesh;if(!m.isMesh)return;m.updateMatrix();const g=m.geometry.clone(),p=g.attributes.position,n=g.attributes.normal,P=new Float32Array(p.count*3),N=new Float32Array(p.count*3),v=new THREE.Vector3(),k=new THREE.Matrix3().getNormalMatrix(m.matrix);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m.matrix).toArray(P,i*3);v.fromBufferAttribute(n,i).applyMatrix3(k).normalize().toArray(N,i*3)}g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.computeBoundingSphere();g.computeBoundingBox();m.geometry=g;m.position.set(0,0,0);m.quaternion.identity();m.scale.set(1,1,1);m.updateMatrix()});return o}
export async function loadWorld(scene:THREE.Scene,shelf:Shelf,progress:(part:number)=>void){
 const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);const get=(f:string)=>loader.loadAsync(shelf(f)).then(g=>g.scene);
 const FAR=ISLES.map(I=>`isle-${two(I.i+1)}-far.glb`),first=['materials.glb','bridges.glb','continents.glb','props.glb','traveller.glb','flora.glb','isle-01.glb'];let got=0;const step=<T>(p:Promise<T>)=>p.then(v=>{progress(++got/(FAR.length+first.length));return v});
 const [[mats,bridges,lands,props,hero,flora,near0],far]=await Promise.all([Promise.all(first.map(f=>step(get(f)))),Promise.all(FAR.map(f=>step(get(f))))]);
 // ---- stone and turf
 const skins={} as Skins;mats.traverse(q=>{const m=q as THREE.Mesh;if(!m.isMesh)return;const s=m.material as THREE.MeshStandardMaterial,n=s.name.replace('tex_','').replace(/\.\d+$/,'') as keyof Skins;if(n==='moon')skins.moon=s.map!;else skins[n]={map:s.map!,normal:s.normalMap!,rough:s.roughnessMap!}});setSkins(skins);
 const root=new THREE.Group();root.name='kingdom';scene.add(root);
 const isles=ISLES.map((I,i)=>{const g=new THREE.Group();g.name=I.id;g.position.set(I.x,I.y,I.z);const f=dress(far[i],false);g.add(f);root.add(g);return{I,g,far:f as THREE.Object3D,near:null as THREE.Object3D|null,asked:false,lift:0,seen:true}});
 const setNear=(i:number,o:THREE.Object3D)=>{const q=isles[i];q.near=dress(o);q.near.visible=false;q.g.add(q.near)};setNear(0,near0);isles[0].asked=true;
 dress(bridges);const spans=NAV.bridges.map(b=>{const o=bridges.getObjectByName(b.id)!;return{b,o,lift:0}});for(const s of spans)root.add(s.o);
 dress(lands,false);root.add(lands);
 const names=(o:THREE.Object3D)=>{dress(unpack(o));const m=new Map<string,THREE.Object3D>();for(const c of[...o.children])m.set(c.name,c);return m};
 // ---- everything that grows, as instances
 const plants=NAV.islands.flatMap((q,i)=>q.plants.map(p=>({kind:p[0] as string,x:ISLES[i].x+(p[1] as number),y:ISLES[i].y+(p[2] as number),z:ISLES[i].z+(p[3] as number),s:p[4] as number,a:p[5] as number,i})));
 const grown=new Map<string,THREE.Mesh[]>();dress(unpack(flora));flora.updateMatrixWorld(true);for(const c of flora.children){const l:THREE.Mesh[]=[];c.traverse(m=>{if((m as THREE.Mesh).isMesh)l.push(m as THREE.Mesh)});grown.set(c.name,l)}
 const kinds=['tree','blossom','cypress','crown','bed'],beds=kinds.flatMap(k=>['','-far'].map(far=>{const n=plants.filter(p=>p.kind===k).length;return{k,far:Boolean(far),of:(grown.get(k+far)??[]).map(m=>{const im=new THREE.InstancedMesh(m.geometry,m.material,Math.max(1,n));im.count=0;im.frustumCulled=false;im.castShadow=!far;im.receiveShadow=true;const base=m.matrixWorld.clone();root.add(im);return{im,base}})}}));
 const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),P=new THREE.Vector3(),S=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),T=new THREE.Matrix4();let sown='';
 const plant=(c:THREE.Vector3,reach:number,land:Land)=>{const key=`${Math.round(c.x/9)},${Math.round(c.z/9)},${reach},${isles.map(q=>q.lift>=0&&land.sunk[q.I.i]<.01?1:Math.round(q.lift*4)).join()}`;if(key===sown)return;sown=key;
  for(const b of beds)for(const o of b.of)o.im.count=0;
  for(const p of plants){const q=isles[p.i];if(!q.seen)continue;const d=Math.hypot(p.x-c.x,p.y-c.y,p.z-c.z),small=p.kind==='bed',lim=small?reach*.55:reach;if(small&&d>reach*2.6)continue;const b=beds.find(b=>b.k===p.kind&&b.far===(d>lim))!;P.set(p.x,p.y+q.lift,p.z);Q.setFromAxisAngle(UP,p.a);S.setScalar(p.s);M.compose(P,Q,S);for(const o of b.of){T.multiplyMatrices(M,o.base);o.im.setMatrixAt(o.im.count++,T)}}
  for(const b of beds)for(const o of b.of)o.im.instanceMatrix.needsUpdate=true};
 // ---- grass around the player's feet
 const TUFTS=5200,tm=grown.get('tuft')![0],tufts=new THREE.InstancedMesh(tm.geometry,tm.material,TUFTS);tufts.count=0;tufts.frustumCulled=false;tufts.receiveShadow=true;root.add(tufts);const tb=tm.matrixWorld.clone();let mown='';
 const grass=(c:THREE.Vector3,amount:number,land:Land)=>{const cell=.62,R=Math.round(40*Math.sqrt(amount)),cx=Math.floor(c.x/3)*3,cz=Math.floor(c.z/3)*3,key=`${cx},${cz},${Math.round(c.y/6)},${amount}`;if(key===mown)return;mown=key;let n=0;if(amount>0)for(let a=-R;a<=R&&n<TUFTS;a++)for(let b=-R;b<=R&&n<TUFTS;b++){if(a*a+b*b>R*R)continue;const gx=Math.floor(cx/cell)+a,gz=Math.floor(cz/cell)+b,r=dice(gx*7919+gz*104729),x=(gx+r())*cell,z=(gz+r())*cell,g=ground(land,x,c.y+7,z,0);if(!g||g.kind!=='turf')continue;const far=1-ease(R*.6,R,Math.hypot(a,b));P.set(x,g.y-.03,z);Q.setFromAxisAngle(UP,r()*6.3);S.setScalar((.55+r()*.75)*(.3+.7*far));M.compose(P,Q,S);T.multiplyMatrices(M,tb);tufts.setMatrixAt(n++,T)}tufts.count=n;tufts.instanceMatrix.needsUpdate=true};
 const calls=(i:number)=>{const q=isles[i];if(q.asked)return;q.asked=true;get(`isle-${two(i+1)}.glb`).then(o=>setNear(i,o)).catch(()=>{q.asked=false})};
 return{root,isles,spans,models:{props:names(props),hero:names(hero),flora:grown,moon:skins.moon} as Models,
  /** Loads the next island before it is needed. */
  expect:calls,
  ready:(i:number)=>Boolean(isles[i].near),
  update(c:THREE.Vector3,land:Land,near:number,trees:number,tufting:number){
   for(const q of isles){const I=q.I,s=land.sunk[I.i];q.lift=-s;q.seen=s<150;q.g.visible=q.seen;q.g.position.y=I.y-s;if(!q.seen)continue;const d=Math.hypot(I.x-c.x,I.y-c.y,I.z-c.z)-I.r;if(d<near+90)calls(I.i);const n=Boolean(q.near)&&d<near;if(q.near)q.near.visible=n;q.far.visible=!n}
   for(const p of spans){const up=p.b.part===null?land.open[p.b.from-1]:(p.b.part??0)<land.spans;p.lift+=((up?0:-70)-p.lift)*.06;if(up&&p.lift>-.02)p.lift=0;p.o.visible=up;p.o.position.y=p.lift}
   plant(c,trees,land);grass(c,tufting,land)},
  /** Bridges and islands jump to where they belong, for a save that is picked up again. */
  settle(){for(const p of spans)p.lift=0;sown=mown=''},
  hideSpans(){for(const p of spans)if(!p.o.visible)p.lift=-70}};
}
export type World=Awaited<ReturnType<typeof loadWorld>>;
