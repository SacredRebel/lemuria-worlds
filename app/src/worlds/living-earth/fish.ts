// Fish of the recorded pond: schools that keep their depth, turn from the shore, part around a person and rise to feed at
// the ends of the day. Pure and repeatable. The kinds are native to this river basin; nobody has surveyed the pond, so
// which fish live there is illustrative, and the game says so.
import {sunAt,type Climate} from './climate';
import {hash} from './scatter';
import {depthAt,shore,type Water} from './water';

export type FishId='chub'|'stickleback';
export const FISH:readonly{id:FishId;name:string;latin:string;where:string;when:string;note:string;see:number}[]=[
 {id:'chub',name:'Arroyo chub',latin:'Gila orcuttii',where:'Slow open water, in loose schools',when:'All day; near the surface at dawn and dusk',note:'A small native fish of Southern California streams. Schooling means many eyes: the whole group turns when one is startled.',see:14},
 {id:'stickleback',name:'Threespine stickleback',latin:'Gasterosteus aculeatus',where:'Shallows among the reeds',when:'Daytime',note:'It has spines instead of scales along its back. In spring the male builds a nest of plants and guards it.',see:7},
];
type Rule={school:number;length:[number,number];depth:[number,number];least:number;cruise:number;dash:number;room:number;sight:number;alarm:number};
const RULES:Record<FishId,Rule>={
 chub:{school:14,length:[.15,.26],depth:[.35,1.5],least:.7,cruise:.42,dash:2.6,room:.55,sight:2.4,alarm:3.2},
 stickleback:{school:7,length:[.07,.1],depth:[.15,.5],least:.3,cruise:.2,dash:1.5,room:.3,sight:1.3,alarm:1.8},
};
/** `beat` runs the tail; `effort` is how hard it beats, 0 to 1. */
export type Fish={species:FishId;x:number;y:number;z:number;vx:number;vy:number;vz:number;yaw:number;pitch:number;beat:number;effort:number;length:number;school:number;seed:number;scared:number;hold:number;tone:number};
export type Pond={world:{waters?:readonly Water[]};height:(x:number,z:number)=>number};
export type Bather={x:number;z:number;/** Metres under water; 0 on the bank. */depth:number;speed:number};
export type FishBudget=Record<FishId,number>;
export const RICH_FISH:FishBudget={chub:84,stickleback:35},LIGHT_FISH:FishBudget={chub:28,stickleback:14};
/** Beyond this distance nobody can make out a fish, so none is moved or drawn. */
export const FISH_REACH=95;

