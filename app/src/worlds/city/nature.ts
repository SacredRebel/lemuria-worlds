// The living part of the city: the ground with its paths, the creek and the pool, the old tree at the arrival, cypresses, bushes, ivy,
// flowers and grass. Leaves and flowers are cards cut from one picture; their light comes from the way the whole plant faces.
import {BufferAttribute,BufferGeometry} from 'three';
import {Clay,tone,type Tone} from './clay';
import {BOOKS,ROCKET,ARCH,archHigh,BREAK,ARRIVE,beds,OWN,seedOf,DREAM,FLOWER,LANTERNS,MASON,SIGNS,columns,CREEK,creek,creekLevel,cypress,dice,doors,FIRE,fruit,GARDEN,ground,GRID,heightsOf,HOME,HOMES,land,LOOKOUT,MARKET,mix,noise,PLAZA,POOL,roofFree,SIZE,smooth,solids,STAIR,TEMPLE,terrain,TERRACE,toCreek,toPath,toPool,TREE,WATER,WISDOM,WORK} from './plan';
import {PLOT} from '../../land/land.mjs';
const {sin,cos,PI,hypot,max,min,abs,floor}=Math;
type V=[number,number,number];
export const enum Leaf{Spray,Spray2,Ivy,IvyFlower,Lily,Rose,Violet,Heads,Bush,Needle,Fern,Grass,Pad,Lotus,Twig,White}
export class Cards extends Clay{
 s:number[]=[];constructor(){super(undefined,1);this.moss=0}
 /** A card that stands on (or, with `hang`, hangs from) a point. `n` is where its light comes from. */
 card(x:number,y:number,z:number,cell:Leaf,w:number,h:number,yaw:number,lean=0,tint:Tone=[1,1,1],sway=.05,n?:V,hang=false,roll=0){
  const c=cos(yaw),s=sin(yaw),u0=cell%4/4+.003,u1=u0+.244,v1=1-floor(cell/4)/4-.003,v0=v1-.244,L=sin(lean),H=cos(lean),R=sin(roll),Q=cos(roll),N=n??[s*.35,.9,c*.35],P=(a:number,b:number):V=>{const e=a*Q-b*R,f=a*R+b*Q;return[x+c*e+s*f*L,y+f*H,z-s*e+c*f*L]},l=hypot(...N),k=this.size,put=(a:number,b:number,u:number,v:number,w:number,d:number)=>{const p=P(a,b);this.p.push(...p);this.n.push(N[0]/l,N[1]/l,N[2]/l);this.u.push(u,v);this.c.push(tint[0]*d,tint[1]*d,tint[2]*d);this.s.push(w)};
  if(hang){put(-w/2,-h,u0,v0,sway,1);put(w/2,-h,u1,v0,sway,1);put(w/2,0,u1,v1,0,.8);put(-w/2,0,u0,v1,0,.8)}else{put(-w/2,0,u0,v0,0,.62);put(w/2,0,u1,v0,0,.62);put(w/2,h,u1,v1,sway,1.05);put(-w/2,h,u0,v1,sway,1.05)}this.quad(k,k+1,k+2,k+3)}
 /** Two or three cards through each other. */
 plant(x:number,z:number,cell:Leaf,w:number,h:number,turn:number,tint?:Tone,sway=.05,n=2,y=terrain(x,z)-.05){for(let i=0;i<n;i++)this.card(x,y,z,cell,w,h,turn+i*PI/n,0,tint,sway)}
 geometry(){const g=super.geometry();g.setAttribute('sway',new BufferAttribute(new Float32Array(this.s),1));return g}
}
const vary=(r:()=>number,a=.8,b=1.15):Tone=>{const k=a+(b-a)*r(),w=(r()-.5)*.16;return[k*(1+w),k,k*(1-w)]};

