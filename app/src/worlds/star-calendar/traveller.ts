// The player's own figure: the same person as everybody here. The movement kit walks it in the way the player chose and shows the
// activities of the menu; with "As this world was made" it has the clips it came with. Everyone else keeps those.
import * as T from 'three';
import {BodyLayer} from '@/avatar-pack/body-layer';
import {stopAct} from '@/avatar-pack/doing';
import {asMade} from '@/avatar-pack/old-walker';
import {Performer} from '@/avatar-pack/performer';
import {probe} from '@/avatar-pack/probe';
import {nameBones} from '@/avatar-pack/rocketbox-names';
import {readWay,watchWay,wearWay} from '@/avatar-pack/ways';
import {createPerson,heard,type Mover,type Person} from '../../movement/index.mjs';
import type {Body} from './body';
import {Someone,type Folk} from './folk';

type Kit={root:T.Group;person:Person;layer:BodyLayer;performer:Performer;forget:()=>void};
export class Traveller{
 root=new T.Group();private waved=false;
 private constructor(private before:Someone,private kit:Kit|null){this.root.add(before.root);if(kit)this.root.add(kit.root)}
 static async make(folk:Folk,body:string):Promise<Traveller>{
  const before=await folk.make(body),root=new T.Group();root.add(nameBones(await folk.figure(body)));const person=createPerson(root,{sex:body==='playerB'?'feminine':'masculine'});let kit:Kit|null=null;
  // The single page of this world (standalone.ts) has no library of moves beside it: there the figure keeps its own clips.
  if(person&&await person.ready.then(()=>true,()=>false)){const layer=new BodyLayer(root);kit={root,person,layer,performer:new Performer(person,layer,root,null,()=>1.75*person.scale),forget:watchWay(()=>void wearWay(person,readWay()))};await wearWay(person,readWay())}
  return new Traveller(before,kit);
 }
 /** The walk this world was made with, steps and figure. */
 get made(){return asMade()}
 /** free: nothing holds the body, it may do an activity. */
 update(body:Body,dt:number,o:{wave:boolean;free:boolean;step:()=>void}){
  const k=this.made?null:this.kit,b=this.before;b.root.visible=!k;if(this.kit)this.kit.root.visible=!!k;this.root.position.copy(body.at);this.root.rotation.y=body.yaw;
  if(k){
   const m=body.mover;if(o.wave!==this.waved){this.waved=o.wave;if(o.wave){stopAct();k.person.play('wave',{half:.16})}}
   k.performer.step(m,o.free&&!o.wave);k.layer.restore();k.person.update(m,dt,{ground:body.floor});heard(k.person.body,m,w=>{if(w==='step')o.step()});k.performer.after(m,dt,body.carry);m.events=[];
   this.root.position.copy(body.at);this.tell(body,k.person.body.report.move)
  }else{
   this.waved=o.wave;this.root.position.y+=body.lift;if(o.wave)b.play('wave');else if(body.swim){b.play('walk',.8);this.root.position.y-=.1}else b.pace(body.speed);b.update(dt);this.tell(body,body.speed>.25?'walk':'idle');body.mover.events=[];
  }
 }
 private tell(body:Body,move:string){probe({x:body.at.x,y:body.at.y,z:body.at.z,yaw:body.yaw,speed:body.speed},move)}
 /** Steps are heard from the feet, or counted by the game where the figure has its own clips. */
 get heard(){return!this.made&&!!this.kit}
 dispose(){this.kit?.forget();this.kit?.performer.dispose()}
}
export type {Mover};
