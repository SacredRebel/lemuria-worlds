// The meadow: what grows on each eight metre square, and the shapes it is drawn with. Three grasses of different height
// and three wildflowers, always the same plants in the same places. Drawn by Meadow.tsx.
import {BufferAttribute,BufferGeometry} from 'three';
import {countryAt,flowerPatch,hash,patch,siteOf,type Channels} from '../scatter';
import {padWeight,type Ground} from '../terrain';
import {toShore} from '../water';
import {inGarden} from './botanical';
import {onBed} from './plots';
import {lawnAt} from './replant';
/** `carpet` is ankle high, `bunch` knee high in tussocks, `oat` hip high with hanging seed; `far` is the meadow past where single blades can be told apart. */
export const MEADOW=['carpet','bunch','oat','far','poppy','lupine','goldfields'] as const;
export type MeadowKind=typeof MEADOW[number];
export const isFlower=(k:MeadowKind)=>k==='poppy'||k==='lupine'||k==='goldfields';
/** Metres along the side of a square. */
export const SQUARE=8;
/** Metres between plants, before the density of a profile. */
const CELL:Record<MeadowKind,number>={carpet:.23,bunch:.62,oat:.74,far:1.05,poppy:.55,lupine:.8,goldfields:.5};
export type Growth={/** Sixteen numbers a plant: its place, turn and size. */place:Float32Array;/** Three a plant: light, dampness, dryness; for flowers their colour. */look:Float32Array;count:number};
const PETAL:Partial<Record<MeadowKind,number[][]>>={poppy:[[1,.24,.012],[1,.36,.02],[.95,.5,.03]],lupine:[[.15,.11,.52],[.25,.17,.62],[.5,.27,.56]],goldfields:[[.95,.6,.03],[.98,.7,.08],[.9,.86,.72]]};
/** The tall grass stands in drifts some ten metres across, with low grass between them. */
export const drift=(x:number,z:number)=>Math.min(1,Math.max(0,(patch(x,z,11,41)*.65+patch(x,z,3.4,42)*.35-.36)/.3));
/** Everything of one kind in the square whose corner is (i,k)·SQUARE. `thin` widens the spacing on slower devices. */
export function growth(g:Ground,c:Channels,kind:MeadowKind,i:number,k:number,thin=1):Growth{
 const cell=CELL[kind]*thin,x0=i*SQUARE,z0=k*SQUARE,mx=x0+SQUARE/2,mz=z0+SQUARE/2,seed=200+MEADOW.indexOf(kind)*10,place:number[]=[],look:number[]=[],country=countryAt(siteOf(g,c,mx,mz),mx,mz),
  // Brush and bare rock leave little room for grass; oaks shade it.
  lush=Math.min(1,.22+country.grass+country.savanna*1.05+country.oak*.7+country.riparian*.6),pads=g.pads.filter(p=>Math.hypot(p.x-mx,p.z-mz)<(p.reach??60)+SQUARE);
 for(let a=Math.ceil(x0/cell);a*cell<x0+SQUARE;a++)for(let b=Math.ceil(z0/cell);b*cell<z0+SQUARE;b++){
  const x=(a+hash(a,b,seed)*.95)*cell,z=(b+hash(a,b,seed+1)*.95)*cell,h=hash(a,b,seed+2),d=drift(x,z),near=patch(x,z,2.1,43);let size=0;
  if(kind==='carpet')size=h<lush*(.78+.5*near)?.7+.6*hash(a,b,seed+3)+.35*d:0;
  else if(kind==='bunch')size=h<lush*(.26+.6*d)?.62+.62*hash(a,b,seed+3):0;
  else if(kind==='oat')size=h<lush*(d*.85-.06)?.72+.5*hash(a,b,seed+3):0;
  else if(kind==='far')size=h<lush*(.72+.4*d)?.55+.35*hash(a,b,seed+3)+.75*d:0;
  else{const f=flowerPatch(x,z),much=kind==='lupine'?Math.max(0,-f)*.8:kind==='poppy'?Math.max(0,f)*.8:Math.max(Math.abs(f)*.3,near>.72?.35:0);size=h<much+.012?.75+.5*hash(a,b,seed+3):0}
  if(!size)continue;
  // A model's own green floor grows like the land; its paths and terraces stay clear.
  const lawn=lawnAt(x,z);if(lawn===null)continue;
  let trod=0;if(lawn===undefined)for(const p of pads)if(!p.green)trod=Math.max(trod,padWeight(p,x,z));
  if(trod>.3||onBed(g.world,x,z)||c.near(x,z)<1.6||toShore(g,x,z,2)<1.4)continue;const verge=g.ways.edge(x,z);if(verge<.12+.3*near||inGarden(g.world,x,z))continue;size*=1-trod*2.2;
  if(lawn===undefined){const s=g.slope(x,z,.5);if(Math.hypot(s.x,s.z)>1.1)continue}
  const yaw=hash(a,b,seed+4)*6.283,cs=Math.cos(yaw)*size,sn=Math.sin(yaw)*size,tall=size*(.85+.3*hash(a,b,seed+5));
  place.push(cs,0,-sn,0,0,tall,0,0,sn,0,cs,0,x,(lawn??g.height(x,z))-.015,z,1);
  const hue=PETAL[kind];
  if(hue)look.push(...hue[Math.floor(hash(a,b,seed+6)**1.6*3)]);
  else{const damp=Math.min(1,Math.max(0,patch(x,z,120,1)*1.5-.35)+(1-Math.min(1,c.near(x,z)/24))*.8),dry=kind==='oat'?.45+.45*hash(a,b,seed+7):Math.max(0,patch(x,z,5.5,44)*1.25-.5+(hash(a,b,seed+7)-.5)*.45)*(kind==='bunch'?1:kind==='far'?.45:.75);
   look.push(.8+.4*hash(a,b,seed+6),damp,dry)}}
 return{place:new Float32Array(place),look:new Float32Array(look),count:place.length/16};
}
/** One square's plants of a kind that stand in front of the eye, nearest squares first, as many as fit. */
export function inView(eye:{x:number;z:number;dx:number;dz:number;/** Half the picture's angle, radians; 3.2 is all round. */half:number},reach:number):[number,number][]{
 const out:[number,number,number][]=[],r=reach+SQUARE,a0=Math.floor((eye.x-r)/SQUARE),a1=Math.floor((eye.x+r)/SQUARE),b0=Math.floor((eye.z-r)/SQUARE),b1=Math.floor((eye.z+r)/SQUARE),corner=SQUARE*.7072;
 for(let i=a0;i<=a1;i++)for(let k=b0;k<=b1;k++){const x=(i+.5)*SQUARE-eye.x,z=(k+.5)*SQUARE-eye.z,d=Math.hypot(x,z);if(d-corner>reach)continue;
  if(d>corner*1.6){const off=Math.acos(Math.max(-1,Math.min(1,(x*eye.dx+z*eye.dz)/d)));if(off-Math.asin(Math.min(1,corner/d))>eye.half)continue}
  out.push([i,k,d])}
 return out.sort((p,q)=>p[2]-q[2]).map(([i,k])=>[i,k]);
}

