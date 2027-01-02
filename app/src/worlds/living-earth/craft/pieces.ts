// The everyday things of the village, made as a joiner, mason or potter would: legs go through the seat and are pegged,
// stones have worn corners, tiles lie over each other, rain is led from the roof to the ground. Each is drawn about its own foot,
// facing +z, in metres. What stands where is decided in site.ts.
import {hash} from '../hash';
import type {Shapes,V} from './shapes';

/** Metres a body takes up on the ground, as circles in the piece's own frame, for walkers. */
export type Foot=readonly(readonly[x:number,z:number,r:number])[];
const row=(half:number,z:number,r:number):Foot=>{const n=Math.max(1,Math.ceil(half*2/(r*1.5)));return Array.from({length:n+1},(_,i)=>[(i/n*2-1)*Math.max(0,half-r),z,r] as const)};
const j=(id:number,k:number)=>hash(id,k,620);

/** Cedar bench on limestone or pegged timber legs; the back leans and its rail is bowed. */
function bench(s:Shapes,id:number){
 const L=1.7,stone=j(id,1)<.45;
 for(const x of[-.62,.62])if(stone){s.block('limestone',[x,.19,0],[.17,.38,.42],{cut:.02,rough:.008,id:id+(x>0?1:0),taper:.92,shade:.95+.1*j(id,x>0?2:3)})}else{
   for(const z of[-.17,.17])s.bar('timber',[x*1.03,0,z*1.12],[x,.485,z],.075,.075,.9);s.bar('timber',[x,.36,-.22],[x,.36,.22],.06,.075,.85);
   // The tenons come through the seat and are wedged.
   for(const z of[-.17,.17])s.block('cedar',[x,.492,z],[.05,.022,.05],{cut:.004,shade:1.25})}
 if(!stone)s.bar('timber',[-.62,.22,0],[.62,.22,0],.045,.07,.85);
 for(let i=0;i<3;i++)s.block('cedar',[.006*(j(id,i+5)-.5),.45,-.15+i*.15],[L+.03*(j(id,i+8)-.5),.055,.135],{cut:.012,rough:.002,id:id*3+i,shade:.88+.24*j(id,i+11)});
 for(const x of[-.62,0,.62])s.bar('timber',[x,.42,-.2],[x,.86,-.31],.055,.05,.88);
 const bow=(y:number,z:number,h:number,q:number)=>{for(let i=0;i<6;i++){const a=-L/2+i*L/6,b=a+L/6,c=(x:number)=>.05*(1-(2*x/L)**2);s.bar('cedar',[a,y+c(a),z],[b,y+c(b),z],.032,h,.9+.18*q)}};bow(.62,-.225,.085,j(id,14));bow(.79,-.268,.11,j(id,15));
}
/** A long, heavy seat of one limestone slab. */
function slab(s:Shapes,id:number){for(const x of[-.7,.7])s.block('limestone',[x,.19,0],[.26,.4,.38],{cut:.025,rough:.012,id:id*5+(x>0?1:0),shade:.9});s.block('limestone',[0,.45,0],[2.05,.14,.48],{cut:.028,rough:.012,id:id*7,shade:1.04})}
const chair=(s:Shapes,x:number,z:number,turn:number,id:number)=>{const c=Math.cos(turn),n=Math.sin(turn),p=(a:number,y:number,b:number):V=>[x+c*a+n*b,y,z-n*a+c*b];
 for(const a of[-.18,.18]){s.bar('timber',p(a*1.08,0,.2),p(a,.44,.17),.036,.036,.9);s.bar('timber',p(a*1.08,0,-.22),p(a,.44,-.18),.036,.036,.9);s.bar('timber',p(a,.44,-.18),p(a*.96,.86,-.25),.034,.034,.9);s.bar('timber',p(a,.2,-.19),p(a,.2,.18),.022,.022,.85)}
 for(let i=0;i<4;i++)s.bar('straw',p(-.2,.452,-.15+i*.1),p(.2,.452,-.15+i*.1),.094,.03,.88+.2*j(id,i+20));
 for(const y of[.6,.72,.83])s.bar('cedar',p(-.18,y,-.205-(y-.44)*.11),p(.18,y,-.205-(y-.44)*.11),.02,.055,1.05)};