/** How keenly fish feed at the surface: most when the sun is low, not in cold water or heavy rain. */
export function feeding(c:Climate){const up=sunAt(c.hour,c.season).y;return Math.exp(-(((up-.05)/.2)**2))*(c.season==='winter'?.15:1)*(1-Math.min(1,c.rain))}
const turn=(a:number,b:number,k:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;

export class Shoal{
 readonly fish:Fish[]=[];private clock=0;private homes:{x:number;z:number;species:FishId}[]=[];
 /** Rings made since they were last taken: fish that broke the surface. */
 private rises:{x:number;z:number}[]=[];
 constructor(private pond:Pond,private water:Water,budget:FishBudget){
  let school=0;
  for(const{id}of FISH){const r=RULES[id];let left=budget[id];
   while(left>0){const home=this.spot(id,school,0);if(!home)break;const n=Math.min(left,r.school);left-=n;this.homes.push({...home,species:id});
    for(let i=0;i<n;i++){const a=hash(school,i,201)*6.283,d=Math.sqrt(hash(school,i,202))*r.room*Math.sqrt(n)*1.3,x=home.x+Math.cos(a)*d,z=home.z+Math.sin(a)*d,deep=depthAt(pond,x,z),ok=deep>r.least*.6,px=ok?x:home.x,pz=ok?z:home.z;
     this.fish.push({species:id,x:px,y:water.level-this.rest(id,depthAt(pond,px,pz),hash(school,i,203)),z:pz,vx:Math.cos(a)*r.cruise,vy:0,vz:Math.sin(a)*r.cruise,yaw:0,pitch:0,beat:hash(school,i,204)*6.283,effort:.3,length:r.length[0]+(r.length[1]-r.length[0])*hash(school,i,205),school,seed:hash(school,i,206),scared:0,hold:0,tone:hash(school,i,207)})}
    school++}}
 }
 /** A place this kind would gather, the same each time it is asked with the same numbers. */
 private spot(id:FishId,school:number,visit:number){
  const r=RULES[id],q=this.water.ring;let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;for(let i=0;i<q.length;i+=2){x0=Math.min(x0,q[i]);x1=Math.max(x1,q[i]);z0=Math.min(z0,q[i+1]);z1=Math.max(z1,q[i+1])}
  for(let t=0;t<90;t++){const x=x0+(x1-x0)*hash(school*37+t,visit,211),z=z0+(z1-z0)*hash(school*37+t,visit,212),d=depthAt(this.pond,x,z);
   if(id==='chub'?d>1.1:d>.4&&d<1&&shore(q,x,z)>1.5)return{x,z}}
  return null;
 }
 private rest(id:FishId,deep:number,seed:number){const[a,b]=RULES[id].depth;return Math.min(a+(b-a)*seed,Math.max(.08,deep-.14))}
 takeRises(){const r=this.rises;this.rises=[];return r}
 step(raw:number,who:Bather,c:Climate){
  const dt=Math.min(Math.max(raw,0),.1);if(!dt)return;this.clock+=dt;const feed=feeding(c),level=this.water.level;
  // A school of chub moves on to another part of the pond every minute or so. Sticklebacks keep to their own reeds.
  for(const[i,h]of this.homes.entries()){if(h.species==='stickleback')continue;const visit=Math.floor(this.clock/55+hash(i,1,213)*4);if(this.clock%1<dt){const s=this.spot(h.species,i,visit);if(s)Object.assign(h,s)}}
  for(const f of this.fish){
   const r=RULES[f.species],home=this.homes[f.school];let ax=0,ay=0,az=0,n=0,cx=0,cz=0,cy=0,mx=0,mz=0,alarm=false;
   for(const o of this.fish){if(o===f||o.school!==f.school)continue;const dx=o.x-f.x,dy=o.y-f.y,dz=o.z-f.z,d=Math.hypot(dx,dy,dz);if(d>r.sight||d<1e-6)continue;
    n++;cx+=dx;cy+=dy;cz+=dz;mx+=o.vx;mz+=o.vz;if(o.scared>.5)alarm=true;
    if(d<r.room){const k=(r.room/d-1)*1.1;ax-=dx/d*k;ay-=dy/d*k*.6;az-=dz/d*k}}
   if(n){ax+=cx/n*.32+(mx/n-f.vx)*1.1;az+=cz/n*.32+(mz/n-f.vz)*1.1;ay+=cy/n*.25}
   const hx=home.x-f.x,hz=home.z-f.z,hd=Math.hypot(hx,hz)||1,pull=Math.min(1,Math.max(0,hd-2)/8);ax+=hx/hd*pull*.5;az+=hz/hd*pull*.5;
   // Each fish has its own small mind, so a school never moves as one piece.
   const w=this.clock*(.5+f.seed*.6)+f.seed*40;ax+=Math.sin(w*1.7)*.22;az+=Math.cos(w*1.3+f.seed*9)*.22;
   // A shadow on the bank worries them a little; somebody in the water, a lot.
   const px=f.x-who.x,pz=f.z-who.z,pd=Math.hypot(px,pz)||1,reach=r.alarm*(who.depth>.1?1+Math.min(1,who.speed*.35):.45+Math.min(.55,who.speed*.12));
   if(pd<reach)f.scared=1;else if(alarm&&f.scared<=0&&hash(Math.floor(this.clock*8),Math.floor(f.seed*9999),214)<.5)f.scared=.5;
   if(f.scared>0){f.scared=Math.max(0,f.scared-dt*.9);const k=pd<reach*2.4?5*f.scared:1.2*f.scared;ax+=px/pd*k;az+=pz/pd*k;f.hold=0}
   // Too shallow ahead: steer along the bed's own fall, toward deeper water.
   const deep=depthAt(this.pond,f.x,f.z),ahead=depthAt(this.pond,f.x+f.vx*1.2,f.z+f.vz*1.2);
   if(ahead<r.least||deep<r.least){const e=.9,gx=depthAt(this.pond,f.x+e,f.z)-depthAt(this.pond,f.x-e,f.z),gz=depthAt(this.pond,f.x,f.z+e)-depthAt(this.pond,f.x,f.z-e),g=Math.hypot(gx,gz);
    const k=3.5*Math.max(.3,1-Math.min(ahead,deep)/r.least);if(g>1e-4){ax+=gx/g*k;az+=gz/g*k}else{ax+=hx/hd*k;az+=hz/hd*k}}
   // Feeding: now and then one leaves the school for the surface, takes something, and sinks back.
   if(f.hold>0)f.hold-=dt;else if(f.scared<=0&&hash(Math.floor(this.clock*2),Math.floor(f.seed*99991),215)<feed*.012)f.hold=2.4;
   const under=f.hold>0?.03:this.rest(f.species,deep,f.seed),want=level-under;ay+=(want-f.y)*(f.hold>0?1.6:.8)-f.vy*1.4;
   if(f.hold>0&&level-f.y<.07){f.hold=0;f.vy=-.25;this.rises.push({x:f.x,z:f.z})}
   f.vx+=ax*dt;f.vz+=az*dt;f.vy=Math.max(-.6,Math.min(.6,f.vy+ay*dt));
   const v=Math.hypot(f.vx,f.vz)||1e-6,top=r.cruise+(r.dash-r.cruise)*f.scared,low=r.cruise*.45,goal=v>top?v+(top-v)*Math.min(1,dt*3):v<low?low:v;f.vx*=goal/v;f.vz*=goal/v;
   let nx=f.x+f.vx*dt,nz=f.z+f.vz*dt;if(depthAt(this.pond,nx,nz)<.12){nx=f.x;nz=f.z;f.vx=hx/hd*r.cruise;f.vz=hz/hd*r.cruise}
   f.x=nx;f.z=nz;const floor=this.pond.height(f.x,f.z)+.06;f.y=Math.max(floor,Math.min(level-.03,f.y+f.vy*dt));
   const s=Math.hypot(f.vx,f.vz);f.effort+=(Math.min(1,.22+s/r.dash)-f.effort)*Math.min(1,dt*5);f.beat+=dt*(5+22*f.effort);
   f.yaw=turn(f.yaw,Math.atan2(f.vx,f.vz),Math.min(1,dt*(4+6*f.scared)));f.pitch+=(Math.atan2(f.vy,Math.max(.12,s))*.7-f.pitch)*Math.min(1,dt*4);
  }
 }
}
