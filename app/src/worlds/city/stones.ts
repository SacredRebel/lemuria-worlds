// Every building of the city, formed from the same few pieces: a column in three heights, one arch, one dome, steps, a balustrade.
// One family of shapes: round temples of warm white stone, open to all sides. Where they stand is written in plan.ts.
import {Clay,column,tone,WARM,PALE,SHADE,GREY,type Tone} from './clay';
import {ARCH,archHigh,BREAK,bridgeHeight,bridges,columns,CRYSTAL,DOOR,doors,dice,FIRE,HOME,HOMES,HOUSE,LOOKOUT,MARKET,mix,noise,PLAZA,POOL,RAMP,RAMPS,STAIR,TEMPLE,BOOKS,inBooks,ROCKET,TERRACE,terrain,WATER,WISDOM,WORK,beds,DREAM,FLOWER,LANTERNS,MASON,SIGNS,fruit,type Door,type P2,placeOf,SKY,GAP,UNDER,roofFree} from './plan';
const {sin,cos,PI,hypot,max,min,abs,floor}=Math;
type V=[number,number,number];
export type Lumps={stone:Clay;paved:Clay;plain:Clay;gold:Clay;wood:Clay;cloth:Clay};
const lumps=():Lumps=>({stone:new Clay(PALE,2.6),paved:new Clay(PALE,4),plain:new Clay(PALE,1),gold:new Clay(PALE,1),wood:new Clay(PALE,1.4),cloth:new Clay(PALE,1)});
export const TILE=tone('#b4603c'),TEAL=tone('#1f8f8c'),CREAM=tone('#eadcc0'),TIMBER=tone('#8a5f3c'),EARTH=tone('#4d3a26');

/** Round steps with a rounded nose, from the floor `top` with radius r downwards. */
function drum(k:Clay,x:number,y:number,z:number,r:number,n:number,rise:number,run:number,seg:number,tint:Tone=PALE){const p:[number,number][]=[];for(let i=n;i>0;i--){const R=r+i*run,h=-i*rise;p.push([R,h-.02-(i===n?.35:0)],[R,h+rise-.035],[R-.03,h+rise],[R-run,h+rise])}k.turned(x,y,z,p,seg,{tint,dark:(q,h)=>.94+.06*(abs((h/rise)%1)>.5?1:0)})}
/** A ring of paving, laid round a middle. */
function court(k:Clay,x:number,y:number,z:number,r0:number,r1:number,seg:number,dark=1){const s0=k.size;for(const r of[r0,r1])for(let i=0;i<=seg;i++){const t=i/seg*2*PI;k.vertex(x+r*sin(t),y,z+r*cos(t),0,1,0,t*Math.round((r0+r1)*.5/4*2*PI)*4/(2*PI),r,dark)}for(let i=0;i<seg;i++){const p=s0+i,q=s0+seg+1+i;k.quad(p,q,q+1,p+1)}}
/** Cornice, frieze and roof edge over a ring of columns. */
function crown(k:Clay,x:number,y:number,z:number,r:number,s:number,seg:number,tint:Tone=PALE){
 const o:[number,number][]=[[r+.36*s,0],[r+.36*s,.2*s],[r+.42*s,.24*s],[r+.42*s,.34*s],[r+.34*s,.38*s],[r+.34*s,.86*s],[r+.42*s,.92*s],[r+.46*s,1.0*s],[r+.66*s,1.14*s],[r+.70*s,1.2*s],[r+.70*s,1.34*s],[r+.56*s,1.4*s]];k.turned(x,y,z,o,seg,{tint,dark:(_,h)=>h>.92*s&&h<1.15*s?.84:1});
 k.turned(x,y,z,[[r-.36*s,0],[r-.36*s,1.4*s]],seg,{tint,inside:true,dark:.82});k.disc(x,y,z,r-.36*s,r+.36*s,seg,{tint,down:true,dark:.72});k.disc(x,y+1.4*s,z,r-.36*s,r+.56*s,seg,{tint});
 // little teeth under the edge
 const n=Math.round(2*PI*r/(.34*s));for(let i=0;i<n;i++){const t=i/n*2*PI,R=r+.5*s;k.box(x+R*sin(t),y+.95*s,z+R*cos(t),.15*s,.13*s,.14*s,t,tint,0,.92)}}
/** A shallow dome, open in the middle when `eye` is larger than nothing. */
function dome(k:Clay,x:number,y:number,z:number,r:number,h:number,eye:number,seg:number,tint:Tone=PALE,ribs=0,under=.7){
 const n=10,out:[number,number][]=[],a1=Math.acos(eye/r);for(let i=0;i<=n;i++){const a=a1*i/n;out.push([r*cos(a),h*sin(a)])}k.turned(x,y,z,out,seg,{sharp:false,tint,flutes:ribs,deep:.035});const q=out.map(([a,b])=>[max(eye,a-.16),b-.12]as[number,number]);q[0][1]=0;k.turned(x,y,z,q,seg,{sharp:false,inside:true,tint,dark:under});
 if(eye>.05)k.turned(x,y,z,[[eye,out[n][1]-.14],[eye,out[n][1]+.02],[eye+.02,out[n][1]+.14],[eye+.26,out[n][1]+.14],[eye+.30,out[n][1]-.04]].reverse()as[number,number][],seg,{tint})}
const urn=(k:Clay,x:number,y:number,z:number,s:number,tint:Tone=WARM)=>k.turned(x,y,z,[[.17,0],[.2,.05],[.11,.12],[.13,.2],[.3,.38],[.36,.58],[.33,.7],[.4,.76],[.4,.82],[.33,.82],[.3,.74]].map(([r,h])=>[r*s,h*s]as[number,number]),14,{tint,sharp:false});
const ringRail=(k:Clay,x:number,y:number,z:number,r:number,a:number,b:number,high=.92,gap=.38)=>k.rail(t=>{const q=a+(b-a)*t;return[x+r*sin(q),y,z+r*cos(q)]},abs(b-a)*r,high,{gap});
/** A leaf-shaped golden tip for a roof. */
const tip=(k:Clay,x:number,y:number,z:number,s:number)=>k.turned(x,y,z,[[.2,0],[.24,.06],[.1,.14],[.07,.3],[.16,.42],[.2,.56],[.15,.74],[.05,1],[0,1.12]].map(([r,h])=>[r*s,h*s]as[number,number]),12,{sharp:false});

