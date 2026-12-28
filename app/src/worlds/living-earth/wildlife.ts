// The animals of Living Earth: where each kind lives, when it is about, and how it answers a person. Pure and repeatable:
// the same land, time and steps give the same animals. A teaching picture of common local species, not a wildlife survey.
import {daylight,sunAt,type Climate} from './climate';
import {coverAt,flowerPatch,hash,type Channels,type Plant} from './scatter';
import {topOf} from './nature/species';
import {padWeight,type Ground} from './terrain';
import {toShore} from './water';

export type AnimalId='deer'|'rabbit'|'quail'|'hawk'|'finch'|'owl'|'bat'|'butterfly'|'bee'|'woodpecker'|'jay'|'vulture'|'coyote'|'lizard'|'frog';
/** `see`: how close, in metres, a person must be to have properly seen one. */
export const WILDLIFE:readonly{id:AnimalId;name:string;latin:string;where:string;when:string;note:string;see:number}[]=[
 {id:'deer',name:'Mule deer',latin:'Odocoileus hemionus',where:'Open gentle ground near the edge of the oaks',when:'All day, mostly around dawn and dusk',note:'Named for its large ears. It feeds in the open but stays within a short run of cover. Walk slowly and it lets you nearer.',see:70},
 {id:'rabbit',name:'Desert cottontail',latin:'Sylvilagus audubonii',where:'Grass beside brush',when:'Early morning and evening',note:'It freezes first and runs second, usually in a zigzag to the nearest brush.',see:24},
 {id:'quail',name:'California quail',latin:'Callipepla californica',where:'Chaparral and brushy edges',when:'Daytime',note:'The state bird of California. Outside the nesting season it lives in groups called coveys, and it would sooner run than fly.',see:28},
 {id:'hawk',name:'Red-tailed hawk',latin:'Buteo jamaicensis',where:'High over open slopes',when:'Daytime, in dry weather',note:'It circles on rising warm air, so it can search the grass for hours with hardly a wingbeat.',see:180},
 {id:'finch',name:'Lesser goldfinch',latin:'Spinus psaltria',where:'Oaks and sycamores',when:'Daytime',note:'A small seed-eater that moves in loose flocks. Come too close to their tree and the whole flock leaves together.',see:22},
 {id:'owl',name:'Great horned owl',latin:'Bubo virginianus',where:'Large trees',when:'Night',note:'The horns are feathers, not ears. Soft-edged wing feathers let it fly almost without a sound.',see:45},
 {id:'bat',name:'Mexican free-tailed bat',latin:'Tadarida brasiliensis',where:'Open air near trees and water lines',when:'Dusk and night, outside winter',note:'It finds moths and other insects by listening to the echoes of its own calls.',see:34},
 {id:'butterfly',name:'Painted lady',latin:'Vanessa cardui',where:'Flower patches and the garden',when:'Warm days in spring and summer',note:'It migrates. In some springs great numbers pass through Southern California on their way north.',see:9},
 {id:'bee',name:'Yellow-faced bumble bee',latin:'Bombus vosnesenskii',where:'Flower patches and the garden',when:'Warm days in spring and summer',note:'A native bee. It shakes pollen loose by buzzing, which helps plants such as tomatoes set fruit.',see:6},
 {id:'woodpecker',name:'Acorn woodpecker',latin:'Melanerpes formicivorus',where:'Trunks and limbs of oaks',when:'Daytime',note:'It lives in family groups and wedges acorns into holes it has drilled, one acorn to a hole, as a store for winter.',see:30},
 {id:'jay',name:'California scrub-jay',latin:'Aphelocoma californica',where:'Oaks and tall brush',when:'Daytime',note:'It buries acorns one at a time and does not find them all again. Some of those forgotten acorns grow into oaks.',see:34},
 {id:'vulture',name:'Turkey vulture',latin:'Cathartes aura',where:'Along ridges and warm slopes',when:'The warm hours of dry days',note:'It holds its wings in a shallow V and rocks from side to side. It finds carrion by smell, which few birds can do.',see:200},
 {id:'coyote',name:'Coyote',latin:'Canis latrans',where:'Open grass, passing through',when:'Mostly dusk to early morning',note:'It keeps well away from people. Rabbits and quail run from it, which keeps them moving and spreads their grazing.',see:95},
 {id:'lizard',name:'Western fence lizard',latin:'Sceloporus occidentalis',where:'Warm rocks, logs and bare ground',when:'Sunny, warm hours',note:'It basks to warm up and does push-ups to show its blue belly to rivals. Ticks that bite it lose the germ of Lyme disease.',see:9},
 {id:'frog',name:'Pacific treefrog',latin:'Pseudacris regilla',where:'The shore of the pond',when:'Nights, mainly in the wet season',note:'About as long as a thumb joint, with one of the loudest calls of its size. The chorus stops when somebody comes near.',see:7},
];
export const isAnimal=(v:unknown):v is AnimalId=>WILDLIFE.some(w=>w.id===v);
/** `gait` 0 still to 1 full stride or wingbeat; `pose` 0 head up or wings open, 1 head down or wings folded. */
export type Animal={key:string;species:AnimalId;x:number;y:number;z:number;yaw:number;gait:number;phase:number;pose:number;size:number;bank:number;/** Nose up, radians. */pitch?:number};
export type Watcher={x:number;y:number;z:number;speed:number;crouch:boolean};
export type Budget=Record<AnimalId,number>;
export const RICH_LIFE:Budget={deer:12,rabbit:8,quail:18,hawk:3,finch:28,owl:2,bat:9,butterfly:22,bee:20,woodpecker:5,jay:4,vulture:3,coyote:2,lizard:8,frog:12},LIGHT_LIFE:Budget={deer:6,rabbit:4,quail:8,hawk:2,finch:12,owl:1,bat:5,butterfly:9,bee:6,woodpecker:2,jay:2,vulture:1,coyote:1,lizard:3,frog:4};

