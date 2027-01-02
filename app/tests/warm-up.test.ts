import {Group,Mesh,PointLight,Scene} from 'three';
import {expect,test} from 'vitest';
import {warmUp} from '../src/shared/spatial/warm-up';
test('draws everything once, also what is behind the camera or still hidden, and leaves the scene as it was',()=>{
 const s=new Scene(),a=new Mesh(),b=new Mesh(),lamp=new Group();b.frustumCulled=b.visible=lamp.visible=false;lamp.add(new PointLight());s.add(a,b,lamp);let seen:boolean[]=[];
 const now=()=>[a.frustumCulled,b.visible,lamp.visible];warmUp(s,()=>{seen=now()},false);expect(seen).toEqual([false,true,false]);expect(now()).toEqual([true,false,false]);
 expect(()=>warmUp(s,()=>{throw Error('lost')},false)).toThrow('lost');expect(now()).toEqual([true,false,false]);seen=[];warmUp(s,()=>{seen=now()},true);expect(seen).toEqual([]);
});
