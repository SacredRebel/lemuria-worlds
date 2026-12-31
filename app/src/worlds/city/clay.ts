// What the city is formed from: one lump of coloured points that takes columns, arches, domes, steps, tubes and boxes, and becomes one
// mesh. A whole temple is then one thing to draw. Every shape gets its age here: darker where little light comes, moss where it stays damp.
import {BufferAttribute,BufferGeometry,Color,Matrix4,Vector3} from 'three';
import {noise} from './plan';
export type Tone=readonly[number,number,number];
export const tone=(hex:string,k=1):Tone=>{const c=new Color(hex);return[c.r*k,c.g*k,c.b*k]};
export const PALE=tone('#ffffff'),WARM=tone('#f3e2c4'),SHADE=tone('#d9c8aa'),MOSS=tone('#8b9a4a'),GREY=tone('#c9c4b6');
const {sin,cos,PI,hypot,max,min,abs}=Math;
type V=[number,number,number];
/** The light city: turned posts and columns with fewer sides, a third of all its triangles. */
export const plain={on:false};
export class Clay{
 p:number[]=[];n:number[]=[];u:number[]=[];c:number[]=[];i:number[]=[];
 /** Moss from here up to `damp` metres higher, and on what looks at the sky. */
 floor=0;damp=.7;moss=1;at=new Matrix4();private turn=false;private v=new Vector3();private q=new Vector3();
 constructor(public tint:Tone=PALE,/** Metres one picture covers. */public tile=2.6){}
 move(x=0,y=0,z=0,yaw=0,s=1){this.at.makeRotationY(yaw).scale(new Vector3(s,s,s)).setPosition(x,y,z);this.turn=true;return this}
 home(){this.at.identity();this.turn=false;return this}
 get size(){return this.p.length/3}
 vertex(x:number,y:number,z:number,nx:number,ny:number,nz:number,u:number,v:number,dark=1,tint=this.tint){
  if(this.turn){const a=this.v.set(x,y,z).applyMatrix4(this.at),b=this.q.set(nx,ny,nz).transformDirection(this.at);x=a.x;y=a.y;z=a.z;nx=b.x;ny=b.y;nz=b.z}
  this.p.push(x,y,z);this.n.push(nx,ny,nz);this.u.push(u/this.tile,v/this.tile);
  const spot=noise(x*1.3+y*.7,z*1.3-y*.9),low=max(0,1-(y-this.floor)/this.damp),m=min(1,this.moss*max(0,(low*.9+max(0,ny)*.32*(y-this.floor<9?1:.6)+(spot-.62))*.95*(.35+spot*.8))),k=dark*(.93+.1*noise(x*.55,z*.55+y*.3));
  this.c.push((tint[0]*(1-m)+tint[0]*MOSS[0]*m)*k,(tint[1]*(1-m)+tint[1]*MOSS[1]*m)*k,(tint[2]*(1-m)+tint[2]*MOSS[2]*m)*k);return this.p.length/3-1}
 tri(a:number,b:number,c:number){this.i.push(a,b,c)}
 quad(a:number,b:number,c:number,d:number){this.i.push(a,b,c,a,c,d)}
 /** Four corners, seen from the side where they go round against the clock. */
 face(a:V,b:V,c:V,d:V,dark=1,tint=this.tint,uv?:[number,number,number,number]){
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=hypot(x,y,z)||1;x/=l;y/=l;z/=l;
  const w=hypot(ux,uy,uz),h=hypot(vx,vy,vz),o=(a[0]+a[2])*.37+a[1]*.61,t=uv??[o,o,o+w,o+h];this.quad(this.vertex(...a,x,y,z,t[0],t[1],dark,tint),this.vertex(...b,x,y,z,t[2],t[1],dark,tint),this.vertex(...c,x,y,z,t[2],t[3],dark,tint),this.vertex(...d,x,y,z,t[0],t[3],dark,tint))}
 /** A block; `wear` rounds its upper edges a little. */
 box(x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,tint=this.tint,wear=.03,dark=1){
  const s=sin(yaw),c=cos(yaw),e=min(wear,w/3,h/3,d/3),P=(a:number,b:number,g:number):V=>[x+a*c+g*s,y+b,z-a*s+g*c],X=w/2,Z=d/2,a=X-e,b=Z-e,t=h-e;
  this.face(P(-a,h,b),P(a,h,b),P(a,h,-b),P(-a,h,-b),dark,tint);const sides:[number,number,number,number][]=[[-X,Z,X,Z],[X,Z,X,-Z],[X,-Z,-X,-Z],[-X,-Z,-X,Z]],inner:[number,number,number,number][]=[[-a,b,a,b],[a,b,a,-b],[a,-b,-a,-b],[-a,-b,-a,b]];
  for(let k=0;k<4;k++){const[q,r,m,n]=sides[k],[qi,ri,mi,ni]=inner[k];this.face(P(q,0,r),P(m,0,n),P(m,t,n),P(q,t,r),dark*.96,tint);if(e>0)this.face(P(q,t,r),P(m,t,n),P(mi,h,ni),P(qi,h,ri),dark,tint)}}
 /** A profile of [radius, height] turned round an axis from angle a to b. `sharp` keeps every edge. `flute` presses n furrows into it. */
 turned(x:number,y:number,z:number,profile:readonly(readonly[number,number])[],seg:number,{a=0,b=2*PI,tint=this.tint,sharp=true,flutes=0,deep=.06,dark=1,inside=false,uvr}:{a?:number;b?:number;tint?:Tone;sharp?:boolean;flutes?:number;deep?:number;dark?:number|((r:number,y:number)=>number);inside?:boolean;uvr?:number}={}){
  const wide=uvr??max(.3,profile.reduce((s,q)=>s+q[0],0)/profile.length),flip=inside?-1:1,D=typeof dark==='number'?()=>dark:dark,ring=(r:number,h:number,nr:number,ny:number,v:number)=>{const s0=this.size;for(let k=0;k<=seg;k++){const t=a+(b-a)*k/seg,s=sin(t),c=cos(t),f=flutes&&r>.05?1-deep*(.5+.5*cos(t*flutes)):1;this.vertex(x+r*f*s,y+h,z+r*f*c,nr*s*flip,ny*flip,nr*c*flip,(t-a)*wide,v,D(r,h)*(flutes?.86+.14*(.5-.5*cos(t*flutes)):1),tint)}return s0};
  let v=0;const N:[number,number][]=[];for(let k=1;k<profile.length;k++){const[r0,h0]=profile[k-1],[r1,h1]=profile[k],l=hypot(r1-r0,h1-h0)||1;N.push([(h1-h0)/l,-(r1-r0)/l])}
  let last=-1;for(let k=1;k<profile.length;k++){const[r0,h0]=profile[k-1],[r1,h1]=profile[k],l=hypot(r1-r0,h1-h0),n=N[k-1],m0=sharp||k===1?n:avg(N[k-2],n),m1=sharp||k===profile.length-1?n:avg(n,N[k]);
   const p=!sharp&&last>=0?last:ring(r0,h0,m0[0],m0[1],v);v+=l;const q=ring(r1,h1,m1[0],m1[1],v);last=q;for(let j=0;j<seg;j++)if(inside)this.quad(p+j,q+j,q+j+1,p+j+1);else this.quad(p+j,p+j+1,q+j+1,q+j)}}
 disc(x:number,y:number,z:number,r0:number,r1:number,seg:number,{a=0,b=2*PI,tint=this.tint,down=false,dark=1}:{a?:number;b?:number;tint?:Tone;down?:boolean;dark?:number}={}){
  const s0=this.size;for(const r of[r0,r1])for(let k=0;k<=seg;k++){const t=a+(b-a)*k/seg,X=x+r*sin(t),Z=z+r*cos(t);this.vertex(X,y,Z,0,down?-1:1,0,X,Z,dark,tint)}
  for(let k=0;k<seg;k++){const p=s0+k,q=s0+seg+1+k;if(down)this.quad(p,p+1,q+1,q);else this.quad(p,q,q+1,p+1)}}
 /** A round rod through points, each with its own radius. */
 tube(pts:readonly V[],radii:readonly number[],seg=8,{tint=this.tint,rough=0,dark=1,caps=true,stretch=1}:{tint?:Tone;rough?:number;dark?:number;caps?:boolean;stretch?:number}={}){
  let v=0,prev=-1;const up=new Vector3(0,1,0),t=new Vector3(),a=new Vector3(),b=new Vector3();
  for(let k=0;k<pts.length;k++){const p=pts[k],q=pts[max(0,k-1)],w=pts[min(pts.length-1,k+1)];t.set(w[0]-q[0],w[1]-q[1],w[2]-q[2]).normalize();if(k===0){a.copy(abs(t.y)>.9?new Vector3(1,0,0):up).cross(t).normalize()}else a.addScaledVector(t,-a.dot(t)).normalize();b.crossVectors(t,a);if(k)v+=hypot(p[0]-pts[k-1][0],p[1]-pts[k-1][1],p[2]-pts[k-1][2]);
   const s0=this.size,r=radii[min(k,radii.length-1)];for(let j=0;j<=seg;j++){const g=j/seg*2*PI,s=sin(g),c=cos(g),nx=a.x*c+b.x*s,ny=a.y*c+b.y*s,nz=a.z*c+b.z*s,o=rough?1+rough*(noise(nx*2.1+p[1]*.8+7,nz*2.1+p[0]*.7+p[2]*.6)-.5)*2:1;this.vertex(p[0]+nx*r*o,p[1]+ny*r*o,p[2]+nz*r*o,nx,ny,nz,j/seg*max(1,Math.round(2*PI*r*stretch/this.tile))*this.tile,v,dark,tint)}
   if(prev>=0)for(let j=0;j<seg;j++)this.quad(prev+j,prev+j+1,s0+j+1,s0+j);prev=s0}
  if(caps)for(const e of[0,pts.length-1]){const s0=e?prev:0;if(e){const p=pts[e],m=this.vertex(p[0],p[1],p[2],t.x,t.y,t.z,0,0,dark,tint);for(let j=0;j<seg;j++)this.tri(s0+j,s0+j+1,m)}}}
 /** A ring wall with n arched openings, from height 0 to `high`; the arch springs at `spring`. Piers are `pier` wide. */
 arcade(x:number,y:number,z:number,r:number,thick:number,n:number,high:number,spring:number,pier:number,{turn=0,from=0,to=n,tint=this.tint,band=.09}:{turn?:number;from?:number;to?:number;tint?:Tone;band?:number}={}){
  const bay=2*PI/n,half=(bay-pier/r)/2,rise=min(high-spring-.25,half*r),m=12,A=(t:number,R:number,h:number):V=>[x+R*sin(t),y+h,z+R*cos(t)];
  for(let k=from;k<to;k++){const mid=turn+(k+.5)*bay;for(const[R,out]of[[r+thick/2,1],[r-thick/2,-1]]as const){
    const put=(t:number,h:number,d:number)=>this.vertex(x+R*sin(t),y+h,z+R*cos(t),sin(t)*out,0,cos(t)*out,(t-turn)*r,h,d,tint),strip=(t0:number,t1:number,b0:number,b1:number,d0=1)=>{const a=put(t0,b0,d0),b=put(t1,b1,d0),c=put(t1,high,1),d=put(t0,high,1);if(out>0)this.quad(a,b,c,d);else this.quad(a,d,c,b)};
    strip(mid-bay/2,mid-half,0,0,.92);strip(mid+half,mid+bay/2,0,0,.92);for(let j=0;j<m;j++){const u=-1+2*j/m,w=-1+2*(j+1)/m,H=(q:number)=>spring+rise*Math.sqrt(max(0,1-q*q));strip(mid+u*half,mid+w*half,H(u),H(w),.95);
     // a raised band round the arch
     if(out>0&&band){const g=R+band*.55,o=band*1.9,hi=(q:number)=>H(q)+o*Math.sqrt(max(.18,1-q*q*.8));const a0=A(mid+u*half,g,H(u)),b0=A(mid+w*half,g,H(w)),c0=A(mid+w*half*(1+o*.5),g,hi(w)),d0=A(mid+u*half*(1+o*.5),g,hi(u));this.face(a0,b0,c0,d0,1.04,tint);this.face(d0,c0,A(mid+w*half*(1+o*.5),R,hi(w)),A(mid+u*half*(1+o*.5),R,hi(u)),1,tint)}}}
   // the inside of the arch
   const pts:[number,number][]=[[-1,0]];for(let j=0;j<=m;j++){const u=-1+2*j/m;pts.push([u,spring+rise*Math.sqrt(max(0,1-u*u))])}pts.push([1,0]);
   for(let j=1;j<pts.length;j++){const[u,h]=pts[j-1],[w,g]=pts[j];this.face(A(mid+u*half,r+thick/2+band*.55,h),A(mid+u*half,r-thick/2,h),A(mid+w*half,r-thick/2,g),A(mid+w*half,r+thick/2+band*.55,g),.8,tint)}}}
 /** Little turned posts under a round rail. */
 rail(at:(t:number)=>V,long:number,high=.92,{gap=.36,tint=this.tint,seg=6}:{gap?:number;tint?:Tone;seg?:number}={}){
  const n=max(2,Math.round(long/gap)),post=plain.on?[[.08,0],[.05,.1],[.072,.3],[.042,.6],[.08,.76]]as const:[[.085,0],[.085,.07],[.045,.12],[.075,.3],[.05,.52],[.04,.64],[.075,.7],[.075,.76]]as const,k=high/.92;for(let i=0;i<n;i++){const p=at((i+.5)/n);this.turned(p[0],p[1],p[2],post.map(([r,h])=>[r,h*k]as const),plain.on?5:seg,{tint,sharp:false})}
  const m=max(2,Math.round(long/.6)),rail=(y0:number,y1:number,w:number)=>{for(let i=0;i<m;i++){const a=at(i/m),b=at((i+1)/m),dx=b[0]-a[0],dz=b[2]-a[2],l=hypot(dx,dz)||1,nx=-dz/l*w,nz=dx/l*w,P=(q:V,s:number,h:number):V=>[q[0]+nx*s,q[1]+h,q[2]+nz*s];this.face(P(a,1,y1),P(a,-1,y1),P(b,-1,y1),P(b,1,y1),1.02,tint);this.face(P(a,-1,y0),P(b,-1,y0),P(b,-1,y1),P(a,-1,y1),.95,tint);this.face(P(b,1,y0),P(a,1,y0),P(a,1,y1),P(b,1,y1),.95,tint);this.face(P(a,-1,y0),P(a,1,y0),P(b,1,y0),P(b,-1,y0),.7,tint)}};
  rail(.76*k,.92*k,.13);rail(-.02,.05,.13)}
 geometry(){const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(this.p),3));g.setAttribute('normal',new BufferAttribute(new Float32Array(this.n),3));g.setAttribute('uv',new BufferAttribute(new Float32Array(this.u),2));g.setAttribute('color',new BufferAttribute(new Float32Array(this.c),3));g.setIndex(this.size>65535?new BufferAttribute(new Uint32Array(this.i),1):new BufferAttribute(new Uint16Array(this.i),1));g.computeBoundingSphere();return g}
}
const avg=(a:[number,number],b:[number,number]):[number,number]=>{const x=a[0]+b[0],y=a[1]+b[1],l=hypot(x,y)||1;return[x/l,y/l]};
/** One column, `h` high, radius `r` at its foot; the same in three sizes everywhere. */
export function column(k:Clay,x:number,y:number,z:number,h:number,r:number,fine=1){
 if(plain.on)fine=min(fine,1);const seg=fine>1?36:fine?16:10,f=fine>1?18:0,b=r*1.45;k.turned(x,y,z,[[b,0],[b,r*.32],[b*.97,r*.4],[r*1.12,r*.5],[r*1.32,r*.68],[r*1.3,r*.84],[r*1.06,r*.95]],fine>1?20:seg,{sharp:false,dark:(_,q)=>q<r*.2?.82:1});
 const s=r*.95,t=h-r*1.9;k.turned(x,y,z,[[r*1.02,s],[r,s+(t-s)*.3],[r*.94,s+(t-s)*.65],[r*.84,t]],seg,{sharp:false,flutes:f,deep:.075,dark:(_,q)=>q>t-.2?.9:1});
 k.turned(x,y,z,[[r*.86,t],[r*1.0,t+r*.12],[r*.88,t+r*.24],[r*.98,t+r*.6],[r*1.24,t+r*1.1],[r*1.5,t+r*1.36],[r*1.5,t+r*1.5]],fine>1?20:seg,{sharp:false,flutes:fine>1?8:0,deep:.1,dark:(_,q)=>q>t+r*.9?.86:.97});
 k.box(x,h-r*.42+y,z,r*2.5,r*.42,r*2.5,Math.atan2(x,z),undefined,.02)}
export{noise};
