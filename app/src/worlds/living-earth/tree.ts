// Trees grown from code: a trunk that flares into the ground, limbs that fork and droop, twigs that carry sprays of leaves.
// Numbers in, numbers out, so a tree can be measured and drawn without the app. One unit is about one tree's height.
// Illustrative coast live oak, valley oak, western sycamore, Fremont cottonwood, arroyo willow and California black walnut.
import {hash} from './scatter';
import type {TreeKind} from './nature/species';

type V=[number,number,number];
export type Kind=TreeKind;
/** `leaf` is 0 on wood and 1 on leaves; colours are linear. */
export type Grown={position:number[];normal:number[];uv:number[];color:number[];leaf:number[]};
const add=(a:V,b:V,k=1):V=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],len=(a:V)=>Math.hypot(a[0],a[1],a[2])||1,unit=(a:V):V=>{const l=len(a);return[a[0]/l,a[1]/l,a[2]/l]};
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],mix=(a:V,b:V,t:number):V=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
type Habit={trunk:number;girth:number;forks:number;first:number;rise:number;spread:number;wander:number;sag:number;reach:number;shrink:number;crown:{y:number;rx:number;ry:number};bark:[V,V];leaf:[V,V];card:number;sprays:number};
const HABIT:Record<Kind,Habit>={
 // An oak is wider than tall: a short, thick trunk, and long level limbs that bend as they go.
 oak:{trunk:.27,girth:.05,forks:5,first:.27,rise:.78,spread:.98,wander:.42,sag:.05,reach:.68,shrink:.62,crown:{y:.68,rx:.62,ry:.38},bark:[[.052,.041,.031],[.15,.125,.098]],leaf:[[.024,.042,.011],[.135,.185,.05]],card:.108,sprays:3},
 // A sycamore stands tall and open: a pale leaning trunk and rising limbs with sky between them.
 sycamore:{trunk:.44,girth:.043,forks:4,first:.3,rise:1.3,spread:.5,wander:.34,sag:-.05,reach:.68,shrink:.6,crown:{y:.94,rx:.4,ry:.5},bark:[[.27,.235,.18],[.6,.56,.47]],leaf:[[.05,.085,.02],[.25,.33,.085]],card:.1,sprays:3},
 // A valley oak is larger and looser: long limbs that arch and hang at the ends.
 'valley-oak':{trunk:.33,girth:.052,forks:5,first:.33,rise:.95,spread:.86,wander:.4,sag:.12,reach:.7,shrink:.62,crown:{y:.72,rx:.6,ry:.42},bark:[[.085,.075,.062],[.24,.215,.18]],leaf:[[.036,.058,.013],[.2,.26,.07]],card:.105,sprays:3},
 cottonwood:{trunk:.4,girth:.046,forks:5,first:.34,rise:1.55,spread:.42,wander:.26,sag:-.06,reach:.68,shrink:.6,crown:{y:.98,rx:.36,ry:.54},bark:[[.14,.125,.1],[.36,.335,.28]],leaf:[[.06,.1,.02],[.29,.38,.1]],card:.1,sprays:3},
 // Willow and walnut fork near the ground into several stems.
 willow:{trunk:.12,girth:.034,forks:6,first:.36,rise:1.25,spread:.62,wander:.34,sag:.03,reach:.68,shrink:.62,crown:{y:.66,rx:.46,ry:.44},bark:[[.09,.075,.055],[.24,.21,.165]],leaf:[[.05,.075,.024],[.25,.31,.13]],card:.12,sprays:3},
 walnut:{trunk:.17,girth:.042,forks:5,first:.34,rise:1,spread:.8,wander:.36,sag:.02,reach:.68,shrink:.62,crown:{y:.66,rx:.52,ry:.42},bark:[[.06,.05,.04],[.17,.145,.115]],leaf:[[.042,.07,.015],[.23,.32,.075]],card:.12,sprays:3},
};
const SEED:Record<Kind,number>={oak:401,sycamore:402,'valley-oak':403,cottonwood:404,willow:405,walnut:406};
/** What one leaf looks like. */
const LEAF:Record<Kind,'oval'|'hand'|'lance'|'heart'>={oak:'oval','valley-oak':'oval',sycamore:'hand',cottonwood:'heart',willow:'lance',walnut:'lance'};

