// The small picture of the character the player walks as, for the badge and You. It is drawn once from the body that is
// already loaded, in its own colours, then kept on the device: no picture file, and no second 3D scene.
import {useEffect,useState} from 'react';
import {Bone,DirectionalLight,HemisphereLight,PerspectiveCamera,Scene,Vector3,WebGLRenderer,type Object3D} from 'three';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import type {CharacterCard} from '../plugs/character-entry';
import {useChosenCharacter} from './chosen-character';
import {posedBox} from './posed-box';
import {dyeFor} from './dye';
import {useHumanAvatar} from './HumanAvatarContext';
import {hasSavedLook,readBody,readLook} from './wardrobe';

const KEY='lemuria-portrait-v1',SIZE=144;
/** What the picture must show, or null while nothing is chosen (or the simple figure is). A Playground card wins, as it does for the body. */
export function portraitKey(card:CharacterCard|null,picked:string|null,imported:string|null){
 if(card?.body==='figure')return null;
 if(card?.body)return card.body+JSON.stringify(card.colors);
 return imported??picked;
}
function kept(key:string|null){try{const v=JSON.parse(localStorage.getItem(KEY)??'null');return key&&v?.key===key&&/^data:image\//.test(v.url)?v.url as string:null}catch{return null}}

const drawn=new Map<string,Promise<string>>();
function draw(source:Object3D){
 const body=clone(source),size=posedBox(body);body.scale.multiplyScalar(1.8/Math.max(.01,size.max.y-size.min.y));body.updateMatrixWorld(true);
 let head:Object3D|undefined;body.traverse(o=>{if(!head&&o instanceof Bone&&/head$/i.test(o.name))head=o});
 const at=head?head.getWorldPosition(new Vector3()):new Vector3(0,1.62,0),scene=new Scene(),camera=new PerspectiveCamera(15,1,.1,10),sun=new DirectionalLight('#fff',2.2);
 sun.position.set(2,3,4);scene.add(body,new HemisphereLight('#fff8ed','#677b70',1.9),sun);
 camera.position.set(at.x+.35,at.y+.1,at.z+1.5);camera.lookAt(at.x,at.y+.045,at.z);
 const gl=new WebGLRenderer({alpha:true,antialias:true});
 try{gl.setSize(SIZE,SIZE,false);gl.render(scene,camera);return gl.domElement.toDataURL('image/webp',.85)}
 finally{gl.dispose();gl.forceContextLoss()}
}
export function usePortrait(){
 const {model,loading}=useHumanAvatar(),{card:chosen}=useChosenCharacter(),picked=hasSavedLook()?readLook():readBody();
 // Another body picked over the Playground one is worn until the page is left, so the picture follows it.
 const card=model?.stockId&&model.stockId===picked&&model.stockId!==chosen?.body?null:chosen;
 const imported=model&&!model.stockId&&!model.lookId?'file:'+model.name:null;
 const key=portraitKey(card,picked,imported);
 const [picture,setPicture]=useState<{key:string;url:string}|null>(null);
 const stored=kept(key),url=picture&&picture.key===key?picture.url:stored;
 const ready=!loading&&model&&key&&(imported||(card?.body?model.stockId===card.body:(model.stockId??model.lookId)===key));
 useEffect(()=>{
  if(!ready||!key||url)return;
  let live=true;
  // A moment after the body arrived, so the world draws first.
  const timer=window.setTimeout(()=>{
   let p=drawn.get(key);
   if(!p){
    const scene=model.gltf.scene,colors=card?.colors??null;
    p=(colors&&model.stockId?dyeFor(scene).then(d=>d.apply(colors),()=>{}):Promise.resolve()).then(()=>draw(scene));
    drawn.set(key,p);
    p.then(u=>{if(!imported)try{localStorage.setItem(KEY,JSON.stringify({key,url:u}))}catch{/* drawn again next time */}},()=>drawn.delete(key));
   }
   p.then(u=>{if(live)setPicture({key,url:u})},()=>{/* the plain figure stays */});
  },1200);
  return()=>{live=false;window.clearTimeout(timer)};
 },[ready,key,url,model,card,imported]);
 return url??null;
}
