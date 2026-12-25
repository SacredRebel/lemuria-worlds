// The story's places and things, built from plain shapes in code like the community projects. `h` gives the ground's
// height at a spot, measured from the model's own centre, so every stone and stem stands on the slope it is on.
import {Shape} from '../civic-models';
import type {Solid} from '../movement';
import {item,PAD,PEOPLE,SITES,TAKES,type Item,type SiteKind} from './places';
import {FACES,openSides,SIZE,TRIMS,type Pavilion} from './pavilion';
import type {Tale} from './tale';
import {gateSolids} from './gate';
export type H=(x:number,z:number)=>number;
const STONE='#a59c88',STONE2='#8f8875',MUD='#6b5a45',SOIL='#5d4630',BARE='#a88f68',LEAF='#6f9a4c',LEAF2='#54803f',WOOD='#8a6744',DARK='#4b3a2c',WATER='#4f9aa2',CLAY='#c4704a',BRUSH='#8d7f58';
const BLOOM=['#e9a03b','#9a87c9','#f0e3a8','#d9738a'];
const wave=(i:number)=>{const v=Math.sin(i*12.9898)*43758.5453;return v-Math.floor(v)};
const spiral=(i:number,n:number,r:number)=>{const a=i*2.4,d=r*Math.sqrt((i+.5)/n);return[Math.cos(a)*d,Math.sin(a)*d] as const};
const patch=(s:Shape,h:H,n:number,r:number,size:number,...c:string[])=>{for(let i=0;i<n;i++){const[x,z]=spiral(i,n,r);s.ball([x,h(x,z)-.03,z],size*(.8+.4*wave(i)),c[i%c.length],[1,.16,1])}};
const reeds=(s:Shape,h:H,n:number,spot:(i:number)=>readonly[number,number])=>{for(let i=0;i<n;i++){const[x,z]=spot(i),t=.9+.8*wave(i+3);s.cone([x,h(x,z)+t/2-.05,z],.05,t,i%3?LEAF:'#8aa85a',4);if(i%5===0)s.rod([x,h(x,z)+t,z],.05,.05,.24,'#6b4a2f',6)}};
const flowers=(s:Shape,h:H,n:number,r:number,from=0)=>{for(let i=0;i<n;i++){const[x0,z0]=spiral(i,n,r),k=from/r+(1-from/r),x=x0*k,z=z0*k,t=.22+.25*wave(i);if(Math.hypot(x,z)<from)continue;s.cone([x,h(x,z)+t/2,z],.07,t,i%2?LEAF:LEAF2,4);if(i%2)s.ball([x,h(x,z)+t,z],.07,BLOOM[i%4])}};
const brush=(s:Shape,h:H,n:number,r:number)=>{for(let i=0;i<n;i++){const[x,z]=spiral(i,n,r);s.ball([x,h(x,z)+.18,z],.42,i%2?BRUSH:'#7c7350',[1.2,.6,1]);s.rod([x,h(x,z)+.35,z],.02,.03,1.1,DARK,4,[wave(i)*2,i,.9])}};
const BUILD:Record<SiteKind,(s:Shape,n:number,h:H)=>void>={
 spring:(s,n,h)=>{for(let i=0;i<12;i++){const a=i*Math.PI/6,x=Math.cos(a)*1.5,z=Math.sin(a)*1.5,ok=n>1,low=ok?0:.16*wave(i+1);s.ball([x*(ok?1:1+.35*wave(i)),h(x,z)+.2-low,z*(ok?1:1+.35*wave(i+5))],.36,i%2?STONE:STONE2,[1,.8,1])}
  if(n<1)patch(s,h,9,1.3,.62,MUD,'#78674f');else{s.rod([0,h(0,0)+.06,0],1.28,1.28,.1,n>1?WATER:'#6f8c86',24);if(n>1)s.ring([0,h(0,0)+.13,0],.5,.02,'#cfeeea')}
  if(n>2){reeds(s,h,26,i=>{const a=i*.55;return Math.sin(a)>.86?[Math.cos(a)*2.9,Math.sin(a)*2.9]:[Math.cos(a)*(2+.4*wave(i)),Math.sin(a)*(2+.4*wave(i))]});flowers(s,h,30,3.4,2.2)}},
 stream:(s,n,h)=>{for(let i=0;i<11;i++){const z=-4.2+i*.84,x=.5*Math.sin(i*.7);s.ball([x,h(x,z)-.04,z],.85,n?'#6f8c86':MUD,[1.1,.12,.8]);if(n>1)s.ball([x,h(x,z)+.02,z],.7,WATER,[1.1,.1,.8])}
  if(n<1)brush(s,h,9,2.6);if(n>1)for(let i=0;i<14;i++){const z=-4+Math.floor(i/2)*1.3,x=(i%2?1:-1)*(1.05+.2*wave(i))+.5*Math.sin(z);s.ball([x,h(x,z)+.08,z],.34,i%3?STONE:STONE2,[1,.7,1])}
  if(n>2)reeds(s,h,44,i=>{const z=-4.4+i*.2;return[(i%2?1:-1)*(1.5+.8*wave(i))+.5*Math.sin(z),z]})},
 ground:(s,n,h)=>{patch(s,h,34,4.4,.85,...(n<1?[BARE,'#b69c74','#9c8460']:n<3?[SOIL,'#6a5138','#735a40']:['#6f8048','#7b8a50',SOIL]));if(n>1)for(let i=0;i<4;i++){const z=-2.7+i*1.8,x=(i%2?.7:-.7);s.rod([x,h(x,z)+.12,z],.14,.17,4.2,i%2?WOOD:DARK,7,[0,.06*i,Math.PI/2])}
  if(n>2){flowers(s,h,90,4.5);for(let i=0;i<7;i++){const[x,z]=spiral(i+2,9,3.9);s.ball([x,h(x,z)+.3,z],.42,i%2?LEAF:LEAF2,[1,.9,1])}}},
 path:(s,n,h)=>{for(let i=0;i<13;i++){const z=-4.5+i*.75,x=.9*Math.sin(i*.5)+(i%2?.24:-.24),j=n>1?0:.3*wave(i);s.box([x+j,h(x,z)+(n>1?.05:.02-j*.2),z],[.72,.12,.58],i%3?'#b9b2a0':'#aaa28e',n>1?[0,.2*wave(i),0]:[j*.5,i,j*.4])}if(n<1)brush(s,h,12,3.4);
  if(n>2)for(let i=0;i<26;i++){const z=-4.6+i*.36,x=.9*Math.sin((z+4.5)*.667)+(i%2?.95:-.95);s.ball([x,h(x,z)+.13,z],.24,i%3?'#7fae72':'#93a383',[1,.8,1]);if(i%4===0)s.ball([x,h(x,z)+.34,z],.06,'#b9a3e0')}},
};
export function siteGeometry(kind:SiteKind,stage:number,h:H){const s=new Shape();BUILD[kind](s,stage,h);return s.done()}

