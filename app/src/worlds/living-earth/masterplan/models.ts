// The built parts of the masterplan's new places, in plain geometry on named materials that the material library dresses
// (render/library.ts). Every place is drawn in its own frame: its middle is 0,0 at pad height, +z looks to its front. A builder
// gives back what is seen, what stops a walker, what grows and where water lies, so the four can never disagree. No model files.
import {Kit,type Stuff,type V} from '../ways-models';
import type {PlantKind} from '../nature/species';
import type {Solid} from '../movement';
import {PIECES,type Foot,type PieceId} from '../craft/pieces';
import {Shapes} from '../craft/shapes';
import {hash} from '../hash';
import {freeAngle,inGate,type FurnitureKind,type Place} from './plan';

export type Pool={x:number;z:number;y:number;r:number;/** An ellipse when given. */rz?:number};
export type Skin={x:number;y:number;z:number;r:number;yaw:number;great:boolean};
export type Built={kit:Kit;solids:Solid[];plants:[PlantKind,number,number,number][];pools:Pool[];skins:Skin[];/** Where a fountain's drops rise from. */jet?:{x:number;y:number;z:number;up:number;out:number}};
const TAU=Math.PI*2,P=(a:number,r:number,y:number):V=>[Math.sin(a)*r,y,Math.cos(a)*r];

/** A flat ring (or disc, from 0) that looks up. */
export function floor(k:Kit,m:Stuff,r0:number,r1:number,y:number,n:number,shade=1,cx=0,cz=0){const at=(a:number,r:number):V=>{const q=P(a,r,y);return[q[0]+cx,y,q[2]+cz]};for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU;k.quad(m,at(a,r0),at(a,r1),at(b,r1),at(b,r0),shade*(.96+.08*hash(i,n,601)))}}
/** Cut flags laid in courses round the middle, broken joint over joint: each about `long` by .85 m with an open joint of 14 mm. */
export function flags(k:Kit,r0:number,r1:number,y:number,long=1.25,joint=.014){const rows=Math.max(1,Math.round((r1-r0)/.85)),deep=(r1-r0)/rows;
 for(let j=0;j<rows;j++){const a=r0+j*deep+joint/2,b=r0+(j+1)*deep-joint/2,n=Math.max(6,Math.round((a+b)/2*TAU/long)),turn=j%2*.5+hash(j,n,611)*.2;for(let i=0;i<n;i++){const s=(i+turn)/n*TAU,e=(i+1+turn)/n*TAU,p=joint/2/a,q=joint/2/b;k.quad('flagstone',P(s+p,a,y),P(s+q,b,y),P(e-q,b,y),P(e-p,a,y),.84+.26*hash(i,j,612))}}}
/** A round block of `n` sides, from one radius at the foot to another at the top. */
export function drum(k:Kit,m:Stuff,x:number,z:number,r0:number,r1:number,y0:number,y1:number,n:number,shade=1){const at=(a:number,r:number,y:number):V=>[x+Math.sin(a)*r,y,z+Math.cos(a)*r];
 for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU;k.quad(m,at(a,r0,y0),at(b,r0,y0),at(b,r1,y1),at(a,r1,y1),shade);k.quad(m,[x,y1,z],at(a,r1,y1),at(b,r1,y1),[x,y1,z],shade)}}
