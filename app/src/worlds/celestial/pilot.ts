// Plays the whole journey the way a person would: it looks, walks, jumps, glides and presses use. It is never moved
// anywhere. The unit test runs it on the bare rules and the browser check runs it on the real keys, so every gate in
// the kingdom is known to be reachable. It is not part of the game that players load.
import {ISLES,NAV,TAU,turnTo,local,marks,type V3} from './plan';
import {beamGap,type Run} from './gates';
import type {Body} from './body';
export type Hands={body:Body;run:()=>Run;clock:()=>number;/** Hold the stick towards a world direction. */walk:(x:number,z:number,run:boolean)=>void;jump:()=>void;use:()=>void;fly:()=>void;rise:(v:-1|0|1)=>void;
 talk:()=>void;answer:(i:number,a:number)=>void;sight:(i:number)=>void;tone:(n:number)=>void;note?:(s:string)=>void};
type Go=Generator<void,void,void>;
const DT=1/30;
export function*wait(n:number):Go{for(let i=0;i<n;i++)yield}
export function*go(h:Hands,p:V3|{x:number;z:number},near=1,{run=true,most=run?60:240}={}):Go{
 const b=h.body;let t=0,lx=b.x,lz=b.z,side=0,way=1,blocked=0;const far=()=>Math.hypot(b.x-p.x,b.z-p.z);
 while(far()>near){const d=far();let a=Math.atan2(p.x-b.x,p.z-b.z);if(side>0){a+=way*1.25;side-=DT}h.walk(Math.sin(a),Math.cos(a),run&&d>3.5);yield;t+=DT;
  if(Math.round(t/DT)%15===0){if(side<=0&&Math.hypot(b.x-lx,b.z-lz)<.45){side=.55+.35*(blocked>>1);if(++blocked%2)way=-way}lx=b.x;lz=b.z}
  if(t>most||b.mode==='air'&&b.y<b.safe.y-12){h.walk(0,0,false);throw Error(`could not reach ${p.x.toFixed(1)},${p.z.toFixed(1)}; stopped at ${b.x.toFixed(1)},${b.y.toFixed(1)},${b.z.toFixed(1)} ${b.mode}, gate ${h.run().mission.n} ${h.run().step?.id}`)}}
 h.walk(0,0,false);yield*wait(8);
}
export function*along(h:Hands,i:number,pts:readonly (readonly [number,number])[],near=1.2,run=true):Go{for(const[x,z]of pts)yield*go(h,local(i,x,0,z),near,{run})}
/** Glides through points in the air. It climbs in rising air first when it is too low. */
export function*glide(h:Hands,draft:V3,rings:readonly V3[],height:number):Go{
 const b=h.body;yield*go(h,draft,.8);h.jump();yield*wait(6);h.jump();let t=0;
 const circle=function*(y:number):Go{while(b.y<y){const d=Math.hypot(b.x-draft.x,b.z-draft.z),a=d>1?Math.atan2(draft.x-b.x,draft.z-b.z):b.yaw+1.2;h.walk(Math.sin(a),Math.cos(a),false);yield;if((t+=DT)>70)throw Error('the wind did not carry')}};
 yield*circle(height);
 for(const p of rings){let best=1e9;for(let k=0;k<30*30;k++){const d=Math.hypot(b.x-p.x,b.y+.9-p.y,b.z-p.z);if(d<3.2)break;best=Math.min(best,d);const a=Math.atan2(p.x-b.x,p.z-b.z);h.walk(Math.sin(a),Math.cos(a),false);yield;if(b.mode==='ground')break}}
 h.walk(0,0,false);
}
export function*land(h:Hands,p:V3):Go{const b=h.body;for(let k=0;k<30*40&&b.mode!=='ground';k++){const d=Math.hypot(b.x-p.x,b.z-p.z),a=Math.atan2(p.x-b.x,p.z-b.z);if(b.mode==='glide'&&d<3)h.jump();h.walk(Math.sin(a)*(d>1.5?1:0),Math.cos(a)*(d>1.5?1:0),false);yield}h.walk(0,0,false);yield*wait(6)}
/** Fewest pulls that set every dial right. */
export function solve(start:readonly number[],turns:readonly (readonly number[])[],k:number):number[]{
 const n=start.length,goal=(v:number[])=>v.every(q=>q===0),key=(v:number[])=>v.join(),seen=new Map<string,[string,number]|null>([[key([...start]),null]]);let edge=[[...start]];
 while(edge.length){const next:number[][]=[];for(const v of edge){if(goal(v)){const pulls=Array(turns.length).fill(0);let q=key(v);for(let s=seen.get(q);s;s=seen.get(q)){pulls[s[1]]++;q=s[0]}return pulls}
  turns.forEach((row,d)=>{const w=v.map((q,j)=>(q+row[j])%k),kk=key(w);if(!seen.has(kk)){seen.set(kk,[key(v),d]);next.push(w)}})}edge=next}throw Error(`no answer for ${n} dials`)}