/** The Crystal Temple and its plaza: four ways up, twelve columns, a dome that is open to the crystal. */
export function crystalTemple(fine:boolean){
 const L=lumps(),{stone:k,paved:f,gold:g}=L;k.floor=PLAZA.y;k.damp=.5;const T=TEMPLE,seg=fine?72:48;
 k.floor=TERRACE;drum(k,0,PLAZA.y,0,PLAZA.r,PLAZA.steps,PLAZA.rise,PLAZA.run,96);court(f,0,PLAZA.y+.004,0,T.r+T.steps*T.run-.3,PLAZA.r-1.1,96);k.turned(0,PLAZA.y,0,[[PLAZA.r,.0],[PLAZA.r,.006],[PLAZA.r-1.12,.006]],96,{tint:WARM});
 k.floor=PLAZA.y;drum(k,0,T.y,0,T.r,T.steps,T.rise,T.run,seg);
 for(const a of RAMPS){const s=sin(a),c=cos(a),P=(l:number,w:number,y:number):V=>[l*s+w*c,y,l*c-w*s];
  for(const[r,top,fall,long]of[[PLAZA.r,PLAZA.y,.72,RAMP.plaza],[T.r,T.y,.9,RAMP.temple]]){const h=RAMP.half;f.face(P(r+long,-h,top-fall+.012),P(r+long,h,top-fall+.012),P(r,h,top+.012),P(r,-h,top+.012),1,WARM,[-h,0,h,long]);for(const q of[-1,1]){const w=q*(h+.13);k.tube([P(r-.1,w,top+.1),P(r+long*.5,w,top-fall*.5+.13),P(r+long+.15,w,top-fall+.1)],[.16],8);const[x,y,z]=P(r+long+.2,w,top-fall);k.turned(x,y,z,[[.3,-.1],[.3,.35],[.24,.42],[.27,.6],[.12,.72],[0,.74]],10,{sharp:false});for(const b of[0,1]){const e=P(r,w+(b?.13:-.13),top),d=P(r+long,w+(b?.13:-.13),top-fall),e0:V=[e[0],top-fall-.1,e[2]],d0:V=[d[0],top-fall-.1,d[2]];if(b)k.face(e0,d0,d,e,.9);else k.face(d0,e0,e,d,.9)}}}}
 court(f,0,T.y+.006,0,2.3,T.r-.5,64);k.turned(0,T.y,0,[[T.r,0],[T.r,.008],[T.r-.52,.008]],seg,{tint:WARM});k.disc(0,T.y+.012,0,0,2.32,36,{tint:WARM});
 for(const p of columns.temple)column(k,p.x,T.y,p.z,T.high,.46,2);const y=T.y+T.high;crown(k,0,y,0,T.ring,1,seg);
 dome(k,0,y+1.4,0,T.ring+.1,2.2,3.3,seg,WARM,24,.62);ringRail(k,0,y+1.4,0,T.ring+.38,0,2*PI,.7,.42);
 // the altar that holds the light, and the golden cup under the crystal
 k.turned(0,T.y,0,[[1.55,0],[1.55,.16],[1.35,.2],[1.3,.34],[.9,.5],[.82,.86],[1.05,1.0],[1.12,1.1],[.9,1.12],[.6,1.02],[0,1.0]],24,{tint:WARM});g.turned(0,T.y+1.0,0,[[.92,.1],[.98,.16],[.92,.22],[.78,.18]],32,{sharp:false});
 g.turned(0,y+3.42,0,[[3.42,0],[3.5,.08],[3.42,.2],[3.3,.2]],64,{sharp:false});for(let i=0;i<12;i++){const a=i/12*2*PI;tip(g,(T.ring+.2)*sin(a),y+2.1,(T.ring+.2)*cos(a),.55)}
 // eight planters and four benches on the plaza
 for(let i=0;i<8;i++){const a=(i+.5)/8*2*PI+PI/8,r=PLAZA.r-2.3;urn(k,r*sin(a),PLAZA.y,r*cos(a),1.35)}for(const a of BENCHES)bench(k,15.2*sin(a),PLAZA.y,15.2*cos(a),a+PI);
 return L;
}
/** Where one sits on the plaza, as angles. */
export const BENCHES=[PI/2,-PI/2,.42,-.42,PI-.42,PI+.42];
/** Every bench that stands, for whoever wants to sit: filled while they are built. */
export const SITS:{x:number;y:number;z:number;yaw:number;w:number}[]=[];
function bench(k:Clay,x:number,y:number,z:number,yaw:number,w=2.1){if(!SITS.some(s=>Math.hypot(s.x-x,s.z-z)<.1))SITS.push({x,y,z,yaw,w});k.move(x,y,z,yaw);k.box(0,.36,0,w,.1,.52,0,undefined,.03);for(const s of[-1,1])k.box(s*(w/2-.24),0,0,.22,.36,.44,0,undefined,.02,.86);k.home()}