const HEAP:Record<Item,(s:Shape,left:boolean)=>void>={
 stone:(s,l)=>{for(let i=0;i<(l?7:2);i++){const[x,z]=spiral(i,7,.55);s.ball([x,.12,z],.22,i%2?STONE:STONE2,[1,.75,1])}},
 wood:(s,l)=>{for(let i=0;i<(l?5:1);i++)s.rod([.1*i-.2,.09+.07*(i%2),.16*i-.3],.05,.07,1.5,i%2?WOOD:DARK,6,[0,.35*i,Math.PI/2])},
 reed:(s,l)=>{for(let i=0;i<(l?16:7);i++){const[x,z]=spiral(i,16,.5),t=l?1+.5*wave(i):.4;s.cone([x,t/2,z],.045,t,'#9aa95a',4);if(l&&i%4===0)s.rod([x,t,z],.05,.05,.2,'#6b4a2f',6)}},
 clay:(s,l)=>{s.ball([0,.02,0],.75,'#a5623f',[1,.25,1]);if(l)for(let i=0;i<4;i++){const[x,z]=spiral(i,4,.4);s.ball([x,.22,z],.17,CLAY,[1,.8,1])}},
 seed:(s,l)=>{for(let i=0;i<(l?18:6);i++){const[x,z]=spiral(i,18,.6),t=.6+.3*wave(i);s.cone([x,t/2,z],.025,t,'#cdb878',4);if(l)s.ball([x,t,z],.05,'#efe0a8',[1,1.8,1])}},
 herb:(s,l)=>{for(let i=0;i<(l?9:4);i++){const[x,z]=spiral(i,9,.5);s.ball([x,.16,z],.18,i%2?'#7fae72':'#6a9a62',[1,.9,1]);if(l)s.ball([x,.36,z],.05,'#b9a3e0')}}};