// ---- the ground ------------------------------------------------------------------------------------------------------------------
/** The city in squares of 25 metres, so only what is seen is drawn; the hills outside in one coarser piece. */
export function groundShapes():BufferGeometry[]{
 const h=heightsOf(),out:BufferGeometry[]=[],C=25,n=(GRID-1)/C;const normal=(i:number,j:number):V=>{const a=h[j*GRID+max(0,i-1)],b=h[j*GRID+min(GRID-1,i+1)],c=h[max(0,j-1)*GRID+i],d=h[min(GRID-1,j+1)*GRID+i],l=hypot(a-b,2,c-d);return[(a-b)/l,2/l,(c-d)/l]};
 for(let J=0;J<n;J++)for(let I=0;I<n;I++){const p:number[]=[],q:number[]=[],c:number[]=[],u:number[]=[],ix:number[]=[];for(let j=0;j<=C;j++)for(let i=0;i<=C;i++){const a=I*C+i,b=J*C+j;p.push(a-SIZE,h[b*GRID+a],b-SIZE);q.push(...normal(a,b));const k=.86+.22*noise((a)*.09,(b)*.09);c.push(k,k,k);u.push(0,0)}
  for(let j=0;j<C;j++)for(let i=0;i<C;i++){const k=j*(C+1)+i,x=I*C+i-SIZE+.5,z=J*C+j-SIZE+.5,r=hypot(x,z);if(r<TEMPLE.r-1||r<PLAZA.r-2||x>PLOT.x&&x<PLOT.x+PLOT.w&&z>PLOT.z&&z<PLOT.z+PLOT.d)continue;ix.push(k,k+C+1,k+1,k+1,k+C+1,k+C+2)}
  if(!ix.length)continue;out.push(shape(p,q,u,c,ix))}
 // the hills around: rings that begin a little inside the last square
 const p:number[]=[],q:number[]=[],c:number[]=[],u:number[]=[],ix:number[]=[],R=[97,103,110,119,130,144,162,185,215,250],S=128;for(const r of R)for(let i=0;i<=S;i++){const a=i/S*2*PI,k=max(1,min(1/max(abs(sin(a)),abs(cos(a))),1.42)),m=r<=97?97*k:r*mix(k,1,smooth(97,150,r)),x=m*sin(a),z=m*cos(a),y=(r<=97?terrain(max(-99.9,min(99.9,x)),max(-99.9,min(99.9,z)))-.35:land(x,z)),e=1.5,dx=land(x-e,z)-land(x+e,z),dz=land(x,z-e)-land(x,z+e),l=hypot(dx,2*e,dz);p.push(x,y,z);q.push(dx/l,2*e/l,dz/l);const t=.8+.25*noise(x*.05,z*.05);c.push(t*.92,t,t*.8);u.push(0,0)}
 for(let j=0;j<R.length-1;j++)for(let i=0;i<S;i++){const k=j*(S+1)+i;ix.push(k,k+1,k+S+1,k+1,k+S+2,k+S+1)}out.push(shape(p,q,u,c,ix.map((_,i)=>ix[i-i%3+[0,2,1][i%3]])));return out;
}
function shape(p:number[],n:number[],u:number[],c:number[],ix:number[]){const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.setAttribute('normal',new BufferAttribute(new Float32Array(n),3));g.setAttribute('uv',new BufferAttribute(new Float32Array(u),2));g.setAttribute('color',new BufferAttribute(new Float32Array(c),3));g.setIndex(ix);g.computeBoundingSphere();return g}
/** What the ground's material reads: red how far to a path (half is its edge), green wet earth, blue shade under things. */
export const MASK=512;
export function groundMask(){
 const d=new Uint8Array(MASK*MASK*4);for(let j=0;j<MASK;j++)for(let i=0;i<MASK;i++){const x=(i+.5)/MASK*200-100,z=(j+.5)/MASK*200-100,k=(j*MASK+i)*4;let way=toPath(x,z).d;way=min(way,hypot(x-MARKET.x,z-MARKET.z)-MARKET.r-2.6,...HOMES.map(h=>hypot(x-h.x,z-h.z)-HOME.r-.9),hypot(x-FIRE.x,z-FIRE.z)-5.1,hypot(x-WORK.x,z-WORK.z)-WORK.r-1.7,hypot(x,z)-PLAZA.r-2.9,hypot(x-LOOKOUT.x,z-LOOKOUT.z)-6.8,max(abs(x-GARDEN.x)-9.2,abs(z-GARDEN.z)-9.6));if(hypot(x,z)<118&&way<99)for(const q of doors)way=min(way,hypot(x-q.x,z-q.z)-4.9);
  const c=toCreek(x,z).d,w=min(c-CREEK.half,toPool(x,z)-.4);d[k]=max(0,min(255,(.5-way/4)*255));d[k+1]=max(0,min(255,(1-smooth(-.1,1.3,w))*255));d[k+3]=255}
 // shade under what stands on the grass
 const shade=(x:number,z:number,r:number,dark:number)=>{const s=MASK/200,R=r*s,ci=(x+100)*s,cj=(z+100)*s;for(let j=max(0,floor(cj-R));j<=min(MASK-1,cj+R);j++)for(let i=max(0,floor(ci-R));i<=min(MASK-1,ci+R);i++){const q=1-hypot(i+.5-ci,j+.5-cj)/R;if(q>0){const k=(j*MASK+i)*4+2;d[k]=min(255,d[k]+q*dark*255)}}};
 for(const s of solids)if(s.bx===undefined&&!s.thin)shade(s.x,s.z,s.r+1.2,.5);for(const c of cypress)shade(c.x,c.z,1.9,.7);shade(TREE.x,TREE.z,4.6,.75);for(const f of fruit)shade(f.x,f.z,2.6,.4);return d;
}