const GLASS:Record<string,string>={};
/** One of the ten doors: a small round temple in the colour of its world. */
export function doorTemple(d:Door,fine:boolean){
 const L=lumps(),{stone:k,paved:f,gold:g,plain:q}=L,c=tone(GLASS[d.id]??=placeOf(d.id)?.colour??'#ecd08f'),pale:Tone=[mix(1,c[0],.45),mix(1,c[1],.45),mix(1,c[2],.45)],D=DOOR;k.floor=d.y;k.damp=.55;
 drum(k,d.x,d.y,d.z,D.r+.35,D.steps,D.rise,D.run,40);court(f,d.x,d.y+.004,d.z,0.02,D.r+.1,32);for(const p of columns.door(d))column(k,p.x,d.y,p.z,D.high,.215,fine?1:0);const y=d.y+D.high;crown(k,d.x,y,d.z,D.r-.25,.52,40);dome(k,d.x,y+.72,d.z,D.r-.05,1.75,0,40,pale,16,.7);tip(g,d.x,y+2.42,d.z,.85);
 arch(L,d,c);return L;
}
/** The arch of a door, with its golden line and a stone in the colour of its world. */
function arch({stone:k,gold:g,plain:q}:Lumps,d:Door,c:Tone){
 const D=DOOR,s=sin(d.yaw),o=cos(d.yaw),n=28,P=(w:number,h:number,b:number):V=>[d.x+o*w+s*b,d.y+h,d.z-s*w+o*b],pts:V[]=[],line:V[]=[];const R=D.arch;pts.push(P(-R,0,0));for(let i=0;i<=n;i++){const a=PI-PI*i/n;pts.push(P(R*cos(a),1.35+R*sin(a),0))}pts.push(P(R,0,0));k.tube(pts,[.2],10);
 for(let i=0;i<pts.length;i++){const p=pts[i];line.push([p[0]+s*.2,p[1],p[2]+o*.2])}g.tube(line,[.028],6);for(const e of[-1,1])k.turned(...P(e*R,0,0),[[.34,0],[.34,.18],[.27,.24],[.27,.42],[.22,.46]],14);const gem=P(0,1.35+R+.02,0);q.tint=c;q.turned(gem[0]+s*.12,gem[1]-.2,gem[2]+o*.12,[[0,0],[.15,.2],[0,.42]],6);q.tint=PALE;
}
/** The open arch on the roof garden, without a temple round it. */
export function skyArch(){const L=lumps();if(SKY){L.stone.floor=SKY.y;L.stone.damp=.4;arch(L,SKY,tone(GLASS[SKY.id]??=placeOf(SKY.id)?.colour??'#ffe2a0'))}return L}
/** The market: an arcade under a garden, a ramp that winds up round it, teal cloth towards the path. */
export function market(fine:boolean){
 const L=lumps(),{stone:k,paved:f,plain:q,cloth:t}=L,w=q,m=MARKET;k.floor=TERRACE;k.damp=1.1;
 drum(k,m.x,m.y,m.z,m.r+.25,3,.15,.38,56);court(f,m.x,m.y+.004,m.z,.6,m.r+.1,48);const high=m.floor-m.y-.3;k.arcade(m.x,m.y,m.z,m.r-.45,.56,m.columns,high,2.35,.72);
 for(let i=0;i<m.columns;i++){const a=i/m.columns*2*PI,R=m.r-.12;column(k,m.x+R*sin(a),m.y,m.z+R*cos(a),2.42,.16,fine?1:0)}
 k.turned(m.x,m.floor-.3,m.z,[[m.r-.15,-.16],[m.r-.02,-.1],[m.r+.02,0],[m.r+.26,.12],[m.r+.3,.18],[m.r+.3,.3],[m.r+.16,.3]],64);k.disc(m.x,m.floor-.3,m.z,.4,m.r-.2,40,{down:true,dark:.6});k.disc(m.x,m.floor,m.z,0,m.r+.2,48,{tint:WARM});column(k,m.x,m.y,m.z,high,.42,1);
 // vaulting ribs under the floor
 for(let i=0;i<12;i++){const a=(i+.5)/12*2*PI,pts:V[]=[];for(let j=0;j<=6;j++){const u=j/6,R=mix(.45,m.r-.7,u);pts.push([m.x+R*sin(a),m.floor-.36-.75*(2*u-1)**2,m.z+R*cos(a)])}k.tube(pts,[.09],6,{dark:.72})}
 const g=m.ramp,end=g.from+g.sweep;ringRail(k,m.x,m.floor,m.z,m.r-.06,end+GAP+.02,end+2*PI-.36,.92,.36);
 const n=36,at=(i:number,r:number,y:number):V=>{const a=g.from+g.sweep*i/n;return[m.x+r*sin(a),y,m.z+r*cos(a)]},Y=(i:number)=>mix(TERRACE,m.floor,min(1,i/n));for(let i=0;i<n+3;i++){const r0=m.r-.05,r1=m.r+g.wide,y0=Y(i)+.012,y1=Y(i+1)+.012;/* the ramp turns against the clock, so its corners go the other way round: otherwise its floor is seen only from below and its wall only from inside */f.face(at(i+1,r0,y1),at(i+1,r1,y1),at(i,r1,y0),at(i,r0,y0),1,WARM,[0,(i+1)*.55,1.75,i*.55]);/* walled down to the ground as long as nobody could stand below it, then only its own thickness, and one sees and walks into the arcade */const low=i/n<UNDER,b0=low?TERRACE-.4:y0-.35,b1=low?TERRACE-.4:y1-.35;k.face(at(i+1,r1,b1),at(i,r1,b0),at(i,r1,y0),at(i+1,r1,y1),.95);k.face(at(i,r0,b0),at(i+1,r0,b1),at(i+1,r0,y1),at(i,r0,y0),.85);if(!low)k.face(at(i,r0,y0-.35),at(i,r1,y0-.35),at(i+1,r1,y1-.35),at(i+1,r0,y1-.35),.6);if(low&&(i+1)/n>=UNDER)k.face(at(i+1,r0,TERRACE-.4),at(i+1,r1,TERRACE-.4),at(i+1,r1,y1),at(i+1,r0,y1),.85)}
 {const a=at(n+3,m.r-.05,0),b=at(n+3,m.r+g.wide,0);k.face([a[0],m.floor-.35,a[2]],[b[0],m.floor-.35,b[2]],[b[0],m.floor,b[2]],[a[0],m.floor,a[2]],.9)}
 k.rail(u=>at(u*(n+3),m.r+g.wide-.12,Y(u*(n+3))),(n+3)*.62,.92,{gap:.4});{const a=at(n+3,m.r+.2,m.floor),b=at(n+3,m.r+g.wide-.12,m.floor);k.rail(u=>[mix(a[0],b[0],u),m.floor,mix(a[2],b[2],u)],g.wide-.3,.92,{gap:.4})}
 // the teal cloth on its poles, three stalls, baskets
 const sail=(A:V,B:V,C:V,D:V,sag:number,tint:Tone)=>{const N=8,s0=t.size;for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const u=i/N,v=j/N,p=[0,1,2].map(e=>(A[e]*(1-u)+B[e]*u)*(1-v)+(D[e]*(1-u)+C[e]*u)*v);const h=-sag*4*(u*(1-u)*.6+v*(1-v)*.4);t.vertex(p[0],p[1]+h,p[2],.1,.9,.3,u,v,1-.18*abs(sin(u*9+v*2)),tint)}for(let i=0;i<N;i++)for(let j=0;j<N;j++){const p=s0+i*(N+1)+j;t.quad(p,p+1,p+N+2,p+N+1)}};
 const pole=(x:number,z:number,h:number)=>{w.tube([[x,terrain(x,z)-.1,z],[x,terrain(x,z)+h,z]],[.055,.04],6,{tint:TIMBER});return[x,terrain(x,z)+h,z]as V},/* the cloth begins outside the ramp: hung from the house it crossed the way up at the height of a head */hook=(a:number,h:number):V=>pole(m.x+(m.r+g.wide+.4)*sin(a),m.z+(m.r+g.wide+.4)*cos(a),h);
 const a1=pole(-7.2,33.6,2.9),a2=pole(-7,41.8,2.7),a3=pole(-9.2,45.6,2.9);sail(hook(1.95,3.3),hook(1.5,3.2),a1,[a1[0]-1.8,a1[1]+.3,a1[2]-2.6],.55,TEAL);w.tube([[a1[0]-1.8,terrain(a1[0]-1.8,a1[2]-2.6)-.1,a1[2]-2.6],[a1[0]-1.8,a1[1]+.3,a1[2]-2.6]],[.055,.04],6,{tint:TIMBER});sail(hook(1.2,3.2),hook(.72,3.3),a3,a2,.6,TEAL);sail(hook(.55,3.5),hook(.2,3.5),[a3[0]-3.6,a3[1]+.2,a3[2]+.8],a3,.5,CREAM);pole(a3[0]-3.6,a3[2]+.8,3.1);
 const r=dice(5);for(const[x,z,yaw,c]of STALLS){const y=max(TERRACE,terrain(x,z));w.move(x,y,z,yaw);w.box(0,.78,0,2.1,.07,.85,0,TIMBER,.02);for(const e of[-1,1])for(const b of[-1,1])w.box(e*.92,0,b*.34,.08,.78,.08,0,TIMBER,0,.8);w.home();q.move(x,y,z,yaw);for(let i=0;i<5;i++){const X=-.82+i*.41;q.turned(X,.85,0,[[.13,0],[.18,.12],[.17,.13]],10,{tint:tone('#9c7443')});for(let j=0;j<7;j++){const A=r()*6.3,R=r()*.11;ball(q,X+R*cos(A),.95+r()*.05,R*sin(A),.045+r()*.02,FRUIT[(i+c)%FRUIT.length])}}q.home()}
 for(let i=0;i<10;i++){const a=(i+.5)/10*2*PI+.1;if(roofFree(a))continue;urn(k,m.x+(m.r-.75)*sin(a),m.floor,m.z+(m.r-.75)*cos(a),1)}
 for(let i=0;i<4;i++){const a=i/4*2*PI+.5,x=m.x+2.5*sin(a),z=m.z+2.5*cos(a);w.turned(x,m.y,z,[[.3,0],[.08,.06],[.07,.68],[.52,.72],[.52,.77],[0,.77]],16,{tint:TIMBER})}
 return L;
}
export const STALLS:readonly(readonly[number,number,number,number])[]=[[-6.85,35.4,PI/2,0],[-7.8,41,PI/2,2],[-11,45.4,.5,4]];
const FRUIT=['#d8742c','#c9402f','#e3b63c','#7fa03a','#7b3f6b','#e8d9a8'].map(c=>tone(c));
function ball(k:Clay,x:number,y:number,z:number,r:number,tint:Tone){k.turned(x,y-r,z,[[0,0],[r*.8,r*.4],[r,r],[r*.8,r*1.6],[0,r*2]],7,{sharp:false,tint})}