/** An order that draws every line without lifting the foot. */
export function draw(edges:readonly (readonly number[])[]):number[]{
 const deg=new Map<number,number>();edges.flat().forEach(i=>deg.set(i,(deg.get(i)??0)+1));const odd=[...deg].filter(([,d])=>d%2).map(([i])=>i),path:number[]=[];
 const walk=(at:number,left:readonly (readonly number[])[]):boolean=>{path.push(at);if(!left.length)return true;for(const e of left)if(e.includes(at)&&walk(e[0]===at?e[1]:e[0],left.filter(q=>q!==e)))return true;path.pop();return false};
 for(const s of odd.length?odd:[0])if(walk(s,edges))return path;throw Error('cannot be drawn in one line')}
/** Around obstacles that a straight line would meet: by mission and step, in the island's own frame. */
type Way=readonly (readonly [number,number])[];
const spin=(cx:number,cz:number,r:number,a0:number,a1:number,n:number):Way=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return[cx+Math.sin(a)*r,cz+Math.cos(a)*r] as const});
export function*mission(h:Hands,isle:number):Go{
 const r=()=>h.run(),n=r().mission.n,b=h.body,doStep=()=>r().step?.id,m=(q:string)=>marks(isle,q);
 const until=function*(id:string,most=40):Go{for(let k=0;k<30*most&&doStep()===id;k++)yield;if(doStep()===id)throw Error(`gate ${n}: ${id} did not finish`)};
 while(!r().done&&r().mission.n===n){const s=r().step!,id=s.id;h.note?.(`${n} ${id}`);
  if(id==='gate'){
   if(n===3)yield*along(h,isle,([[0,3.6],[-5.7,2.7]] as Way).concat(spin(0,11,9.9,Math.PI+.75,Math.PI+.75,0),spin(0,11,9.9,Math.PI+.55+TAU-.15,Math.PI+.62,24),[[-6,-3.4],[-6,-6]]),1.1,false);
   if(n===4)yield*along(h,isle,[[0,2],[0,-6],[0,-12]]);
   if(n===5)yield*along(h,isle,[[0,0],[0,-9]]);
   if(n===7)yield*along(h,isle,[[0,2],[0,-8],[0,-13]]);
   if(n===8)yield*along(h,isle,[[0,2],[0,-8]]);
   if(n===9){h.fly();yield*wait(8);h.walk(0,0,false)}
   if(n===9){const g=m('gate')[0];for(let k=0;k<900&&Math.hypot(b.x-g.x,b.z-g.z)>9;k++){const a=Math.atan2(g.x-b.x,g.z-b.z);h.walk(Math.sin(a),Math.cos(a),false);h.rise(b.y>g.y+5?-1:0);yield}h.walk(0,0,false);h.rise(-1);for(let k=0;k<600&&b.mode!=='ground';k++)yield;h.rise(0)}
   if(n===10)yield*along(h,isle,[[-4,-4],[-4,-12]]);if(n===11)yield*along(h,isle,[[0,-9]]);if(n===12)yield*along(h,isle,[[0,-9]]);
   yield*go(h,m('gate')[0],1.6);yield*until(id,4);continue}
  if(s.kind==='talk'){yield*go(h,s.at,2.4);h.use();yield*wait(2);for(let k=0;k<12&&doStep()===id;k++){h.talk();yield*wait(3)}yield*until(id,3);continue}
  if(s.kind==='tend'){
   if(id==='sow')yield*along(h,isle,[[0,-9],[0,-4.6]]);
   if(id==='lens')yield*along(h,isle,[[0,-11],[0,-4],[0,4]],1.4);
   if(id==='tablets')yield*tablets(h,isle,s.spots);
   else for(const[i,p]of s.spots.entries()){if(r().step!==s||r().has(i))continue;
     if(id==='seeds'&&i===3){const y=Math.atan2(-25,17)+.5,cx=-25,cz=17;yield*along(h,isle,[[-16,-2],[cx-Math.sin(y)*9,cz-Math.cos(y)*9]]);yield*go(h,p,2.2);h.use();yield*wait(4);yield*along(h,isle,[[cx-Math.sin(y)*9,cz-Math.cos(y)*9],[-14,-6]]);continue}
     if(id==='seeds'&&i===2)yield*along(h,isle,[[22,-3],[31,3]]);if(id==='seeds'&&i===1)yield*along(h,isle,[[0,-9]]);
     if(id==='sow')yield*along(h,isle,around(b,isle,p,0,12,15.2));
     if(id==='chimes'&&i===2)yield*along(h,isle,[[0,-12]]);
     yield*go(h,p,s.r-.5);h.use();yield*wait(4)}
   if(id==='seeds')yield*along(h,isle,[[0,-9]]);
   if(r().step===s)throw Error(`gate ${n}: ${id} is not finished, ${JSON.stringify(r().count)}`);continue}
  if(s.kind==='trace'){if(id==='heron')yield*along(h,isle,[[0,-9]]);const order=draw(s.edges.filter((_,i)=>!r().has(i)));for(const i of order){yield*go(h,s.stars[i],.7,{run:false});if(r().step!==s)break}
   // A star stepped on by the way starts the line there: what is still missing is walked one line at a time.
   for(let k=0;k<4&&r().step===s;k++)for(const[j,e]of s.edges.entries()){if(r().step!==s||r().has(j))continue;for(const i of e)yield*go(h,s.stars[i],.7,{run:false})}
   yield*until(id,2);continue}
  if(s.kind==='rings'){const isG=n===2,d=s.rings[0];
   if(isG)yield*along(h,isle,[[0,5],[0,-9.5],[12,-12]]);else yield*along(h,isle,[[-10,-9]]);
   for(let k=0;k<4&&r().step===s;k++){yield*glide(h,{x:d.x,y:b.y,z:d.z},isG?s.rings.slice(1):s.rings.slice(2),isG?b.y+24:b.y+25);yield*land(h,isG?local(isle,-10,0,-12):local(isle,5,0,20))}
   if(r().step===s)throw Error(`gate ${n}: missed the rings`);continue}
  if(s.kind==='still'){
   if(n===2)yield*along(h,isle,[[0,-10],[0,5]],1.4);if(n===9&&b.y<s.at.y-2){yield*along(h,isle,[[17.5,3.5],[17,8],[11,17.6],[9,21],[2,24]].slice(0,0) as unknown as Way)}
   if(n===8)yield*along(h,isle,[[0,-7]].concat([[0,1]]) as unknown as Way);
   yield*go(h,s.at,Math.min(1.4,s.r*.6),{run:false});yield*until(id,20);continue}
  if(s.kind==='reach'){
   if(n===3)yield*along(h,isle,([[-6,-6],[-7.6,-3.5]] as Way).concat(spin(0,11,9.9,Math.PI+.62,Math.PI+.55+TAU+.2,26)),1.1,false);
   if(n===3)yield*along(h,isle,[[-5.7,2.7],[0,3.4]],1);
   if(n===13)yield*along(h,isle,[[0,-30],[0,-22],[0,-12]].map(([x,z])=>[x,z] as const),1.6);
   yield*go(h,s.at,Math.min(2.4,s.r*.7));yield*until(id,6);continue}
  if(s.kind==='sight'){yield*go(h,s.at,1.6);h.use();yield*wait(3);for(let i=0;i<3;i++)if(r().step===s&&!r().has(i)){h.sight(i);yield*wait(45)}yield*until(id,3);continue}
  if(s.kind==='align'){
   if(id==='rings')yield*along(h,isle,[[0,-13],[0,-6],[0,0]]);
   if(id==='phases')yield*along(h,isle,[[0,-7]]);
   if(id==='mirrors')yield*along(h,isle,[[0,-11],[0,-6.6],[0,-2.6]]);
   if(id==='orbits')yield*along(h,isle,[[0,-9]]);
   const pulls=solve(s.start,s.turns,s.k);for(const[d,c]of pulls.entries()){if(!c)continue;const p=s.levers[d];if(id==='mirrors')yield*along(h,isle,around(b,isle,p,0,10,12.4));if(id==='orbits')yield*along(h,isle,around(b,isle,p,0,9,8));yield*go(h,p,1.45,{run:false});for(let i=0;i<c;i++){h.use();yield*wait(4)}}
   if(id==='mirrors')yield*along(h,isle,around(b,isle,local(isle,0,0,-2.4),0,10,12.4));
   yield*until(id,4);continue}
  if(s.kind==='pair'){if(id==='chord')yield*along(h,isle,[[0,4]]);yield*go(h,s.spots[0],.8,{run:false});h.use();yield*wait(4);yield*go(h,s.spots[1],.8,{run:false});yield*until(id,8);continue}
  if(s.kind==='riddle'){yield*go(h,s.at,2);h.use();yield*wait(3);for(const[i,q]of s.ask.entries())if(!r().has(i)){h.answer(i,q.ok);yield*wait(5)}yield*until(id,3);continue}
  if(s.kind==='sync'){for(const[i,p]of s.spots.entries()){if(r().step!==s)break;if(r().has(i))continue;yield*along(h,isle,around(b,isle,p,0,n===6?11:9,n===6?8.9:8));yield*go(h,p,1.45,{run:false});for(let k=0;k<30*(s.period+2);k++){if(Math.abs(beamGap(s,i,h.clock()))<.2)break;yield}h.use();yield*wait(3)}yield*until(id,2);continue}
  if(s.kind==='build'){
   for(let i=0;i<s.pieces.length&&r().step===s;i++){if(r().has(i))continue;const home=n===13?11:isle;
    if(n===8){yield*along(h,home,around(b,home,s.pieces[i],0,11,18.6));yield*go(h,s.pieces[i],2.1);h.use();yield*wait(3);yield*along(h,home,around(b,home,local(home,0,0,-8.6),0,11,18.6));yield*along(h,home,[[0,-7.5],[0,-1.5]]);const q=s.sockets[i];yield*along(h,home,around(b,home,q,0,11,10));yield*go(h,q,2.2,{run:false});h.use();yield*wait(3);yield*along(h,home,around(b,home,local(home,0,0,1),0,11,10));yield*along(h,home,[[0,-2],[0,-8.6]])}
    else{yield*go(h,s.pieces[i],2);h.use();yield*wait(3);const q=s.sockets[i],f=s.sockets[0];/* on an unfinished bridge nobody runs */if(i)yield*go(h,f,1.2);yield*go(h,q,1.8,{run:false});h.use();yield*wait(6);if(i<3)yield*go(h,f,2,{run:false})}}
   yield*until(id,3);continue}
  if(s.kind==='melody'){yield*along(h,isle,[[0,-9],[0,5]]);while(r().step===s){const p=r().phrase!;for(const q of p.notes){h.tone(q);yield*wait(9)}yield*wait(6)}continue}
 }
}
/** Along a circle about a building, the short way round, until a point is abreast. */
function around(b:Body,isle:number,p:V3,cx:number,cz:number,r:number):Way{
 const c=local(isle,cx,0,cz),yaw=local(isle,0,0,0),f=local(isle,0,0,1),y=Math.atan2(f.x-yaw.x,f.z-yaw.z),a0=Math.atan2(b.x-c.x,b.z-c.z)-y,a1=Math.atan2(p.x-c.x,p.z-c.z)-y,d=turnTo(a0,a1);return spin(cx,cz,r,a0,a0+d,Math.max(1,Math.ceil(Math.abs(d)/.35)))}
