import {expect,it} from 'vitest';
import * as THREE from 'three';
import {walker} from '../src/worlds/skysea/crowd';
it('no leg comes out through the robe in the Sky Sea, walking, running or sprinting',()=>{
 for(const v of [1.6,3.6,7]){const w=walker('#2f7f80') as ReturnType<typeof walker>&{robe:{back:number}},root=w.root,body=root.children[2] as THREE.Mesh,ray=new THREE.Raycaster();let out=0,seen=0;
  for(let f=0;f<200;f++){root.position.z+=v/60*Math.min(1,f/60);w.pose(1/60,v,'',{});if(f<60||f%4)continue;root.updateMatrixWorld(true);body.geometry.boundingSphere=null;
   for(const g of [root.children[0],root.children[1]]){const m=g.children[0] as THREE.Mesh,p=m.geometry.getAttribute('position');
    for(let i=0;i<p.count;i++){const at=m.localToWorld(new THREE.Vector3().fromBufferAttribute(p,i));if(at.y<.46)continue;seen++;
     const mid=new THREE.Vector3(root.position.x,at.y,root.position.z+Math.sin(body.rotation.x)*at.y-w.robe.back*((1.18-at.y)/.78)**2),far=at.distanceTo(mid);if(far<.02)continue;
     ray.set(mid,at.sub(mid).normalize());const hit=ray.intersectObject(body,false)[0];if(hit&&hit.distance<far)out++}}}
  expect(seen).toBeGreaterThan(500);expect(out).toBe(0)}
});