/** The broken arch with ivy that frames the crystal from the arrival. */
export function brokenArch(){
 const k=new Clay(PALE,2.6),A=ARCH,s=sin(A.yaw),c=cos(A.yaw),P=(w:number,h:number):V=>[A.x+c*w,h,A.z-s*w];k.floor=.6;k.damp=2.4;const T=A.thick,D=.62;
 const foot=terrain(A.x-A.r*c,A.z+A.r*s),n=20,at=(a:number,R:number):[number,number]=>[-R*cos(a),archHigh(R,a)];
 for(const e of[-1,1]){const b=P(-A.r,0),dx=s*e*D,dz=c*e*D;const Q=(p:V):V=>[p[0]+dx,p[1],p[2]+dz],to=PI*BREAK;let last:[V,V]|null=null;for(let i=0;i<=n;i++){const a=to*i/n,j=i===n?.25:0,o=Q(P(...at(a+j*.1,A.r+T*(1-j)))),m=Q(P(...at(a,A.r-T)));if(last){if(e>0)k.face(last[1],last[0],o,m,.97);else k.face(last[0],last[1],m,o,.97)}last=[o,m]}void b}
 const L=(p:V,e:number):V=>[p[0]+s*e*D,p[1],p[2]+c*e*D];for(let i=0;i<n;i++){const a=PI*BREAK*i/n,b=PI*BREAK*(i+1)/n,o0=P(...at(a,A.r+T)),o1=P(...at(b,A.r+T)),m0=P(...at(a,A.r-T)),m1=P(...at(b,A.r-T));k.face(L(o0,1),L(o0,-1),L(o1,-1),L(o1,1),1);k.face(L(m0,-1),L(m0,1),L(m1,1),L(m1,-1),.74);
  // a moulding along the outer edge, broken here and there
  if(i%7!==5){const q0=P(...at(a,A.r+T+.16)),q1=P(...at(b,A.r+T+.16)),z0=P(...at(a,A.r+T-.2)),z1=P(...at(b,A.r+T-.2));for(const e of[-1,1]){const E=e*1.14;if(e>0){k.face(L(z0,E),L(q0,E),L(q1,E),L(z1,E));k.face(L(q0,E),L(q0,0),L(q1,0),L(q1,E))}else{k.face(L(q0,E),L(z0,E),L(z1,E),L(q1,E));k.face(L(q0,0),L(q0,E),L(q1,E),L(q1,0))}}}}
 const e=PI*BREAK,a=P(...at(e,A.r+T)),b=P(...at(e,A.r-T));k.face(L(b,1),L(a,1),L(a,-1),L(b,-1),.9);
 const F=P(-A.r,0);k.box(F[0],foot-.4,F[2],2.3,1.0,1.9,A.yaw,PALE,.06);k.box(F[0],foot+.6,F[2],1.9,.35,1.6,A.yaw,PALE,.05);k.box(F[0],foot+.95,F[2],A.thick*2+.1,1.0,1.3,A.yaw,PALE,.02);
 // fallen pieces in the grass
 const r=dice(21);for(const[x,z,w,h,d]of[[4.3,54.2,1.3,.8,1.0],[5.4,53.2,.8,.6,.7],[-9.2,55.4,.9,.5,.8],[4.2,55.6,.6,.45,.5]])k.box(x,terrain(x,z)-.18,z,w,h,d,r()*3,PALE,.08);return k;
}
/** The main steps up from the arrival, their cheeks with planters, and the pool's rim with its spout. */
export function arrivalStones(fine:boolean){
 const L=lumps(),k=L.stone,f=L.paved,S=STAIR,w=S.half,run=(S.z0-S.z1)/S.n,rise=TERRACE/S.n;k.floor=0;k.damp=.35;
 for(let i=0;i<S.n;i++)k.box(.2,-.3,S.z0-run*(i+.5)-.3,w*2,rise*(i+1)+.3,run+.62,0,PALE,.045);
 for(const e of[-1,1]){const x=.2+e*(w+.42);k.box(x,-.5,S.z0+.15,.95,1.0,1.0,0,PALE,.05);k.box(x,-.5,S.z0-1.4,.8,1.62,2.2,0,PALE,.05);k.box(x,-.5,S.z1-.7,.95,2.05,1.0,0,PALE,.05);urn(k,x,.5,S.z0+.15,1.3);urn(k,x,1.55,S.z1-.7,1.5)}
 // the rim: two long walls with round corners
 const p=POOL,cx=(p.x0+p.x1)/2,cz=(p.z0+p.z1)/2,hx=(p.x1-p.x0)/2-p.round,hz=(p.z1-p.z0)/2-p.round,N=72,at=(t:number,o:number):[number,number]=>{const a=t*2*PI,s=sin(a),c=cos(a);return[cx+Math.sign(s)*hx*min(1,abs(s)*3)+s*(p.round+o),cz+Math.sign(c)*hz*min(1,abs(c)*3)+c*(p.round+o)]};
 for(let i=0;i<N;i++){const q=(o:number,y:number,j:number):V=>{const[x,z]=at((i+j)/N,o);return[x,y,z]};const a=.02,b=p.wide;k.face(q(b,p.rim,0),q(b,p.rim,1),q(a,p.rim,1),q(a,p.rim,0),1);k.face(q(b,-.3,0),q(b,-.3,1),q(b,p.rim-.08,1),q(b,p.rim-.08,0),.95);k.face(q(b,p.rim-.08,0),q(b,p.rim-.08,1),q(b+.07,p.rim-.06,1),q(b+.07,p.rim-.06,0),.8);k.face(q(b+.07,p.rim-.06,0),q(b+.07,p.rim-.06,1),q(b+.05,p.rim+.05,1),q(b+.05,p.rim+.05,0));k.face(q(b+.05,p.rim+.05,0),q(b+.05,p.rim+.05,1),q(a-.06,p.rim+.05,1),q(a-.06,p.rim+.05,0),1);k.face(q(a-.06,p.rim+.05,0),q(a-.06,p.rim+.05,1),q(a,p.bed-.1,1),q(a,p.bed-.1,0),.7,SHADE)}
 // a small wall of falls at the pool's far end, where the creek comes over the terrace
 for(const[x,y,z,W,h,d]of[[5.1,-.4,59.2,1.2,1.5,.9],[9.4,-.4,59.2,1.4,1.7,.9],[7.2,-.4,59.2,3.3,.93,.5],[10.9,-.4,60.4,1.2,1.2,1.2]])k.box(x,y,z,W,h,d,.05,PALE,.07);
 // a stone seat in the half round behind the arrival, so the city has an edge here too
 const R=8.2,zc=80.5;for(let i=0;i<26;i++){const a=-PI*.40+PI*BREAK*i/25,x=.2+R*sin(a),z=zc+R*cos(a);if(abs(x)>1.9)continue}k.floor=0;k.turned(.2,0,zc,[[R,-.4],[R,.42],[R-.04,.46],[R+.5,.46],[R+.5,1.3],[R+.44,1.36],[R+.82,1.36],[R+.86,1.3],[R+.86,-.4]],30,{a:-PI*.46,b:PI*.46});
 void f;void fine;return L;
}
/** Bridges with a low arch and round rails. */
export function bridgeStones(){const L=lumps(),k=L.stone,f=L.paved;k.floor=TERRACE-.6;k.damp=.8;for(const b of bridges){const s=sin(b.yaw),c=cos(b.yaw),n=12,P=(l:number,w:number,y:number):V=>[b.x+s*l+c*w,y,b.z+c*l-s*w],H=(l:number)=>bridgeHeight(b,l);for(let i=0;i<n;i++){const l0=-b.long+2*b.long*i/n,l1=-b.long+2*b.long*(i+1)/n,h=b.half+.16;f.face(P(l0,h,H(l0)+.01),P(l0,-h,H(l0)+.01),P(l1,-h,H(l1)+.01),P(l1,h,H(l1)+.01),1,WARM,[-h,l0,h,l1]);const low=(l:number)=>{const u=l/(b.long*.62);return abs(u)<1?mix(TERRACE-1.1,H(l)-.34,Math.sqrt(1-u*u)):TERRACE-1.2};k.face(P(l0,-h,low(l0)),P(l1,-h,low(l1)),P(l1,-h,H(l1)),P(l0,-h,H(l0)),.95);k.face(P(l1,h,low(l1)),P(l0,h,low(l0)),P(l0,h,H(l0)),P(l1,h,H(l1)),.95);k.face(P(l0,h,low(l0)),P(l1,h,low(l1)),P(l1,-h,low(l1)),P(l0,-h,low(l0)),.6)}
  for(const e of[-1,1]){const w=e*(b.half+.08);k.rail(t=>{const l=(t*2-1)*b.long*.86;return P(l,w,H(l))},b.long*1.72,.82,{gap:.4});for(const q of[-1,1]){const p=P(q*b.long*.9,w,H(b.long*.9)-.25);k.turned(p[0],p[1],p[2],[[.2,0],[.2,1.1],[.25,1.15],[.25,1.24],[.12,1.34],[.17,1.46],[.1,1.6],[0,1.64]],10,{sharp:false})}}}return L}