/** One individual. `rich` keeps more sides, forks and leaves; the plain one has the same limbs. */
export function growTree(kind:Kind,seed:number,rich:boolean,/** Scanned sprays: more of them, each smaller. */real=false):Grown{
 const h=HABIT[kind],out:Grown={position:[],normal:[],uv:[],color:[],leaf:[]},tips:{at:V;dir:V}[]=[];let n=0;const roll=()=>hash(seed*131+n++,SEED[kind],7);
 const put=(p:V,m:V,u:number,v:number,c:V,l:number)=>{out.position.push(...p);out.normal.push(...m);out.uv.push(u,v);out.color.push(...c);out.leaf.push(l)};
 /** A bent tube through points, each with its own radius. The frame is carried along, so the bark never twists. */
 const tube=(pts:V[],rad:number[],sides:number,lobes=0)=>{
  let side:V=unit(cross(unit(add(pts[1],pts[0],-1)),Math.abs(pts[1][1]-pts[0][1])>.8*len(add(pts[1],pts[0],-1))?[1,0,0]:[0,1,0]));
  // Bark lies in tiles a sixth of a tree wide: whole ones around, so it closes on itself.
  const around=Math.max(1,Math.round(rad[0]*6.283/.16));let run=0;const along=pts.map((p,i)=>i?run+=len(add(p,pts[i-1],-1))/.16:0);
  const rings=pts.map((p,i)=>{const d=unit(add(pts[Math.min(pts.length-1,i+1)],pts[Math.max(0,i-1)],-1));side=unit(add(side,d,-dot(side,d)));const up=cross(d,side);
   return Array.from({length:sides+1},(_,k)=>{const a=k%sides/sides*6.28318,c=Math.cos(a),s=Math.sin(a),m:V=[side[0]*c+up[0]*s,side[1]*c+up[1]*s,side[2]*c+up[2]*s],r=rad[i]*(1+(lobes&&i<2?.3*(1-i*.6)*Math.sin(a*lobes+seed):0));return{p:add(p,m,r),m}})});
  for(let i=0;i<rings.length-1;i++)for(let k=0;k<sides;k++){const a=rings[i][k],b=rings[i][k+1],c=rings[i+1][k],d=rings[i+1][k+1];
   for(const[q,u,v]of[[a,k,i],[b,k+1,i],[c,k,i+1],[c,k,i+1],[b,k+1,i],[d,k+1,i+1]] as const)put(q.p,q.m,u/sides*around,along[v],mix(h.bark[0],h.bark[1],Math.min(1,Math.max(0,.25+q.p[1]*.6+(q.m[1])*.25))),0)}
 };
 const bend=(d:V,amount:number):V=>unit([d[0]+(roll()-.5)*amount*2,d[1]+(roll()-.5)*amount*1.2,d[2]+(roll()-.5)*amount*2]);
 const most=rich?2:1;
 const limb=(from:V,dir:V,length:number,r:number,level:number)=>{
  const steps=level===0?4:level===1?3:2,pts:V[]=[from],rad=[r];let d=dir,p=from;
  for(let i=1;i<=steps;i++){d=bend(d,h.wander*(level?1:.75));d=unit([d[0],d[1]-h.sag*(i/steps)*(level<2?1:.6),d[2]]);p=add(p,d,length/steps);pts.push(p);rad.push(r*(1-.48*i/steps))}
  tube(pts,rad,level===0?(rich?7:5):level===1?(rich?5:3):3);
  if(level>=most){tips.push({at:p,dir:d});tips.push({at:pts[steps-1],dir:d});return}
  // Side shoots leave partway along; the end forks in two or three.
  const shoots=level===0?2:1;for(let i=0;i<shoots;i++){const at=pts[1+Math.floor(roll()*(steps-1))+(level===0&&i?1:0)]??pts[steps-1],a=roll()*6.283,o:V=unit([d[0]*.5+Math.cos(a)*.75,d[1]*.5+.28+roll()*.3,d[2]*.5+Math.sin(a)*.75]);limb(at,o,length*h.shrink*(.75+roll()*.4),r*.42,level+1)}
  const forks=level===0?3:2;for(let i=0;i<forks;i++){const a=i/forks*6.283+roll()*1.6,o:V=unit([d[0]+Math.cos(a)*.62,d[1]*.8+.16+roll()*.22,d[2]+Math.sin(a)*.62]);limb(p,o,length*h.shrink*(.85+roll()*.35),r*.5,level+1)}
 };
 // The trunk leans a little and spreads into roots.
 const a0=roll()*6.283,tilt=.05+roll()*.12,top:V=[Math.cos(a0)*tilt*h.trunk*2,h.trunk,Math.sin(a0)*tilt*h.trunk*2],mid:V=[top[0]*.35,h.trunk*.45,top[2]*.35];
 tube([[0,-.07,0],[0,.012,0],[top[0]*.1,h.trunk*.17,top[2]*.1],mid,top],[h.girth*2.1,h.girth*1.62,h.girth*1.08,h.girth*.93,h.girth*.9],rich?11:7,5);
 for(let i=0;i<h.forks;i++){const a=a0+i/h.forks*6.283+(roll()-.5)*.8,k=.85+roll()*.4;limb(i%2?mix(mid,top,.72):top,unit([Math.cos(a)*h.spread,h.rise*k,Math.sin(a)*h.spread]),h.first*(.85+roll()*.35),h.girth*(.52+roll()*.14),0)}
 if(kind==='sycamore'||kind==='cottonwood')limb(top,unit([top[0]*.6,1.6,top[2]*.6]),h.first*1.35,h.girth*.66,0);
 // Leaves. Each spray hangs off a twig and faces out and up; those deep in the crown are dark, those on the rim catch the sky.
 const sprays=real?h.sprays*2:rich?h.sprays:h.sprays*2,size=h.card*(real?.74:rich?1:1.25),C=h.crown;
 const low=Math.min(...tips.map(t=>t.at[1])),high=Math.max(...tips.map(t=>t.at[1]));let cx=0,cz=0;for(const t of tips){cx+=t.at[0]/tips.length;cz+=t.at[2]/tips.length}
 // Deer and people keep the lowest leaves off: nothing hangs below the first fork.
 const least=h.trunk*1.05+size*1.75,headroom=(c:V):V=>[c[0],Math.max(least,c[1]),c[2]];
 for(const t of tips)for(let i=0;i<sprays;i++){
  const o:V=[roll()-.5,roll()-.42,roll()-.5],c=headroom(add(t.at,o,size*(real?2.6:rich?1.7:2.3))),rim:V=unit([(c[0]-cx)/C.rx,(c[1]-C.y+C.ry*.35)/C.ry,(c[2]-cz)/C.rx]),depth=Math.min(1,Math.hypot((c[0]-cx)/C.rx,(c[1]-C.y)/C.ry,(c[2]-cz)/C.rx));
  const face=unit(add(add(rim,t.dir,.35),[roll()-.5,roll()-.4,roll()-.5],2.1)),u=unit(cross(face,[roll()-.5,.35,roll()-.5])),v=cross(face,u),w=size*(.74+.5*roll());
  const light=Math.min(1,Math.max(0,.1+.5*depth*depth+.34*(c[1]-low)/(high-low||1)+(roll()-.5)*.34)),col=mix(h.leaf[0],h.leaf[1],light),warm=(roll()-.5)*.14,tint:V=[col[0]*(1+warm),col[1],col[2]*(1-warm)];
  // Lit as a soft mass with some face of its own, so a crown reads round and still glitters.
  const m=unit(add(rim,face,.55));for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])put([c[0]+(u[0]*a+v[0]*b)*w,c[1]+(u[1]*a+v[1]*b)*w,c[2]+(u[2]*a+v[2]*b)*w],m,a*.5+.5,b*.5+.5,tint,1);
 }
 return out;
}

