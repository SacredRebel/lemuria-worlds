import {existsSync,readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {AnimationMixer,type Object3D} from 'three';
import {GLTFLoader,type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {ANIMALS} from '../src/movement/animals.mjs';
const at=new URL('../../assets/export/assets/moves/animals/',import.meta.url),have=existsSync(at);
(have?it:it.skip)('every move of the animals opens and moves its skeleton',async()=>{
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);let count=0;
 for(const[animal,moves]of Object.entries(ANIMALS))for(const name of Object.keys(moves)){
  const b=readFileSync(new URL(animal+'-'+name+'.glb',at)),g=await new Promise<GLTF>((ok,no)=>loader.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length) as ArrayBuffer,'',ok,no)),bones:Object3D[]=[];g.scene.traverse(o=>{if((o as {isBone?:boolean}).isBone)bones.push(o)});
  expect(bones.length,animal+' '+name).toBeGreaterThan(20);const mixer=new AnimationMixer(g.scene),clip=g.animations[0],pose=()=>bones.map(o=>o.quaternion.toArray().map(v=>v.toFixed(3)).join()+o.position.toArray().map(v=>v.toFixed(3)).join()).join('|');mixer.clipAction(clip).play();mixer.update(0);const first=pose();mixer.update(clip.duration*.4);expect(pose()===first,animal+' '+name+' stands still').toBe(false);count++}
 expect(count).toBe(84);
},60000);