/** A curved wall or seat between two angles. */
export function arc(k:Kit,m:Stuff,r0:number,r1:number,y0:number,y1:number,a:number,b:number,n:number,shade=1,cx=0,cz=0){const at=(t:number,r:number,y:number):V=>{const q=P(t,r,y);return[q[0]+cx,y,q[2]+cz]};for(let i=0;i<n;i++){const s=a+(b-a)*(i+.01)/n,e=a+(b-a)*(i+.99)/n,end=(t:number):V[]=>[at(t,r0,y0),at(t,r1,y0),at(t,r1,y1),at(t,r0,y1)];k.block(m,end(s),end(e),shade*(.94+.12*hash(i,Math.round(r1*10),602)))}}
/** A standing hoop in the plane x-y: `r` to its middle line, `t` thick, `d` deep. */
export function hoop(k:Kit,m:Stuff,x:number,y:number,z:number,r:number,t:number,d:number,n:number,from=0,to=TAU,shade=1){for(let i=0;i<n;i++){const s=from+(to-from)*(i+.015)/n,e=from+(to-from)*(i+.985)/n,end=(a:number):V[]=>[[r-t/2,-d/2],[r+t/2,-d/2],[r+t/2,d/2],[r-t/2,d/2]].map(([q,w]):V=>[x+Math.sin(a)*q,y+Math.cos(a)*q,z+w]);k.block(m,end(s),end(e),shade*(.92+.14*hash(i,n,603)))}}
const box=(k:Kit,m:Stuff,x:number,y0:number,y1:number,z:number,w:number,d:number,shade=1)=>k.post(m,x,y0,y1,z,1,0,w,d,1,shade);
/** Circles close enough together that nobody passes between them. */
const row=(out:Solid[],ax:number,az:number,bx:number,bz:number,r:number)=>{const l=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(l/(r*1.5)));for(let i=0;i<=n;i++)out.push({x:ax+(bx-ax)*i/n,z:az+(bz-az)*i/n,r})};
const ringOf=(out:Solid[],r:number,a:number,b:number,s:number)=>{const n=Math.max(1,Math.ceil(Math.abs(b-a)*r/(s*1.5)));for(let i=0;i<=n;i++){const t=a+(b-a)*i/n;out.push({x:Math.sin(t)*r,z:Math.cos(t)*r,r:s})}};
/** A curved bench with stone feet, seat height .46. */
function seat(b:Built,r:number,a0:number,a1:number,fine:boolean,cx=0,cz=0){const n=Math.max(2,Math.round((a1-a0)*r/(fine?.7:1.6)));arc(b.kit,'cedar',r-.26,r+.26,.4,.47,a0,a1,n,1.05,cx,cz);const f=Math.max(2,Math.round((a1-a0)*r/1.6));for(let i=0;i<f;i++){const t=a0+(a1-a0)*(i+.5)/f;arc(b.kit,'fieldstone',r-.18,r+.18,-.1,.4,t-.16/r,t+.16/r,1,.9,cx,cz)}const s:Solid[]=[];ringOf(s,r,a0,a1,.34);for(const q of s)b.solids.push({x:q.x+cx,z:q.z+cz,r:q.r})}
/** Seats round a circle in `n` parts, open where a path comes in and between the parts. */
function seats(b:Built,p:Place,r:number,n:number,fine:boolean){for(let i=0;i<n;i++){const m=(i+.5)/n*TAU,h=TAU/n*.33;if([m-h,m-h/2,m,m+h/2,m+h].some(a=>inGate(p.gates,a,r,.6)))continue;seat(b,r,m-h,m+h,fine)}}
/** A curved shade walk: posts, a ring beam on each side and slats across. */
function shade(b:Built,p:Place,r0:number,r1:number,a0:number,a1:number,fine:boolean,h=2.9){
 const k=b.kit,n=Math.max(2,Math.round((a1-a0)*r1/3)),mid=(a0+a1)/2;if([a0,mid,a1,(a0+mid)/2,(mid+a1)/2].some(a=>inGate(p.gates,a,r1,1)))return false;
 for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;for(const r of[r0,r1]){const q=P(a,r,0);k.post('fieldstone',q[0],-.2,.35,q[2],Math.cos(a),-Math.sin(a),.42,.42,.9);k.post('cedar',q[0],.3,h,q[2],Math.cos(a),-Math.sin(a),.17);b.solids.push({x:q[0],z:q[2],r:.24})}}
 for(const r of[r0,r1])arc(k,'timber',r-.08,r+.08,h-.02,h+.2,a0,a1,n*2);const s=fine?Math.round((a1-a0)*r1/.42):n*2;for(let i=0;i<=s;i++){const a=a0+(a1-a0)*i/s,q=P(a,r0-.35,h+.3),e=P(a,r1+.35,h+.3);k.beam('cedar',q,e,.07,.12,.9+.2*hash(i,s,604))}
 return true}
/** A small standing gate to a virtual explorer: two leaning stones, a lintel and a bronze ring round the light. */
function smallGate(b:Built,x:number,z:number,yaw:number,fine:boolean){const c=Math.cos(yaw),s=Math.sin(yaw),to=(u:number,v:number):[number,number]=>[x+c*u+s*v,z-s*u+c*v],k=b.kit;
 for(const e of[-1,1]){const[u,v]=to(e*1.35,0);k.post('fieldstone',u,-.25,2.95,v,c,-s,.74,.62,.72);k.post('bronze',u,2.95,3.03,v,c,-s,.66,.58);b.solids.push({x:u,z:v,r:.42})}
 const end=(e:number):V[]=>[[-.28,3.03],[.28,3.03],[.22,3.4],[-.22,3.4]].map(([v,y]):V=>{const q=to(e*1.95,v);return[q[0],y,q[1]]});k.block('limestone',end(-1),end(1));
 const n=fine?28:12;for(let i=0;i<n;i++){const at=(a:number):V[]=>[[.98,-.07],[1.08,-.07],[1.08,.07],[.98,.07]].map(([r,v]):V=>{const q=to(Math.sin(a)*r,v);return[q[0],1.62+Math.cos(a)*r*1.18,q[1]]});k.block('bronze',at((i+.01)/n*TAU),at((i+.99)/n*TAU))}
 const[u,v]=to(0,0);b.skins.push({x:u,y:1.62,z:v,r:.99,yaw,great:false})}