// ---- water -----------------------------------------------------------------------------------------------------------------------
export function waterShape(){
 const p:number[]=[],u:number[]=[],f:number[]=[],ix:number[]=[];const put=(x:number,y:number,z:number,fx:number,fz:number,edge:number)=>{p.push(x,y,z);u.push(0,0);f.push(fx,fz,edge);return p.length/3-1};
 const W=CREEK.half+.42,across=[-1,-.72,-.3,.3,.72,1];let last:number[]|null=null;for(let i=0;i<creek.length;i++){const a=creek[max(0,i-1)],b=creek[min(creek.length-1,i+1)],c=creek[i],dx=b.x-a.x,dz=b.z-a.z,l=hypot(dx,dz)||1,y=creekLevel(c.s),row=across.map(t=>put(c.x-dz/l*W*t,y,c.z+dx/l*W*t,dx/l*.62,dz/l*.62,(1-abs(t))*1.1));if(last)for(let k=0;k<across.length-1;k++)ix.push(last[k],last[k+1],row[k+1],last[k],row[k+1],row[k]);last=row}
 // the pool: rings from the rim to the middle
 const P=POOL,cx=(P.x0+P.x1)/2,cz=(P.z0+P.z1)/2,N=48,edge=(t:number,k:number):[number,number]=>{const a=t*2*PI,s=sin(a),c=cos(a),hx=(P.x1-P.x0)/2-P.round,hz=(P.z1-P.z0)/2-P.round;return[cx+(Math.sign(s)*hx*min(1,abs(s)*3)+s*(P.round+.05))*k,cz+(Math.sign(c)*hz*min(1,abs(c)*3)+c*(P.round+.05))*k]};
 let before:number[]|null=null;for(const k of[1,.85,.6,.3,.001]){const row=Array.from({length:N+1},(_,i)=>{const[x,z]=edge(i/N,k);return put(x,P.level,z,0,.05,(1-k)*1.8)});if(before)for(let i=0;i<N;i++)ix.push(before[i],before[i+1],row[i+1],before[i],row[i+1],row[i]);before=row}
 // the basin under the falls
 let e:number[]|null=null;for(const k of[1,.7,.001]){const row=Array.from({length:41},(_,i)=>{const a=i/40*2*PI;return put(1+27*k*sin(a),.55,-82.5+9.5*k*cos(a),0,.35*(1-k),(1-k)*2)});if(e)for(let i=0;i<40;i++)ix.push(e[i],e[i+1],row[i+1],e[i],row[i+1],row[i]);e=row}
 const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.setAttribute('uv',new BufferAttribute(new Float32Array(u),2));g.setAttribute('flow',new BufferAttribute(new Float32Array(f),3));g.setIndex(ix.map((_,i)=>ix[i-i%3+[0,1,2][i%3]]));g.computeBoundingSphere();return g;
}