export function takeGeometry(id:Item,left:boolean){const s=new Shape();HEAP[id](s,left);return s.done()}
/** A keepsake waits on a flat stone, under a small bright kite of light the view adds. */
export function keepGeometry(){const s=new Shape();s.rod([0,.16,0],.3,.36,.32,STONE,9);s.ball([0,.42,0],.12,'#d3a94c',[1,.8,1]);return s.done()}
/** A lesson: a slate on an easel and two stools. */
export function lessonGeometry(){const s=new Shape();for(const x of[-.5,.5])s.rod([x,.75,0],.035,.045,1.5,WOOD,6,[.1,0,x*.12]);s.rod([0,.7,-.35],.035,.045,1.5,WOOD,6,[-.35,0,0]);s.box([0,1.12,.05],[1.25,.8,.05],'#27433d',[-.1,0,0]);s.box([0,1.12,.03],[1.37,.92,.04],WOOD,[-.1,0,0]);for(const x of[-.75,.75]){s.rod([x,.42,1.3],.22,.22,.06,WOOD,12);for(let k=0;k<3;k++)s.rod([x+Math.cos(k*2.1)*.14,.2,1.3+Math.sin(k*2.1)*.14],.025,.03,.4,DARK,5)}return s.done()}
/** The pennant beside each person, in their colour. */
export function pennantGeometry(colour:string){const s=new Shape();s.rod([0,1.25,0],.035,.05,2.5,WOOD,7);s.box([.34,2.2,0],[.62,.36,.03],colour);s.box([.34,1.97,0],[.62,.06,.035],'#f3e6c0');return s.done()}
/** Lanterns, stools and a pot for the last evening at the commons. */
export function eveningGeometry(){const s=new Shape();s.ring([0,.18,0],.75,.16,STONE);for(let i=0;i<5;i++)s.rod([Math.cos(i)*.2,.3,Math.sin(i)*.2],.05,.06,.8,DARK,6,[.5*Math.cos(i),0,.5*Math.sin(i)]);for(let i=0;i<4;i++)s.cone([Math.cos(i*1.6)*.14,.62,Math.sin(i*1.6)*.14],.16,.62,i%2?'#ffb347':'#ff8a3d',6);
 for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;s.rod([Math.cos(a)*3.4,.55,Math.sin(a)*3.4],.035,.05,1.1,WOOD,6);s.ball([Math.cos(a)*3.4,1.2,Math.sin(a)*3.4],.15,'#ffe3a1')}return s.done()}