const planted=(b:Built,kind:PlantKind,a:number,r:number,size:number)=>b.plants.push([kind,Math.sin(a)*r,Math.cos(a)*r,size]);
/** Trees in stone rings at even angles, but not where a path comes in. */
function trees(b:Built,p:Place,kinds:readonly PlantKind[],r:number,n:number,size:number,fine:boolean,turn=0){for(let i=0;i<n;i++){const a=(i+.5)/n*TAU+turn;if(inGate(p.gates,a,r,2.4))continue;const q=P(a,r,0),kind=kinds[i%kinds.length];planted(b,kind,a,r,size*(.88+.24*hash(i,n,605)));b.solids.push({x:q[0],z:q[2],r:.95});for(let j=0,m=fine?10:6;j<m;j++){const s=j/m*TAU,e=(j+.96)/m*TAU,end=(t:number):V[]=>[[.82,-.1],[1.02,-.1],[1.02,.36],[.82,.36]].map(([w,y]):V=>[q[0]+Math.sin(t)*w,y,q[2]+Math.cos(t)*w]);b.kit.block('fieldstone',end(s),end(e),.9+.2*hash(i,j,606))}}}
/** Stone or cedar uprights in a ring. */
function posts(b:Built,p:Place,r:number,n:number,h:number,w:number,m:Stuff,lintel:boolean){const on=Array.from({length:n},(_,i)=>{const a=(i+.5)/n*TAU;return{a,ok:!inGate(p.gates,a,r,w)}});for(const[i,q]of on.entries()){if(!q.ok)continue;const[x,,z]=P(q.a,r,0);b.kit.post('fieldstone',x,-.2,.3,z,Math.cos(q.a),-Math.sin(q.a),w*1.7,w*1.7,.92);b.kit.post(m,x,.3,h,z,Math.cos(q.a),-Math.sin(q.a),w,w,.88);b.solids.push({x,z,r:w*.95});const o=on[(i+1)%n];if(lintel&&o.ok)b.kit.beam('timber',P(q.a,r,h+.22),P(q.a+TAU/n,r,h+.22),.2,.24)}}