function*tablets(h:Hands,isle:number,spots:readonly V3[]):Go{
 const r=h.run,R=13,a0=Math.PI-.5,sw=-2.9;yield*along(h,isle,[[0,-9],[0,-3.5],[0,2]]);
 const stair=spin(0,11,R-1.7,a0+.12,a0+sw-.2,16);
 // below first, then up the stair along the wall and round the gallery
 yield*along(h,isle,around(h.body,isle,spots[2],0,11,8.6));yield*go(h,spots[2],1.8,{run:false});h.use();yield*wait(4);yield*along(h,isle,around(h.body,isle,local(isle,8.2,0,2.6),0,11,8.2));
 yield*along(h,isle,[[8.2,2.6]],1);yield*along(h,isle,stair,1,false);const g=spin(0,11,10.6,a0+sw-.2,a0+sw-(TAU-3.4)+.15,18);
 const want=[0,1];for(const[x,z]of g){yield*along(h,isle,[[x,z]],1.1,false);for(const i of want)if(!r().has(i)&&r().step?.id==='tablets'&&Math.hypot(spots[i].x-h.body.x,spots[i].z-h.body.z)<1.9&&Math.abs(spots[i].y-h.body.y)<3){h.use();yield*wait(3)}if(r().step?.id!=='tablets')break}
 // down again: over the inner rail is quicker than the stair
 const b=h.body;for(let k=0;k<4&&b.y>local(isle,0,3,0).y;k++){const c=local(isle,0,0,11),a=Math.atan2(c.x-b.x,c.z-b.z);h.walk(Math.sin(a),Math.cos(a),true);yield*wait(3);h.jump();yield*wait(26);h.walk(0,0,false);yield*wait(20)}
 yield*along(h,isle,[[0,4]],3);
}
/** Over the crystal bridge to the next island. */
export function*cross(h:Hands,from:number):Go{const g=marks(from,'gate')[0],s=NAV.bridges.find(b=>b.from===from+1)!.floors,a=s[0],b=s[s.length-1],P=(f:readonly (number|string)[])=>({x:f[1] as number,z:f[3] as number}),q=ISLES[from].r*.7;yield*go(h,g,2);
 yield*along(h,from,[[11,-22],[q*.93,-q*.36]],2.2);yield*go(h,P(a),1.6);yield*go(h,P(b),1.6);const r=ISLES[from+1].r*.75;yield*along(h,from+1,[[-.95*r,-.27*r]],2)}
export function*journey(h:Hands,after:(n:number)=>boolean,first=1,last=13):Go{
 for(let n=first;n<=last;n++){for(let k=0;k<30*40&&!after(n);k++)yield;const i=n-1;yield*mission(h,i);h.note?.(`gate ${n} open`);yield*wait(5);if(n<12){for(let k=0;k<30*40&&!after(n+1);k++)yield;yield*cross(h,i)}}
}