export const LEAVES=256;
/** A spray of leaves on its twigs, as grey-and-alpha pixels. Oaks: many small stiff ovals. Sycamores: broad five-pointed hands. Willow and walnut: long blades. */
export function leafPixels(kind:Kind){
 const shape=LEAF[kind],oval=shape==='oval';
 const S=LEAVES,d=new Uint8Array(S*S*4);for(let i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=175;
 const dot=(x:number,y:number,v:number)=>{if(x<0||y<0||x>=S||y>=S)return;const i=(y*S+x)*4,t=Math.max(0,Math.min(255,v*255));d[i]=d[i+1]=d[i+2]=t;d[i+3]=255};
 const twig=(x0:number,y0:number,x1:number,y1:number,w:number)=>{const n=Math.ceil(Math.hypot(x1-x0,y1-y0)*2);for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;for(let a=-w;a<=w;a++)for(let b=-w;b<=w;b++)dot(Math.round(x+a),Math.round(y+b),.3)}};
 const leaf=(x:number,y:number,a:number,l:number,tone:number,k:number)=>{const c=Math.cos(a),s=Math.sin(a),r=Math.ceil(l*1.1);for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
  const u=(i*c+j*s)/l,v=(-i*s+j*c)/l;let edge:number;if(oval)edge=.46*Math.sqrt(Math.max(0,1-u*u))*(1+(kind==='oak'?.12:.34)*Math.sin(u*(kind==='oak'?19:13)+k));else if(shape==='lance')edge=Math.abs(v)<.17*(1-u*u)?1:-1;else if(shape==='heart')edge=u>-.6&&Math.abs(v)<.62*Math.sqrt(Math.max(0,(1-u)/1.6))?1:-1;else{const q=Math.hypot(u,v),g=Math.atan2(v,u);edge=q<.34+.62*Math.pow(Math.abs(Math.cos(g*1.25)),1.7)*(Math.abs(g)<2.5?1:.25)?1e9:-1}
  if(oval?Math.abs(v)>edge:edge<0)continue;const vein=Math.abs(v)<.045?1.14:1,curl=oval?1-.3*Math.abs(v)/.46:shape!=='hand'?1-.25*Math.abs(v):1-.16*Math.abs(Math.sin(Math.atan2(v,u)*2.5));dot(Math.round(x+i),Math.round(y+j),tone*vein*curl)}};
 const m=S/2,many=kind==='oak'?430:oval?230:shape==='lance'?170:shape==='heart'?130:84,shoots=oval?11:9;
 const ends=Array.from({length:shoots},(_,i)=>{const a=i/shoots*6.283+hash(i,1,411)*.6,r=m*(.6+.32*hash(i,2,411));return[m+Math.cos(a)*r,m+Math.sin(a)*r]});for(const[x,y]of ends)twig(m,m,x,y,1);
 for(let i=0;i<many;i++){const e=ends[i%shoots],t=Math.pow(hash(i,3,411),.6),j=(hash(i,4,411)-.5)*m*.34,x=m+(e[0]-m)*t,y=m+(e[1]-m)*t,a=Math.atan2(e[1]-m,e[0]-m),px=x-Math.sin(a)*j,py=y+Math.cos(a)*j,l=(kind==='oak'?4.6+hash(i,5,411)*2.6:oval?7+hash(i,5,411)*4:shape==='lance'?14+hash(i,5,411)*7:shape==='heart'?9+hash(i,5,411)*4:12+hash(i,5,411)*6),lim=m-l-2,q=Math.hypot(px-m,py-m),k=q>lim?lim/q:1;
  leaf(m+(px-m)*k,m+(py-m)*k,a+(hash(i,6,411)-.5)*2.4,l,.62+.38*hash(i,7,411)*(.6+.4*i/many),i)}
 return d;
}
/** Bark and light through leaves, for the plant shader. `p` is the place on the tree in its own units, `y` up. */
export const BARK=`float bh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float bn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z);}
// Oak: dark plates parted by upright cracks. Sycamore: smooth, pale, flaking in patches of cream, grey and olive.
vec3 bark(vec3 c,vec3 p,float pale){if(pale>.5){float a=bn(p*vec3(34.,17.,34.)),b=bn(p*vec3(80.,44.,80.)+9.);vec3 k=mix(vec3(.62,.6,.5),vec3(1.16,1.1,1.),smoothstep(.36,.52,a));k=mix(k,vec3(.52,.42,.29),smoothstep(.62,.7,b)*smoothstep(.55,.15,p.y));return c*k*(.92+.16*b);}
 vec3 q=p*vec3(105.,19.,105.);float n=bn(q+2.*bn(q*.4)),crack=1.-smoothstep(.0,.3,abs(n-.5)*2.),fine=bn(p*vec3(260.,90.,260.));return c*(.72+.62*n)*(1.-.62*crack)*(.82+.36*fine);}
`;
