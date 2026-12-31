// The player's own tree in the orchard: loose earth, then a seedling, and after the first water a young tree that stays.
import {Color,ConeGeometry,CylinderGeometry,Group,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial,Object3D,SphereGeometry} from 'three';
import {dice,OWN,terrain} from './plan';
export class OwnTree{
 group=new Group();private mound:Mesh;private tree=new Group();private want=0;private size=0;
 constructor(shadow:boolean){const y=terrain(OWN.x,OWN.z)+.26,earth=new MeshStandardMaterial({color:'#4a3320',roughness:1}),bark=new MeshStandardMaterial({color:'#6b5138',roughness:.95}),leaf=new MeshStandardMaterial({color:'#6f9b3a',roughness:.8});this.group.position.set(OWN.x,y,OWN.z);
  this.mound=new Mesh(new SphereGeometry(.42,14,8),earth);this.mound.scale.y=.24;this.group.add(this.mound,this.tree);const r=dice(7),turn=new Object3D(),m:Matrix4[]=[];
  const rod=(a:[number,number,number],b:[number,number,number],w0:number,w1:number)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d),o=new Mesh(new CylinderGeometry(w1,w0,l,6),bark);o.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);o.quaternion.setFromUnitVectors(o.up.clone(),o.position.clone().set(d[0]/l,d[1]/l,d[2]/l));o.castShadow=shadow;this.tree.add(o)};
  rod([0,0,0],[.02,.62,.01],.026,.017);rod([.02,.62,.01],[-.02,1.3,-.02],.017,.007);
  for(let i=0;i<7;i++){const a=i*2.4,h=.5+i*.1,l=.36-i*.028,tip:[number,number,number]=[Math.sin(a)*l,h+.2,Math.cos(a)*l];rod([0,h,0],tip,.009,.004);for(let k=0;k<9;k++){const t=.3+k*.09;turn.position.set(tip[0]*t+(r()-.5)*.12,h+.2*t+(r()-.5)*.1,tip[2]*t+(r()-.5)*.12);turn.rotation.set(1+r()*1.2,a+(r()-.5)*2.6,0,'YXZ');turn.scale.set(1,.8+r()*.5,.16);turn.updateMatrix();m.push(turn.matrix.clone())}}
  for(let k=0;k<12;k++){turn.position.set((r()-.5)*.14,1.12+r()*.26,(r()-.5)*.14);turn.rotation.set(r()*1.4,r()*6.3,0,'YXZ');turn.scale.set(1,1,.16);turn.updateMatrix();m.push(turn.matrix.clone())}
  const leaves=new InstancedMesh(new ConeGeometry(.045,.15,5),leaf,m.length);m.forEach((q,i)=>{leaves.setMatrixAt(i,q);leaves.setColorAt(i,new Color().setHSL(.23+r()*.07,.45+r()*.2,.5+r()*.24))});leaves.castShadow=shadow;leaves.frustumCulled=false;this.tree.add(leaves);this.show(0,true)}
 /** The step it stands at: 4 the earth is loose, 5 planted, 6 watered. */
 show(done:number,now=false){this.group.visible=done>=4;this.want=done>=6?1:done===5?.26:0;if(now)this.size=this.want}
 tick(dt:number){if(!this.group.visible)return;this.size+=(this.want-this.size)*(1-Math.exp(-1.1*dt));this.tree.visible=this.size>.02;this.tree.scale.setScalar(Math.max(.02,this.size))}
 dispose(){this.group.traverse(o=>{if(o instanceof Mesh){o.geometry.dispose();(o.material as MeshStandardMaterial).dispose()}})}
}
