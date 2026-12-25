// The main gateway: earth piers on stone, three bent ribs of laminated timber, a bronze ring, low dry-stone wings with
// planting, lanterns and a stepping-stone path down to the village. Original to this game; a concept, not a surveyed gate.
import {Shape} from '../civic-models';
import type {Solid} from '../movement';
import {GATE} from './arrival';
import type {H} from './models';
const EARTH=['#b98a5e','#a97a50','#c49a6c','#b0835a','#9f714a'],STONE=['#a59c88','#968d79','#b4ab96'],WOOD='#8a6744',WOOD2='#75553a',DARK='#4b3a2c',BRONZE='#b98d4a',LEAF=['#6f9a4c','#54803f','#87a45c'],BLOOM=['#e9a03b','#9a87c9','#f0e3a8','#d9738a'];
const wave=(i:number)=>{const v=Math.sin(i*12.9898)*43758.5453;return v-Math.floor(v)};
/** Half the clear width between the piers. */
export const HALF=3.1;const PIER=4.05,TALL=4.6;
/** Outside is +z (the road), inside is -z (the village). */
export function gateGeometry(h:H){
 const s=new Shape(),y=(x:number,z:number)=>h(x,z);
 for(const k of[-1,1]){const x=k*PIER,b=y(x,0);
  s.box([x,b+.2,0],[2.3,.75,2.5],STONE[1]);s.box([x,b+.66,0],[2.05,.2,2.25],STONE[2]);
  // Rammed earth, course by course: each lift its own colour and a little narrower.
  for(let i=0;i<13;i++){const t=i/12,w=1.86-.46*t,d=2.02-.5*t;s.box([x+k*.12*t,b+.9+i*.28,0],[w+(i%3?0:.025),.285,d+(i%3?0:.025)],EARTH[(i*2+(k>0?1:0))%5])}
  s.box([x+k*.13,b+TALL+.02,0],[1.72,.16,1.84],STONE[2]);
  // A seat cut into the inner foot, and a niche with a light.
  s.box([k*2.75,b+.42,1.55],[.7,.1,1.5],WOOD);for(const z of[1,2.1])s.box([k*2.75,b+.2,z],[.5,.4,.12],STONE[0]);
  s.box([k*(PIER-.96),b+2.3,0],[.12,.62,.42],DARK);s.ball([k*(PIER-1),b+2.2,0],.11,'#ffd88a');
  // Dry-stone wings curving out, planted behind.
  for(let i=0;i<9;i++){const a=i/8,X=k*(5.4+i*.92),Z=.3+a*a*3.6,B=y(X,Z);for(let c=0;c<3-(i>6?1:0);c++)for(let q=0;q<2;q++)s.box([X+(q-.5)*.48+wave(i*7+c)*.08,B+.14+c*.27,Z+wave(i+c*3)*.08],[.46+.1*wave(i+q+c),.25,.62],STONE[(i+c+q)%3],[0,k*-.35*a+wave(i*3+c+q)*.1,0]);
   for(let q=0;q<3;q++){const px=X+wave(i*5+q)*.7-.3,pz=Z-.85-wave(i+q*9)*.9,B2=y(px,pz),t=.45+.55*wave(i*3+q);s.ball([px,B2+t*.45,pz],t*.55,LEAF[(i+q)%3],[1,.85,1]);if(q<2)s.ball([px+.12,B2+t*.9,pz+.1],.085,BLOOM[(i+q)%4])}}}
 // Three ribs, each two half arches that meet over the path, and purlins between them.
 const b=Math.max(y(-PIER,0),y(PIER,0))+TALL,R=PIER+.1;
 for(const[z,lift]of[[-.66,.0],[0,.34],[.66,0]] as const){const n=18;for(let i=0;i<n;i++){const a=(i+.5)/n*Math.PI,x=-Math.cos(a)*R,Y=Math.sin(a)*(1.75+lift);const a0=i/n*Math.PI,a1=(i+1)/n*Math.PI,dx=-Math.cos(a1)*R+Math.cos(a0)*R,dy=(Math.sin(a1)-Math.sin(a0))*(1.75+lift);s.box([x,b+.1+Y,z],[Math.hypot(dx,dy)+.05,.24,.16],i%2?WOOD:WOOD2,[0,0,Math.atan2(dy,dx)])}}
 for(let i=1;i<9;i++){const a=i/9*Math.PI;s.box([-Math.cos(a)*R,b+.28+Math.sin(a)*1.86,0],[.1,.1,1.9],WOOD2,[0,0,-Math.cos(a)*-.6])}
 s.ring([0,b+.98,0],.62,.05,BRONZE,Math.PI*2,[0,0,0]);s.ring([0,b+.98,0],.4,.028,BRONZE,Math.PI*2,[0,0,0]);for(const x of[-.3,.3])s.rod([x,b+1.7,0],.012,.012,.75,DARK,5);
 // The threshold: a fan of flat stones that everybody steps on.
 for(let r=0;r<4;r++)for(let i=0;i<5+r*5;i++){const a=i/(5+r*5)*Math.PI*2+r*.4,q=.25+r*.68,x=Math.cos(a)*q,z=Math.sin(a)*q;s.box([x,y(x,z)+.02,z],[.52,.1,.5],STONE[(i+r)%3],[0,-a,0])}
 for(const[x,z]of[[-2.5,6],[2.5,6],[-2.5,-6],[2.5,-6]] as const){const B=y(x,z);s.rod([x,B+.55,z],.07,.09,1.1,DARK,8);s.box([x,B+1.24,z],[.26,.3,.26],'#ffe2a0');s.cone([x,B+1.5,z],.27,.2,BRONZE,6)}
 return s.done();
}
/** Stepping stones from the car park through the gateway and down towards the square, on the ground as it is. */
export const PATH:readonly{x:number;z:number}[]=[{x:249,z:-197.5},{x:231,z:-184},{x:196,z:-160},{x:150,z:-146},{x:93,z:-112},{x:66,z:-82},{x:44,z:-52},{x:22,z:-24}];
export function pathGeometry(h:(x:number,z:number)=>number,ox:number,oz:number,oy:number){
 const s=new Shape();let n=0;for(let i=1;i<PATH.length;i++){const a=PATH[i-1],b=PATH[i],len=Math.hypot(b.x-a.x,b.z-a.z),yaw=Math.atan2(b.x-a.x,b.z-a.z);for(let d=0;d<len;d+=1.35,n++){const t=d/len,o=(n%2?.34:-.34)+(wave(n)-.5)*.2,x=a.x+(b.x-a.x)*t+Math.cos(yaw)*o,z=a.z+(b.z-a.z)*t-Math.sin(yaw)*o;if(Math.hypot(x-GATE.x,z-GATE.z)<2.9)continue;
  s.rod([x-ox,h(x,z)-oy-.02,z-oz],.4+.12*wave(n+5),.46+.1*wave(n+2),.12,STONE[n%3],7,[0,wave(n+9)*3,0])}}
 return s.done();
}
const world=(x:number,z:number)=>{const c=Math.cos(GATE.yaw),q=Math.sin(GATE.yaw);return{x:GATE.x+x*c+z*q,z:GATE.z-x*q+z*c}};
export const gateSolids=():Solid[]=>[-1,1].flatMap(k=>[{...world(k*PIER,-.5),r:.95},{...world(k*PIER,.5),r:.95},...Array.from({length:9},(_,i)=>({...world(k*(5.4+i*.92),.3+(i/8)**2*3.6),r:.5})),{...world(k*2.5,6),r:.2},{...world(k*2.5,-6),r:.2}]);