/** An open round hall: columns, crown, and a roof of tiles or a dome. */
function hall(L:Lumps,c:P2&{r:number;y:number},ring:P2[],high:number,r:number,roof:'dome'|'tiles',steps:number,fine:boolean,tint:Tone=PALE){
 const{stone:k,paved:f,gold:g,plain:q}=L;k.floor=c.y;k.damp=.6;drum(k,c.x,c.y,c.z,c.r+.3,steps,.18,.42,44);court(f,c.x,c.y+.004,c.z,.02,c.r+.1,36);for(const p of ring)column(k,p.x,c.y,p.z,high,r,fine?1:0);const R=hypot(ring[0].x-c.x,ring[0].z-c.z),y=c.y+high;crown(k,c.x,y,c.z,R,.6,44);
 if(roof==='dome'){dome(k,c.x,y+.84,c.z,R+.15,R*.55,0,44,tint,20,.7);tip(g,c.x,y+.8+R*.55,c.z,.95)}else{const h=R*.52;q.turned(c.x,y+.8,c.z,[[R+1.0,-.18],[R+1.0,-.08],[R*.55,h*.52],[.35,h],[.3,h+.1],[0,h+.12]],40,{tint:TILE,sharp:false,flutes:40,deep:.03});q.turned(c.x,y+.8,c.z,[[R+1.0,-.18],[.3,h-.2]],40,{inside:true,tint:tone('#7c5638'),dark:.8});tip(g,c.x,y+.85+h,c.z,.7)}}
export function wisdomHouse(fine:boolean){const L=lumps(),k=L.stone,W=WISDOM;hall(L,W,columns.wisdom,4,.25,'dome',2,fine);for(let i=0;i<5;i++){const a=Math.atan2(-W.x,-W.z)+PI+(i-2)*.52;bench(k,W.x+3.0*sin(a),W.y,W.z+3.0*cos(a),a+PI,1.35)}k.turned(W.x,W.y,W.z,[[.5,0],[.5,.1],[.2,.16],[.16,.8],[.42,.92],[.42,1],[0,1]],16,{tint:WARM});return L}
export function waterHouse(fine:boolean){const L=lumps(),W=WATER;hall(L,W,columns.water,3.6,.215,'dome',2,fine,tone('#cfe4e6'));L.stone.turned(W.x,W.y,W.z,[[1.25,0],[1.25,.42],[1.32,.46],[1.32,.56],[1.05,.56],[1.0,.3],[0,.3]],28,{tint:WARM});return L}
export function craftHouse(fine:boolean){const L=lumps(),{plain:q}=L,w=q,W=WORK;hall(L,W,columns.work,3.4,.215,'tiles',1,fine);const r=dice(9);for(const[a,R,l]of[[.4,2.5,2.0],[2.5,2.4,2.2],[4.4,2.5,1.8]]){const x=W.x+R*sin(a),z=W.z+R*cos(a);w.move(x,W.y,z,a);w.box(0,.82,0,l,.09,.8,0,TIMBER,.02);for(const e of[-1,1])w.box(e*(l/2-.16),0,0,.12,.82,.66,0,TIMBER,0,.8);w.home();q.move(x,W.y,z,a);for(let i=0;i<4;i++)q.turned(-l/2+.35+i*.45,.91,(r()-.5)*.3,[[.06,0],[.1,.08],[.12,.18],[.07,.27],[.08,.3]].map(([a,b])=>[a*(.8+r()*.5),b*(.8+r()*.5)]as[number,number]),10,{tint:i%2?TILE:CREAM,sharp:false});q.home()}for(let i=0;i<9;i++){const x=W.x-4.2+(i%5)*.3+(i>4?.15:0),y=W.y+.14+(i>4?.26:0);w.tube([[x-1.6,y-.18+terrain(x-1.6,W.z-6.6)-W.y+.12,W.z-6.6],[x-1.6,y-.18+terrain(x-1.6,W.z-6.6)-W.y+.12,W.z-4.4]],[.14],8,{tint:TIMBER})}return L}
export function homes(){const L=lumps(),{stone:k,plain:q,gold:g}=L,w=q;k.floor=TERRACE;k.damp=1.2;for(const h of HOMES){const y=TERRACE+.16,R=HOME.r,a=h.yaw+HOUSE.door,b=h.yaw+2*PI-HOUSE.door,H=HOUSE.high;k.turned(h.x,y,h.z,[[R+.3,-.4],[R+.3,0],[R-.2,.004],[0,.006]],36,{tint:WARM});
  k.turned(h.x,y,h.z,[[R,0],[R+.04,.4],[R-.04,.45],[R-.02,H]],36,{a,b,sharp:true});k.turned(h.x,y,h.z,[[R-.36,0],[R-.36,H]],36,{a,b,inside:true,tint:CREAM,dark:.9});k.turned(h.x,y,h.z,[[R-.02,2.15],[R-.02,H]],6,{a:h.yaw-HOUSE.door,b:h.yaw+HOUSE.door});k.turned(h.x,y,h.z,[[R-.36,2.15],[R-.36,H]],6,{a:h.yaw-HOUSE.door,b:h.yaw+HOUSE.door,inside:true,tint:CREAM});
  for(const e of[a,b]){const s=sin(e),c=cos(e),d=e===a?1:-1;const p0:V=[h.x+(R-.36)*s,y,h.z+(R-.36)*c],p1:V=[h.x+(R+.03)*s,y,h.z+(R+.03)*c],u=(p:V):V=>[p[0],y+2.15,p[2]];if(d>0)k.face(p0,p1,u(p1),u(p0),.9);else k.face(p1,p0,u(p0),u(p1),.9)}
  q.turned(h.x,y+H,h.z,[[R+.75,-.3],[R+.75,-.2],[R*.5,1.35],[.3,2.2],[.22,2.4],[0,2.45]],36,{tint:TILE,sharp:false,flutes:36,deep:.035});q.turned(h.x,y+H,h.z,[[R+.75,-.3],[.2,2.0]],36,{inside:true,tint:tone('#8a6242'),dark:.8});tip(g,h.x,y+H+2.35,h.z,.45);
  const s=sin(h.yaw),c=cos(h.yaw);for(const e of[-1,1]){const x=h.x+s*(R+1.15)+c*e*1.0,z=h.z+c*(R+1.15)-s*e*1.0;w.tube([[x,y-.3,z],[x,y+2.25,z]],[.07],8,{tint:TIMBER})}q.face([h.x+s*(R-.1)-c*1.25,y+2.62,h.z+c*(R-.1)+s*1.25],[h.x+s*(R+1.35)-c*1.25,y+2.2,h.z+c*(R+1.35)+s*1.25],[h.x+s*(R+1.35)+c*1.25,y+2.2,h.z+c*(R+1.35)-s*1.25],[h.x+s*(R-.1)+c*1.25,y+2.62,h.z+c*(R-.1)-s*1.25],1,TILE);
  bench(k,h.x+s*(R+.55)+c*1.6,TERRACE+.02,h.z+c*(R+.55)-s*1.6,h.yaw,1.2);w.move(h.x,y,h.z,h.yaw);w.box(-1.5,0,-1.3,1.0,.42,2.0,.5,TIMBER,.04);w.box(1.35,.7,-1.2,1.3,.06,.8,-.6,TIMBER,.02);w.box(1.35,0,-1.2,.14,.7,.14,0,TIMBER,0,.8);w.home();q.move(h.x,y,h.z,h.yaw);q.box(-1.5,.42,-1.3,.94,.14,1.9,.5,CREAM,.05);q.box(-1.72,.5,-1.7,.5,.14,.4,.5,TEAL,.05);q.home()}return L}