type Make=(b:Built,p:Place,fine:boolean)=>void;
const MAKE:Record<Place['kind'],Make>={
 gateway(b,p,fine){const k=b.kit,n=fine?56:24;floor(k,'compacted_limestone',0,p.r-.6,.03,n);floor(k,'fieldstone',p.r-1.3,p.r-.5,.05,n,.95);
  // Two stepped towers, each a base, a shaft and a crown, with bronze between the steps.
  for(const e of[-1,1]){const x=e*6.1;box(k,'fieldstone',x,-.6,1.1,0,4.2,4.2,.92);k.post('limestone',x,1.1,5.2,0,1,0,3.4,3.4,.9);box(k,'bronze',x,5.2,5.36,0,3.3,3.3);k.post('limestone',x,5.36,8.5,0,1,0,2.75,2.75,.88);box(k,'bronze',x,8.5,8.66,0,2.65,2.65);k.post('limestone',x,8.66,10.2,0,1,0,2.05,2.05,.7);k.post('copper',x,10.2,11.1,0,1,0,1.7,1.7,.12);
   for(let i=0;i<4;i++)for(let j=0;j<4;j++)b.solids.push({x:x-1.5+i,z:-1.5+j,r:.72});
   // A slit of light in each tower and a lantern before it.
   for(const z of[-1,1])k.block('lamp',[[x-.12,2.2,z*1.55],[x+.12,2.2,z*1.55],[x+.12,4.4,z*1.5],[x-.12,4.4,z*1.5]],[[x-.12,2.2,z*1.72],[x+.12,2.2,z*1.72],[x+.12,4.4,z*1.62],[x-.12,4.4,z*1.62]]);
   // Low arms open towards whoever arrives.
   const a0=e*.92,a1=e*1.32;arc(k,'fieldstone',9.7,10.5,-.4,1.15,Math.min(a0,a1),Math.max(a0,a1),fine?8:4);arc(k,'limestone',9.6,10.6,1.15,1.32,Math.min(a0,a1),Math.max(a0,a1),fine?8:4);ringOf(b.solids,10.1,a0,a1,.5);
   for(const back of[Math.PI-a0]){arc(k,'fieldstone',9.7,10.5,-.4,.9,back-.2,back+.2,4);ringOf(b.solids,10.1,back-.2,back+.2,.5)}}
  k.beam('timber',[-8.2,7.95,-.62],[8.2,7.95,-.62],.42,.75);k.beam('timber',[-8.2,7.95,.62],[8.2,7.95,.62],.42,.75);
  // The upper beam is level and steps in three times: a long, calm line against the ridge.
  for(const[half,y,h,d]of[[8.9,9,.34,1.5],[7.9,9.34,.3,1.15],[6.9,9.64,.26,.85]])k.beam('cedar',[-half,y+h/2,0],[half,y+h/2,0],d,h,1.05);k.beam('copper',[-7.1,9.95,0],[7.1,9.95,0],1.05,.09);
  hoop(k,'bronze',0,6.25,0,.92,.16,.16,fine?32:14);for(const x of[-.35,.35])k.post('bronze',x,7.1,7.3,0,1,0,.05);
  for(const x of[-2.4,2.4])for(const z of[-.62,.62])box(k,'cedar',x,7.95,9.05,z,.24,.24);
  /* trees at the sides frame the gate and leave the axis open */trees(b,{...p,gates:[...p.gates,.3,.6,.85,-.3,-.6,-.85,Math.PI-.3,Math.PI-.6,Math.PI-.85,Math.PI+.3,Math.PI+.6,Math.PI+.85]},['oak','sycamore'],11.6,10,6.4,fine,.05)},
 plaza(b,p,fine){const k=b.kit,n=fine?72:28;floor(k,'compacted_limestone',0,p.r-.5,.03,n,fine?.42:1);
  // Near by, the bed is seen only in the open joints between the flags.
  if(fine)for(const[a,z]of[[3.4,4.6],[4.95,8.1],[8.55,13.2],[13.65,p.r-.9]])flags(k,a,z,.045);
  for(const[r,w]of[[4.6,.35],[8.1,.45],[13.2,.45],[p.r-.9,.7]])floor(k,'fieldstone',r,r+w,.05,n,.95);
  if(fine)for(let i=0;i<16;i++){const a=i/16*TAU,o=.09,e=(r:number,s:number):V=>{const q=P(a,r,.05);return[q[0]+Math.cos(a)*s*o,.05,q[2]-Math.sin(a)*s*o]};k.quad('limestone',e(5,-1),e(18,-1),e(18,1),e(5,1),1.1)}
  // The fountain: a walled basin and two bowls on a stone foot.
  const m=fine?32:16;arc(k,'fieldstone',3,3.5,-.3,.52,0,TAU,m);arc(k,'limestone',2.92,3.62,.52,.62,0,TAU,m);drum(k,'limestone',0,0,.62,.42,-.1,1.35,m/2);drum(k,'limestone',0,0,.5,1.55,1.3,1.62,m);drum(k,'limestone',0,0,.3,.22,1.6,2.35,m/2);drum(k,'bronze',0,0,.26,.72,2.3,2.48,m);
  b.pools.push({x:0,z:0,y:.42,r:3},{x:0,z:0,y:1.64,r:1.42},{x:0,z:0,y:2.5,r:.62});b.jet={x:0,y:2.5,z:0,up:3.1,out:.85};ringOf(b.solids,3.1,0,TAU,.6);b.solids.push({x:0,z:0,r:2.2});
  seats(b,p,6.6,8,fine);for(let i=0;i<4;i++){const a=(i+.5)/4*TAU+.39;if(shade(b,p,13.9,16.6,a-.3,a+.3,fine))seat(b,16,a-.2,a+.2,fine)}trees(b,p,['sycamore','oak'],15.4,8,6.6,fine,-.39+.39)},
 portal(b,p,fine){const k=b.kit,n=fine?72:28;floor(k,'compacted_limestone',0,p.r-.5,.03,n);for(const r of[3,6,9.4,12.8,p.r-1])floor(k,r>12.8?'fieldstone':'tile_teal',r,r+(r>12.8?.6:.16),.05,n);
  // The great ring stands in the ground, stone outside and bronze inside, on a flat threshold.
  const y=4.75,z=-7,m=fine?44:22;hoop(k,'limestone',0,y,z,5.1,.95,1.5,m);hoop(k,'bronze',0,y,z,4.56,.13,1.62,m);hoop(k,'tile_teal',0,y,z,5.1,.3,1.58,m);for(let i=0;i<12;i++){const a=(i+.5)/12*TAU;k.block('bronze',[[-.13,-.82],[.13,-.82],[.13,.82],[-.13,.82]].map(([w,d]):V=>[Math.sin(a)*5.05+Math.cos(a)*w,y+Math.cos(a)*5.05-Math.sin(a)*w,z+d]),[[-.13,-.82],[.13,-.82],[.13,.82],[-.13,.82]].map(([w,d]):V=>[Math.sin(a)*5.75+Math.cos(a)*w,y+Math.cos(a)*5.75-Math.sin(a)*w,z+d]))}
  for(const e of[-1,1]){k.post('fieldstone',e*4.9,-.6,2.7,z,1,0,2.6,2.6,.62);k.post('fieldstone',e*6.6,-.4,1.2,z,1,0,1.6,2.1,.7);for(const[x,r]of[[3.7,.6],[4.9,1.15],[6.6,.85]])b.solids.push({x:e*x,z,r})}row(b.solids,-3.4,z-.55,3.4,z-.55,.4);b.skins.push({x:0,y,z,r:4.5,yaw:0,great:true});
  for(const a of[52,86,120,-52,-86,-120].map(d=>d*Math.PI/180))smallGate(b,Math.sin(a)*p.r*.74,Math.cos(a)*p.r*.74,a+Math.PI,fine);
  posts(b,p,p.r-2.1,18,3.6,.34,'cedar',true)},
 quiet(b,p,fine){const k=b.kit,n=fine?56:24;floor(k,'compacted_limestone',0,p.r-.5,.03,n);for(let i=0;i<5;i++)floor(k,'fieldstone',2+i*.95,2.22+i*.95,.05,n,.95);posts(b,p,p.r-2,12,3.8,.36,'cedar',true);drum(k,'fieldstone',0,0,.95,.7,-.1,.55,fine?20:10);drum(k,'limestone',0,0,.75,1.15,.5,.82,fine?28:12);b.pools.push({x:0,z:0,y:.84,r:1.02});b.solids.push({x:0,z:0,r:1.15});
  for(let i=0;i<10;i++){const a=(i+.2)/10*TAU;if(!inGate(p.gates,a,p.r-.6,1.4))planted(b,i%2?'sage':'black-sage',a,p.r-.6,1)}},
 moon(b,p,fine){const k=b.kit,n=fine?56:24;floor(k,'compacted_limestone',0,p.r-.4,.03,n,1.04);for(const r of[7.4,p.r-.9])floor(k,'fieldstone',r,r+.4,.05,n,.95);if(fine)for(let i=0;i<7;i++)floor(k,'limestone',1.4+i*.6,1.5+i*.6,.045,n,1.1);
  const face=freeAngle(p.gates,Math.PI),c=Math.cos(face),s=Math.sin(face),w=new Kit(),R=1.75,m=fine?30:14,half=4.4,top=4.3;hoop(w,'fieldstone',0,1.95,0,R+.24,.42,.75,m);
  for(const e of[-1,1])for(let i=0;i<(fine?12:6);i++){const q=fine?12:6,y0=-.3+(top+.3)*i/q,y1=-.3+(top+.3)*(i+1)/q,d=Math.max(Math.abs(y0-1.95),Math.abs(y1-1.95)),x=d<R+.3?Math.sqrt((R+.3)**2-Math.min(d,R+.3)**2):0,lo=Math.min(Math.abs(y0-1.95),Math.abs(y1-1.95)),inner=lo<R+.3?Math.max(x,Math.sqrt((R+.3)**2-lo**2)-.12):0;w.block('fieldstone',[[e*inner,y0,-.3],[e*half,y0,-.3],[e*half,y0,.3],[e*inner,y0,.3]],[[e*inner,y1,-.3],[e*half,y1,-.3],[e*half,y1,.3],[e*inner,y1,.3]],.9+.16*hash(i,e+2,607))}
  w.beam('copper',[-half-.3,top+.16,0],[half+.3,top+.16,0],1.1,.16);k.add(w,Math.sin(face)*9.6,Math.cos(face)*9.6,face);for(const e of[-1,1]){const at=(x:number):[number,number]=>[Math.sin(face)*9.6+c*x,Math.cos(face)*9.6-s*x];row(b.solids,...at(e*2.1),...at(e*half),.4)}
  for(const[i,[x,z,q]]of([[0,0,1.25],[1.5,-.9,.7],[-1.3,.8,.85],[2.6,1.4,.45],[-2.1,-1.7,.55]]as const).entries()){b.plants.push(['rock',x,z,q]);b.solids.push({x,z,r:q*.7});void i}seats(b,p,9.4,5,fine);for(let i=0;i<9;i++){const a=(i+.4)/9*TAU;if(!inGate(p.gates,a,p.r-.7,1.8)&&Math.abs(Math.atan2(Math.sin(a-face),Math.cos(a-face)))>.6)planted(b,i%3?'rush':'willow',a,p.r-.7,i%3?.9:3.4)}},
 pool(b,p,fine){const k=b.kit,n=fine?56:24,m=fine?40:20;floor(k,'compacted_limestone',0,p.r-.5,.03,n);
  // An oval basin, its long side to the front.
  const rim=(a:number,w:number,y:number):V=>[Math.sin(a)*(6+w),y,Math.cos(a)*(2.7+w)];for(let i=0;i<m;i++){const s=(i+.01)/m*TAU,e=(i+.99)/m*TAU,end=(a:number):V[]=>[rim(a,0,-.2),rim(a,.5,-.2),rim(a,.5,.42),rim(a,0,.42)];k.block('limestone',end(s),end(e),.95+.1*hash(i,1,608))}
  b.pools.push({x:0,z:0,y:.32,r:6.05,rz:2.75});for(let i=0;i<26;i++){const a=i/26*TAU;b.solids.push({x:Math.sin(a)*5.9,z:Math.cos(a)*2.6,r:.75})}row(b.solids,-4,0,4,0,1.5);
  for(let i=0;i<4;i++){const a=(i+.5)/4*TAU;if(shade(b,p,10.9,13,a-.42,a+.42,fine))seat(b,12.4,a-.28,a+.28,fine)}for(let i=0;i<8;i++){const a=i/8*TAU+.05;if(!inGate(p.gates,a,12.6,2))planted(b,'laurel',a,12.6,2.2)}},
 rain(b,p,fine){const k=b.kit,m=fine?44:20;floor(k,'compacted_limestone',7.3,9.4,.03,fine?56:24);arc(k,'fieldstone',6.5,7.1,-.4,.42,0,TAU,m);floor(k,'soil',0,6.5,.12,m);arc(k,'fieldstone',3.1,3.5,-.1,.3,.25,TAU-.25,m);b.pools.push({x:0,z:0,y:.2,r:3.15});ringOf(b.solids,6.8,0,TAU,.45);
  // A stone runnel brings water in; a notch lets the overflow out.
  const a=freeAngle(p.gates,0),q=P(a,10.4,.3),e=P(a,3.2,.55);k.beam('limestone',[q[0],.98,q[2]],[e[0],.62,e[2]],.5,.16);for(const r of[9.6,7])k.post('fieldstone',Math.sin(a)*r,-.2,.72,Math.cos(a)*r,Math.cos(a),-Math.sin(a),.5);b.solids.push({x:Math.sin(a)*9.6,z:Math.cos(a)*9.6,r:.4},{x:q[0],z:q[2],r:.4});
  for(let i=0;i<54;i++){const t=i*2.39996,r=3.7+2.5*Math.sqrt(hash(i,3,609));planted(b,(['rush','rush','mugwort','rush','monkeyflower']as const)[i%5],t,r,.7+.5*hash(i,4,609))}seats(b,p,10,4,fine)},
 orchard(b,p,fine){const k=b.kit;for(let i=-3;i<=3;i++){for(let j=-3;j<=3;j++){const x=i*6.4+(i<0?-.4:i>0?.4:0),z=j*6.2;if(i===0||j===0&&Math.abs(i)<2||Math.hypot(x,z)>p.r-1.4||inGate(p.gates,Math.atan2(x,z),Math.hypot(x,z),2.4))continue;b.plants.push(['walnut',x,z,4.2+hash(i,j,610)]);b.solids.push({x,z,r:.32})}
   if(i&&fine)for(const e of[-1,1]){const l=Math.sqrt((p.r-1.4)**2-(i*6.4)**2)-1;if(l>4&&!inGate(p.gates,Math.atan2(i*6.4,e*l/2),12,3))k.beam('soil',[i*6.4+1.5,.12,e*1.9],[i*6.4+1.5,.12,e*l],1.1,.22)}}
  // The picking table under the open sky, with crates.
  k.beam('cedar',[2.4,.78,-1.5],[2.4,.78,1.5],.95,.07);for(const z of[-1.2,1.2])box(k,'timber',2.4,-.1,.71,z,.75,.12);for(const x of[1.5,3.3]){k.beam('cedar',[x,.46,-1.4],[x,.46,1.4],.32,.06);for(const z of[-1,1])box(k,'timber',x,-.1,.4,z,.28,.1)}row(b.solids,2.4,-1.3,2.4,1.3,.85);
  for(const[x,z]of[[-2.6,.9],[-2.7,-.1],[-2.55,-1.1]]){box(k,'timber',x,0,.42,z,.75,.55,.9+.2*hash(x*10,z*10,611));b.solids.push({x,z,r:.45})}},
 forest(b,p,fine){const k=b.kit,n=fine?48:24;floor(k,'compacted_limestone',6.5,8.1,.03,n);planted(b,'valley-oak',0,0,8);b.solids.push({x:0,z:0,r:.6});seat(b,2.1,.4,1.7,fine);seat(b,2.1,2.5,3.8,fine);seat(b,2.1,4.6,5.9,fine);
  for(let i=0;i<7;i++){const a=(i+.5)/7*TAU;planted(b,i%2?'toyon':'walnut',a,4.9,i%2?2.8:4.4);b.solids.push({x:Math.sin(a)*4.9,z:Math.cos(a)*4.9,r:.35})}for(let i=0;i<13;i++){const a=(i+.5)/13*TAU;if(inGate(p.gates,a,11,2.6))continue;planted(b,(['walnut','sycamore','toyon']as const)[i%3],a,11.2,4+hash(i,2,612));b.solids.push({x:Math.sin(a)*11.2,z:Math.cos(a)*11.2,r:.35})}
  for(let i=0;i<70;i++){const a=i*2.39996,r=i<24?3.2+2.7*hash(i,3,612):9+4.8*hash(i,4,612);if(r>8&&inGate(p.gates,a,r,1.4))continue;planted(b,(['ceanothus','mugwort','encelia','buckwheat','wildrye','monkeyflower']as const)[i%6],a,r,.7+.6*hash(i,5,612))}},
 stage(b,p,fine){const k=b.kit,n=fine?56:24;floor(k,'compacted_limestone',0,p.r-.4,.03,n);for(const r of[4,8,p.r-1])floor(k,'fieldstone',r,r+.4,.05,n,.95);const face=freeAngle(p.gates,Math.PI),w=new Kit(),z=0,s:Solid[]=[];
  box(w,'fieldstone',0,-.3,.5,z,9,5,.92);for(let i=0;i<(fine?30:9);i++){const q=fine?30:9;w.beam('cedar',[-4.6+9.2*(i+.5)/q,.58,z-2.6],[-4.6+9.2*(i+.5)/q,.58,z+2.6],9.2/q-.02,.08,.9+.2*hash(i,1,613))}
  for(const x of[-4.2,4.2]){box(w,'timber',x,.5,5,z-1.9,.34,.34);box(w,'timber',x,.5,4.4,z+1.9,.3,.3);w.beam('timber',[x,5.1,z-2.6],[x,4.4,z+3],.24,.34)}for(let i=0;i<=(fine?14:6);i++){const t=i/(fine?14:6);w.beam('cedar',[-4.9,5.2-.7*t,z-2.4+5.1*t],[4.9,5.2-.7*t,z-2.4+5.1*t],.12,.12)}w.beam('bronze',[-4.7,4.62,z+2.9],[4.7,4.62,z+2.9],.1,.1);
  const c=Math.cos(face),d=Math.sin(face),ox=Math.sin(face)*7.4,oz=Math.cos(face)*7.4;k.add(w,ox,oz,face+Math.PI);for(let i=0;i<9;i++)for(let j=0;j<5;j++)if(!i||i===8||!j||j===4)s.push({x:-4.2+i*1.05,z:-2+j,r:.62});for(const q of s)b.solids.push({x:ox+c*q.x+d*q.z,z:oz-d*q.x+c*q.z,r:q.r});
  // Three curved rows look at the stage and leave an aisle in the middle.
  for(const[i,r]of[6.4,8.3,10.2].entries())for(const e of[-1,1]){const m=face+Math.PI+e*(.36-.02*i),h=.24;seat(b,r,m-h,m+h,fine,ox,oz)}},
 court(b,p,fine){const n=fine?48:22;floor(b.kit,'compacted_limestone',0,p.r-.5,.03,n);for(const r of[2.6,7.9,p.r-1])floor(b.kit,'fieldstone',r,r+.35,.05,n,.95);trees(b,{...p,gates:[]},['oak'],0,1,7.4,fine);seats(b,p,4.3,4,fine);trees(b,p,['sycamore','walnut'],9,8,5,fine);for(let i=0;i<8;i++){const a=i/8*TAU;if(!inGate(p.gates,a,9.4,1.4))planted(b,i%2?'encelia':'black-sage',a,9.4,1)}},
 green(b,p,fine){const k=b.kit,n=fine?48:22;floor(k,'compacted_limestone',5.9,7.7,.03,n);const m=fine?20:10;arc(k,'fieldstone',.95,1.3,-.3,.82,0,TAU,m);arc(k,'limestone',.9,1.4,.82,.92,0,TAU,m);b.pools.push({x:0,z:0,y:.6,r:.96});b.solids.push({x:0,z:0,r:1.5});for(const x of[-1.5,1.5]){box(k,'timber',x,-.2,2.7,0,.2,.2);b.solids.push({x,z:0,r:.3})}k.beam('timber',[-1.7,2.75,0],[1.7,2.75,0],.18,.2);
  for(const e of[-1,1])k.block('copper',[[-2.1,2.55,e*1.45],[2.1,2.55,e*1.45],[2.1,2.63,e*1.45],[-2.1,2.63,e*1.45]],[[-2.1,3.35,0],[2.1,3.35,0],[2.1,3.43,0],[-2.1,3.43,0]]);seats(b,p,4.4,4,fine);trees(b,p,['oak','valley-oak','sycamore'],9.9,9,6.2,fine)},
 signature(b,p,fine){const k=b.kit,n=fine?64:26;floor(k,'compacted_limestone',4.6,p.r-.5,.03,n);floor(k,'fieldstone',4.6,5,.05,n,.95);floor(k,'fieldstone',p.r-1.2,p.r-.5,.05,n,.95);const m=fine?32:16;
  // An eight-pointed water garden: the houses look at it from every side.
  arc(k,'limestone',3.6,4.1,-.2,.44,0,TAU,m);b.pools.push({x:0,z:0,y:.32,r:3.64});drum(k,'limestone',0,0,.45,.3,-.1,1,m/2);drum(k,'bronze',0,0,.3,1.05,.95,1.18,m);b.pools.push({x:0,z:0,y:1.2,r:.95});b.jet={x:0,y:1.2,z:0,up:2.6,out:.6};for(let i=0;i<8;i++){const a=i/8*TAU;k.beam('tile_teal',P(a,1.4,.36),P(a,3.5,.36),.3,.3)}ringOf(b.solids,3.6,0,TAU,.62);b.solids.push({x:0,z:0,r:3});
  const gate=freeAngle(p.gates,Math.PI);smallGate(b,Math.sin(gate)*p.r*.8,Math.cos(gate)*p.r*.8,gate+Math.PI,fine);const free={...p,gates:[...p.gates,gate]};seats(b,free,6.6,8,fine);trees(b,free,['sycamore','oak'],12.9,12,6,fine)},
 terrace(b,p,fine){const k=b.kit,n=fine?48:22,w=p.water??Math.PI;floor(k,'compacted_limestone',0,p.r-.4,.03,n);floor(k,'fieldstone',p.r-1,p.r-.4,.05,n,.95);const c=Math.cos(w),s=Math.sin(w),to=(x:number,z:number,y:number):V=>[c*x+s*z,y,-s*x+c*z];
  for(const x of[-2.7,2.7])for(const z of[-2.3,2.3]){const q=to(x,z,0);k.post('fieldstone',q[0],-.2,.5,q[2],c,-s,.55,.55,.9);k.post('cedar',q[0],.45,3,q[2],c,-s,.22);b.solids.push({x:q[0],z:q[2],r:.32})}for(const x of[-2.7,2.7])k.beam('timber',to(x,-3.1,3.2),to(x,3.1,3.2),.2,.24);const m=fine?17:8;for(let i=0;i<=m;i++){const x=-3.4+6.8*i/m;k.beam('cedar',to(x,-3.3,3.34),to(x,3.3,3.34),fine?.16:.4,.1,.9+.2*hash(i,m,614))}
  // Seats along the side of the water, and a low wall behind them.
  for(const e of[-1,1]){const a=freeAngle(p.gates,w+e*.42,.62);if(!inGate(p.gates,a,7.8,3.6))seat(b,7.6,a-.24,a+.24,fine)}for(const r of[3.9,6.2])floor(k,'fieldstone',r,r+.3,.05,n,.95);if(!inGate(p.gates,w,9,16)){arc(k,'fieldstone',8.7,9.2,-.5,.55,w-.85,w+.85,fine?18:9);ringOf(b.solids,8.95,w-.85,w+.85,.38)}for(let i=0;i<8;i++){const a=w+Math.PI+(i-3.5)*.3;if(!inGate(p.gates,a,8.8,2))planted(b,i%2?'willow':'mulefat',a,8.8,i%2?3.6:1.8)}},
 paddock(b,p,fine){const k=b.kit,r=p.r-4,n=28,first=p.gates[0]??0;for(let i=0;i<n;i++){const a=i/n*TAU,e=(i+1)/n*TAU,gap=Math.abs(Math.atan2(Math.sin((a+e)/2-first),Math.cos((a+e)/2-first)))<.13,q=P(a,r,0);k.post('timber',q[0],-.4,1.5,q[2],Math.cos(a),-Math.sin(a),.17);for(const y of gap?[.5,.95,1.35]:[.55,1.32])k.beam(gap?'cedar':'timber',P(a,r,y),P(e,r,y),.07,.15,.9+.2*hash(i,n,615))}ringOf(b.solids,r,0,TAU,.4);
  box(k,'fieldstone',5,-.1,.62,3,2.6,.95);b.pools.push({x:5,z:3,y:.6,r:1.15,rz:.36});for(const x of[-9,-4])for(const z of[-6.5,-3.5])box(k,'timber',x,-.2,z<-5?2.6:3.1,z,.22,.22);k.block('copper',[[-9.6,2.62,-7],[-3.4,2.62,-7],[-3.4,2.7,-7],[-9.6,2.7,-7]],[[-9.6,3.22,-3],[-3.4,3.22,-3],[-3.4,3.3,-3],[-9.6,3.3,-3]]);for(let i=0;i<6;i++){const a=(i+.5)/6*TAU+.3;if(!inGate(p.gates,a,p.r-.4,2))planted(b,'oak',a,p.r-.2,6)}void fine},
 overlook(b,p,fine){const k=b.kit;floor(k,'compacted_limestone',0,p.r-.3,.03,fine?40:20);for(const r of[1.1,4.8])floor(k,'fieldstone',r,r+.35,.05,fine?40:20,.95);const a=freeAngle(p.gates,Math.PI,1.6),h=1;arc(k,'fieldstone',5.7,6.2,-.5,.75,a-h,a+h,fine?16:8);arc(k,'cedar',5.6,6.3,.75,.84,a-h,a+h,fine?16:8);ringOf(b.solids,5.95,a-h,a+h,.38);if(!inGate(p.gates,a,4,3))seat(b,4.1,a-.42,a+.42,fine);for(const e of[-1,1]){const q=P(a+e*(h+.18),5.95,0);k.post('fieldstone',q[0],-.4,1.5,q[2],Math.cos(a),-Math.sin(a),.6,.5,.7);b.solids.push({x:q[0],z:q[2],r:.42})}},
 hidden(b,p,fine){floor(b.kit,'compacted_limestone',0,3.6,.03,fine?32:16);smallGate(b,0,-2.6,0,fine);for(let i=0;i<13;i++){const a=(i+.5)/13*TAU;if(inGate(p.gates,a,5,1.8))continue;const kind=(['toyon','ceanothus','laurel','willow']as const)[i%4];planted(b,kind,a,5.1,2.4+hash(i,1,616));b.solids.push({x:Math.sin(a)*5.1,z:Math.cos(a)*5.1,r:.5})}},
};
/** One place, with every small part or in fewer and larger pieces for a distance. What stops a walker is the same for both. */
export function buildPlace(p:Place,fine=true):Built{const b:Built={kit:new Kit(),solids:[],plants:[],pools:[],skins:[]};MAKE[p.kind](b,p,fine);return b}