// ---- the old tree ----------------------------------------------------------------------------------------------------------------
/** The great tree over the arrival: its limbs are laid by hand, so the picture is framed; twigs and leaves grow by themselves. */
export function oldTree(fine:number){
 const wood=new Clay(undefined,1.5),leaves=new Cards(),r=dice(77),T=TREE,g=terrain(T.x,T.z);wood.moss=0;const bough:Tone=[1.5,1.5,1.42];
 const limb=(pts:V[],r0:number,r1:number,seg:number)=>{const n=pts.length*3,p:V[]=[],q:number[]=[];for(let i=0;i<=n;i++){const t=i/n*(pts.length-1),k=min(pts.length-2,floor(t)),u=t-k,[a,b,c,d]=[pts[max(0,k-1)],pts[k],pts[k+1],pts[min(pts.length-1,k+2)]];p.push([0,1,2].map(e=>.5*(2*b[e]+(c[e]-a[e])*u+(2*a[e]-5*b[e]+4*c[e]-d[e])*u*u+(3*b[e]-a[e]-3*c[e]+d[e])*u*u*u))as V);q.push(mix(r0,r1,(i/n)**.8))}wood.tube(p,q,seg,{tint:bough,rough:r0>.3?.13:.06,caps:false});return p};
 limb([[T.x-.35,g-.4,T.z+.25],[T.x-.1,g+.9,T.z+.1],[T.x+.12,g+2.1,T.z],[T.x+.02,g+3.3,T.z-.1],[T.x-.25,g+4.6,T.z-.1],[T.x-.5,g+6.4,T.z+.1]],1.02,.55,18);
 // roots like hands on the ground
 for(const[a,l,w]of[[-.2,2.6,.52],[.9,2.2,.46],[1.75,1.7,.42],[2.7,2.6,.5],[3.7,2.8,.56],[4.6,2.7,.5],[5.5,2.4,.46]]){const s=sin(a),c=cos(a),P=(d:number,h:number,b=0):V=>{const x=T.x+s*d+c*b,z=T.z+c*d-s*b;return[x,terrain(x,z)+h,z]};limb([P(.55,1.5),P(.95,.62),P(l*.62,.24,.12),P(l,.02,-.1),P(l+.7,-.25)],w,.13,9)}
 const B=(x:number,y:number,z:number):V=>[T.x+x,g+y,T.z+z],bases:[V[],number,number][]=[
  // over the path to the right, high in the picture
  [[B(.05,2.9,.0),B(1.2,4.3,.3),B(2.8,5.35,.6),B(4.9,5.95,.6),B(7.3,6.2,.2),B(9.8,6.0,-.2),B(12.2,5.6,-.4)],.44,.10],[[B(2.6,5.2,.6),B(4.0,6.0,1.6),B(6.2,6.4,2.6),B(8.7,6.2,3.2),B(10.8,5.7,3.4)],.25,.07],[[B(4.9,5.95,.6),B(6.0,6.6,-1.2),B(7.6,7.1,-3.0),B(9.0,7.0,-4.6)],.2,.06],
  [[B(-.2,3.8,-.1),B(.6,5.3,-1.0),B(1.7,6.6,-2.4),B(3.4,7.5,-3.8),B(5.4,7.9,-4.8)],.42,.09],[[B(-.4,5.3,0),B(-.2,7.2,.9),B(.6,8.8,2.2),B(1.6,9.8,3.6)],.42,.09],
  [[B(-.3,3.4,.1),B(-1.7,4.7,.9),B(-3.4,5.6,1.7),B(-5.4,6.1,2.2)],.46,.1],[[B(-.4,4.6,-.1),B(-1.8,6.2,-1.2),B(-3.4,7.4,-2.4),B(-5.0,8.0,-3.3)],.4,.09],[[B(-.5,6.2,.1),B(-1.0,8.0,-.4),B(-1.4,9.8,-1.4),B(-1.6,11.2,-2.2)],.5,.1],[[B(-.2,4.2,.2),B(-.2,5.4,2.0),B(.2,6.2,4.2),B(.4,6.5,6.6),B(1.4,6.3,8.6)],.4,.09]];
 const tips:{p:V;d:V;r:number}[]=[];for(const[pts,a,b]of bases){const p=limb(pts,a,b,10),n=p.length;for(let i=floor(n*.32);i<n;i++){if(r()<.88){const q=p[i],w=p[max(0,i-1)],d:V=[q[0]-w[0],q[1]-w[1],q[2]-w[2]],l=hypot(...d)||1,side=(r()-.5)*2.6,up=(r()-.35)*1.3;const e:V=[d[0]/l+side*d[2]/l,d[1]/l+up,d[2]/l-side*d[0]/l],m=hypot(...e),L=1.1+r()*1.5,s:V=[q[0]+e[0]/m*L*.5,q[1]+e[1]/m*L*.5+.08,q[2]+e[2]/m*L*.5],t:V=[q[0]+e[0]/m*L,q[1]+e[1]/m*L-.12,q[2]+e[2]/m*L];wood.tube([q,s,t],[.07*mix(1.3,.6,i/n),.04,.018],5,{tint:bough,caps:false});for(const c of[s,t])tips.push({p:c,d:[e[0]/m,e[1]/m,e[2]/m],r:1})}}}
 const mid=B(1.2,6.2,.4);for(const t of tips)for(let k=0;k<fine;k++){const x=t.p[0]+(r()-.5)*1.1,y=t.p[1]+(r()-.5)*.75,z=t.p[2]+(r()-.5)*1.1,s=.78+r()*.62;if(x>-1.6&&x<3.4&&z>66&&y<g+5.55)continue;const n:V=[(x-mid[0])*.14,.55+(y-mid[1])*.12,(z-mid[2])*.14],low=smooth(3.0,6.2,y-g),k2=.72+.4*low+r()*.2;leaves.card(x,y,z,r()<.5?Leaf.Spray:Leaf.Spray2,s,s*1.08,r()*6.3,r()*2.6-.3+(r()<.3?PI*.72:0),[k2*1.04,k2,k2*.82],.05+.03*r(),n,false,(r()-.5)*1.6)}
 // ivy and moss on the trunk, small plants between the roots
 for(let i=0;i<34;i++){const a=r()*6.3,h=.5+r()*3.6,R=1.12-h*.14;leaves.card(T.x+sin(a)*R,g+h+.5,T.z+cos(a)*R,Leaf.Ivy,.7+r()*.4,.9+r()*.6,a,-.05,vary(r,.62,1),.01,[sin(a),.4,cos(a)],true)}
 return{wood,leaves};
}