const cup=(s:Shapes,x:number,y:number,z:number,id:number)=>{s.turned('cream',x,y,z,[[.03,0],[.062,.006],[.066,.012],[.05,.01]],10,1);s.turned(j(id,31)<.5?'ceramic':'cream',x,y+.01,z,[[.022,0],[.036,.02],[.039,.066],[.034,.066],[.03,.02]],10,.9+.2*j(id,32))};
const bowl=(s:Shapes,x:number,y:number,z:number,r:number,m:'ceramic'|'cream'|'clay',shade=1)=>s.turned(m,x,y,z,[[r*.4,0],[r*.75,r*.25],[r,r*.55],[r*.92,r*.55],[r*.6,r*.22]],14,shade);
const jug=(s:Shapes,x:number,y:number,z:number,m:'ceramic'|'clay'|'cream')=>{s.turned(m,x,y,z,[[.045,0],[.075,.05],[.078,.1],[.045,.17],[.042,.2],[.055,.225],[.047,.225],[.034,.19]],12);s.rod(m,[[x+.045,y+.2,z],[x+.105,y+.185,z],[x+.112,y+.12,z],[x+.072,y+.08,z]],.009,6)};
/** Round café table on a turned bronze foot, with two to four rush chairs and what was just drunk. */
function cafe(s:Shapes,id:number){
 s.turned('bronze',0,0,0,[[.24,0],[.25,.02],[.1,.05],[.032,.09],[.028,.4],[.036,.62],[.09,.69],[.2,.705]],14);s.turned('cedar',0,.705,0,[[.36,0],[.385,.012],[.385,.03],[.375,.04]],22,1.05);
 // A parasol through the middle: linen on ribs, open at the top so the wind goes through.
 s.bar('timber',[0,.7,0],[0,2.66,0],.045,.045);s.turned('linen',0,2.1,0,[[1.36,.02],[1.42,0],[1.42,-.1],[1.43,-.1],[1.44,.03],[.16,.5],[.14,.48],[1.36,.02]],8);s.turned('bronze',0,2.62,0,[[.05,0],[.05,.04],[.012,.1]],8);
 const n=2+Math.floor(j(id,24)*2.4),a0=j(id,25)*6.283;for(let i=0;i<n;i++){const a=a0+i/n*6.283,r=.66+.12*j(id,i+26);chair(s,Math.sin(a)*r,Math.cos(a)*r,a+Math.PI+.35*(j(id,i+40)-.5),id*9+i);if(j(id,i+44)<.75)cup(s,Math.sin(a)*.24,.745,Math.cos(a)*.24,id*9+i)}
 if(j(id,48)<.6)jug(s,.03,.745,-.02,j(id,49)<.5?'ceramic':'clay');
}
/** A table for ten under the sky: boards on trestles, benches, bread, fruit and water. */
function longTable(s:Shapes,id:number){
 for(const x of[-1.15,0,1.15]){for(const z of[-1,1])s.bar('timber',[x,0,z*.36],[x,.69,z*.2],.08,.08,.9);s.bar('timber',[x,.68,-.4],[x,.68,.4],.08,.09,.88);s.bar('timber',[x,.3,-.3],[x,.3,.3],.05,.08,.85)}s.bar('timber',[-1.3,.34,0],[1.3,.34,0],.05,.1,.86);for(const x of[-1.32,1.32])s.block('cedar',[x,.34,0],[.03,.14,.03],{cut:.005,shade:1.2});
 for(let i=0;i<5;i++)s.block('cedar',[.02*(j(id,i+60)-.5),.745,-.36+i*.18],[3.1+.03*(j(id,i+65)-.5),.045,.172],{cut:.008,rough:.0015,id:id*11+i,shade:.86+.26*j(id,i+70)});
 for(const z of[-.82,.82]){for(const x of[-1.1,1.1]){for(const q of[-.1,.1])s.bar('timber',[x*1.02,0,z+q*1.3],[x,.41,z+q],.055,.055,.88);s.bar('timber',[x,.39,z-.15],[x,.39,z+.15],.05,.05,.88)}for(const q of[-.085,.085])s.block('cedar',[0,.43,z+q],[2.7,.04,.16],{cut:.01,rough:.0015,id:id*13+(q>0?1:0)+(z>0?2:0),shade:.9+.2*j(id,76+(q>0?1:0))})}
 bowl(s,-.05,.768,.02,.17,'ceramic');for(let i=0;i<6;i++){const a=i*1.05;s.turned('fruit',-.05+Math.cos(a)*(i?.075:0),.8+(i?0:.035),.02+Math.sin(a)*(i?.075:0),[[.012,0],[.034,.018],[.036,.038],[.014,.062]],8,.8+.4*j(id,i+80))}
 jug(s,.62,.768,-.08,'clay');jug(s,-.85,.768,.06,'ceramic');s.block('timber',[1.05,.782,.05],[.42,.025,.22],{cut:.006,turn:.2,shade:1.15});s.turned('straw',1.05,.795,.05,[[.05,0],[.1,.03],[.095,.07],[.04,.095]],10,.85);
 for(let i=0;i<8;i++){const x=-1.2+(i>>1)*.78,z=i%2?.27:-.27;if(j(id,i+90)<.25)continue;s.turned('cream',x,.768,z,[[.06,0],[.115,.012],[.12,.018],[.075,.008]],14);cup(s,x+.17,.768,z*.75,id*17+i)}
}
/** A raised bed of dressed limestone with a sunk mortar joint between stones; plants are set by the land (site.ts). */
export const PLANTER={w:2.2,d:.9,h:.46};
function planter(s:Shapes,id:number){
 const{w,d,h}=PLANTER;s.block('lime_plaster',[0,(h-.14)/2,0],[w-.05,h-.14,d-.05],{cut:.004,shade:.62});
 for(let c=0;c<2;c++){const y=(c+.5)*(h-.07)/2,ch=(h-.07)/2-.012,side=(len:number,at:(u:number)=>[number,number],turn:number,k0:number)=>{const n=Math.max(1,Math.round(len/.46));for(let i=0;i<n;i++){const o=c%2&&n>1?.5:0,a=Math.max(0,(i-o)/n),b=Math.min(1,(i+1-o)/n);const put=(p:number,q:number,k:number)=>{if(q-p<.02)return;const[x,z]=at((p+q)/2*len-len/2);s.block('limestone',[x,y,z],[(q-p)*len-.012,ch,.1],{cut:.012,rough:.004,id:id*31+k0+k+c*50,turn,shade:.84+.28*j(id,k0+k+c*50)})};put(a,b,i);if(o&&i===n-1)put(b,1,i+20)}};
  side(w,u=>[u,d/2-.05],0,100);side(w,u=>[u,-d/2+.05],0,130);side(d-.2,u=>[w/2-.05,u],Math.PI/2,160);side(d-.2,u=>[-w/2+.05,u],Math.PI/2,180)}
 // Coping, a little proud, so rain drips clear of the wall.
 for(let i=0;i<4;i++)for(const z of[-1,1])s.block('limestone',[-w/2+(i+.5)*w/4,h-.035,z*(d/2-.07)],[w/4-.008,.07,.2],{cut:.014,rough:.004,id:id*37+i+(z>0?9:0),shade:1+.12*j(id,200+i)});for(const x of[-1,1])s.block('limestone',[x*(w/2-.07),h-.035,0],[.2,.07,d-.36],{cut:.014,rough:.004,id:id*41+(x>0?1:0),shade:1.05});
 s.block('soil',[0,h-.09,0],[w-.3,.06,d-.3],{cut:.01,rough:.008,id});
}
/** Three thrown pots, no two alike. */
export const POTS:readonly(readonly[x:number,z:number,r:number])[]=[[-.34,.02,.27],[.26,-.1,.21],[.08,.32,.14]];
function pots(s:Shapes,id:number){POTS.forEach(([x,z,r],i)=>{const h=r*(1.5+.5*j(id,i+210)),m=j(id,i+214)<.7?'terracotta':'ceramic',b=j(id,i+218);s.turned(m,x,0,z,[[r*.62,0],[r*.7,h*.04],[r*(.86+.16*b),h*.45],[r*.9,h*.8],[r,h*.86],[r*1.02,h*.97],[r*.97,h],[r*.84,h],[r*.82,h*.88]],16,.88+.24*j(id,i+222));s.turned('soil',x,h*.86,z,[[r*.8,0],[r*.78,.02]],10)})}
/** Barrel tiles in courses that lie over each other, on one slope from the ridge (a to b) down by `run` along `out`. */
function tiles(s:Shapes,a:V,b:V,out:readonly[number,number],run:number,fall:number,id:number){
 const L=Math.hypot(b[0]-a[0],b[2]-a[2]),u:readonly[number,number]=[(b[0]-a[0])/L,(b[2]-a[2])/L],long=Math.hypot(run,fall),E=s.light?3:5,n=Math.max(2,Math.round(L/.2)),m=Math.max(2,Math.ceil(long/.31)),step=long/m,dx=run/long,dy=-fall/long;
 const at=(along:number,down:number,up:number):V=>[a[0]+u[0]*along+out[0]*(dx*down-dy*up),a[1]+dy*down+dx*up,a[2]+u[1]*along+out[1]*(dx*down-dy*up)];
 for(let c=0;c<m;c++)for(let i=0;i<n;i++){const k=id*400+c*n+i,x=(i+.5)*L/n+.006*(hash(k,1,631)-.5),d0=c*step-(c?.055:0),d1=(c+1)*step+.012*(hash(k,2,631)-.5),shade=.66+.5*hash(k,3,631),lie=.012+.012*hash(k,4,631);
  // Wider below than above, and its lower end lifted by the tile it lies on.
  const arc=(down:number,r:number,up:number):V[]=>{const o:V[]=[];for(let e=0;e<=E;e++){const t=Math.PI*(1-e/E);o.push(at(x+Math.cos(t)*r,down,up+Math.sin(t)*r*.62))}for(let e=E;e>=0;e--){const t=Math.PI*(1-e/E);o.push(at(x+Math.cos(t)*(r-.014),down,up+Math.sin(t)*(r-.014)*.62-.004))}return o};
  if(s.light){const w=L/n*.5,h=w*.62;for(const q of[-1,1])s.quad('terracotta',...(q<0?[at(x-w,d1,.02),at(x,d1,h+.03),at(x,d0,h+.012),at(x-w,d0,.012)]:[at(x,d1,h+.03),at(x+w,d1,.02),at(x+w,d0,.012),at(x,d0,h+.012)]) as [V,V,V,V],shade);continue}
  s.loft('terracotta',[arc(d0,L/n*.44,.012),arc(d1,L/n*.54,.012+lie+.02)],shade);
  // The trough beside it carries the rain.
  if(i+1<n){const g=x+L/n/2;s.quad('terracotta',at(g-L/n*.3,d0,-.004),at(g+L/n*.3,d0,-.004),at(g+L/n*.3,d1,.006),at(g-L/n*.3,d1,.006),shade*.62)}}
}
/** Open shelter of oak posts on limestone feet: braces, wall plates, rafters and purlins, a tiled roof, a bronze gutter and a rain
 * chain that ends in a stone bowl on gravel. 4.4 m by 3. */