/** The village's own joinery and masonry (craft/pieces.ts), so a bench on a street is made like a bench at a door. */
const crafted=(id:PieceId,sort:number)=>{const s=new Shapes();PIECES[id].make(s,sort);return s};
/** Street furniture about its own foot; +z looks at the path. Trees are grown by the land and only get their stones here. */
export const FURNITURE:Record<FurnitureKind,()=>Kit|Shapes>={
 tree(){const k=new Kit();for(let j=0;j<8;j++){const e=(t:number):V[]=>[[.72,-.15],[.92,-.15],[.92,.2],[.72,.2]].map(([w,y]):V=>[Math.sin(t)*w,y,Math.cos(t)*w]);k.block('fieldstone',e(j/8*TAU),e((j+.94)/8*TAU),.85+.3*hash(j,1,620))}return k},
 bench:()=>crafted('bench',7),planter:()=>crafted('planter',5),
 stall(){const k=new Kit();for(const x of[-1.25,1.25]){box(k,'cedar',x,-.15,2.55,-.8,.11,.11);box(k,'cedar',x,-.15,2.2,.8,.11,.11)}k.beam('cedar',[-1.3,.92,.55],[1.3,.92,.55],.7,.07);box(k,'timber',0,0,.85,.42,2.4,.06);for(const x of[-.85,0,.85])box(k,'timber',x,.92,1.1,.55,.62,.45);for(const[i,x]of[-.85,0,.85].entries())box(k,(['tile_teal','copper','soil']as const)[i],x,1.1,1.17,.55,.52,.36);
  for(let i=0;i<6;i++){const x0=-1.5+i*.5;k.block(i%2?'cloth':'canvas',[[x0,2.6,-.95],[x0+.5,2.6,-.95],[x0+.5,2.63,-.95],[x0,2.63,-.95]],[[x0,2.12,1.15],[x0+.5,2.12,1.15],[x0+.5,2.15,1.15],[x0,2.15,1.15]])}return k},
 table:()=>crafted('cafe',4),
};
export const FURNITURE_SOLID:Record<FurnitureKind,Foot>={tree:[[0,0,.42]],bench:PIECES.bench.solid,planter:PIECES.planter.solid,stall:[[-.95,.2,.7],[0,.2,.7],[.95,.2,.7]],table:PIECES.cafe.solid};