const clamp=(v:number)=>Math.max(0,Math.min(1,v)),turn=(from:number,to:number,k:number)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*k;
/** How likely each kind is to be about, 0 to 1. */
export function about(id:AnimalId,c:Climate):number{
 const day=daylight(c.hour,c.season),up=sunAt(c.hour,c.season).y,low=Math.exp(-((up/.3)**2)),dry=1-clamp(c.rain*2.2),warm=c.season==='spring'?1:c.season==='summer'?.8:c.season==='autumn'?.25:0;
 switch(id){
  case'deer':return clamp(.45+.55*low);
  case'rabbit':return clamp(.12+.88*low)*(.4+.6*dry);
  case'quail':return day>.35?.9*(.5+.5*dry):0;
  case'hawk':return day>.8&&up>.25?dry:0;
  case'finch':return day>.3?.5+.5*dry:0;
  case'owl':return up<-.06?.9:0;
  case'bat':return up<.02&&c.season!=='winter'?dry*(up>-.35?1:.5):0;
  case'woodpecker':case'jay':return day>.4?.35+.65*dry:0;
  case'vulture':return day>.85&&up>.35?dry*(1-.5*c.cloud):0;
  case'coyote':return clamp(.12+.88*low+(up<-.1?.35:0));
  case'lizard':return up>.38&&c.season!=='winter'?dry*(1-.6*c.cloud):0;
  case'frog':return up<.02?clamp((c.season==='winter'||c.season==='spring'?.8:c.season==='summer'?.35:.2)+c.rain*.5):0;
  case'butterfly':case'bee':return up>.3?warm*dry*(1-c.wind*.5):0;
 }
}
type Rule={cell:number;reach:number;chance:number;group:[number,number];alarm:number;run:number;walk:number;size:[number,number]};
const walks=['deer','rabbit','quail','coyote','lizard'] as const;
type Walks=typeof walks[number];
const RULES:Record<Walks,Rule>={
 deer:{cell:130,reach:210,chance:.62,group:[2,4],alarm:21,run:9.5,walk:.9,size:[.88,1.08]},
 rabbit:{cell:55,reach:80,chance:.5,group:[1,2],alarm:8,run:7.5,walk:.8,size:[.95,1.2]},
 quail:{cell:80,reach:95,chance:.5,group:[5,9],alarm:7,run:4.4,walk:.5,size:[.95,1.1]},
 coyote:{cell:300,reach:240,chance:.6,group:[1,2],alarm:36,run:10.5,walk:1.5,size:[.95,1.05]},
 lizard:{cell:15,reach:24,chance:.42,group:[1,1],alarm:2.6,run:3.4,walk:.22,size:[.9,1.2]},
};
type Walker={a:Animal;home:{x:number;z:number};to:{x:number;z:number}|null;wait:number;scared:number;speed:number;n:number;seed:number;heading:number};
type Perch={a:Animal;from:Plant;to:Plant;fly:number;n:number;seed:number;wait:number};
const perches=['finch','owl','woodpecker','jay'] as const;
type Perches=typeof perches[number];
/** Share of trees used, reach, how near a person may come, flight speed and group size of birds that sit in trees. */
const SITS:Record<Perches,{odds:number;reach:number;shy:number;fly:number;group:[number,number]}>={finch:{odds:.2,reach:90,shy:11,fly:10,group:[5,9]},owl:{odds:.08,reach:110,shy:9,fly:7,group:[1,1]},woodpecker:{odds:.12,reach:75,shy:8,fly:9,group:[1,3]},jay:{odds:.09,reach:80,shy:9,fly:9,group:[1,1]}};

