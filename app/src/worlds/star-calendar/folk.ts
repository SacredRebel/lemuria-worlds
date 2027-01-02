// People on screen: Microsoft Rocketbox bodies (MIT) with their own motion clips.
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {airy,type Air} from './world';
export type Move='idle'|'walk'|'run'|'talk'|'wave';
export class Folk{
 private got=new Map<string,Promise<{scene:T.Object3D;clips:T.AnimationClip[]}>>();
 constructor(private base:string,private air:Air){}
 private load(body:string){let p=this.got.get(body);if(!p){p=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${this.base.replace(/\/?$/,'/')}people/${body}.glb`).then(g=>{g.scene.traverse(o=>{const m=o as T.Mesh;if(!m.isMesh)return;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;const q=m.material as T.MeshStandardMaterial;q.metalness=0;q.roughness=Math.max(.62,q.roughness);if(/opacity/.test(q.name)){q.transparent=false;q.alphaTest=.45;q.side=T.DoubleSide}airy(q,this.air,undefined,'folk')});return{scene:g.scene,clips:g.animations}});this.got.set(body,p)}return p}
 /** The bare figure, in the pose it was built in. */
 async figure(body:string){return clone((await this.load(body)).scene)}
 async make(body:string){const g=await this.load(body);return new Someone(clone(g.scene),g.clips)}
}
export class Someone{
 root=new T.Group();private mix:T.AnimationMixer;private acts=new Map<string,T.AnimationAction>();private now='';
 constructor(model:T.Object3D,clips:T.AnimationClip[]){this.root.add(model);this.mix=new T.AnimationMixer(model);for(const c of clips){
   // The clips walk on the spot: sideways and forward travel of the root is the game's to give.
   for(const t of c.tracks)if(/Bip01\.position$/.test(t.name)&&/walk|run/.test(c.name))for(let i=0;i<t.values.length;i+=3){t.values[i]=t.values[0];t.values[i+2]=t.values[2]}
   this.acts.set(c.name,this.mix.clipAction(c))}this.play('idle')}
 play(m:Move,speed=1){const a=this.acts.get(m);if(!a)return;a.timeScale=speed;if(this.now===m)return;const old=this.acts.get(this.now);a.reset();if(old){a.fadeIn(.22);old.fadeOut(.22)}a.play();this.now=m}
 update(dt:number){this.mix.update(dt)}
 /** How fast the feet go at natural speed, metres a second. */
 pace(speed:number){if(speed<.25)this.play('idle');else if(speed<3.1)this.play('walk',Math.max(.7,speed/1.35));else this.play('run',Math.max(.7,speed/3.6))}
}
