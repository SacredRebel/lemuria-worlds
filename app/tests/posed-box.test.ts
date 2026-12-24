import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {Bone,Box3,BufferGeometry,Float32BufferAttribute,Group,Matrix4,MeshBasicMaterial,Skeleton,SkinnedMesh,Uint16BufferAttribute,Vector3} from 'three';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {posedBox} from '../src/avatar-pack/posed-box';

/** A 1.8 m stick person whose mesh comes before its bones, authored in centimetres under a 0.01 node, as Rocketbox bodies are. */
function person(){
 const hips=new Bone(),head=new Bone();hips.position.y=90;head.position.y=90;hips.add(head);hips.updateMatrixWorld(true);
 const bones=new Skeleton([hips,head]);// the pose the mesh was bound in, in the file's own centimetres
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute([-20,0,0,20,0,0,0,180,0],3));
 g.setAttribute('skinIndex',new Uint16BufferAttribute([0,0,0,0,0,0,0,0,1,0,0,0],4));g.setAttribute('skinWeight',new Float32BufferAttribute([1,0,0,0,1,0,0,0,1,0,0,0],4));
 const mesh=new SkinnedMesh(g,new MeshBasicMaterial()),root=new Group(),rig=new Group();rig.scale.setScalar(.01);rig.add(mesh,hips);root.add(rig);mesh.bind(bones,new Matrix4());
 // A model straight from the loader: nothing has worked out where its bones are.
 root.traverse(o=>o.matrixWorld.identity());return root;
}
const tall=(b:Box3)=>b.getSize(new Vector3()).y;

it('the plain measurement of a fresh copy is wrong, which is what made other players enormous',()=>{
 expect(Math.abs(tall(new Box3().setFromObject(clone(person())))-1.8)).toBeGreaterThan(.5);
});
it('a fresh copy measures its true height',()=>{expect(tall(posedBox(clone(person())))).toBeCloseTo(1.8,3)});
it('a box remembered from before the pose is not trusted',()=>{
 const body=clone(person());body.traverse(o=>{if(o instanceof SkinnedMesh)o.boundingBox=new Box3(new Vector3(),new Vector3(1,1,1))});
 expect(tall(posedBox(body))).toBeCloseTo(1.8,3);
});
it('every place that fits a person uses it',()=>{
 for(const f of ['multiplayer/live/RemotePlayers.tsx','avatar-pack/HumanModel.tsx','avatar-pack/HumanAvatarContext.tsx','avatar-pack/portrait.ts','worlds/living-earth/kit/Life.tsx','worlds/sanctuary/CourtyardLife.tsx'])
  expect(readFileSync(new URL('../src/'+f,import.meta.url),'utf8'),f).not.toMatch(/setFromObject/);
});