export function lookout(){const L=lumps(),k=L.stone,O=LOOKOUT;k.floor=O.y;k.damp=.4;drum(k,O.x,O.y,O.z,O.r,2,.17,.45,48);k.turned(O.x,O.y,O.z,[[O.r+.92,-6],[O.r+.9,-.3]],48,{dark:.9});court(L.paved,O.x,O.y+.004,O.z,.02,O.r-.05,40);ringRail(k,O.x,O.y,O.z,O.r-.15,PI*.62,PI*1.38);for(const a of[PI*.62,PI*1.38])k.turned(O.x+(O.r-.15)*sin(a),O.y,O.z+(O.r-.15)*cos(a),[[.24,0],[.24,1.0],[.3,1.05],[.3,1.15],[.14,1.28],[.2,1.42],[0,1.6]],10,{sharp:false});bench(k,O.x-2.6,O.y,O.z+1.2,2.6,1.7);bench(k,O.x+2.6,O.y,O.z+1.2,-2.6,1.7);return L}
/** The fire circle: a round floor, a ring of stone seats, the bowl. */
export const SEATS=Array.from({length:7},(_,i)=>Math.PI*.42+Math.PI*2*(i+.5)/9);
/** Juno's rocket: three fins to stand on, a porthole, a ladder to its hatch, and the bench with the one she tried first. */
export function rocket(){const L=lumps(),{plain:q,gold:g}=L,w=q,R=ROCKET,y=terrain(R.x,R.z),RED=tone('#c4472f'),SEA=tone('#2b6f78'),DARK=tone('#3a3f45');
 const one=(x:number,y:number,z:number,s:number)=>{q.move(x,y,z,.5,s);g.move(x,y,z,.5,s);
  q.turned(0,0,0,[[.3,.34],[.42,.5],[.36,.78]],20,{tint:DARK,sharp:false});q.turned(0,0,0,[[.3,.34],[.34,.76]],20,{tint:DARK,inside:true,dark:.5});
  q.turned(0,0,0,[[.36,.74],[.52,1.1],[.62,1.7],[.62,2.2],[.54,2.85]],28,{tint:CREAM,sharp:false});q.turned(0,0,0,[[.54,2.85],[.44,3.25],[.26,3.7],[.1,3.98],[0,4.04]],28,{tint:RED,sharp:false});
  for(const[h,r]of[[1.28,.575],[2.84,.56]])q.turned(0,h,0,[[r,-.06],[r+.025,-.04],[r+.025,.04],[r,.06]],28,{tint:h<2?SEA:CREAM});
  g.turned(0,4,0,[[.05,0],[.025,.1],[.02,.42],[.05,.46],[.03,.52],[0,.54]],10,{sharp:false});
  // the porthole, a little out of the curve
  for(const[h,r]of[[2.2,.2]]){const ring:V[]=[];for(let i=0;i<=20;i++){const a=i/20*2*PI;ring.push([r*sin(a),h+r*cos(a),.625])}g.tube(ring,[.035],8);const s0=q.vertex(0,h,.645,0,0,1,0,0,1,SEA);for(let i=0;i<20;i++){const a=i/20*2*PI,b=(i+1)/20*2*PI,A=q.vertex(r*sin(a),h+r*cos(a),.628,0,0,1,0,0,.7,SEA),B=q.vertex(r*sin(b),h+r*cos(b),.628,0,0,1,0,0,.7,SEA);q.tri(s0,B,A)}}
  for(let i=0;i<3;i++){const a=i/3*2*PI+PI,s=sin(a),c=cos(a),P=(r:number,h:number,e:number):V=>[r*s+e*c*.045,h,r*c-e*s*.045],o:[number,number][]=[[.5,1.75],[.9,1.15],[1.12,.02],[.96,0],[.74,.62],[.42,.86]];
   for(const e of[1,-1]){const F=(k:number)=>P(o[k][0],o[k][1],e);for(const[m,n,u,v]of[[0,1,4,5],[1,2,3,4]])if(e>0)q.face(F(v),F(u),F(n),F(m),1,RED);else q.face(F(m),F(n),F(u),F(v),1,RED)}for(let k=0;k<o.length-1;k++)q.face(P(...o[k],1),P(...o[k+1],1),P(...o[k+1],-1),P(...o[k],-1),.9,RED)}
  q.home();g.home()};
 one(R.x,y,R.z,1);
 // the ladder leans at the hatch
 {const z=R.z-.05,top:V=[R.x-.66,y+2.05,z],foot:V=[R.x-1.6,y,z];for(const e of[-.2,.2])w.tube([[foot[0],foot[1]-.05,z+e],[top[0],top[1],z+e]],[.03],6,{tint:TIMBER});for(let i=1;i<7;i++){const t=i/7;w.tube([[mix(foot[0],top[0],t),mix(foot[1],top[1],t),z-.2],[mix(foot[0],top[0],t),mix(foot[1],top[1],t),z+.2]],[.022],6,{tint:TIMBER})}}
 const b=R.bench,Y=terrain(b.x,b.z);w.move(b.x,Y,b.z,b.yaw);w.box(0,.8,0,1.9,.08,.75,0,TIMBER,.02);for(const e of[-1,1])w.box(e*.8,0,0,.1,.8,.6,0,TIMBER,0,.8);w.box(0,.25,0,1.6,.05,.5,0,TIMBER,0,.8);
 // drawings under a stone, pots of paint, a box of parts
 q.box(.1,.882,.05,.62,.006,.42,.12,tone('#dfe9ee'),0);q.box(.34,.888,.16,.09,.05,.07,.4,GREY,.01);for(const[x,z,c]of[[-.3,-.2,RED],[-.14,-.24,SEA],[.72,.2,CREAM]]as[number,number,Tone][]){q.turned(x,.88,z,[[.06,0],[.06,.12],[.066,.125]],12,{tint:GREY});q.disc(x,.995,z,0,.058,12,{tint:c})}q.box(.25,.3,0,.5,.24,.34,0,tone('#a9794a'),.01);w.home();
 const t={x:b.x+.05*cos(b.yaw)-.62*cos(b.yaw),z:b.z+.62*sin(b.yaw)};one(t.x,Y+.88,t.z,.17);return L}
