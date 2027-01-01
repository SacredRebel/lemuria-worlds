// What moves on the mountain: the seven and their goat, the bowl, the door, the planks, the bell, the stones and the old tree.
import {CircleGeometry,Color,CylinderGeometry,DodecahedronGeometry,DoubleSide,Group,IcosahedronGeometry,InstancedMesh,LatheGeometry,Mesh,MeshBasicMaterial,MeshLambertMaterial,Object3D,SphereGeometry,Vector2,Vector3,type Material} from 'three';
import {soundOn} from '../../avatar-pack/footsteps';
import {doing} from '../../avatar-pack/doing';
import {breathAt,BREATHS} from '../../movement/breath.mjs';
import type {Walk} from '../../world-kit/index.mjs';
import {chance,DARK,GOLD,Pile,SAND,STONE,WOOD} from './draw';
import {goat as goatShape,person,rake} from './folk';
import {BREATH,FOLK,GATE,H,legY,PATH,SUMMIT,THINGS,way,Z} from './land';
import {CROWN} from './scene';
import {gust,onWind,STONES,tick,type State,type Stone} from './trial';

/** One low bowl. */
let ctx:AudioContext|null=null;
export function chime(hz=174){if(!soundOn())return;try{ctx??=new AudioContext();void ctx.resume().catch(()=>{});const t=ctx.currentTime;
 for(const[k,v,long]of[[1,.16,7],[2.76,.07,4],[5.4,.025,2]] as const){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=hz*k;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.02);g.gain.exponentialRampToValueAtTime(.0005,t+long);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+long+.1)}}catch{/* silent is fine */}}

