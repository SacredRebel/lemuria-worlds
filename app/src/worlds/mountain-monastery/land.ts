// The mountain in numbers: seven bends up the front of an island of rock, a terrace at every turn, the summit on top. The drawing, the
// walk, the trial and the tests all read these. Metres, y up; one arrives in the south (+z) and climbs towards the north.
import type {World} from '../../world-kit/index.mjs';

export const HALF=24,RISE=9,LEGS=7,BAND=1.7,BASE=2;
/** Where bend k runs, how high it begins, and which way it climbs. */
export const Z=(k:number)=>48-13*k,H=(k:number)=>BASE+RISE*k,DIR=(k:number)=>k%2?-1:1;
export const SUMMIT=H(LEGS);
const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=(t:number)=>t*t*(3-2*t);
/** The door and the broken bridge stand on a level piece in the middle of their bends. */
const level=(k:number)=>k===2||k===4?3:0;
/** Steps per bend: each rises 17 cm. */
export const STEPS=53;
export function legY(k:number,x:number){const u=x*DIR(k),f=level(k),run=19-f,t=clamp((clamp(u+19,0,19-f)+clamp(u-f,0,run))/(2*run));return H(k)+RISE*Math.floor(t*STEPS+1e-6)/STEPS}

export type Rect={id:string;x0:number;x1:number;z0:number;z1:number;y:number};
const turn=(k:number,ext:number,id:string):Rect=>{const s=k%2?1:-1;return{id,x0:s>0?20:-HALF-ext,x1:s>0?HALF+ext:-20,z0:Z(k)-BAND,z1:Z(k-1)+BAND,y:H(k)}};
/** Level ground: where one arrives, the terrace at each turn, the summit. */
export const TERRACES:Rect[]=[
 {id:'jetty',x0:-28,x1:-24,z0:60,z1:96,y:BASE},{id:'landing',x0:-36,x1:-19,z0:Z(0)-BAND,z1:60,y:BASE},
 turn(1,8,'lanterns'),turn(2,18,'breath'),turn(3,16,'garden'),turn(4,9,'rest'),turn(5,12,'spring'),turn(6,12,'bell'),
 {id:'summit',x0:-16,x1:34,z0:-52,z1:-35,y:SUMMIT},{id:'summit-step',x0:20,x1:34,z0:-35,z1:Z(6)+BAND,y:SUMMIT}];
const within=(r:Rect,x:number,z:number,pad=0)=>x>=r.x0-pad&&x<=r.x1+pad&&z>=r.z0-pad&&z<=r.z1+pad;
/** The height of the way or of a terrace there; -Infinity where nobody walks. */
export function way(x:number,z:number){
 for(const r of TERRACES)if(within(r,x,z))return r.y;
 const k=Math.round((48-z)/13);return k>=0&&k<LEGS&&Math.abs(z-Z(k))<=BAND&&Math.abs(x)<=HALF?legY(k,x):-Infinity;
}
/** Steady lumps, -1 to 1: the same on every visit. */
export function lumps(x:number,z:number){
 const i=Math.floor(x),j=Math.floor(z),h=(a:number,b:number)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)},u=smooth(x-i),v=smooth(z-j),p=h(i,j)+(h(i+1,j)-h(i,j))*u,q=h(i,j+1)+(h(i+1,j+1)-h(i,j+1))*u;return(p+(q-p)*v)*2-1;
}
/** The rock of the island itself, drawn and solid to the eye; sunk a little under everything one walks on. */
export function rock(x:number,z:number){
 let y:number,rough=0;const face=(k:number)=>legY(k,clamp(x,-HALF,HALF));
 if(z>=Z(0)+BAND)y=face(0)-(z-Z(0)-BAND)*3.4;
 else if(z<=Z(6)-BAND){y=face(6)+(SUMMIT-face(6))*clamp((Z(6)-BAND-z)/3.3);if(z<-55)y-=(-55-z)*3.2}
 else{const k=clamp(Math.floor((Z(0)+BAND-z)/13),0,6),t=(Z(k)-BAND-z)/(13-2*BAND);
  if(t<=0)y=face(k);else{const a=face(k),b=face(k+1);y=a+(b-a)*smooth(clamp(t*1.5-.5*t*t));rough=Math.sin(Math.PI*clamp(t))*(b>a+1?1:.5)}}
 y-=.3;
 // Under the broken bridge the rock falls away.
 if(Math.abs(x-GATE.gap.x)<1.45&&Math.abs(z-Z(4))<BAND+.9)y-=6;
 const out=Math.abs(x)-43;if(out>0)y-=out*3+out*out*.08;
 y+=rough*(lumps(x*.19,z*.19)*1.5+lumps(x*.53,z*.53)*.7)-(out>0?Math.abs(lumps(x*.2,z*.2))*4:0);
 for(const r of TERRACES)if(r.id!=='jetty'&&within(r,x,z,.35))y=r.y-.3;
 return Math.max(-6,y);
}

