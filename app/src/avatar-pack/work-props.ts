// Original small procedural practice props, attached to the actual animated right-hand bone.
// Local geometry is metre-scaled; no new texture or external asset.
import {BoxGeometry,CylinderGeometry,Group,Mesh,MeshStandardMaterial,SphereGeometry,TorusGeometry,Vector3,type Object3D} from 'three';
export type WorkKind='basket'|'can'|'seed'|'utensil'|'bowl';
export class WorkProp{
 private group=new Group();private kind:WorkKind|null=null;private scale=new Vector3();
 private clear(){this.group.traverse(o=>{if(o instanceof Mesh){o.geometry.dispose();for(const m of [o.material].flat())m.dispose()}});this.group.clear();this.group.removeFromParent();this.kind=null}
 update(root:Object3D,kind:WorkKind|null){
  if(!kind){if(this.kind)this.clear();return}
  const hand=root.getObjectByName('RightHand');if(!hand){if(this.kind)this.clear();return}
  if(this.kind!==kind||this.group.parent!==hand){this.clear();this.kind=kind;
   const add=(g:BoxGeometry|CylinderGeometry|SphereGeometry|TorusGeometry,color:string,x:number,y:number,z:number,rx=0,rz=0)=>{const m=new Mesh(g,new MeshStandardMaterial({color,roughness:.78}));m.position.set(x,y,z);m.rotation.set(rx,0,rz);this.group.add(m)};
   if(kind==='basket'){add(new CylinderGeometry(.14,.105,.15,12,1,true),'#a57c48',0,-.18,0);add(new CylinderGeometry(.105,.105,.018,12),'#795433',0,-.25,0);add(new TorusGeometry(.11,.011,6,16,Math.PI),'#987044',0,-.12,0,0,0);for(let i=0;i<4;i++)add(new SphereGeometry(.039,8,6),'#c78538',Math.cos(i*1.57)*.055,-.13,Math.sin(i*1.57)*.055)}
   else if(kind==='can'){add(new CylinderGeometry(.075,.085,.17,12),'#758d87',0,-.12,0);add(new TorusGeometry(.07,.009,6,12,Math.PI),'#657d79',0,-.025,0);add(new CylinderGeometry(.013,.022,.18,8),'#758d87',.13,-.075,0,0,-1.1)}
   else if(kind==='seed'){add(new SphereGeometry(.019,8,6),'#89623e',0,-.02,.015)}
   else if(kind==='bowl'){add(new CylinderGeometry(.12,.07,.07,16,1,true),'#d8c1a0',0,-.07,0);add(new CylinderGeometry(.07,.07,.014,16),'#d8c1a0',0,-.11,0)}
   else{add(new CylinderGeometry(.012,.012,.19,8),'#a17d55',0,-.04,0);add(new BoxGeometry(.055,.015,.08),'#99958c',0,-.15,0)}
   hand.add(this.group);
  }
  hand.getWorldScale(this.scale);this.group.scale.set(1/Math.max(.001,Math.abs(this.scale.x)),1/Math.max(.001,Math.abs(this.scale.y)),1/Math.max(.001,Math.abs(this.scale.z)));this.group.position.set(0,0,0);
 }
 dispose(){this.clear()}
}
