// The land mirrored in still water, for High and Ultra: the scene drawn once more from under the surface into a picture the water
// reads. Only while water is near, and never what lies below it.
import {useEffect,useMemo,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {HalfFloatType,LinearFilter,Matrix4,PerspectiveCamera,Plane,Vector3,Vector4,WebGLRenderTarget,type IUniform,type Object3D} from 'three';

export type Glass={picture:IUniform;at:IUniform<Matrix4>;on:IUniform<number>};
export const newGlass=():Glass=>({picture:{value:null},at:{value:new Matrix4()},on:{value:0}});
export function Mirror({glass,level,x,z,reach,scale}:{glass:Glass;level:number;x:number;z:number;reach:number;scale:number}){
 const gl=useThree(s=>s.gl),scene=useThree(s=>s.scene),turn=useRef(false),own=useMemo(()=>({to:new WebGLRenderTarget(4,4,{type:HalfFloatType,minFilter:LinearFilter,magFilter:LinearFilter}),eye:new PerspectiveCamera(),p:new Vector3(),d:new Vector3(),up:new Vector3(),plane:new Plane(),clip:new Vector4(),q:new Vector4(),size:new Vector3()}),[]);
 useEffect(()=>()=>{own.to.dispose();glass.on.value=0;glass.picture.value=null},[own,glass]);
 useFrame(({camera:c,size,viewport})=>{
  // On High every second frame: the picture is laid on the water from where it was taken, so it stays in place between.
  if(scale<.5&&glass.on.value>0&&(turn.current=!turn.current))return;
  const cam=c as PerspectiveCamera,away=Math.hypot(cam.position.x-x,cam.position.z-z),high=cam.position.y-level;glass.on.value=0;
  if(high<.05||away>reach+220)return;glass.on.value=1-Math.min(1,Math.max(0,(away-reach-120)/100));
  const w=Math.max(4,Math.round(size.width*viewport.dpr*scale)),h=Math.max(4,Math.round(size.height*viewport.dpr*scale));if(own.to.width!==w||own.to.height!==h)own.to.setSize(w,h);
  cam.updateMatrixWorld();const e=own.eye;cam.getWorldDirection(own.d);e.position.set(cam.position.x,2*level-cam.position.y,cam.position.z);own.p.copy(cam.position).add(own.d);own.p.y=2*level-own.p.y;own.up.set(0,1,0).applyQuaternion(cam.quaternion);e.up.set(own.up.x,-own.up.y,own.up.z);e.lookAt(own.p);e.updateMatrixWorld();e.matrixWorldInverse.copy(e.matrixWorld).invert();
  // This eye sees left and right exchanged, so a picture drawn in parts (a still) has its offset exchanged too.
  e.projectionMatrix.copy(cam.projectionMatrix);e.projectionMatrix.elements[8]*=-1;
  glass.at.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(e.projectionMatrix).multiply(e.matrixWorldInverse);
  // Oblique near plane at the surface (Lengyel), so nothing under water is mirrored.
  own.plane.set(own.up.set(0,1,0),-(level+.01)).applyMatrix4(e.matrixWorldInverse);const k=own.clip.set(own.plane.normal.x,own.plane.normal.y,own.plane.normal.z,own.plane.constant),m=e.projectionMatrix.elements,q=own.q.set((Math.sign(k.x)+m[8])/m[0],(Math.sign(k.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
  k.multiplyScalar(2/k.dot(q));m[2]=k.x;m[6]=k.y;m[10]=k.z+1;m[14]=k.w;e.projectionMatrixInverse.copy(e.projectionMatrix).invert();
  const hide:Object3D[]=[];scene.traverseVisible(o=>{if(o.userData.notMirrored)hide.push(o)});hide.forEach(o=>{o.visible=false});
  const was=gl.getRenderTarget(),auto=gl.shadowMap.autoUpdate;gl.shadowMap.autoUpdate=false;gl.setRenderTarget(own.to);gl.clear();gl.render(scene,e);gl.setRenderTarget(was);gl.shadowMap.autoUpdate=auto;hide.forEach(o=>{o.visible=true});
  glass.picture.value=own.to.texture;
 });
 return null;
}