/** Corners carry colour (light, dryness, part: 0 blade, 1 seed, 2 petal), `edge` (which way the blade widens) and `rank` (which blades go first with distance). */
class Shape{
 constructor(/** Low: little between the foot and the tip of a blade, so that small ones do not flicker as specks. */readonly soft=false){}
 p:number[]=[];n:number[]=[];c:number[]=[];e:number[]=[];r:number[]=[];
 tri(a:number[],b:number[],d:number[],n:number[],col:number[][],edge:number[][],rank:number){for(const q of[a,b,d])this.p.push(...q);for(let i=0;i<3;i++){this.n.push(...n);this.c.push(...col[i]);this.e.push(...edge[i]);this.r.push(rank)}}
 made(){const g=new BufferGeometry();for(const[k,v,s]of[['position',this.p,3],['normal',this.n,3],['color',this.c,3],['edge',this.e,2],['rank',this.r,1]] as const)g.setAttribute(k,new BufferAttribute(new Float32Array(v),s));return g}
}
/** One bent blade of `segs` pieces. */
function blade(s:Shape,x:number,z:number,yaw:number,tall:number,lean:number,wide:number,segs:number,dry:number,rank:number,light=1){
 if(s.soft)dry*=.55;
 const dx=Math.cos(yaw),dz=Math.sin(yaw),ex=-dz,ez=dx,at=(t:number)=>[x+dx*lean*t*t,tall*(t-.28*(lean/tall)**2*t*t),z+dz*lean*t*t],w=(t:number)=>wide*(segs>1?1:1.9)*(1-t**1.6)*.5,l=(t:number)=>light*(s.soft?.7+.42*t**.8:.46+.78*t**.8),n=[dx*-.42+ex*.18,.86,dz*-.42+ez*.18];
 for(let i=0;i<segs;i++){const t=i/segs,u=(i+1)/segs,a=at(t),b=at(u),p=w(t),q=w(u),A=[a[0]-ex*p,a[1],a[2]-ez*p],B=[a[0]+ex*p,a[1],a[2]+ez*p],C=[b[0]+ex*q,b[1],b[2]+ez*q],D=[b[0]-ex*q,b[1],b[2]-ez*q],ca=[l(t),dry*(.4+.6*t),0],cb=[l(u),dry*(.4+.6*u)+u*u*.22,0],k=1-t**1.6,m=1-u**1.6,ea=[-ex*k,-ez*k],eb=[ex*k,ez*k],ec=[ex*m,ez*m],ed=[-ex*m,-ez*m];
  s.tri(A,B,C,n,[ca,ca,cb],[ea,eb,ec],rank);if(m>.001)s.tri(A,C,D,n,[ca,cb,cb],[ea,ec,ed],rank)}
}
/** `plain`: the same blades in the same places, each a single triangle, for where a bend can no longer be seen.
 *  Not `fine` (Low, phones): fewer blades and each broader, because thin ones break up into specks on a small picture without smoothing. */