/** What stands in the way: round things, and walls with their height. */
export type Post={x:number;z:number;r:number;y:number};
export type Wall={x0:number;x1:number;z0:number;z1:number;y:number;h:number};
/** A house: its floor plan, how high its walls are, and where its door is (the middle of it, in the wall named). */
export type House={x0:number;x1:number;z0:number;z1:number;y:number;h:number;door:'east'|'south';at:number};
export const BREATH:House={x0:-41,x1:-29,z0:22.5,z1:34.5,y:H(2),h:4,door:'east',at:28.5};
export const QUIET:House={x0:-12,x1:-2,z0:-51,z1:-42.5,y:SUMMIT,h:4,door:'south',at:-7};
export const DOOR=3.2;
export function walls(h:House):Wall[]{
 const t=.4,w=(x0:number,x1:number,z0:number,z1:number)=>({x0,x1,z0,z1,y:h.y,h:h.h});
 const back=w(h.x0,h.x1,h.z0,h.z0+t),west=w(h.x0,h.x0+t,h.z0,h.z1);
 return h.door==='east'?[back,west,w(h.x0,h.x1,h.z1-t,h.z1),w(h.x1-t,h.x1,h.z0,h.at-DOOR/2),w(h.x1-t,h.x1,h.at+DOOR/2,h.z1)]
  :[back,west,w(h.x1-t,h.x1,h.z0,h.z1),w(h.x0,h.at-DOOR/2,h.z1-t,h.z1),w(h.at+DOOR/2,h.x1,h.z1-t,h.z1)];
}
export const WALLS=[...walls(BREATH),...walls(QUIET)];

/** The seven who live here, and the things one walks round. */
export const FOLK={ume:{x:-37.6,z:28.5},pupilA:{x:-35.4,z:25.9},pupilB:{x:-35.4,z:31.1},gardener:{x:36.5,z:11.5},water:{x:33.5,z:-15.5},bell:{x:-33,z:-19},cook:{x:3,z:-48}};
export const THINGS={basin:{x:-23.2,z:53.5},bench:{x:-33.5,z:57},gardenBench:{x:26,z:21},spring:{x:33,z:-13},belfry:{x:-29,z:-24},tree:{x:12,z:-45},tower:{x:28,z:-47},summitBench:{x:2,z:-37}};
export const POSTS:Post[]=[
 {...THINGS.basin,r:.7,y:H(0)},{...THINGS.spring,r:1,y:H(5)},{...THINGS.tree,r:1.1,y:SUMMIT},{...THINGS.tower,r:1.2,y:SUMMIT},
 {...FOLK.gardener,r:.4,y:H(3)},{...FOLK.water,r:.4,y:H(5)},{...FOLK.bell,r:.4,y:H(6)},{...FOLK.cook,r:.4,y:SUMMIT},
 {x:THINGS.belfry.x,z:THINGS.belfry.z-1.4,r:.25,y:H(6)},{x:THINGS.belfry.x,z:THINGS.belfry.z+1.4,r:.25,y:H(6)}];

/** What the trial has opened so far. */
export type Gates={door:boolean;goat:boolean;planks:number};
export const GATE={goat:{leg:3,x:17},door:{leg:2,x:0},gap:{leg:4,x:0,wide:2.8}};
const BODY=.32;
export function blocked(x:number,y:number,z:number,g:Gates){
 const on=(k:number)=>Math.abs(z-Z(k))<=BAND+BODY&&Math.abs(y-legY(k,x))<1.5;
 if(!g.door&&Math.abs(x-GATE.door.x)<.25+BODY&&on(GATE.door.leg))return true;
 if(!g.goat&&Math.abs(x-GATE.goat.x)<.5+BODY&&on(GATE.goat.leg))return true;
 if(g.planks<3&&Math.abs(x-GATE.gap.x)<GATE.gap.wide/2+.1&&on(GATE.gap.leg))return true;
 return POSTS.some(p=>Math.abs(p.y-y)<1.5&&Math.hypot(x-p.x,z-p.z)<p.r+BODY)||WALLS.some(w=>Math.abs(w.y-y)<2&&x>w.x0-BODY&&x<w.x1+BODY&&z>w.z0-BODY&&z<w.z1+BODY);
}
export const floor=(x:number,z:number)=>{const y=way(x,z);return y>-Infinity?y:rock(x,z)};
/** Nobody walks off an edge or up a cliff: a step goes only where the way is, no higher than a stair and no lower. */
export function stops(x:number,z:number,fromX:number,fromZ:number,g:Gates){
 const to=way(x,z),at=floor(fromX,fromZ);return to===-Infinity||to-at>.46||at-to>.75||blocked(x,to,z,g);
}
/** The camera stays out of rock and walls. */
export function clear(from:number[],to:number[]){
 for(let i=1;i<=16;i++){const t=i/16,x=from[0]+(to[0]-from[0])*t,y=from[1]+(to[1]-from[1])*t,z=from[2]+(to[2]-from[2])*t;
  if(y<rock(x,z)+.2||[BREATH,QUIET].some(h=>x>h.x0-.2&&x<h.x1+.2&&z>h.z0-.2&&z<h.z1+.2&&((y>h.y+h.h-.2&&y<h.y+h.h+2.5)))||WALLS.some(w=>x>w.x0-.2&&x<w.x1+.2&&z>w.z0-.2&&z<w.z1+.2&&y>w.y&&y<w.y+w.h))return Math.max(0,(i-1.5)/16)}
 return 1;
}
export const START={x:-26,z:94,yaw:Math.PI-.16};
export const makeWorld=(g:Gates):World=>({world:'mountain-monastery',floor,at:START,clear,
 walls:(from,by)=>{const no=(x:number,z:number)=>stops(x,z,from.x,from.z,g);if(!no(from.x+by.x,from.z+by.z)||blocked(from.x,floor(from.x,from.z),from.z,g))return by;if(by.x&&!no(from.x+by.x,from.z))return{x:by.x,z:0};if(by.z&&!no(from.x,from.z+by.z))return{x:0,z:by.z};return{x:0,z:0}}});

/** The way from the jetty to the old tree, point by point: the test walks it, the goat follows it. */
export const PATH:[number,number][]=[[-26,94],[-26,55],[-23,48],
 ...[0,1,2,3,4,5,6].flatMap(k=>{const s=DIR(k);return k<6?[[s*22,Z(k)],[s*22,Z(k+1)]] as [number,number][]:[[s*22,Z(k)],[26,-33],[22,-39],[15,-43]] as [number,number][]})];