const COVERS=['#7c2f2a','#2f5d62','#c69a3f','#3b4a7a','#5d7a4a','#8a5a7a','#e4d9bd','#1f6f6a','#b5673d','#46383a'].map(c=>tone(c));
/** Anselm's books: a shelf under a cloth, a table with the ones he likes this week, a rug to sit on. */
export function bookshop(fine:boolean){const L=lumps(),{plain:q,cloth:t}=L,B=BOOKS,y=terrain(B.x,B.z),W=B.wide,r=dice(77),PLANK=tone('#75492b');q.move(B.x,y,B.z,B.yaw);
 // the shelf: sides, back, five boards
 for(const e of[-1,1])q.box(e*W/2,-.1,-.7,.07,2.2,.42,0,PLANK,.01);q.box(0,-.1,-.89,W,2.15,.04,0,PLANK,0,.7);q.box(0,2.08,-.7,W+.2,.07,.5,0,PLANK,.02);const rows=[.12,.6,1.08,1.56];for(const h of rows)q.box(0,h-.05,-.7,W-.05,.05,.4,0,PLANK,0);
 for(const h of rows){let x=-W/2+.08;while(x<W/2-.12){const a=(fine?.036:.07)+r()*(fine?.03:.05),high=.27+r()*.11,deep=.2+r()*.07;if(r()<.05){x+=.1+r()*.12;continue}if(x+a>W/2-.06)break;q.box(x+a/2,h,-.62-deep/2+.08,a*.94,high,deep,0,COVERS[floor(r()*COVERS.length)],0,.85+r()*.2);x+=a}}
 // the round table, three piles and an open book
 q.turned(-1.15,0,.55,[[.3,-.05],[.3,.04],[.07,.1],[.06,.66],[.42,.7],[.42,.75],[0,.75]],20,{tint:PLANK});for(const[X,Z,n]of[[-1.32,.45,5],[-1.02,.38,3],[-1.2,.75,2]])for(let i=0;i<n;i++)q.box(X,.75+i*.045,Z,.2+r()*.05,.043,.15+r()*.03,r()*.7,COVERS[floor(r()*COVERS.length)],0);
 for(const e of[-1,1])q.box(-.94+e*.06,.752,.64,.12,.018,.17,.1,tone('#f6efdc'),0);
 // rug and cushions
 q.box(.72,.0,.55,1.7,.03,1.25,0,tone('#8e3b34'),0);q.box(.72,.031,.55,1.5,.004,1.05,0,tone('#d9b36a'),0);q.box(.72,.036,.55,1.4,.004,.95,0,tone('#8e3b34'),0);q.turned(1.25,.03,.2,[[.2,0],[.25,.05],[.2,.12],[0,.14]],16,{tint:tone('#1f8f8c'),sharp:false});
 for(const e of[-1,1]){q.tube([[e*(W/2+.05),-.1,1.15],[e*(W/2+.05),2.3,1.15]],[.045,.035],8,{tint:TIMBER})}q.home();
 // the cloth from the shelf's top out to the poles, in stripes
 const N=8,M=12,P=(a:number,b:number,h:number):V=>{const p=inBooks(a,b);return[p.x,y+h,p.z]};for(let s=0;s<M;s++){const s0=t.size;for(let i=0;i<=N;i++)for(let j=0;j<2;j++){const a=-W/2-.15+(W+.3)*(s+j)/M,u=i/N,b=mix(-.95,1.45,u),p=P(a,b,mix(2.62,2.2,u)-.16*4*u*(1-u)*.5);t.vertex(p[0],p[1],p[2],.1,.95,0,(s+j)/M,u,1,s%2?CREAM:TEAL)}for(let i=0;i<N;i++){const p=s0+i*2;t.quad(p,p+2,p+3,p+1)}}
 q.move(B.x,y,B.z,B.yaw);for(const e of[-1,1])q.tube([[e*(W/2),2.1,-.8],[e*(W/2),2.64,-.93]],[.035],6,{tint:TIMBER});q.tube([[-W/2-.15,2.62,-.95],[W/2+.15,2.62,-.95]],[.03],6,{tint:TIMBER});q.tube([[-W/2-.15,2.3,1.15],[W/2+.15,2.3,1.15]],[.03],6,{tint:TIMBER});q.home();return L}
export function fireCircle(){const L=lumps(),k=L.stone,F=FIRE,y=TERRACE;k.floor=y;k.damp=.4;court(L.paved,F.x,y+.03,F.z,.4,F.r+.2,40);k.turned(F.x,y,F.z,[[F.r+.4,-.2],[F.r+.4,.034],[F.r+.1,.036]],40);for(const a of SEATS)bench(k,F.x+3.5*sin(a),y+.03,F.z+3.5*cos(a),a+PI,1.75);k.turned(F.x,y,F.z,[[.9,0],[.92,.1],[.7,.2],[.66,.34],[.95,.62],[1.0,.72],[.86,.74],[.7,.6],[0,.55]],24,{tint:SHADE,sharp:false});return L}
export function gardenBeds(){const L=lumps(),k=L.stone;for(const b of beds){const y=terrain(b.x,b.z);k.floor=y;k.damp=.5;const W=b.w,D=b.d;for(const[x,z,w,d]of[[0,D/2-.1,W,.2],[0,-D/2+.1,W,.2],[W/2-.1,0,.2,D-.4],[-W/2+.1,0,.2,D-.4]])k.box(b.x+x,y-.25,b.z+z,w,.62,d,0,PALE,.03);L.plain.box(b.x,y-.2,b.z,W-.4,.46,D-.4,0,EARTH,0)}
 // what the orchard carries
 const r=dice(83);for(const f of fruit){const y=terrain(f.x,f.z);for(let i=0;i<15;i++){const a=r()*2*PI,R=.7+r()*.55,q=.055+r()*.02,h=y+1.75+r()*1.1;L.plain.turned(f.x+Math.sin(a)*R,h,f.z+Math.cos(a)*R,[[0,0],[q,q*.7],[q,q*1.4],[0,q*2]],6,{tint:r()<.5?[.86,.3,.1]:[.93,.56,.14],sharp:false})}}
 return L}