// ---- everything smaller ------------------------------------------------------------------------------------------------------------
const free=(x:number,z:number,room=.3)=>{const r=hypot(x,z);if(r<PLAZA.r+2.4+room)return false;if(hypot(x-DREAM.x,z-DREAM.z)<DREAM.r+1.5||hypot(x-FLOWER.x,z-FLOWER.z)<3.3||hypot(x-MASON.x,z-MASON.z)<2.6||MASON.stones.some(q=>hypot(x-q.x,z-q.z)<.9)||SIGNS.some(q=>hypot(x-q.x,z-q.z)<.7)||LANTERNS.some(q=>hypot(x-q.x,z-q.z)<.5))return false;for(const b of beds)if(hypot(x-seedOf(b).stand.x,z-seedOf(b).stand.z)<1.1)return false;if(toPath(x,z).d<room)return false;if(toPool(x,z)<.62+room||toCreek(x,z).d<CREEK.half+.1)return false;if(abs(x-.2)<STAIR.half+1.2&&z<61.4&&z>56)return false;if(hypot(x-MARKET.x,z-MARKET.z)<MARKET.r+2.7||hypot(x-FIRE.x,z-FIRE.z)<5.2||hypot(x-LOOKOUT.x,z-LOOKOUT.z)<7)return false;for(const w of[WISDOM,WATER,WORK])if(hypot(x-w.x,z-w.z)<w.r+1.4)return false;for(const h of HOMES)if(hypot(x-h.x,z-h.z)<HOME.r+1)return false;for(const d of doors)if(hypot(x-d.x,z-d.z)<4.9+room)return false;return!beds.some(b=>abs(x-b.x)<b.w/2+.2&&abs(z-b.z)<b.d/2+.2)};
/** The plants in pieces of 34 metres, near ones before far ones. */
export function plants(dense:number){
 const parts=new Map<string,{green:Cards;grass:Cards;wood:Clay}>(),part=(x:number,z:number)=>{
 // nothing grows on the ground one digs: what would stand there goes into a part that is never drawn, so the dice fall as before
 if(hypot(x-ROCKET.x,z-ROCKET.z)<3.4||hypot(x-BOOKS.x,z-BOOKS.z)<2.6||x>PLOT.x-.4&&x<PLOT.x+PLOT.w+.4&&z>PLOT.z-.4&&z<PLOT.z+PLOT.d+.4)return{green:new Cards(),grass:new Cards(),wood:new Clay(undefined,1.5)};
 const k=floor((x+102)/34)+','+floor((z+102)/34);let p=parts.get(k);if(!p)parts.set(k,p={green:new Cards(),grass:new Cards(),wood:new Clay(undefined,1.5)});return p},r=dice(1234);
 // flowers in drifts along the arrival, as in the picture: white lilies in front, rose and violet behind
 const drift=(x0:number,x1:number,z0:number,z1:number,n:number,kinds:readonly(readonly[Leaf,number,number])[],room=.35)=>{for(let i=0;i<n*dense;i++){const x=mix(x0,x1,r()),z=mix(z0,z1,r());if(!free(x,z,room)||hypot(x-TREE.x,z-TREE.z)<1.35)continue;const[c,w,h]=kinds[floor(r()*kinds.length)],s=.78+r()*.45;part(x,z).green.plant(x,z,c,w*s,h*s,r()*3.1,vary(r,.86,1.14),.05,2)}};
 const L=[Leaf.Lily,.92,.95]as const,R=[Leaf.Rose,.95,1.05]as const,V_=[Leaf.Violet,.9,1.1]as const,H=[Leaf.Heads,1.1,1.0]as const,W=[Leaf.White,1.05,.95]as const,F=[Leaf.Fern,1.2,.75]as const,B=[Leaf.Bush,1.3,1.15]as const;
 drift(-5.6,-2.7,72.2,76.2,26,[L,L,L,F]);drift(-7.5,-2.7,62,70,58,[R,R,H,V_,F,L]);drift(-9,-2.8,53,62.5,64,[R,H,H,W,F,B]);drift(3.2,6.5,74.2,78.4,20,[L,V_,F,V_]);drift(11.6,15.5,60,75,34,[V_,R,F,B,L]);drift(3.2,9,49,57.5,34,[H,W,R,B]);drift(-6,-2.9,44.5,52,24,[H,W,R]);drift(2.9,6,28,48,40,[H,W,V_,R]);drift(-6,-2.8,22.5,41,40,[H,R,W,V_]);
 // round the doors, the houses, the plaza and the beds
 for(const d of doors)for(let i=0;i<16*dense;i++){const a=r()*6.3,R0=5.3+r()*1.6,x=d.x+R0*sin(a),z=d.z+R0*cos(a);if(free(x,z,.2)){const[c,w,h]=[R,H,V_,W,F,B][floor(r()*6)];part(x,z).green.plant(x,z,c,w*.95,h*.95,r()*3,vary(r),.05,2)}}
 for(let i=0;i<150*dense;i++){const a=r()*6.3,R0=PLAZA.r+3.0+r()*2.4,x=R0*sin(a),z=R0*cos(a);if(free(x,z,.25)){const[c,w,h]=[H,W,R,B,V_][floor(r()*5)];part(x,z).green.plant(x,z,c,w,h,r()*3,vary(r),.05,2)}}
 for(const h of HOMES)for(let i=0;i<12*dense;i++){const a=h.yaw+.7+r()*4.9,R0=HOME.r+1.0+r()*.9,x=h.x+R0*sin(a),z=h.z+R0*cos(a);const[c,w,q]=[H,R,B,W][floor(r()*4)];part(x,z).green.plant(x,z,c,w*.9,q*.9,r()*3,vary(r),.05,2)}
 for(const[i,b]of beds.entries())for(let k=0;k<(b===OWN?0:14);k++){const x=b.x+(r()-.5)*(b.w-.7),z=b.z+(r()-.5)*(b.d-.7);if(i<3&&hypot(x-seedOf(b).x,z-seedOf(b).z)<.62)continue;part(x,z).green.plant(x,z,[Leaf.Fern,Leaf.Bush,Leaf.Violet,Leaf.Heads,Leaf.Rose,Leaf.Grass,Leaf.Fern,Leaf.Heads][i],.6,.62,r()*3,vary(r),.04,2,terrain(b.x,b.z)+.26)}
 // reeds and stones by the creek
 for(let i=0;i<260*dense;i++){const q=creek[floor(r()*(creek.length-6))+2],a=r()*6.3,d=CREEK.half+.5+r()*1.2,x=q.x+d*sin(a),z=q.z+d*cos(a),c=toCreek(x,z).d;if(c>CREEK.half+.3&&c<4&&toPath(x,z).d>.4){const[k,w,h]=[[Leaf.Grass,1.0,1.0],[Leaf.Fern,1.1,.7],[Leaf.Lily,.8,.85],[Leaf.Violet,.8,.95]][floor(r()*4)];part(x,z).green.plant(x,z,k,w,h,r()*3,vary(r,.75,1.1),.06,2)}}
 for(let i=0;i<150;i++){const q=creek[floor(r()*creek.length)],a=r()*6.3,d=CREEK.half+(r()-.35)*.7,x=q.x+d*sin(a),z=q.z+d*cos(a);if(toPath(x,z).d<.2)continue;rock(part(x,z).wood,x,terrain(x,z)-.12,z,.16+r()*r()*.55,r)}
 // big mossy rocks at the arrival
 for(const[x,z,s]of[[-5.6,73.2,.95],[-4.7,74.6,.6],[12.6,71.4,1.0],[12.2,73.6,.7],[4.4,74.0,.62],[-9.6,66.5,1.1],[14.8,64.5,1.3],[-12,71,1.2]])rock(part(x,z).wood,x,terrain(x,z)-s*.35,z,s,r);
 // bushes between everything, thinner further out
 for(let i=0;i<900*dense;i++){const a=r()*6.3,R0=22+r()*74,x=R0*sin(a),z=R0*cos(a);if(!free(x,z,.9))continue;const g=noise(x*.06+4,z*.06);if(g<.42+.12*r())continue;const s=1.1+r()*1.5;bush(part(x,z).green,x,terrain(x,z)-.12,z,s,s*(.8+r()*.3),r,r()<.72?Leaf.Bush:r()<.5?Leaf.White:Leaf.Heads)}
 // grass: thick at the edges of the paths and at the arrival
 for(let i=0;i<9000*dense;i++){const arr=r()<.3,x=arr?mix(-13,16,r()):(r()-.5)*186,z=arr?mix(50,82,r()):(r()-.5)*186;if(hypot(x,z)>94||!free(x,z,-.12))continue;const e=toPath(x,z).d;if(!arr&&e>7&&r()<.55)continue;const s=.34+r()*.36;part(x,z).grass.plant(x,z,Leaf.Grass,s*1.5,s,r()*3.1,vary(r,.72,1.12),.05,2,terrain(x,z)-.03)}
 for(const c of cypress){const q=part(c.x,c.z);cypressTree(q.green,q.wood,c.x,c.z,5.8+r()*3.4,r)}
 for(const f of fruit){const q=part(f.x,f.z);smallTree(q.green,q.wood,f.x,f.z,3.4+r()*.8,r)}
 return[...parts.values()];
}
function rock(k:Clay,x:number,y:number,z:number,s:number,r:()=>number){const n=8,m=5,s0=k.size,o=r()*9,sx=.8+r()*.5,sy=.55+r()*.35;for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const a=i/n*2*PI,b=j/m*PI,e=s*(.8+.45*noise(o+sin(a)*1.4+b,o+cos(a)*1.4)),nx=sin(b)*sin(a),ny=cos(b),nz=sin(b)*cos(a);k.vertex(x+nx*e*sx,y+s*.4+ny*e*sy,z+nz*e,nx,ny,nz,i/n*3,j/m*1.4,.75+.35*ny,[1.7,1.65,1.55])}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const p=s0+j*(n+1)+i;k.quad(p,p+n+1,p+n+2,p+1)}}
function bush(k:Cards,x:number,y:number,z:number,w:number,h:number,r:()=>number,c:Leaf){const t=vary(r,.72,1.05),n=5;for(let i=0;i<n;i++){const a=i/n*2*PI+r(),d=w*.22;k.card(x+sin(a)*d,y+(r()-.3)*h*.12,z+cos(a)*d,c,w*(.8+r()*.3),h*(.8+r()*.3),a+PI/2+r()*.6,(r()-.5)*.25,t,.04,[sin(a)*.7,.75,cos(a)*.7])}}
/** A slim dark flame of needles. */
function cypressTree(k:Cards,wood:Clay,x:number,z:number,h:number,r:()=>number){const y=terrain(x,z)-.1,R=h*.105,t=vary(r,.62,.85);wood.tube([[x,y,z],[x,y+h*.5,z]],[.13,.06],6,{caps:false});for(let j=0;j<11;j++){const u=j/10,w=R*2.5*(sin((.12+.88*u)*PI)**.7*.9+.22)*(1-u*.35),q=y+.25+u*(h-1.1);for(let i=0;i<3;i++){const a=i/3*PI+j*.7;k.card(x+(r()-.5)*.1,q-w*.28,z+(r()-.5)*.1,Leaf.Needle,w,w*1.25,a,0,[t[0]*(.8+.3*u),t[1]*(.8+.3*u),t[2]*(.8+.3*u)],.02+.05*u,[sin(a+PI/2)*.8,.5,cos(a+PI/2)*.8])}}}
/** The orchard's tree; `s` draws a young one (thinner wood, fewer and smaller cards), `leaf` colours it. */
export function smallTree(k:Cards,wood:Clay,x:number,z:number,h:number,r:()=>number,s=1,leaf:Tone=[1,1,1]){const y=terrain(x,z)-.1;wood.tube([[x,y-.2,z],[x+.02*s,y+.18*s,z],[x+.08*s,y+h*.26,z],[x-.02*s,y+h*.44,z+.03*s],[x-.04*s,y+h*.72,z+.05*s]],[.2*s,.12*s,.1*s,.075*s,.03*s],7,{caps:false});for(let i=0;i<4;i++){const a=i*1.57+r()*.8,l=h*(.2+r()*.08);wood.tube([[x+.03,y+h*(.36+i*.03),z],[x+sin(a)*l*.6,y+h*(.52+i*.03),z+cos(a)*l*.6],[x+sin(a)*l,y+h*(.68+i*.03),z+cos(a)*l]],[.06*s,.042*s,.02*s],5,{caps:false})}for(let i=0;i<Math.max(22,64*s);i++){const a=r()*6.3,b=Math.acos(1-1.5*r()),d=h*.34*Math.cbrt(r()),X=x+sin(b)*sin(a)*d*1.15,Y=y+h*.66+cos(b)*d*.8,Z=z+sin(b)*cos(a)*d*1.15,w=(.8+r()*.5)*Math.max(s,.32),c=r()<.8?Leaf.Twig:Leaf.Spray,yaw=r()*6.3,lean=(r()-.5)*2.4,t=vary(r,.75,1.1);k.card(X,Y-w*(s<1?.4:0),Z,c,w,w,yaw,lean,[t[0]*leaf[0],t[1]*leaf[1],t[2]*leaf[2]],.05*s,[(X-x)*.6,.6,(Z-z)*.6])}}
/** Green that hangs from the stones: the market's edge, the arch, the temples' crowns, the planters. */
export function hanging(dense:number){
 const k=new Cards(),r=dice(55),M=MARKET;for(let i=0;i<64*dense;i++){const a=r()*6.3,R=M.r+.12;const n=.8+r()*1.1;if(!roofFree(a))k.card(M.x+R*sin(a),M.floor+.12+(r()<.5?.75:0),M.z+R*cos(a),r()<.7?Leaf.Ivy:Leaf.IvyFlower,.9+r()*.5,n,a,.04,vary(r,.75,1.1),.03,[sin(a),.45,cos(a)],true)}
 for(let i=0;i<30*dense;i++){const a=r()*6.3,R=M.r-.5;if(!roofFree(a))bush(k,M.x+R*sin(a),M.floor+.55,M.z+R*cos(a),.8,.75,r,r()<.5?Leaf.Bush:r()<.5?Leaf.Rose:Leaf.White)}
 // the broken arch: thick on its back, long threads at its broken end
 const A=ARCH,s=sin(A.yaw),c=cos(A.yaw),P=(a:number,R:number,b:number):V=>{const w=-R*cos(a),h=archHigh(R,a);return[A.x+c*w+s*b,h,A.z-s*w+c*b]};
 for(let i=0;i<74*dense;i++){const a=PI*BREAK*r()**.6,e=r()<.5?1:-1,[x,y,z]=P(a,A.r+A.thick+.1,(r()-.5)*1.1);k.card(x,y+.1,z,Leaf.Ivy,.9+r()*.7,.7+r()*1.1*(a>1?1.4:1),A.yaw+(e>0?0:PI)+(r()-.5)*1.1,.1,vary(r,.7,1.12),.03,[s*e*.6,.7,c*e*.6],true);if(r()<.45)bush(k,x,y-.25,z,.8,.55,r,Leaf.Bush)}
 for(let i=0;i<22*dense;i++){const[x,y,z]=P(PI*(BREAK-.13+.12*r()),A.r-A.thick*r(),(r()-.5)*1.2);k.card(x,y,z,r()<.75?Leaf.Ivy:Leaf.IvyFlower,.8+r()*.4,1.4+r()*1.3,A.yaw+(r()-.5)*2,0,vary(r,.75,1.15),.09,undefined,true)}
 for(let i=0;i<26*dense;i++){const x=A.x-c*A.r+(r()-.5)*1.6,z=A.z+s*A.r+(r()-.5)*1.6;k.card(x,terrain(x,z)+2.2+r()*3,z,Leaf.Ivy,1.0,1.6,r()*6.3,0,vary(r,.65,1),.02,[0,.6,.6],true)}
 // garlands on the doors' and the great temple's crowns, flowers in every urn
 for(const d of doors)for(let i=0;i<9*dense;i++){const a=d.yaw+PI+(r()-.5)*4.4,R=2.75+.42;k.card(d.x+R*sin(a),d.y+3.7+.62,d.z+R*cos(a),r()<.6?Leaf.Ivy:Leaf.IvyFlower,.7,.7+r()*.9,a,.04,vary(r,.8,1.1),.03,[sin(a),.45,cos(a)],true)}
 const top=TEMPLE.y+TEMPLE.high+1.3;for(let i=0;i<12;i++)for(let j=0;j<2*dense;j++){const a=(i+.5+(r()-.5)*.34)/12*2*PI,R=TEMPLE.ring+.76;k.card(R*sin(a),top,R*cos(a),r()<.6?Leaf.Ivy:Leaf.IvyFlower,.95,.9+r()*1.1,a,.04,vary(r,.8,1.1),.03,[sin(a),.45,cos(a)],true)}
 const urn=(x:number,y:number,z:number,s:number)=>{bush(k,x,y,z,s,s*.85,r,[Leaf.Rose,Leaf.White,Leaf.Heads,Leaf.Violet][floor(r()*4)])};for(let i=0;i<8;i++){const a=(i+.5)/8*2*PI+PI/8,R=PLAZA.r-2.3;urn(R*sin(a),PLAZA.y+.95,R*cos(a),1.3)}for(const e of[-1,1]){const x=.2+e*(STAIR.half+.42);urn(x,1.45,STAIR.z0+.15,1.15);urn(x,2.65,STAIR.z1-.7,1.35);for(let i=0;i<5;i++)k.card(x+(r()-.5)*.8,1.12,STAIR.z0-1.2+(r()-.5)*1.6,Leaf.Ivy,.7,.7+r()*.5,r()*6.3,.05,vary(r,.8,1.1),.02,undefined,true)}
 for(let i=0;i<10;i++){const a=(i+.5)/10*2*PI+.1;if(!roofFree(a))urn(M.x+(M.r-.75)*sin(a),M.floor+.66,M.z+(M.r-.75)*cos(a),1.05)}for(const p of columns.water)if(r()<.7)k.card(p.x,WATER.y+3.9,p.z,Leaf.Ivy,.6,1.1,p.a,.05,vary(r),.03,[sin(p.a),.4,cos(p.a)],true);
 return k;
}
/** Lily pads and lotus on the pool, a few on the quiet creek. */
export function lilies(dense:number){const k=new Cards(),r=dice(8),y=POOL.level+.012;for(let i=0;i<90*dense;i++){const x=mix(POOL.x0,POOL.x1,r()),z=mix(POOL.z0+2,POOL.z1,r());if(toPool(x,z)>-.35||noise(x*.5+3,z*.5)<.34)continue;pad(k,x,y+r()*.008,z,.34+r()*.42,r()*6.3,vary(r,.75,1.1));if(r()<.34){const s=.3+r()*.16;for(const a of[0,PI/2])k.card(x+.1,y,z,Leaf.Lotus,s,s,a+r(),0,r()<.3?[1,.8,.86]:[1,1,1],0,[0,1,.2])}}return k}
function pad(k:Cards,x:number,y:number,z:number,s:number,a:number,t:Tone){const c=cos(a)*s/2,d=sin(a)*s/2,s0=k.size,u0=.003,v1=1-.75-.003;for(const[p,q,u,v]of[[-1,-1,0,0],[1,-1,1,0],[1,1,1,1],[-1,1,0,1]]){k.p.push(x+c*p+d*q,y,z-d*p+c*q);k.n.push(0,1,0);k.u.push(u0+u*.244,v1-.244+v*.244);k.c.push(...t);k.s.push(0)}k.quad(s0,s0+1,s0+2,s0+3);void ARRIVE;void ground;void TERRACE}