export const LOGGIA={w:4.4,d:3,eave:2.45,over:.42,rise:.85};
function loggia(s:Shapes,id:number){
 const{w,d,eave:E,over:o,rise:R}=LOGGIA,X=w/2-.2,Z=d/2-.2,ridge=E+R+.36,top=ridge-.13;// the roof clears the ends of the tie beams
 for(const x of[-X,X])for(const z of[-Z,Z]){const k=id*3+(x>0?1:0)+(z>0?2:0);s.block('limestone',[x,.14,z],[.36,.36,.36],{cut:.03,rough:.01,id:k,taper:.86});s.bar('timber',[x,.3,z],[x,E-.1,z],.17,.17,.92+.12*j(k,1));
  for(const[a,b]of[[-Math.sign(x),0],[0,-Math.sign(z)]]){s.bar('timber',[x+a*.04,E-.72,z+b*.04],[x+a*.6,E-.14,z+b*.6],.07,.11,.95);/* pegs */for(const[t,y]of[[.05,-.66],[.53,-.2]])s.bar('cedar',[x+a*t-b*.055,E+y,z+b*t-a*.055],[x+a*t+b*.055,E+y,z+b*t+a*.055],.018,.018,1.3)}}
 for(const z of[-Z,Z])s.bar('timber',[-w/2-.18,E-.02,z],[w/2+.18,E-.02,z],.15,.19,.95);for(const x of[-X,0,X]){s.bar('timber',[x,E+.09,-Z-.16],[x,E+.09,Z+.16],.13,.17,.93);s.bar('timber',[x,E+.15,0],[x,top-.1,0],.11,.11,.95)}
 s.bar('timber',[-w/2-.28,top,0],[w/2+.28,top,0],.1,.16,.93);
 const run=d/2+o,slope=R/(d/2-.2),fall=run*slope;
 for(let i=0;i<8;i++){const x=-w/2-.18+i*(w+.36)/7;for(const q of[-1,1])s.bar('timber',[x,ridge-.09,0],[x,ridge-.09-fall,q*run],.06,.09,.86+.16*j(id,i+230))}
 for(const q of[-1,1]){for(let i=0;i<9;i++){const t=(i+.5)/9;s.bar('cedar',[-w/2-.3,ridge-.03-fall*t,q*run*t],[w/2+.3,ridge-.03-fall*t,q*run*t],run/9-.012,.02,.8+.25*j(id,i+240))}tiles(s,[-w/2-.32,ridge,0],[w/2+.32,ridge,0],[0,q],run+.04,fall+.04*slope,id*2+(q>0?1:0))}
 const caps=11,cl=(w+.68)/caps;for(let i=0;i<caps;i++){const x=-w/2-.34+i*cl;s.rod('terracotta',[[x,ridge+.035,0],[x+cl+.03,ridge+.05,0]],[.1,.115],9,.82+.35*j(id,i+250))}
 // Rain: gutters, one chain a side, a bowl and a bed of gravel.
 for(const q of[-1,1]){const y=ridge-fall-.05,z=q*(run+.07);{const lip=(x:number,yy:number):V[]=>[...Array.from({length:7},(_,e):V=>{const t=Math.PI+e/6*Math.PI;return[x,yy+Math.sin(t)*.065+.03,z+Math.cos(t)*.07]}),...Array.from({length:7},(_,e):V=>{const t=2*Math.PI-e/6*Math.PI;return[x,yy+Math.sin(t)*.055+.03,z+Math.cos(t)*.06]})];s.loft('bronze',[lip(-w/2-.34,y+.02),lip(w/2+.34,y-.02)],1.1)}for(const x of[-X,0,X])s.bar('bronze',[x,y+.05,z-q*.18],[x,y-.04,z+q*.02],.02,.012);const x=X+.3;
  for(let c=0;c<15;c++){const cy=y-.12-c*.135;s.turned('bronze',x,cy,z,[[.012,0],[.03,.045],[.034,.05],[.026,.05]],8,.95)}s.rod('bronze',[[x,y,z],[x,.2,z]],.004,4);s.turned('limestone',x,0,z,[[.2,0],[.26,.08],[.28,.17],[.25,.18],[.17,.11],[.1,.1]],14);s.turned('gravel',x,-.06,z,[[.5,0],[.48,.08],[.3,.09]],12)}
 s.block('limestone',[0,.45,-.97],[3,.1,.42],{cut:.02,rough:.006,id:id+7});for(const x of[-1.2,0,1.2])s.block('limestone',[x,.2,-.97],[.2,.42,.34],{cut:.02,rough:.008,id:id+8+Math.round(x)});
}
/** A spout in a limestone slab over a trough that never runs over: the overflow has a slot and a gravel bed. */
function fountain(s:Shapes,id:number){
 s.block('limestone',[0,.68,-.42],[1.25,1.36,.24],{cut:.05,rough:.012,id,taper:.96});s.block('ceramic',[0,1.02,-.292],[.34,.34,.022],{cut:.008});s.rod('bronze',[[0,.98,-.3],[0,.99,-.16],[0,.95,-.09],[0,.91,-.08]],.018,8);s.rod('water',[[0,.91,-.08],[0,.7,-.06],[0,.47,-.05]],.008,5);
 for(const[p,q]of[[[0,.25,.36],[1.5,.5,.13]],[[0,.25,-.24],[1.5,.5,.13]],[[-.685,.25,.06],[.13,.5,.47]],[[.685,.25,.06],[.13,.5,.47]]] as [V,V][])s.block('limestone',p,q,{cut:.025,rough:.007,id:id+Math.round(p[0]*9+p[2]*5),shade:.96});s.block('limestone',[0,.12,.06],[1.3,.2,.5]);s.block('water',[0,.43,.06],[1.26,.02,.5],{cut:.001});
 s.block('fieldstone',[0,.02,.72],[1.3,.06,.5],{cut:.02,rough:.01,id:id+3});s.turned('gravel',.95,-.04,.1,[[.42,0],[.4,.07],[.2,.08]],12);s.turned('clay',.5,.5,.36,[[.05,0],[.07,.05],[.05,.1],[.055,.12],[.045,.12]],10);
}
const stick=(s:Shapes,x:number,z:number,lean:number,h:number)=>{s.rod('timber',[[x,.02,z],[x+lean*.4,h*.5,z-.1],[x+lean,h,z-.22]],[.015,.016,.013],7,1.1);return{x,z}};
/** What a gardener left out: rake, spade and broom on a rail, a can, a basket and a sack of soil. */
function tools(s:Shapes,id:number){
 for(const x of[-.85,.85])s.bar('timber',[x,0,-.25],[x,1.05,-.25],.085,.085,.9);s.bar('cedar',[-1,.98,-.25],[1,.98,-.25],.05,.1,1);
 stick(s,-.6,.02,.06,1.5);s.bar('bronze',[-.78,.03,.03],[-.42,.03,.03],.022,.03);for(let i=0;i<8;i++)s.bar('bronze',[-.77+i*.049,.03,.03],[-.77+i*.049,.0,.07],.007,.007);
 stick(s,-.12,0,-.05,1.15);s.loft('bronze',[[[-.21,.27,.0],[-.03,.27,.0],[-.03,.27,.012],[-.21,.27,.012]],[[-.2,.05,.03],[-.04,.05,.03],[-.04,.05,.036],[-.2,.05,.036]],[[-.13,-.01,.035],[-.11,-.01,.035],[-.11,-.01,.038],[-.13,-.01,.038]]],1.1);s.bar('timber',[-.26,1.15,-.22],[-.08,1.15,-.22],.03,.03,1.1);
 stick(s,.36,.02,.04,1.4);s.loft('straw',[[[.32,.42,-.05],[.4,.42,-.05],[.4,.42,-.02],[.32,.42,-.02]],[[.2,.02,-.01],[.52,.02,-.01],[.52,.02,.07],[.2,.02,.07]]],.95);
 s.turned('bronze',.78,0,.35,[[.12,0],[.125,.02],[.115,.24],[.12,.25],[.1,.25]],14,1.05);s.rod('bronze',[[.88,.06,.35],[1.02,.16,.35],[1.12,.29,.35]],[.018,.014,.012],7);s.turned('bronze',1.13,.27,.35,[[.012,0],[.04,.03],[.036,.035]],9);s.rod('bronze',[[.68,.22,.35],[.6,.32,.35],[.7,.38,.35],[.82,.26,.35]],.008,6);
 basket(s,-.95,.35,.2,id);
}
const basket=(s:Shapes,x:number,z:number,r:number,id:number,full=true)=>{const h=r*.95;s.turned('straw',x,0,z,[[r*.75,0],[r*.88,h*.3],[r*.96,h*.7],[r,h*.95],[r*1.03,h],[r*.93,h],[r*.88,h*.7]],15,.92);for(let i=0;i<4;i++)s.turned('straw',x,h*(.12+i*.22),z,[[r*(.84+i*.045),0],[r*(.87+i*.045),.012],[r*(.84+i*.045),.024]],15,.78+.1*(i%2));if(full)for(let i=0;i<9;i++){const a=i*2.4,q=r*.75*Math.sqrt(i/9);s.turned('fruit',x+Math.cos(a)*q,h*.72+.02*j(id,i+260),z+Math.sin(a)*q,[[.014,0],[.038,.02],[.04,.045],[.014,.07]],7,.75+.5*j(id,i+270))}};
/** A two-wheeled cart with the morning's baskets. */
function cart(s:Shapes,id:number){
 for(const x of[-.52,.52]){const q=20,R=.42;for(let i=0;i<q;i++){const a=i/q*6.283,b=(i+1)/q*6.283;s.bar('timber',[x,R+Math.cos(a)*(R-.03),Math.sin(a)*(R-.03)],[x,R+Math.cos(b)*(R-.03),Math.sin(b)*(R-.03)],.045,.06,.85)}for(let i=0;i<8;i++){const a=i/8*6.283;s.bar('timber',[x,R,0],[x,R+Math.cos(a)*(R-.05),Math.sin(a)*(R-.05)],.028,.028,1)}s.rod('bronze',[[x-.05,R,0],[x+.05,R,0]],.05,9)}
 s.rod('timber',[[-.6,.42,0],[.6,.42,0]],.028,7);for(let i=0;i<5;i++)s.block('cedar',[-.34+i*.17,.55,.05],[.16,.03,1.5],{cut:.006,shade:.85+.3*j(id,i+280)});for(const x of[-.42,.42]){s.block('cedar',[x,.68,.05],[.028,.2,1.5],{cut:.006,shade:.95});s.bar('timber',[x,.5,-.7],[x*.8,.62,-1.65],.05,.05,1)}for(const z of[-.7,.8])s.block('cedar',[0,.68,z],[.84,.2,.028],{cut:.006});s.bar('timber',[-.34,.62,-1.62],[.34,.62,-1.62],.04,.04,1.1);s.bar('timber',[.3,.52,.72],[.3,0,.78],.045,.045,.9);s.bar('timber',[-.3,.52,.72],[-.3,0,.78],.045,.045,.9);
 const up=(x:number,z:number,k:number)=>{lift(s,.57,()=>basket(s,x,z,.19,id*5+k))};up(-.18,.45,0);up(.2,.35,1);up(0,-.1,2);
}
/** Draws something raised by `h`; the shapes keep their frame. */
const lift=(s:Shapes,h:number,go:()=>void)=>{const was=s.frame;s.stand({...was,y:was.y+h});go();s.stand(was)};
/** Split oak, stacked bark up between two posts, under a small tiled lid. */
function firewood(s:Shapes,id:number){
 for(const x of[-.8,.8])for(const z of[-.16,.16])s.bar('timber',[x,0,z],[x,1.12,z],.06,.06,.85);for(const z of[-.13,.13])s.bar('timber',[-.85,.07,z],[.85,.07,z],.07,.07,.8);
 for(let r=0;r<7;r++)for(let i=0;i<11;i++){const k=r*11+i,x=-.7+i*.14+(r%2)*.05,w=.052+.02*j(id*3,k);if(x>.74)continue;const t=j(id*5,k)*6.283,l=.2+.03*j(id*7,k);s.loft('timber',[-l,l].map(z=>Array.from({length:3+k%2},(_,e):V=>{const a=t+e/(3+k%2)*6.283;return[x+Math.cos(a)*w*1.25,.175+r*.118+Math.sin(a)*w,z+.02*j(id*11,k)]})),.75+.6*j(id*13,k))}
 tiles(s,[-.95,1.22,-.3],[.95,1.22,-.3],[0,1],.66,.14,id);s.bar('timber',[-.95,1.15,-.24],[.95,1.15,-.24],.05,.06,.9);s.bar('timber',[-.95,1.06,.26],[.95,1.06,.26],.05,.06,.9);
}
/** Where news hangs: a board under its own small roof. */
function board(s:Shapes,id:number){
 for(const x of[-.72,.72]){s.block('limestone',[x,.06,0],[.3,.24,.3],{cut:.03,rough:.01,id:id+(x>0?1:0)});s.bar('timber',[x,.1,0],[x,2.05,0],.1,.1,.92)}for(let i=0;i<5;i++)s.block('cedar',[0,.98+i*.17,0],[1.36,.162,.03],{cut:.006,shade:.86+.26*j(id,i+290)});s.bar('timber',[-.85,2.02,0],[.85,2.02,0],.09,.1,.95);for(const q of[-1,1])tiles(s,[-.95,2.3,0],[.95,2.3,0],[0,q],.36,.2,id*2+(q>0?1:0));
 for(let i=0;i<5;i++){const x=-.48+i*.24,y=1.18+.36*j(id,i+300);s.block('paper',[x,y,.022],[.17,.23,.003],{cut:.001,shade:.9+.12*j(id,i+305)});s.turned('bronze',x,y+.095,.024,[[.007,0],[.006,.006]],6)}
}
/** Washing on a line between two posts, hardly moving. */
function washing(s:Shapes,id:number){
 for(const x of[-2,2]){s.bar('timber',[x,0,0],[x,2,0],.09,.09,.9);s.bar('timber',[x,1.92,-.35],[x,1.92,.35],.06,.06,.9)}
 for(const z of[-.3,.3]){const sag=(x:number)=>1.9-.12*(1-(x/2)**2);s.rod('linen',Array.from({length:9},(_,i):V=>[-2+i*.5,sag(-2+i*.5),z]),.006,4,.7);for(let i=0;i<4;i++){if(j(id,i+310+(z>0?9:0))<.25)continue;const x=-1.45+i*.95,w=.32+.2*j(id,i+320),h=.6+.5*j(id,i+330),m=j(id,i+340+(z>0?5:0))<.6?'linen':'sage_cloth' as const,n=7,p=(u:number,v:number,t:number):V=>[x+(u-.5)*w*2,sag(x+(u-.5)*w*2)-v*h+.004,z+t+.05*v*Math.sin(u*9+i)+.03*v];
   for(let a=0;a<n;a++)for(let b=0;b<4;b++){const u=a/n,U=(a+1)/n,v=b/4,Q=(b+1)/4;s.quad(m,p(u,v,.003),p(u,Q,.003),p(U,Q,.003),p(U,v,.003));s.quad(m,p(u,v,-.003),p(U,v,-.003),p(U,Q,-.003),p(u,Q,-.003),.96)}for(const u of[.1,.9])s.block('cedar',[x+(u-.5)*w*2,sag(x+(u-.5)*w*2)-.01,z],[.014,.08,.022],{cut:.003,shade:1.2})}}
}
/** Bronze posts under an oak rail, three metres long, for the edge of a drop. */
function railing(s:Shapes){for(const x of[-1.44,-.48,.48,1.44]){s.block('limestone',[x,.03,0],[.16,.14,.16],{cut:.015});s.rod('bronze',[[x,.05,0],[x,.5,0],[x,.94,0]],[.022,.018,.018],8)}for(const y of[.32,.6])s.rod('bronze',[[-1.5,y,0],[1.5,y,0]],.009,6);s.bar('cedar',[-1.52,.965,0],[1.52,.965,0],.085,.055,1.05)}