export function meadowShape(kind:MeadowKind,fine:boolean,plain=false):BufferGeometry{
 const s=new Shape(!fine),h=(i:number,q:number)=>hash(i,q,300+MEADOW.indexOf(kind)),segs=fine&&!plain?3:1,two=fine&&!plain?2:1;
 if(kind==='carpet'){const n=fine?22:10;for(let i=0;i<n;i++){const a=h(i,1)*6.283,r=.2*Math.sqrt(h(i,2)),t=.09+.17*h(i,3);blade(s,Math.cos(a)*r,Math.sin(a)*r,h(i,4)*6.283,t,t*(.25+.65*h(i,5)),.0085*(fine?1:2)+.004*h(i,6),two,h(i,7)>.74?.85:h(i,7)*.25,i/n)}}
 else if(kind==='bunch'){const n=fine?34:12;for(let i=0;i<n;i++){const a=i*2.4,r=.05*Math.sqrt(h(i,2)),t=.24+.3*h(i,3);blade(s,Math.cos(a)*r,Math.sin(a)*r,a+(h(i,4)-.5)*.9,t,t*(.2+.75*h(i,5)),.0075*(fine?1:1.7)+.003*h(i,6),segs,h(i,7)>.6?.9:h(i,7)*.4,i/n)}}
 else if(kind==='oat'){const n=fine?7:4;for(let i=0;i<n;i++){const a=i*2.4+h(i,1),r=.03+.13*h(i,2),x=Math.cos(a)*r,z=Math.sin(a)*r,yaw=h(i,4)*6.283,t=.58+.38*h(i,3),lean=t*(.1+.24*h(i,5)),dx=Math.cos(yaw),dz=Math.sin(yaw);blade(s,x,z,yaw,t,lean,fine?.0062:.0095,segs,.75,i/n);
   for(let b=0;b<2;b++)blade(s,x,z,yaw+2+b*2.3+h(i,8+b),t*(.42+.15*h(i,10+b)),t*.3,.009,two,.55,.35+i/n*.65);
   // Seed hangs from the last third of the stem, all to the side it leans.
   const m=fine?9:2,ear=fine?1:2.3;for(let j=0;j<m;j++){const u=.66+.34*j/(m-1),y=t*(u-.28*(lean/t)**2*u*u),px=x+dx*lean*u*u,pz=z+dz*lean*u*u,o=(h(i*17+j,12)-.35)*.055*(1.25-u*.6),sx=dx*o-dz*(h(i*17+j,13)-.5)*.05,sz=dz*o+dx*(h(i*17+j,13)-.5)*.05,l=(.021+.008*h(i*17+j,14))*ear;s.tri([px+sx*.4,y,pz+sz*.4],[px+sx-dz*.0045*ear,y-l*.6,pz+sz+dx*.0045*ear],[px+sx*1.2,y-l*1.5,pz+sz*1.2],[dx*.3,.9,dz*.3],[[1.15,1,1],[1.3,1,1],[1.45,1,1]],[[0,0],[-dz*.6,dx*.6],[0,0]],i/n)}}}
 else if(kind==='far'){ // Two crossed fans of broad blades: at thirty metres one stands for five.
  const n=fine?20:12;for(let i=0;i<n;i++){const a=i*2.4,r=.68*Math.sqrt((i+h(i,2))/n),t=(.14+.24*h(i,3))*(fine?1:1.65);blade(s,Math.cos(a)*r,Math.sin(a)*r,h(i,4)*6.283,t,t*(.2+.5*h(i,5)),.024,1,h(i,7)>.7?.6:h(i,7)*.35,(i*7%n)/n,1.05)}}
 else{const n=kind==='lupine'?4:kind==='poppy'?5:9;
  for(let i=0;i<n;i++){const a=i*2.4+h(i,1),r=(kind==='goldfields'?.2:.15)*Math.sqrt(h(i,2)+.05),x=Math.cos(a)*r,z=Math.sin(a)*r,yaw=h(i,4)*6.283,t=(kind==='lupine'?.34:kind==='poppy'?.21:.11)*(1+.45*h(i,3)),lean=t*.16;blade(s,x,z,yaw,t,lean,.006,fine?2:1,0,0);
   const tx=x+Math.cos(yaw)*lean,tz=z+Math.sin(yaw)*lean,ty=t*(1-.28*.0256);
   if(kind==='poppy'){const R=.027+.008*h(i,5),open=.55+.5*h(i,6);for(let q=0;q<4;q++){const b=yaw+q*1.571,c=Math.cos(b),d=Math.sin(b),tip=(o:number)=>{const e=b+o;return[tx+Math.cos(e)*R*open,ty+R*(1.25-open*.7),tz+Math.sin(e)*R*open]};s.tri([tx,ty,tz],tip(-.72),tip(0),[c*.5,.75,d*.5],[[.55,0,2],[1,0,2],[1.12,0,2]],[[0,0],[0,0],[0,0]],0);s.tri([tx,ty,tz],tip(0),tip(.72),[c*.5,.75,d*.5],[[.55,0,2],[1.12,0,2],[.94,0,2]],[[0,0],[0,0],[0,0]],0)}}
   else if(kind==='lupine'){for(let q=0;q<(fine?20:9);q++){const u=q/(fine?20:9),b=q*2.4,R=.022*(1-u*.75)+.004,y=ty*(.52+.52*u),k=.52+.52*u,ax=x+(tx-x)*k,az=z+(tz-z)*k,c=Math.cos(b),d=Math.sin(b);s.tri([ax,y+.012,az],[ax+c*R-d*.009,y+.004,az+d*R+c*.009],[ax+c*R+d*.009,y-.006,az+d*R-c*.009],[c*.6,.7,d*.6],[[.7,0,2],[1.1-u*.3,0,2],[u>.75?.7:1.35,0,2]],[[0,0],[0,0],[0,0]],0)}
    for(let q=0;q<(fine?7:4);q++)blade(s,x,z,yaw+q*.9,t*.34,t*.33,.017,1,0,0,.8)}
   else{const R=.014+.004*h(i,5);for(let q=0;q<6;q++){const b=q*1.047,b2=b+.86;s.tri([tx,ty+.003,tz],[tx+Math.cos(b)*R,ty+.005,tz+Math.sin(b)*R],[tx+Math.cos(b2)*R,ty+.005,tz+Math.sin(b2)*R],[0,1,0],[[.62,0,2],[1.1,0,2],[1.02,0,2]],[[0,0],[0,0],[0,0]],0)}}}}
 return s.made();
}
