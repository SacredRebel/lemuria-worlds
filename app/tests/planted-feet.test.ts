import {expect,it} from 'vitest';
import {Bone,Group} from 'three';
import {BodyLayer} from '../src/avatar-pack/body-layer';
/** Hips, two legs and two soles; the legs swing as a walk clip made for `made` metres a second would swing them. */
function body(){
 const root=new Group(),b=(name:string,up:Bone|Group,x:number,y:number,z=0)=>{const o=new Bone();o.name=name;o.position.set(x,y,z);up.add(o);return o},hips=b('Hips',root,0,.95);
 for(const[s,x]of[['Left',.1],['Right',-.1]] as const){const u=b(s+'UpLeg',hips,x,0),l=b(s+'Leg',u,0,-.43,.02),f=b(s+'Foot',l,0,-.43,-.02);b(s+'ToeBase',f,0,-.07,.12)}
 return root;
}
function walk(speed:number,made:number,seconds=6){
 const root=body(),layer=new BodyLayer(root),dt=1/60,stride=.5;root.getObjectByName('Hips')!.position.y=.9;let phase=0,reach=0;
 for(let t=0;t<seconds;t+=dt){
  layer.restore();root.position.z+=speed*dt;phase=(phase+dt*made/(stride*2))%1;
  // Half of each cycle the foot travels back with the ground at the clip's own pace, half of it swings forward and up.
  for(const[s,o]of[['Left',0],['Right',.5]] as const){const p=(phase+o)%1,down=p<.5,u=down?p*2:(p-.5)*2,z=down?stride*(.5-u):stride*(-.5+u),lift=down?0:Math.sin(u*Math.PI)*.12,up=root.getObjectByName(s+'UpLeg')!,low=root.getObjectByName(s+'Leg')!,foot=root.getObjectByName(s+'Foot')!;
   const L=.4305,d=Math.min(.8605,Math.hypot(z,.81-lift)),knee=Math.acos(d/2/L),lean=Math.atan2(z,.81-lift);up.rotation.set(-lean-knee,0,0);low.rotation.set(2*knee,0,0);foot.rotation.set(lean-knee,0,0)}
  layer.update(dt,{speed,planted:true});reach=Math.max(reach,Math.abs((root.getObjectByName('LeftFoot')!.getWorldPosition(root.position.clone()).z-root.position.z)));
 }
 return{...layer.report,reach};
}
it('a sole that carries weight stays put when the walk does not match the ground speed',()=>{
 for(const[speed,made]of[[1.3,1.3],[1.3,1.12],[1.1,1.3]]){const r=walk(speed,made);if(speed!==made)expect(r.slidRaw).toBeGreaterThan(.25);expect(r.slid,`${speed} on a clip of ${made}`).toBeLessThan(.04);expect(r.reach).toBeLessThan(.6)}
});
it('lets go when the body is carried away, and when nobody is planted',()=>{
 const root=body(),layer=new BodyLayer(root);for(let i=0;i<30;i++){layer.restore();layer.update(1/60,{speed:0,planted:true})}
 root.position.x=5;layer.restore();layer.update(1/60,{speed:0,planted:true});const f=root.getObjectByName('LeftFoot')!;root.updateMatrixWorld(true);expect(f.getWorldPosition(root.position.clone()).x).toBeCloseTo(5.1,2);
});