export type PieceId='bench'|'slab'|'cafe'|'table'|'planter'|'pots'|'loggia'|'fountain'|'tools'|'cart'|'firewood'|'board'|'washing'|'railing'|'basket';
/** Every piece: how it is made, what of it is solid, and the room it needs round it. */
export const PIECES:Record<PieceId,{name:string;make:(s:Shapes,id:number)=>void;solid:Foot;room:number}>={
 bench:{name:'Cedar bench',make:bench,solid:row(.85,-.06,.26),room:1.1},slab:{name:'Stone seat',make:slab,solid:row(1.02,0,.26),room:1.2},
 cafe:{name:'Café table',make:cafe,solid:[[0,0,.8]],room:1.25},table:{name:'Long table',make:longTable,solid:[...row(1.5,-.62,.36),...row(1.5,0,.36),...row(1.5,.62,.36)],room:1.95},
 planter:{name:'Limestone planter',make:planter,solid:[...row(1.1,-.12,.34),...row(1.1,.12,.34)],room:1.25},pots:{name:'Clay pots',make:pots,solid:[[0,.05,.52]],room:.7},
 loggia:{name:'Tiled shelter',make:loggia,solid:[...[-2,2].flatMap(x=>[-1.3,1.3].map(z=>[x,z,.2] as const)),...row(1.5,-.97,.24)],room:2.95},
 fountain:{name:'Drinking fountain',make:fountain,solid:row(.75,0,.46),room:1.15},tools:{name:'Garden tools',make:tools,solid:row(1.05,-.05,.32),room:1.25},cart:{name:'Handcart',make:cart,solid:[[0,-.9,.35],[0,-.3,.6],[0,.35,.62]],room:1.75},
 firewood:{name:'Firewood',make:firewood,solid:row(.95,0,.3),room:1.05},board:{name:'Notice board',make:board,solid:row(.8,0,.17),room:1},washing:{name:'Washing line',make:washing,solid:[[-2,0,.12],[2,0,.12]],room:2.15},
 railing:{name:'Railing',make:s=>railing(s),solid:row(1.5,0,.13),room:1.55},basket:{name:'Harvest basket',make:(s,id)=>basket(s,0,0,.22,id),solid:[[0,0,.24]],room:.3},
};