const near=(a:number,b:number,k:number)=>a+(b-a)*Math.min(1,k);
export function life(add:<T extends Object3D>(o:T)=>T,m:Material,state:State,say:(t:string)=>void){
 const mesh=(build:(p:Pile)=>unknown,x=0,y=0,z=0,mat=m)=>{const p=new Pile();build(p);const o=add(p.mesh(mat));o.position.set(x,y,z);return o};
 const glow=new MeshBasicMaterial({color:'#5a4530',side:DoubleSide}),water=new MeshLambertMaterial({color:'#7fc4d6',emissive:'#1d4652',transparent:true,opacity:.86});
 const disc=(r:number,mat=water)=>add(new Mesh(new CircleGeometry(r,20).rotateX(-Math.PI/2),mat));

 // The wooden bowl and its water.
 const bowl=add(new Group()),cup=new Pile().add(new LatheGeometry([[0,0],[.11,.005],[.2,.08],[.23,.16],[.205,.16],[.17,.09],[0,.035]].map(([a,b])=>new Vector2(a,b)),18),WOOD).mesh(m),face=disc(.19);bowl.add(cup,face);
 bowl.position.set(THINGS.basin.x,H(0)+.62,THINGS.basin.z);
 disc(.6).position.set(THINGS.basin.x,H(0)+.6,THINGS.basin.z);disc(.9).position.set(THINGS.spring.x,H(5)+.47,THINGS.spring.z);
 const fall=mesh(p=>p.add(new CylinderGeometry(.03,.06,.72,6,1,true),'#bfe6f2'),THINGS.spring.x+.35,H(5)+.82,THINGS.spring.z,water);
 const drips=[0,1,2].map(()=>mesh(p=>p.ball('#bfe6f2',0,0,0,.022,1.4,6),0,-9,0,water));

 // The barred door on the third bend.
 const dy=legY(GATE.door.leg,0),dz=Z(GATE.door.leg);
 mesh(p=>{for(const s of[-1,1]){p.box(DARK,0,dy-.3,dy+2.9,dz+s*1.86,.4,.4);p.box(STONE,0,dy-.5,dy+.3,dz+s*1.86,.6,.6)}p.box(WOOD,0,dy+2.75,dy+3.05,dz,.46,4.5);p.roof(0,dy+3,dz,.9,4.4,.8)});
 const leaves=[-1,1].map(s=>{const g=add(new Group());g.position.set(0,dy,dz+s*1.68);const p=new Pile();for(let i=0;i<5;i++)p.box(i%2?WOOD:'#8d6842',0,.04,2.5,-s*(.17+i*.335),.14,.32);p.box(DARK,0,.5,.62,-s*.84,.18,1.68).box(DARK,0,1.9,2.02,-s*.84,.18,1.68);g.add(p.mesh(m));return g});
 const bar=mesh(p=>p.box(DARK,0,-.1,.1,0,.22,3.7),-.24,dy+1.25,dz);

 // Cloth streamers show the wind on the second bend: they fly in a gust and hang in the lull.
 const streamers=[-8,-3,3,8].map(x=>{const y=legY(1,x);mesh(p=>p.post(DARK,0,-.2,2.6,0,.04,.06),x,y,Z(1)-1.9);const g=add(new Group());g.position.set(x,y+2.5,Z(1)-1.9);g.add(new Pile().box(x%2?'#c8705a':'#e0b667',.5,-.16,0,0,1,.03).mesh(m));return g});

 // The broken bridge: three planks, waiting by the rock.
 const gy=legY(GATE.gap.leg,0),gz=Z(GATE.gap.leg);
 const planks=[0,1,2].map(i=>mesh(p=>{p.box(i%2?WOOD:'#8d6842',0,-.09,0,0,3.4,1.12);for(const x of[-1.45,1.45])p.box(DARK,x,-.085,.012,0,.1,1.14)},-3.7,gy+.1+i*.1,gz-1.2));

 // The bell without a rope.
 const{belfry,tree,tower}=THINGS,bell=add(new Group());bell.position.set(belfry.x,H(6)+2.9,belfry.z);
 bell.add(new Pile().lathe('#9a7a42',0,-1.25,0,[[.62,0],[.55,.1],[.43,.3],[.38,.75],[.22,.98],[0,1.02]],16).post(DARK,0,-.25,0,0,.05).mesh(m));
 const tongue=new Pile().post(DARK,0,-.85,0,0,.035).ball(GOLD,0,-.9,0,.09).mesh(m);tongue.position.y=-.35;bell.add(tongue);

 // The stone garden: raked lines, four things to lift, and the marks they leave.
 const gf=H(3);mesh(p=>{p.box('#e6dfc9',32.5,gf-.02,gf+.03,15.5,11,13);for(let x=27.4;x<38;x+=.55)p.box(SAND,x,gf+.02,gf+.045,15.5,.18,12.6)});
 const shapes:Record<Stone,(p:Pile)=>void>={pebble:p=>p.ball('#6d727a',0,.11,0,.19,.6),pear:p=>{p.ball('#c9b03e',0,.17,0,.18);p.ball('#c9b03e',0,.34,0,.11,1.2);p.post(DARK,0,.42,.52,0,.014)},
  frog:p=>{p.ball('#7b8f77',0,.16,0,.28,.62);p.ball('#7b8f77',0,.26,.18,.17,.8);for(const x of[-.09,.09])p.ball('#2c332c',x,.38,.24,.045);for(const x of[-.24,.24])p.ball('#6d8069',x,.08,-.08,.14,.6)},block:p=>p.box('#a8a096',0,0,.5,0,.62,.62)};
 const things=(Object.keys(STONES) as Stone[]).map(k=>({k,o:mesh(shapes[k],STONES[k].x,gf+.04,STONES[k].z),fall:0}));
 const marks=add(new InstancedMesh(new CircleGeometry(.34,14).rotateX(-Math.PI/2),new MeshLambertMaterial({color:'#b7ab8c'}),12)),fresh:{x:number;z:number;left:number}[]=[],one=new Object3D();marks.count=0;marks.frustumCulled=false;
 let held:Stone|null=null;

 // Stones on the summit that float while one is calm.
 const some=chance(101),floating=Array.from({length:11},(_,i)=>{const r=some,x=-14+r()*40,z=-36-r()*3.6,s=.18+r()*.3;return{s,x,z,o:mesh(p=>p.add(new DodecahedronGeometry(s),i%2?STONE:'#a89c88',{sy:.7}),x,SUMMIT+s*.5,z),high:1.2+r()*2.4,turn:r()*6}});
 const added=mesh(p=>p.add(new DodecahedronGeometry(.24),'#d8cdb6',{sy:.65}),tower.x-1.5,SUMMIT+.15,tower.z);
 let calm=0;

 // The old tree's blossoms, hidden until the water reaches it.
 const petal=new MeshLambertMaterial({color:'#ffffff',emissive:'#3c2630'}),bloom=add(new InstancedMesh(new IcosahedronGeometry(.13,0),petal,320)),br=chance(131),spots=Array.from({length:320},(_,i)=>{const[cx,cy,cz,k]=CROWN[i*7%CROWN.length],a=br()*6.28,h=br()*1.5-.5,d=Math.sqrt(1-h*h);return[cx+Math.cos(a)*d*k,cy+h*k*.72,cz+Math.sin(a)*d*k,.5+br()*.6] as const});
 bloom.count=0;bloom.frustumCulled=false;let grown=0;

 // The seven.
 const ume=add(person(m,'#b0563f','#d9b26a',1,true,.85));ume.position.set(FOLK.ume.x,BREATH.y+.42,FOLK.ume.z);ume.rotation.y=Math.PI/2;
 const pot=mesh(p=>{p.ball('#4d6a63',0,0,0,.13,.85);p.post('#4d6a63',0,.08,.15,0,.04);p.add(new CylinderGeometry(.018,.03,.18,6),'#4d6a63',{x:.15,rz:-.95,y:.02})},FOLK.ume.x+.5,BREATH.y+.85,FOLK.ume.z-.1);
 mesh(p=>{p.post(WOOD,0,0,.24,0,.22,.26,10);p.lathe('#e9dcc2',0,.24,0,[[0,0],[.06,0],[.085,.09],[.07,.09],[0,.03]],10)},FOLK.ume.x+.78,BREATH.y,FOLK.ume.z-.1);
 for(const[p,robe]of[[FOLK.pupilA,'#6f7f95'],[FOLK.pupilB,'#7d8a6a']] as const){const o=add(person(m,robe,'#e9dcc2',p.z>28?2:0,true,.92));o.position.set(p.x,BREATH.y+.1,p.z);o.rotation.y=Math.atan2((BREATH.x0+BREATH.x1)/2-p.x,BREATH.at-p.z)}
 const stand=(at:{x:number;z:number},y:number,robe:string,sash:string,skin:number,yaw:number)=>{const o=add(person(m,robe,sash,skin));o.position.set(at.x,y,at.z);o.rotation.y=yaw;return o};
 const gardener=stand(FOLK.gardener,H(3)+.04,'#8a7650','#5f7a5a',3,-Math.PI/2),hisRake=add(rake(m));gardener.add(hisRake);
 stand(FOLK.water,H(5),'#5f7f8a','#e9dcc2',0,-2.2);const keeper=stand(FOLK.bell,H(6),'#6a5b7d','#d9b26a',2,0);keeper.rotation.y=Math.atan2(belfry.x-FOLK.bell.x,belfry.z-FOLK.bell.z);
 const cook=stand(FOLK.cook,SUMMIT,'#a8794a','#e9dcc2',1,.4);mesh(p=>{p.post(STONE,0,0,.3,0,.4,.45,8);p.ball(DARK,0,.52,0,.3,.8);p.post(DARK,0,.68,.74,0,.2)},FOLK.cook.x+1,SUMMIT,FOLK.cook.z+.4);

 // Lamps in the hall of breath.
 const lamps=new Pile();for(const[x,z]of[[BREATH.x0+1,BREATH.z0+1],[BREATH.x0+1,BREATH.z1-1],[BREATH.x1-1,BREATH.z0+1],[BREATH.x1-1,BREATH.z1-1]]){lamps.box('#ffffff',x,BREATH.y+1.3,BREATH.y+1.7,z,.34,.34);mesh(p=>{p.post(DARK,x,BREATH.y,BREATH.y+1.3,z,.05,.09);p.cone(DARK,x,BREATH.y+1.7,z,.34,.22,4)})}
 glow.vertexColors=true;add(lamps.mesh(glow));const wave=BREATHS.find(b=>b.id==='wave')!;let bright=.25,breathing=0;

 // The goat waits across the fourth bend, then walks ahead.
 const goat=add(goatShape(m)),way4:[number,number][]=[[GATE.goat.x,Z(GATE.goat.leg)],...PATH.slice(9)];goat.position.set(GATE.goat.x,legY(3,GATE.goat.x),Z(3));goat.rotation.y=.5;let leg=1;

 let t=0,yaw=0,rung=false,swing=0,poured=0,dripping=0,lastWater=state.water,saidWind=false,dropped=0;const ahead=new Vector3(),aim=new Vector3(),tint=new Color();
 return(dt:number,walk:Walk)=>{
  t+=dt;const p=walk.mover,turn=Math.abs(Math.atan2(Math.sin(p.yaw-yaw),Math.cos(p.yaw-yaw)))/Math.max(dt,1e-3);yaw=p.yaw;ahead.set(Math.sin(p.yaw),0,Math.cos(p.yaw));
  const lean=tick(state,{dt,time:t,speed:p.speed,turn,x:p.x,y:p.y,z:p.z});
  if(!saidWind&&state.carry!=='none'&&onWind(p.x,p.y,p.z)){saidWind=true;say('Wind on this bend. Wait for the lull, then walk.')}

  // The bowl.
  if(state.bloom){poured+=dt;const k=Math.min(1,poured/1.5);aim.set(tree.x+.2,SUMMIT+1.9-Math.max(0,poured-3.5)*1.4,tree.z+1.35);aim.y=Math.max(SUMMIT,aim.y);bowl.position.lerp(aim,dt*4);bowl.rotation.set(poured<3.5?-1.1*k:0,0,0);face.visible=false;dripping=poured<3?.3:0}
  else if(state.carry!=='none'){const hands=state.carry==='hands',reach=hands?.42:.9;aim.set(p.x+ahead.x*reach,p.y+(hands?1.02:1.12+Math.sin(t*1.6)*.035),p.z+ahead.z*reach);
   bowl.position.lerp(aim,dt*(bowl.position.distanceTo(aim)>4?30:hands?18:6));bowl.rotation.set(Math.sin(t*5.2)*lean*.35,p.yaw,Math.cos(t*4.3)*lean*.45);face.visible=state.water>0}
  face.position.y=.05+state.water*.085;face.scale.setScalar(.6+state.water*.4);
  if(state.water<lastWater&&!state.bloom)dripping=.25;lastWater=state.water;dripping=Math.max(0,dripping-dt);
  drips.forEach((d,i)=>{const u=(t*2.4+i/3)%1;d.visible=dripping>0;d.position.set(bowl.position.x+.2,bowl.position.y+.1-u*u*1.1,bowl.position.z)});
  fall.scale.x=fall.scale.z=1+Math.sin(t*11)*.15;

  // The gates.
  const open=state.door?1:0;bar.position.y=near(bar.position.y,dy+1.25+open*2.1,dt*2.5);leaves.forEach((l,i)=>l.rotation.y=near(l.rotation.y,open*(i?-1:1)*1.5*(bar.position.y>dy+2.6?1:0),dt*2));bar.visible=bar.position.y<dy+3.2;
  planks.forEach((k,i)=>{const on=i<state.planks;k.position.x=near(k.position.x,on?0:-3.7,dt*2);k.position.z=near(k.position.z,on?gz+(i-1)*1.13:gz-1.2,dt*2);k.position.y=near(k.position.y,on?gy+.005:gy+.1+i*.1,dt*3)+(on&&Math.abs(k.position.x)>.15?dt*2.5:0)});

  const blows=gust(t);streamers.forEach((s,i)=>{s.rotation.z=near(s.rotation.z,blows?Math.sin(t*9+i)*.16-.08:-1.45,dt*3);s.rotation.y=Math.sin(t*5+i*2)*(blows?.18:.03)});

  // The goat: a few steps ahead of whoever it has taken to.
  if(state.goat&&leg<way4.length){const[x,z]=way4[leg],gx=goat.position.x,ggz=goat.position.z,d=Math.hypot(x-gx,z-ggz);
   if(Math.hypot(p.x-gx,p.z-ggz)<7&&Math.abs(p.y-goat.position.y)<4){const step=Math.min(d,3.4*dt);if(d<.05)leg++;else{goat.position.x+=(x-gx)/d*step;goat.position.z+=(z-ggz)/d*step;goat.rotation.y=Math.atan2(x-gx,z-ggz);const y=way(goat.position.x,goat.position.z);if(y>-1e4)goat.position.y=y+Math.abs(Math.sin(t*9))*.07}}
   else goat.rotation.y=Math.atan2(p.x-gx,p.z-ggz)}

  // The bell.
  if(state.rung&&!rung){rung=true;swing=1;chime()}
  swing=Math.max(0,swing-dt*.16);bell.rotation.x=Math.sin(t*3.4)*swing*.22;tongue.rotation.x=Math.sin(t*3.4+1)*swing*.5;

  // Lifting and putting down. The stones stay in their garden.
  if(state.lifted&&Math.abs(p.y-gf)>2){const o=things.find(q=>q.k===state.lifted)!;o.o.position.set(STONES[o.k].x,gf+.04,STONES[o.k].z);o.fall=0;state.lifted=held=null}
  if(state.lifted!==held){if(held){const o=things.find(q=>q.k===held)!;o.fall=1;const x=p.x+ahead.x*1.4,z=p.z+ahead.z*1.4,ok=Math.abs(way(x,z)-p.y)<.5;o.o.position.x=ok?x:p.x;o.o.position.z=ok?z:p.z}held=state.lifted}
  if(held){const o=things.find(q=>q.k===held)!;aim.set(p.x+ahead.x*1.5,p.y+1.75+Math.sin(t*1.8)*.08,p.z+ahead.z*1.5);o.o.position.lerp(aim,dt*3);o.o.rotation.y+=dt*.6;o.fall=1;
   if(p.speed>2.6){say('Too hasty: it flies off. Things held tightly spill.');state.lifted=held=null;const x=p.x+ahead.x*4,z=p.z+ahead.z*4,ok=Math.abs(way(x,z)-p.y)<.6;o.o.position.x=ok?x:p.x+ahead.x;o.o.position.z=ok?z:p.z+ahead.z}}
  for(const o of things)if(o.fall&&o.k!==held){const g=way(o.o.position.x,o.o.position.z),y=(g>-1e4?g:gf)+.04;o.o.position.y=Math.max(y,o.o.position.y-dt*(1+(o.o.position.y-y)*5));if(o.o.position.y<=y+.001){o.fall=0;if(Math.abs(y-gf-.04)<.1){fresh[dropped++%12]={x:o.o.position.x,z:o.o.position.z,left:24}}}}
  marks.count=fresh.length;fresh.forEach((f,i)=>{f.left=Math.max(0,f.left-dt);one.position.set(f.x,gf+.052,f.z);one.scale.setScalar(Math.min(1,f.left/8));one.updateMatrix();marks.setMatrixAt(i,one.matrix)});marks.instanceMatrix.needsUpdate=true;

  // The summit.
  const still=Math.abs(p.y-SUMMIT)<2&&p.speed<.3;calm=Math.max(0,Math.min(1,calm+(still?dt*.22:-dt*.5)));
  for(const s of floating){const rise=calm*calm*(3-2*calm);s.o.position.y=SUMMIT+s.s*.5+rise*(s.high+Math.sin(t*.8+s.turn)*.12);s.o.rotation.y=s.turn+t*.15*rise}
  if(state.added){aim.set(tower.x,SUMMIT+2.55,tower.z);added.position.x=near(added.position.x,aim.x,dt*.8);added.position.z=near(added.position.z,aim.z,dt*.8);added.position.y=near(added.position.y,aim.y+(Math.abs(added.position.x-aim.x)>.15?1:0),dt*1.4)}
  if(state.bloom&&grown<1){grown=Math.min(1,grown+dt*.16);tint.set(state.bloom==='pale'?'#fbe7ee':state.bloom==='rose'?'#ee9fba':'#f2c96b');petal.color.copy(tint);
   bloom.count=Math.ceil(grown*(state.bloom==='gold'?220:320));for(let i=0;i<bloom.count;i++){const[x,y,z,s]=spots[i];one.position.set(x,y,z);one.scale.setScalar(s*Math.min(1,grown*320/(i+1)-.8+grown));one.rotation.set(i,i*2,0);one.updateMatrix();bloom.setMatrixAt(i,one.matrix)}bloom.instanceMatrix.needsUpdate=true;if(grown===1)chime(262)}

  // The people's day.
  const act=doing()?.act.id,inHall=Math.abs(p.y-BREATH.y)<1&&p.x<BREATH.x1&&p.z>BREATH.z0&&p.z<BREATH.z1;
  breathing=act==='breath-wave'&&inHall?breathing+dt:0;const air=breathAt(wave,breathing||t);
  bright=near(bright,breathing?Math.min(1,.35+breathing*.04)+(air.belly+air.chest)*.12:.25,dt*2);glow.color.setRGB(.22+bright*.9,.16+bright*.68,.1+bright*.36);
  ume.position.y=BREATH.y+.42+Math.sin(t*.7)*.05;const pour=Math.max(0,Math.sin(t*.35));pot.rotation.z=-pour*.6;pot.position.y=BREATH.y+.85+pour*.08;
  gardener.position.z=FOLK.gardener.z+Math.sin(t*.35)*.25;hisRake.position.z=Math.sin(t*1.3)*.22;gardener.rotation.y=-Math.PI/2+Math.sin(t*.65)*.12;cook.rotation.y=.4+Math.sin(t*.4)*.35;
  return lean;
 };
}