export class Wild{
 private walkers=new Map<string,Walker[]>();private perched=new Map<string,Perch[]>();private drifting:Animal[]=[];private clock=0;private since=1;private anchors:{x:number;z:number;s:number}[]=[];
 constructor(private ground:Ground,private channels:Channels,private most:Budget,/** Flower beds and other places insects visit, as well as wild flower patches. */private beds:readonly{x:number;z:number}[]=[]){}
 /** Animals on foot stay on real, open ground: never on a pad, a cliff, or land that has not arrived. */
 open(x:number,z:number,steepest=.75){
  if(toShore(this.ground,x,z,2)<1)return false;
  if(!this.ground.ready(x,z)||this.ground.pads.some(p=>Math.abs(p.x-x)<50&&Math.abs(p.z-z)<50&&padWeight({...p,hx:p.hx+1,hz:p.hz+1},x,z)>0))return false;
  const s=this.ground.slope(x,z,1.5);return Math.hypot(s.x,s.z)<steepest;
 }
 /** Whether this kind would settle here, from slope, drainage and cover. */
 suits(id:Walks,x:number,z:number){
  const s=this.ground.slope(x,z,4),steep=Math.hypot(s.x,s.z),c=coverAt(this.ground,this.channels,x,z);
  if(id==='deer')return steep<.32&&c.wood>.12&&c.wood<.75&&c.brush<.6;
  if(id==='rabbit')return steep<.4&&c.open>.25&&c.wood<.6;
  if(id==='coyote')return steep<.4&&c.open>.2;
  if(id==='lizard')return steep<.9&&(c.rock>.08||c.brush>.35||c.open>.7);
  return steep<.6&&(c.brush>.12||c.wood>.3);
 }
 all():Animal[]{const out:Animal[]=[...this.drifting];for(const l of this.walkers.values())for(const w of l)out.push(w.a);for(const l of this.perched.values())for(const p of l)out.push(p.a);return out}
 private settle(who:Watcher,c:Climate){
  for(const id of walks){const r=RULES[id],odds=r.chance*(.35+.65*c.life)*about(id,c),ci=Math.floor(who.x/r.cell),ck=Math.floor(who.z/r.cell),n=Math.ceil(r.reach/r.cell);let count=0;
   for(const[key,l]of this.walkers){if(!key.startsWith(id))continue;const h=l[0].a,d=Math.hypot(h.x-who.x,h.z-who.z),still=hash(Number(key.split('/')[1]),Number(key.split('/')[2]),id.length+60)<odds;if(d>r.reach*1.3||(!still&&d>r.reach*.55))this.walkers.delete(key);else count+=l.length}
   const near:{i:number;k:number;d:number}[]=[];for(let i=ci-n;i<=ci+n;i++)for(let k=ck-n;k<=ck+n;k++)near.push({i,k,d:Math.hypot((i+.5)*r.cell-who.x,(k+.5)*r.cell-who.z)});near.sort((a,b)=>a.d-b.d);
   for(const{i,k}of near){const key=id+'/'+i+'/'+k;if(count>=this.most[id])break;if(this.walkers.has(key)||hash(i,k,id.length+60)>=odds)continue;
    let at:{x:number;z:number}|null=null;for(let t=0;t<5&&!at;t++){const x=(i+.1+.8*hash(i,k,70+t))*r.cell,z=(k+.1+.8*hash(i,k,80+t))*r.cell;if(this.open(x,z,.6)&&this.suits(id,x,z))at={x,z}}
    if(!at)continue;const d=Math.hypot(at.x-who.x,at.z-who.z);if(d>r.reach||d<r.alarm*1.3)continue;
    const size=Math.min(this.most[id]-count,r.group[0]+Math.floor(hash(i,k,90)*(r.group[1]-r.group[0]+1))),l:Walker[]=[];
    for(let q=0;q<size;q++){const a=hash(i,k,100+q)*6.283,far=(id==='deer'||id==='coyote'?3+7*hash(i,k,120+q):.5+2.2*hash(i,k,120+q)),x=at.x+Math.cos(a)*far,z=at.z+Math.sin(a)*far;if(!this.open(x,z))continue;
     l.push({a:{key:key+'/'+q,species:id,x,y:this.ground.height(x,z),z,yaw:a*2,gait:0,phase:hash(i,k,130+q)*6,pose:q%3?1:0,size:r.size[0]+(r.size[1]-r.size[0])*hash(i,k,140+q),bank:0},home:{x,z},to:null,wait:2+hash(i,k,150+q)*7,scared:0,speed:0,n:0,seed:i*31+k*17+q,heading:a*2})}
    if(l.length){this.walkers.set(key,l);count+=l.length}}}
 }
 private walk(w:Walker,r:Rule,who:Watcher,dt:number,id:Walks,hunters:readonly Animal[],prey:readonly Animal[]){
  const a=w.a,dx=a.x-who.x,dz=a.z-who.z,d=Math.hypot(dx,dz)||1,alarm=r.alarm*(who.crouch?.55:who.speed>6?1.7:who.speed>3?1.2:who.speed>.4?.85:.6);
  if(d<alarm&&w.scared<=0){w.scared=2.2+2*hash(w.seed,w.n++,3);w.to=null}
  // Rabbits and quail also run from a coyote. It follows them a little way and never catches one here.
  const hunter=id==='rabbit'||id==='quail'?hunters.find(q=>Math.hypot(q.x-a.x,q.z-a.z)<13):undefined;if(hunter&&w.scared<=0){w.scared=2+hash(w.seed,w.n++,3);w.to=null}
  if(id==='coyote'&&w.scared<=0&&!w.to){const near=prey.find(q=>Math.hypot(q.x-a.x,q.z-a.z)<48&&Math.hypot(q.x-who.x,q.z-who.z)>r.alarm);if(near){w.to={x:near.x,z:near.z};w.home={x:near.x,z:near.z}}}
  let want=0;
  if(w.scared>0&&hunter&&d>alarm){w.scared-=dt;w.heading=Math.atan2(a.x-hunter.x,a.z-hunter.z)+Math.sin(this.clock*4+w.seed)*.6;want=r.run*.85;if(w.scared<=0)w.home={x:a.x,z:a.z}}
  else if(w.scared>0){w.scared-=dt;if(d<alarm*1.6)w.scared=Math.max(w.scared,.8);const zig=id==='rabbit'?Math.sin(this.clock*5+w.seed)*.8:Math.sin(this.clock*.9+w.seed)*.25;w.heading=Math.atan2(dx,dz)+zig;want=r.run*(d<alarm?1:.7);if(w.scared<=0)w.home={x:a.x,z:a.z}}
  else if(w.to){const tx=w.to.x-a.x,tz=w.to.z-a.z;if(Math.hypot(tx,tz)<.5)w.to=null;else{w.heading=Math.atan2(tx,tz);want=r.walk}}
  else{w.wait-=dt;if(w.wait<=0){w.n++;w.wait=3+hash(w.seed,w.n,4)*9;const q=hash(w.seed,w.n,5)*6.283,far=(id==='deer'?9:id==='coyote'?42:id==='lizard'?1.4:3)*hash(w.seed,w.n,6)+1;if(hash(w.seed,w.n,8)<.7)w.to={x:w.home.x+Math.cos(q)*far,z:w.home.z+Math.sin(q)*far}}}
  w.speed+=(want-w.speed)*(1-Math.exp(-(w.scared>0?6:2.5)*dt));
  if(w.speed>.05){
   a.yaw=turn(a.yaw,w.heading,1-Math.exp(-(w.scared>0?9:2.4)*dt));let x=a.x+Math.sin(a.yaw)*w.speed*dt,z=a.z+Math.cos(a.yaw)*w.speed*dt;
   // Blocked: try to pass on either side before stopping.
   if(!this.open(x,z)){let ok=false;for(const s of[.7,-.7,1.4,-1.4,2.2,-2.2]){const y=a.yaw+s,nx=a.x+Math.sin(y)*w.speed*dt,nz=a.z+Math.cos(y)*w.speed*dt;if(this.open(nx,nz)){a.yaw=y;x=nx;z=nz;ok=true;break}}if(!ok){x=a.x;z=a.z;w.to=null;w.speed=0}}
   a.x=x;a.z=z}
  a.gait=Math.min(1,w.speed/(r.run*.55));a.phase+=dt*(id==='deer'?3.2+w.speed*1.15:id==='coyote'?w.speed*2.9:id==='lizard'?w.speed*16:id==='rabbit'?w.speed*2.6:w.speed*7);
  const alert=w.scared>0||d<alarm*1.7;
  // A basking lizard does a few push-ups now and then.
  if(id==='lizard'){a.pitch=w.speed<.05&&this.clock*.23+w.seed*.37-Math.floor(this.clock*.23+w.seed*.37)<.2?.16*Math.abs(Math.sin(this.clock*7)):.07;a.pose=0;a.y=this.ground.height(a.x,a.z);return}a.pose+=((alert||w.speed>1.2?0:w.wait%6<4.4?1:.0)-a.pose)*(1-Math.exp(-(alert?9:1.8)*dt));
  a.y=this.ground.height(a.x,a.z)+(id==='rabbit'?Math.abs(Math.sin(a.phase))*.16*a.gait:id==='quail'&&w.scared>0&&d<4?Math.min(1.2,4-d)*.4:0);
 }
 private roost(id:Perches,who:Watcher,c:Climate,trees:readonly Plant[]){
  const odds=about(id,c)*(.35+.65*c.life)*SITS[id].odds,{reach,group}=SITS[id],salt=30+perches.indexOf(id)+1;let count=0;
  for(const[key,l]of this.perched){if(!key.startsWith(id))continue;const d=Math.hypot(l[0].a.x-who.x,l[0].a.z-who.z);if(d>reach*1.3||(odds===0&&d>30))this.perched.delete(key);else count+=l.length}
  if(count>=this.most[id])return;
  for(const t of trees){const d=Math.hypot(t.x-who.x,t.z-who.z),i=Math.round(t.x*10),k=Math.round(t.z*10),key=id+'/'+i+'/'+k;if(d>reach||d<14||this.perched.has(key)||hash(i,k,salt)>=odds||(id==='woodpecker'&&(t.size<4.5||!t.kind.includes('oak'))))continue;
   const n=Math.min(this.most[id]-count,group[0]+Math.floor(hash(i,k,33)*(group[1]-group[0]+1))),l:Perch[]=[];
   for(let q=0;q<n;q++){const p={a:{key:key+'/'+q,species:id,x:0,y:0,z:0,yaw:hash(i,k,40+q)*6.283,gait:0,phase:q*1.3,pose:1,size:id==='owl'?1:.9+.25*hash(i,k,50+q),bank:0},from:t,to:t,fly:1,n:0,seed:i*3+k*7+q*101,wait:0};Object.assign(p.a,this.seat(p,t));l.push(p)}
   this.perched.set(key,l);count+=n;if(count>=this.most[id])return}
 }
 private seat(p:Perch,t:Plant){
  // A woodpecker clings to the trunk and works its way up.
  if(p.a.species==='woodpecker'){const a=hash(p.seed,p.n+1,34)*6.283,r=t.size*.052+.05;return{x:t.x+Math.sin(a)*r,z:t.z+Math.cos(a)*r,y:t.y+t.size*(.12+.13*hash(p.seed,p.n+2,34)),yaw:a+Math.PI}}
  const a=hash(p.seed,1,34)*6.283,r=t.size*(p.a.species==='owl'?.12:.16+.22*hash(p.seed,2,34)),top=t.size*topOf(t.kind)*.87;return{x:t.x+Math.cos(a)*r,z:t.z+Math.sin(a)*r,y:t.y+top*(p.a.species==='owl'?1:.8+.2*hash(p.seed,3,34))}}
 private perch(l:Perch[],who:Watcher,trees:readonly Plant[],dt:number){
  const id=l[0].a.species as Perches,shy=SITS[id].shy*(who.crouch?.6:who.speed>5?1.5:1);
  // Jays carry acorns from tree to tree all day, whether anybody is there or not.
  const errand=id==='jay'&&l[0].fly>=1&&(l[0].wait-=dt)<-14-20*hash(l[0].seed,l[0].n,37);
  if(l[0].fly>=1&&(errand||Math.hypot(l[0].a.x-who.x,l[0].a.z-who.z)<shy)){// the whole flock goes, to one other tree
   const from=l[0].to,away=trees.filter(t=>{const d=Math.hypot(t.x-from.x,t.z-from.z);return d>28&&d<85&&Math.hypot(t.x-who.x,t.z-who.z)>30});
   if(away.length){const to=away[Math.floor(hash(l[0].seed,++l[0].n,35)*away.length)];l.forEach((p,i)=>{p.from=from;p.to=to;p.fly=0;p.wait=i*.07})}}
  for(const p of l){const a=p.a;
   if(p.fly<1){if((p.wait-=dt)>0)continue;const s=this.seat(p,p.from),e=this.seat(p,p.to),far=Math.hypot(e.x-s.x,e.z-s.z);p.fly=Math.min(1,p.fly+dt*SITS[id].fly/Math.max(1,far));const t=p.fly,w=t*t*(3-2*t),px=a.x,pz=a.z,bob=id==='finch'||id==='woodpecker'?Math.sin(t*far*.45+p.seed)*.5:0;
    a.x=s.x+(e.x-s.x)*w+Math.sin(t*9+p.seed)*Math.sin(t*3.14)*1.3;a.z=s.z+(e.z-s.z)*w+Math.cos(t*8+p.seed)*Math.sin(t*3.14)*1.3;a.y=s.y+(e.y-s.y)*w+Math.sin(t*3.14)*(id==='owl'?-1:3.5)+bob;if(Math.hypot(a.x-px,a.z-pz)>.001)a.yaw=Math.atan2(a.x-px,a.z-pz);a.gait=1;a.pose=p.fly>=1?1:0;a.phase+=dt*(id==='owl'?11:id==='finch'?34:20);a.pitch=0;
    if(id==='owl'&&p.fly<1)a.y=Math.max(a.y,this.ground.height(a.x,a.z)+2.5)}
   else{a.gait=0;a.pose=1;
    if(id==='woodpecker'){const q=this.seat(p,p.to);a.x=q.x;a.z=q.z;a.y=q.y;a.yaw=q.yaw!;const beat=(this.clock*.16+hash(p.seed,3,38))%1;/* bursts of tapping, then a look round */a.pitch=1.25+(beat<.14?.16*Math.abs(Math.sin(this.clock*42)):0)}
    else if(id==='owl')a.yaw=turn(a.yaw,Math.atan2(who.x-a.x,who.z-a.z),1-Math.exp(-1.2*dt));else if(hash(p.seed,Math.floor(this.clock*.7),36)>.93)a.yaw+=dt*6}}
 }
 /** Insects, hawks and bats follow loops worked out from the clock, so they cost almost nothing. */
 private drift(who:Watcher,c:Climate,fresh:boolean){
  const out:Animal[]=[],t=this.clock;
  const hawks=Math.round(this.most.hawk*about('hawk',c)*(.45+.55*c.life));
  for(let i=Math.floor(who.x/600)-1,n=0;i<=Math.floor(who.x/600)+1&&n<hawks;i++)for(let k=Math.floor(who.z/600)-1;k<=Math.floor(who.z/600)+1&&n<hawks;k++){if(hash(i,k,200)>.55)continue;n++;
   const r=38+30*hash(i,k,201),w=(hash(i,k,202)>.5?1:-1)*(9.5/r),p=t*w+hash(i,k,203)*6,cx=(i+.2+.6*hash(i,k,204))*600+Math.sin(t*.013)*50,cz=(k+.2+.6*hash(i,k,205))*600+Math.cos(t*.011)*50,x=cx+Math.cos(p)*r,z=cz+Math.sin(p)*r;
   out.push({key:'hawk/'+i+'/'+k,species:'hawk',x,z,y:this.ground.height(cx,cz)+48+34*hash(i,k,206)+Math.sin(t*.07)*8,yaw:Math.atan2(-Math.sin(p)*w,Math.cos(p)*w),gait:Math.sin(t*.21+i)>.9?.8:0,phase:t*7,pose:0,size:1,bank:Math.sign(w)*.38})}
  // Vultures sweep wide and slow, and rock as they go.
  const soar=Math.round(this.most.vulture*about('vulture',c));
  for(let q=0,n=0;q<9&&n<soar;q++){const i=Math.floor(who.x/800)+(q%3)-1,k=Math.floor(who.z/800)+Math.floor(q/3)-1;if(hash(i,k,250)>.5)continue;n++;const r=70+50*hash(i,k,251),w=(hash(i,k,252)>.5?1:-1)*8/r,p=t*w+hash(i,k,253)*6,cx=(i+.2+.6*hash(i,k,254))*800+Math.sin(t*.009)*90,cz=(k+.2+.6*hash(i,k,255))*800+Math.cos(t*.008)*90,x=cx+Math.cos(p)*r,z=cz+Math.sin(p)*r*.7;
   out.push({key:'vulture/'+i+'/'+k,species:'vulture',x,z,y:this.ground.height(x,z)*.4+this.ground.height(cx,cz)*.6+38+30*hash(i,k,256),yaw:Math.atan2(-Math.sin(p)*w,Math.cos(p)*w*.7),gait:0,phase:0,pose:0,size:1,bank:Math.sign(w)*.2+Math.sin(t*1.9+i*2+k)*.16})}
  // Frogs sit along the shore and call; they fall silent and slip in when someone is close.
  const frogs=Math.round(this.most.frog*about('frog',c));let f=0;
  if(frogs)for(const w of this.ground.world.waters??[])for(let i=0;i<w.ring.length&&f<frogs;i+=2){const x0=w.ring[i],z0=w.ring[i+1],j=(i+2)%w.ring.length,u=hash(i,1,257),x=x0+(w.ring[j]-x0)*u,z=z0+(w.ring[j+1]-z0)*u,d=Math.hypot(x-who.x,z-who.z);if(d>60||d<2.2||hash(i,2,257)>.55||!this.ground.ready(x,z))continue;f++;const quiet=d<6&&who.speed>.4,beat=(t*(1.1+.3*hash(i,3,257))+hash(i,4,257))%1;
   out.push({key:'frog/'+w.id+'/'+i,species:'frog',x,z,y:Math.max(this.ground.height(x,z),w.level),yaw:hash(i,5,257)*6.283,gait:0,phase:0,pose:quiet?0:beat<.45?Math.sin(beat/.45*3.14):0,size:.9+.3*hash(i,6,257),bank:0})}
  const bats=Math.round(this.most.bat*about('bat',c)*(.4+.6*c.life));
  for(let q=0;q<bats;q++){const i=Math.floor(who.x/70)+(q%3)-1,k=Math.floor(who.z/70)+(Math.floor(q/3)%3)-1,s=hash(i,k,210+q)*6,cx=(i+hash(i,k,220+q))*70,cz=(k+hash(i,k,230+q))*70,f=(u:number)=>({x:cx+Math.sin(u*.8+s)*13+Math.sin(u*2.3+s*2)*4,z:cz+Math.cos(u*.66+s)*13+Math.cos(u*1.9+s)*4}),p=f(t),e=f(t+.05);
   out.push({key:'bat/'+i+'/'+k+'/'+q,species:'bat',...p,y:this.ground.height(cx,cz)+6.5+Math.sin(t*1.7+s)*1.8,yaw:Math.atan2(e.x-p.x,e.z-p.z),gait:1,phase:t*38+q,pose:0,size:1,bank:Math.sin(t*2.3+s*2)*.5})}
  if(fresh){const list:{x:number;z:number;s:number;d:number}[]=this.beds.filter(b=>this.ground.ready(b.x,b.z)&&toShore(this.ground,b.x,b.z,2)>0).map((b,i)=>({...b,s:.95,d:Math.hypot(b.x-who.x,b.z-who.z),i})),cell=5,ci=Math.round(who.x/cell),ck=Math.round(who.z/cell);
   for(let i=ci-6;i<=ci+6;i++)for(let k=ck-6;k<=ck+6;k++){const x=(i+hash(i,k,240))*cell,z=(k+hash(i,k,241))*cell,f=Math.abs(flowerPatch(x,z));if(f>.12&&this.open(x,z))list.push({x,z,s:f,d:Math.hypot(x-who.x,z-who.z)})}
   this.anchors=list.filter(a=>a.d<34).sort((a,b)=>a.d-b.d).slice(0,24)}
  for(const id of['butterfly','bee'] as const){const n=Math.min(this.anchors.length*2,Math.round(this.most[id]*about(id,c)*(.25+.75*c.life)));
   for(let q=0;q<n;q++){const o=this.anchors[q%this.anchors.length],s=hash(Math.round(o.x*3),Math.round(o.z*3),q+(id==='bee'?300:260))*6.283,v=id==='bee'?1.7:.62,r=id==='bee'?.8:1.6,f=(u:number)=>({x:o.x+Math.sin(u*v+s)*r+Math.sin(u*v*2.7+s*3)*r*.35,z:o.z+Math.cos(u*v*.83+s*2)*r+Math.cos(u*v*3.1+s)*r*.3}),p=f(t),e=f(t+.05);
    if(!this.ground.ready(p.x,p.z)||toShore(this.ground,p.x,p.z,2)<=0)continue;
    out.push({key:id+'/'+Math.round(o.x*3)+'/'+Math.round(o.z*3)+'/'+q,species:id,...p,y:this.ground.height(p.x,p.z)+(id==='bee'?.42:.62)+Math.sin(t*(id==='bee'?2.9:1.9)+s*4)*(id==='bee'?.13:.28),yaw:Math.atan2(e.x-p.x,e.z-p.z),gait:1,phase:t*(id==='bee'?90:15)+s*3,pose:0,size:1,bank:0})}}
  this.drifting=out;
 }
 /** The clock the hawks, bats and insects fly by. Travellers who share one see them in the same places. */
 get time(){return this.clock}
 agree(t:number){if(Number.isFinite(t)&&t>=0)this.clock=t}
 step(raw:number,who:Watcher,c:Climate,trees:readonly Plant[]){
  const dt=Math.min(Math.max(raw,0),.1);this.clock+=dt;this.since+=dt;const fresh=this.since>=.6;
  if(fresh){this.since=0;this.settle(who,c);for(const id of perches)this.roost(id,who,c,trees)}
  const of=(id:Walks)=>[...this.walkers].filter(([k])=>k.startsWith(id)).flatMap(([,l])=>l.map(w=>w.a)),hunters=of('coyote'),prey=hunters.length?[...of('rabbit'),...of('quail')]:[];
  for(const[key,l]of this.walkers){const id=key.slice(0,key.indexOf('/')) as typeof walks[number];for(const w of l)this.walk(w,RULES[id],who,dt,id,hunters,prey)}
  for(const l of this.perched.values())this.perch(l,who,trees,dt);
  this.drift(who,c,fresh);
 }
}
/** Whether an animal is properly in view: near enough for its size and well inside the picture. */
export function inSight(a:Animal,eye:{x:number;y:number;z:number},look:{x:number;y:number;z:number}){
 const x=a.x-eye.x,y=a.y-eye.y,z=a.z-eye.z,d=Math.hypot(x,y,z),w=WILDLIFE.find(q=>q.id===a.species)!;return d>.3&&d<=w.see&&(x*look.x+y*look.y+z*look.z)/d>.86;
}