const YAW=(p:Pavilion)=>FACES.find(f=>f.id===p.face)!.yaw;
const COL={earth:'#b98457',timber:'#a5794d',reed:'#c3b173'} as const;
/** The player's pavilion, its front turned the way it faces (south is +z here). */
export function pavilionGeometry(p:Pavilion){
 const s=new Shape(),{w,d}=SIZE[p.plan],trim=TRIMS.find(t=>t.id===p.trim)!.colour,wall=COL[p.wall],round=p.plan==='round',H0=2.5,t=p.wall==='earth'?.4:.12,open=openSides(p.open);
 if(round)s.rod([0,.02,0],w/2+.3,w/2+.45,.36,STONE,28);else s.box([0,.02,0],[w+.6,.36,d+.6],STONE);
 if(round){const n=20;for(let i=0;i<n;i++){const a=(i+.5)/n*Math.PI*2,side=Math.floor(((a+Math.PI/4)%(Math.PI*2))/(Math.PI/2)),q=[1,0,3,2][side];if(open.includes(q)&&Math.abs(((a+Math.PI/4)%(Math.PI/2))-Math.PI/4)<.55)continue;s.box([Math.cos(a)*w/2*.94,1.45,Math.sin(a)*w/2*.94],[t,H0,w*.16],i%2||p.wall!=='reed'?wall:'#b3a064',[0,-a,0])}
  for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;s.rod([Math.cos(a)*w/2*.94,1.5,Math.sin(a)*w/2*.94],.09,.1,2.7,trim,8)}}
 else{const side=(k:number,len:number,x:number,z:number,yaw:number)=>{if(open.includes(k))return;const n=Math.max(1,Math.round(len/.9));if(p.wall==='earth'){s.box([x,1.45,z],[len,H0,t],wall,[0,yaw,0]);for(let i=0;i<4;i++)s.box([x,.6+i*.55,z],[len+.01,.04,t+.02],'#a8734a',[0,yaw,0])}else for(let i=0;i<n*2;i++){const o=(i+.5)/(n*2)*len-len/2;s.box([x+Math.cos(yaw)*o,1.45,z-Math.sin(yaw)*o],[len/(n*2)*.96,H0,t],i%2?wall:p.wall==='reed'?'#b3a064':'#96693f',[0,yaw,0])}};
  side(0,w,0,d/2,0);side(2,w,0,-d/2,0);side(1,d,w/2,0,Math.PI/2);side(3,d,-w/2,0,Math.PI/2);for(const x of[-w/2,w/2])for(const z of[-d/2,d/2])s.box([x,1.5,z],[.22,2.72,.22],trim)}
 const top=2.85;
 if(p.roof==='gable'){const half=d/2+.5,rise=1.3,len=Math.hypot(half,rise),a=Math.atan2(rise,half);for(const k of[-1,1])s.box([0,top+rise/2,k*half/2],[w+1,.14,len],k>0?CLAY:'#b5613f',[k*a,0,0]);s.box([0,top+rise+.05,0],[w+1.05,.12,.22],trim);if(!round)for(const x of[-w/2,w/2])for(let i=0;i<4;i++)s.box([x,top+.12+i*.28,0],[.1,.28,(d+.6)*(1-(i+.6)/4.6)],wall)}
 else if(p.roof==='cone'){if(round){s.cone([0,top+1.4,0],w/2+.7,2.9,'#c2a865',24);s.ring([0,top+.05,0],w/2+.6,.07,trim)}else{for(let i=0;i<9;i++){const k=1-i/9;s.box([0,top+.14+i*.31,0],[(w+1)*k+.15,.32,(d+1)*k+.15],i%2?'#c2a865':'#b59a58')}}s.ball([0,top+3,0],.16,trim)}
 else{if(round){s.rod([0,top+.12,0],w/2+.6,w/2+.6,.3,WOOD,28);s.rod([0,top+.32,0],w/2+.45,w/2+.5,.14,'#6f8a4c',28)}else{s.box([0,top+.12,0],[w+1,.3,d+1],WOOD);s.box([0,top+.32,0],[w+.75,.14,d+.75],'#6f8a4c')}for(let i=0;i<34;i++){const[x,z]=spiral(i,34,Math.min(w,d)/2+.1);s.ball([x*(round?1:w/Math.min(w,d)),top+.45,z],.2,i%2?'#89a95a':'#77994f',[1,.6,1]);if(i%4===0)s.ball([x*(round?1:w/Math.min(w,d)),top+.62,z],.06,BLOOM[i%3])}}
 s.box([0,.62,-d/2+1],[2.2,.09,.55],WOOD);for(const x of[-.9,.9])s.box([x,.4,-d/2+1],[.1,.44,.45],DARK);s.rod([0,.55,.2],.42,.3,.5,trim,14);
 return s.done();
}
export const pavilionYaw=YAW;
/** The marked ground where the pavilion can stand, before there is one. */
export function padGeometry(h:H){const s=new Shape();for(let i=0;i<16;i++){const a=i*Math.PI/8,x=Math.cos(a)*PAD.r*.9,z=Math.sin(a)*PAD.r*.9;s.ball([x,h(x,z)+.06,z],.2,i%2?STONE:'#d8cdb4',[1,.7,1])}return s.done()}
/** Anouk's drawing board, at the edge of the pad. */
export function boardGeometry(){const s=new Shape();for(const x of[-.6,.6])s.rod([x,.45,0],.04,.05,.9,WOOD,6);s.box([0,.98,0],[1.5,.06,.95],'#e9dfc6',[.35,0,0]);s.box([0,.94,0],[1.6,.05,1.05],WOOD,[.35,0,0]);return s.done()}
export const BOARD={x:PAD.x-6.2,z:PAD.z+1};

/** What blocks walking, in world metres. Mended places stay open to walk through; only stones and walls stop anyone. */
export function taleSolids(t:Tale):Solid[]{
 const out:Solid[]=[...PEOPLE.map(p=>({...p.at,r:.42})),...gateSolids()];const spring=SITES[0];out.push({x:spring.x,z:spring.z,r:1.45},{...BOARD,r:.7});
 const p=t.pavilion;if(!p)return out;const{w,d}=SIZE[p.plan],a=YAW(p),put=(x:number,z:number,r:number)=>out.push({x:PAD.x+x*Math.cos(a)+z*Math.sin(a),z:PAD.z-x*Math.sin(a)+z*Math.cos(a),r}),open=openSides(p.open);
 const n=5;for(let i=0;i<=n;i++){const u=i/n-.5;if(p.plan==='round')continue;if(!open.includes(0))put(u*w,d/2,.42);if(!open.includes(2))put(u*w,-d/2,.42);if(!open.includes(1))put(w/2,u*d,.42);if(!open.includes(3))put(-w/2,u*d,.42)}
 if(p.plan==='round')for(let i=0;i<24;i++){const b=i/24*Math.PI*2,q=[1,0,3,2][Math.floor(((b+Math.PI/4)%(Math.PI*2))/(Math.PI/2))];if(!open.includes(q))put(Math.cos(b)*w*.47,Math.sin(b)*w*.47,.42)}
 for(const x of[-w/2,w/2])for(const z of[-d/2,d/2])if(p.plan!=='round')put(x,z,.2);return out;
}
export const colourOf=(i:Item)=>item(i).colour;
export {TAKES};