/** The stones of the small arch, from one foot over the top to the other; the three in the middle are still missing. */
export const ARCHSTONES=11,archStone=(i:number)=>{const a=PI*(i+.5)/ARCHSTONES,R=MASON.r+.02;return{x:-R*cos(a),y:MASON.pier+R*sin(a),turn:a-PI/2}};
/** One wedge of that arch, for whoever carries it; its middle at 0, its narrow side down. */
export function wedge(){const k=new Clay(PALE);k.floor=-9;const w=PI*(MASON.r+.24)/ARCHSTONES,v=PI*(MASON.r-.2)/ARCHSTONES,h=.21,d=MASON.thick/2,P=(x:number,y:number,z:number):V=>[x,y,z];const A=P(-v/2,-h,d),B=P(v/2,-h,d),C=P(w/2,h,d),D=P(-w/2,h,d),E=P(-v/2,-h,-d),F=P(v/2,-h,-d),G=P(w/2,h,-d),H=P(-w/2,h,-d);k.face(A,B,C,D);k.face(F,E,H,G);k.face(D,C,G,H);k.face(E,F,B,A);k.face(B,F,G,C);k.face(E,A,D,H);return k}
/** What the keepers' tasks need: lantern posts, the mason's arch on its wooden frame, the dreamer's pool, the flower in the floor, seven small steles. */
export function taskStones(){const L=lumps(),{stone:k,paved:f,plain:q,gold:g}=L;k.damp=.6;
 for(const p of LANTERNS){const y=terrain(p.x,p.z);k.floor=y;k.turned(p.x,y-.1,p.z,[[.17,0],[.17,.16],[.1,.22],[.075,1.45],[.13,1.52],[.13,1.6],[0,1.61]],10);for(let i=0;i<4;i++){const a=PI/4+i*PI/2;g.tube([[p.x+.105*sin(a),y+1.5,p.z+.105*cos(a)],[p.x+.105*sin(a),y+1.84,p.z+.105*cos(a)]],[.012],5)}g.turned(p.x,y+1.82,p.z,[[.17,0],[.15,.04],[.05,.15],[.02,.2],[0,.24]],10)}
 {const m=MASON,y=terrain(m.x,m.z);k.floor=y;k.move(m.x,y,m.z,m.yaw);for(const e of[-1,1]){k.box(e*m.r,-.2,0,.74,.36,.66,0,WARM,.03);for(let i=0;i<3;i++)k.box(e*m.r,.16+i*.447,0,.5+.02*(i%2),.44,m.thick+.02*(i%2),0,undefined,.025,.97)}k.home();
  const w=wedge(),put=(i:number)=>{const s=archStone(i),c=Math.cos(s.turn),n=Math.sin(s.turn);k.move(m.x,y,m.z,m.yaw);for(let t=0;t<w.p.length;t+=3){const X=w.p[t],Y=w.p[t+1],x=X*c+Y*n+s.x,Z=w.p[t+2],yy=-X*n+Y*c+s.y;k.vertex(x,yy,Z,w.n[t]*c+w.n[t+1]*n,-w.n[t]*n+w.n[t+1]*c,w.n[t+2],w.u[t/3*2]*2.6,w.u[t/3*2+1]*2.6)}const b=k.size-w.p.length/3;for(const j of w.i)k.i.push(b+j);k.home()};for(let i=0;i<ARCHSTONES;i++)if(i<4||i>6)put(i);
  q.move(m.x,y,m.z,m.yaw);const R=m.r-.27,n=9;for(let i=0;i<n;i++){const a=PI*i/n,b=PI*(i+1)/n;q.tube([[-R*cos(a),m.pier+R*sin(a),0],[-R*cos(b),m.pier+R*sin(b),0]],[.05],6,{tint:TIMBER})}for(const e of[-1,1])q.box(e*(R-.05),0,0,.1,m.pier+.05,.1,0,TIMBER,.01);q.box(0,m.pier-.05,0,R*2,.09,.09,0,TIMBER,.01);q.home()}
 {const d=DREAM,y=terrain(d.x,d.z);k.floor=y;k.turned(d.x,y,d.z,[[d.r+.16,-.3],[d.r+.16,.26],[d.r+.2,.3],[d.r+.2,.36],[d.r-.1,.37],[d.r-.12,.05],[0,.04]],40,{tint:WARM});court(f,d.x,y+.02,d.z,d.r+.2,d.r+1.5,40)}
 court(f,FLOWER.x,terrain(FLOWER.x,FLOWER.z)+.02,FLOWER.z,.02,3.15,44);k.turned(FLOWER.x,terrain(FLOWER.x,FLOWER.z),FLOWER.z,[[3.3,-.2],[3.3,.03],[3.12,.035]],44,{tint:WARM});
 for(const p of SIGNS){const y=p.y<0?terrain(p.x,p.z):p.y;k.floor=y;k.turned(p.x,y-.05,p.z,[[.24,0],[.24,.14],[.15,.2],[.13,.62],[.2,.7],[.2,.78],[0,.79]],8)}
 return L}
/** The crystal: a long six-sided stone with smaller ones grown to it, and small pieces that hang below. */
export function crystalShape(){
 const p:number[]=[],n:number[]=[],f:number[]=[],r=dice(33);const add=(a:V,b:V,c:V,e:[number,number,number])=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=hypot(x,y,z)||1;x/=l;y/=l;z/=l;const g=r(),h=r();for(const[q,w]of[[a,e[0]],[b,e[1]],[c,e[2]]]as[V,number][]){p.push(...q);n.push(x,y,z);f.push(g,h,w)}};
 const stone=(x:number,y:number,z:number,R:number,up:number,down:number,lean:[number,number],m=6)=>{const turn=r()*6,ring=(h:number,k:number):V[]=>Array.from({length:m},(_,i)=>{const a=turn+(i+(r()-.5)*.35)/m*2*PI,q=R*k*(.86+r()*.28);return[x+q*cos(a)+lean[0]*h,y+h,z+q*sin(a)+lean[1]*h]}),rings=[ring(-down*.62,.55),ring(-down*.18,.95),ring(up*.42,1),ring(up*.72,.62)],top:V=[x+lean[0]*up,y+up,z+lean[1]*up],low:V=[x-lean[0]*down,y-down,z-lean[1]*down];
  for(let k=0;k<3;k++)for(let i=0;i<m;i++){const a=rings[k][i],b=rings[k][(i+1)%m],c=rings[k+1][(i+1)%m],d=rings[k+1][i];add(b,a,d,[1,1,.2]);add(b,d,c,[1,.2,1])}for(let i=0;i<m;i++){add(rings[3][(i+1)%m],rings[3][i],top,[.4,1,1]);add(rings[0][i],rings[0][(i+1)%m],low,[.4,1,1])}};
 stone(0,0,0,CRYSTAL.r,8.3,7.0,[0,0],7);stone(1.5,-1.0,.7,1.15,5.2,4.2,[.10,.04]);stone(-1.4,-1.6,.9,1.05,4.6,3.8,[-.10,.05]);stone(.5,-2.0,-1.6,1.1,5.0,4.0,[.03,-.10]);stone(-1.0,.6,-1.3,.8,4.4,3.0,[-.06,-.07]);
 for(const[x,y,z,s]of[[.4,-8.7,.3,.42],[-.7,-9.5,-.4,.30],[.9,-10.1,-.2,.24],[-.2,-10.7,.5,.2],[1.3,-8.2,1.0,.2],[-1.5,-8.4,.6,.22]])stone(x,y,z,s,s*2.4,s*2.2,[0,0],5);return{p,n,f};
}
export{GREY,noise};
