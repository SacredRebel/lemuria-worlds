// The material library of the land and its buildings: tiling surfaces made here from shape. All of them are replaced by
// scanned photographs when scans.mjs can fetch them; these stand in without a network.
// Each one is built as a height field (stones, blades, grain, weave); colour, normal, roughness and occlusion all come
// from that same height, so they agree. Deterministic, original to this repository, any power-of-two size up to 8192.
// Two pictures per surface:   colour: rgb = colour around a middle of 0.5 (the material's own colour multiplies it), a = height
//                             relief: rg = normal, b = roughness around 0.5, a = occlusion
/** Order matters: the shaders pick a layer by its place in this list. `metres` is how wide one tile is on the land. */
export const SURFACES=[
 {id:'grass',metres:1.6,relief:.05},{id:'soil',metres:1.8,relief:.035},{id:'rock',metres:3,relief:.16},{id:'gravel',metres:1.1,relief:.022},
 {id:'plaster',metres:1.5,relief:.006},{id:'masonry',metres:2,relief:.03},{id:'timber',metres:1.83,relief:.004},{id:'cloth',metres:.27,relief:.0016},{id:'metal',metres:2,relief:.004},
 // Leaf litter and bark come from photographs (scans.mjs); without them a made surface stands in.
 {id:'litter',metres:1.5,relief:.03,like:'soil'},{id:'bark-oak',metres:1,relief:.03,like:'timber'},{id:'bark-pale',metres:1.2,relief:.01,like:'plaster'},
 // Sawn stone in courses, and boards with gaps between them.
 {id:'ashlar',metres:3,relief:.012,like:'masonry'},{id:'boards',metres:2,relief:.012,like:'timber'},
];
const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
const hash=(x,y,s)=>{let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(s|0,1274126177);h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>16,2246822519);return((h^h>>>13)>>>0)/4294967296};
const rng=s=>{let a=s>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
/** Smooth noise that repeats every `p` cells; u and v run 0 to 1 over the tile. */
function noise(u,v,p,s,q=p){const x=u*p,y=v*q,i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,a=f*f*f*(f*(f*6-15)+10),b=g*g*g*(g*(g*6-15)+10),w=(m,n)=>hash((m%p+p)%p,(n%q+q)%q,s);
 return mix(mix(w(i,j),w(i+1,j),a),mix(w(i,j+1),w(i+1,j+1),a),b)}
function fbm(u,v,p,s,oct,fall=.5){let a=0,k=1,t=0;for(let o=0;o<oct;o++){a+=noise(u,v,p<<o,s+o*17)*k;t+=k;k*=fall}return a/t}
/** Nearest two cell points: distance to the first, to the edge between them, and which cell. */
function cells(u,v,p,s,jit=.9){const x=u*p,y=v*p,i=Math.floor(x),j=Math.floor(y);let d1=9,d2=9,id=0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const m=((i+a)%p+p)%p,n=((j+b)%p+p)%p,dx=i+a+.5+(hash(m,n,s)-.5)*jit-x,dy=j+b+.5+(hash(m,n,s+1)-.5)*jit-y,d=Math.hypot(dx,dy);if(d<d1){d2=d1;d1=d;id=m*8192+n}else if(d<d2)d2=d}return[d1,d2-d1,id]}

/** Blank tile: height in tile-relief units, colour, roughness. */
const tile=n=>({n,h:new Float32Array(n*n),c:new Float32Array(n*n*3),r:new Float32Array(n*n)});
const each=(t,f)=>{const{n,h,c,r}=t;for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){const o=f((x+.5)/n,(y+.5)/n,x,y);h[i]=o[0];c[i*3]=o[1];c[i*3+1]=o[2];c[i*3+2]=o[3];r[i]=o[4]}return t};
/** Lays bent ribbons (blades, straw, twigs) over a tile, each one above what it covers. Sizes are shares of the tile. */
function strokes(t,count,seed,make){const{n,h,c,r}=t,R=rng(seed);
 for(let k=0;k<count;k++){const q=make(R,k),steps=Math.max(3,Math.ceil(q.len*n*1.3));let x=R(),y=R(),a=q.angle;
  for(let i=0;i<=steps;i++){const s=i/steps,w=q.width*n*(q.taper?Math.sin(Math.PI*Math.min(1,s*.86+.12)):1),lift=q.base+q.lift*Math.sin(Math.PI*Math.min(1,s*1.05)),cx=x*n,cy=y*n,b=Math.max(.6,w),nx=-Math.sin(a),ny=Math.cos(a);
   for(let e=-Math.ceil(b);e<=Math.ceil(b);e++)for(let g=0;g<2;g++){const px=Math.floor(cx+nx*e+g*Math.cos(a)*.5),py=Math.floor(cy+ny*e+g*Math.sin(a)*.5),o=e/(b+.01);if(Math.abs(o)>1)continue;const j=((py%n+n)%n)*n+(px%n+n)%n,z=lift+q.round*Math.sqrt(1-o*o);
    if(z>h[j]){h[j]=z;const v=.86+.14*(1-Math.abs(o))+(Math.abs(o)<.18?q.vein:0);c[j*3]=q.c[0]*v;c[j*3+1]=q.c[1]*v;c[j*3+2]=q.c[2]*v;r[j]=q.rough}}
   a+=q.bend/steps+(R()-.5)*.02;x+=Math.cos(a)*q.len/steps;y+=Math.sin(a)*q.len/steps}}
 return t}
/** Rounded stones, big ones sunk deeper, laid over a tile. */
function stones(t,count,seed,size,tint){const{n,h,c,r}=t,R=rng(seed);
 for(let k=0;k<count;k++){const s=size(R)*n,cx=R()*n,cy=R()*n,sq=.62+R()*.38,rot=R()*3.14,co=Math.cos(rot),si=Math.sin(rot),q=tint(R),id=k*7+seed,b=Math.ceil(s),top=(.35+R()*.4)*Math.min(1,s/n*22),flat=.35+R()*.5;
  for(let y=-b;y<=b;y++)for(let x=-b;x<=b;x++){let u=(x*co+y*si)/s,v=(-x*si+y*co)/s/sq;const a=Math.atan2(v,u),wob=1-.16*Math.sin(a*3+id)-.1*Math.sin(a*5+id*2.1)-.05*Math.sin(a*9+id),d=Math.hypot(u,v)/wob;if(d>=1)continue;
   const j=((Math.floor(cy)+y)%n+n)%n*n+((Math.floor(cx)+x)%n+n)%n,U=((cx+x)/n%1+1)%1,V=((cy+y)/n%1+1)%1,g=fbm(U,V,64,id%97,3),z=h[j]*.25+top*Math.pow(1-Math.pow(d,2.6),flat)+(g-.5)*.07;
   if(z>h[j]){h[j]=z;const w=.8+.4*g-(hash(Math.floor(U*n/2),Math.floor(V*n/2),id)>.93?.12:0);c[j*3]=q[0]*w;c[j*3+1]=q[1]*w;c[j*3+2]=q[2]*w;r[j]=.8+.1*g}}}
 return t}

const MAKE={
 // Trodden sward seen from above: thatch, dead straw, then living blades of mixed length.
 grass(n){const t=each(tile(n),(u,v)=>{const a=fbm(u,v,6,3,6),b=fbm(u,v,48,9,4);return[.1*a+.05*b,.36+.16*b,.31+.13*b,.2+.08*b,.95]});
  strokes(t,5200,11,R=>{const d=.75+R()*.6;return{len:.05+R()*.07,width:.0011+R()*.0008,angle:R()*6.28,bend:(R()-.5)*1.4,base:.06+R()*.16,lift:.1,round:.03,vein:0,taper:false,rough:.85,c:[.78*d,.66*d,.42*d]}});
  strokes(t,15000,23,(R,k)=>{const up=k/15000,d=.5+up*.62+R()*.2,dry=R()<.16;return{len:.035+R()*.085,width:.0014+R()*.0017,angle:R()*6.28,bend:(R()-.5)*1.9,base:.12+up*.5,lift:.16+R()*.14,round:.045,vein:.1,taper:true,rough:.62+R()*.1,c:dry?[.8*d,.7*d,.4*d]:[.5*d,.6*d,.25*d]}});return t},
 soil(n){const t=each(tile(n),(u,v)=>{const a=fbm(u,v,5,31,8,.56),b=fbm(u,v,40,5,5,.6),[d,e]=cells(u,v,22,71),crumb=(1-smooth(0,.8,d))*.05,crack=smooth(.05,0,e)*smooth(.56,.7,fbm(u,v,4,77,3))*.09,k=.72+.5*(a*.5+b*.5);return[.06+.2*a+.12*b+crumb-crack,.58*k,.49*k,.39*k,.94]});
  stones(t,1500,41,R=>.002+Math.pow(R(),6)*.022,R=>{const k=.42+R()*.4;return[k*1.04,k*.98,k*.88]});
  return strokes(t,420,43,R=>{const d=.6+R()*.6;return{len:.02+R()*.06,width:.0009+R()*.0012,angle:R()*6.28,bend:(R()-.5),base:.3,lift:.08,round:.03,vein:0,taper:false,rough:.85,c:[.72*d,.6*d,.4*d]}})},
 // Weathered sandstone: folded relief, thin beds that break along steps, a few real fractures, lichen.
 rock(n){return each(tile(n),(u,v)=>{const w1=fbm(u,v,3,51,5)-.5,w2=fbm(u,v,3,57,5)-.5,W=x=>((x%1)+1)%1,U=W(u+w1*.22),V=W(v+w2*.22);let ridge=0,k=1,sum=0;for(let o=0;o<7;o++){const r=1-Math.abs(2*noise(U,V,4<<o,401+o*7)-1);ridge+=r*r*k;sum+=k;k*=.52}ridge/=sum;
   const bed=v*9+w1*3.2+w2*1.1,st=bed-Math.floor(bed),step=smooth(0,.16,st)*(1-st*.55),lay=hash(Math.floor(bed)%9,2,63),[,e]=cells(W(u+w2*.3),W(v*1+w1*.3),3,61),cut=smooth(.035,0,e)*smooth(.42,.6,fbm(u,v,3,65,3)),grit=fbm(u,v,150,67,3,.7),big=fbm(u,v,2,69,4);
   const h=.1+big*.34+ridge*.34+step*.13+grit*.05-cut*.22,li=smooth(.6,.68,fbm(u,v,7,73,6))*smooth(.3,.5,h),q=.62+.34*ridge+.14*lay+.16*(grit-.5)-cut*.3,l=.9+.2*noise(u,v,90,75);return[h,mix(.55*q,.5*l*.8,li*.55),mix(.5*q,.51*l*.8,li*.55),mix(.42*q,.4*l*.8,li*.55),.88+.08*li]})},
 gravel(n){const t=each(tile(n),(u,v)=>{const b=fbm(u,v,30,81,6,.6);return[.12*b,.42+.14*b,.37+.13*b,.29+.1*b,.96]});return stones(t,9500,83,R=>.0035+Math.pow(R(),2.4)*.0135,R=>{const k=.4+R()*.36,w=R();return[k*(1.02+.1*w),k,k*(.92-.12*w)]})},
 // Lime plaster put on by hand: slow waves, trowel passes, fine sand.
 plaster(n){const t=each(tile(n),(u,v)=>{const a=fbm(u,v,3,91,4),b=noise(u,v,7,93,3),s=fbm(u,v,140,95,4,.7),p=smooth(.7,.82,fbm(u,v,70,97,4,.6))*.12,k=.93+.1*a+.06*(s-.5)-p*.05;return[.34+.34*a+.1*b+.16*s-p,.5*k,.497*k,.488*k,.86+.08*s]}),{h,c}=t;
  const R=rng(99);for(let k=0;k<130;k++){const cx=R()*n,cy=R()*n,l=(.05+R()*.14)*n,w=(.012+R()*.02)*n,a=(R()-.5)*1.3+(R()>.5?1.57:0),up=(R()-.45)*.13,co=Math.cos(a),si=Math.sin(a);for(let y=-w;y<=w;y+=1)for(let x=-l;x<=l;x+=1){const px=Math.floor(cx+x*co-(y+x*x/l*.18)*si),py=Math.floor(cy+x*si+(y+x*x/l*.18)*co),j=(py%n+n)%n*n+(px%n+n)%n,f=(1-Math.pow(Math.abs(x)/l,3))*(1-Math.pow(Math.abs(y)/w,2));h[j]+=up*f*.12;c[j*3]*=1+up*f*.012}}return t},
 // Coursed rubble: stones of uneven length in rows, worn arrises, recessed lime joints.
 masonry(n){const rows=[];let y=0,k=0;while(y<1){let q=.085+hash(k,1,101)*.09;if(1-y-q<.08)q=1-y;const xs=[];let x=0,i=0;while(x<1){let w=.11+hash(k,i,103)*.24;if(1-x-w<.1)w=1-x;xs.push([x,w]);x+=w;i++}rows.push([y,q,xs,hash(k,5,107)]);y+=q;k++}
  return each(tile(n),(u,v)=>{const U0=u+(fbm(u,v,9,109,4)-.5)*.016,V0=((v+(fbm(u,v,9,113,4)-.5)*.014)%1+1)%1;let ri=rows.findIndex(r=>V0<r[0]+r[1]);if(ri<0)ri=rows.length-1;const[ry,rh,xs,off]=rows[ri],U=((U0+off)%1+1)%1;let ci=xs.findIndex(q=>U<q[0]+q[1]);if(ci<0)ci=xs.length-1;const[x0,w]=xs[ci],ex=Math.min(U-x0,x0+w-U),ey=Math.min(V0-ry,ry+rh-V0),r0=.012,edge=ex<r0&&ey<r0?r0-Math.hypot(r0-ex,r0-ey):Math.min(ex,ey),in1=smooth(.0035,.014,edge),id=ri*31+ci,g=fbm(u,v,14,115+id%7,7,.57),s=fbm(u,v,110,121,3,.6),tilt=(hash(id,2,127)-.5)*(U-x0-w/2)/w*.3,chip=smooth(.66,.74,g)*.12;
   const h=mix(.16+.12*s,.52+hash(id,1,125)*.2+tilt+g*.24-chip,in1),k=mix(.98,.66+hash(id,4,131)*.42,in1)*(.84+.3*g),warm=hash(id,6,133)*in1;return[h,.51*k*(1+.05*warm),.5*k,.47*k*(1-.12*warm),mix(.95,.84,in1)]})},
 // Boards along v: annual rings cut lengthwise, knots, fine fibre, a dark gap between boards.
 timber(n){const B=6;return each(tile(n),(u,v)=>{const b=Math.min(B-1,Math.floor(u*B)),f=u*B-b,s=b*13+151;let px=f+(noise(u,v,2,s+1)-.5)*.35;const ky=hash(b,1,157),kx=.25+hash(b,2,157)*.5;let dv=v-ky;dv-=Math.round(dv);const dx=f-kx,kd=Math.hypot(dx*1.15,dv*9),knot=hash(b,3,157)>.35?Math.exp(-kd*kd*22):0;px+=dx*Math.exp(-kd*kd*4)*.9*(hash(b,3,157)>.35?1:0);
   const ring=px*7+(noise(u,v,3,s+3,2)-.5)*2.6+hash(b,4,157)*9,q=ring-Math.floor(ring),late=smooth(.45,.93,q)*(1-smooth(.95,1,q)),fibre=noise(u,v,n>1024?420:260,s+5,14),pore=smooth(.8,.92,noise(u,v,300,s+7,26)),gap=smooth(.022,.006,Math.min(f,1-f)),tone=.88+hash(b,5,157)*.24,k=tone*(1.06-.24*late+.13*(fibre-.5)-.12*pore)*(1-.5*knot);
   return[(.62+.14*late+.12*fibre-.16*pore)*(1-gap)+.02*gap,.52*k*(1-.75*gap),.49*k*(1-.75*gap)*(1-.06*late),.45*k*(1-.78*gap)*(1-.12*late),.66+.12*fibre-.05*late]})},
 // Plain weave with slubs.
 cloth(n){const T=44;return each(tile(n),(u,v)=>{const wu=u+(noise(u,v,8,171)-.5)*.004,wv=v+(noise(u,v,8,173)-.5)*.004,x=wu*T,y=wv*T,i=Math.floor(x),j=Math.floor(y),a=x-i-.5,b=y-j-.5,over=(i+j&1)===0,sw=.42+.12*noise(u,v,11,177,T),sh=.42+.12*noise(u,v,T,179,11),A=Math.abs(b)<sh?Math.sqrt(1-(b/sh)**2)*(.55+(over?.4:-.1)*Math.cos(a*3.14)):0,C=Math.abs(a)<sw?Math.sqrt(1-(a/sw)**2)*(.55+(over?-.1:.4)*Math.cos(b*3.14)):0,h=Math.max(A,C),fz=fbm(u,v,160,181,3,.7),k=.62+.42*h+.12*(fz-.5);return[h*.85+fz*.1,.5*k,.498*k,.49*k,clamp(.84+.08*(1-h)+.06*(fz-.5),.78,.96)]})},
 // Standing seam sheet, one tile = four pans; slight oil-canning, rain marks along v.
 metal(n){const P=4;return each(tile(n),(u,v)=>{const x=u*P,f=Math.abs(x-Math.round(x))/P*1.8,seam=smooth(.017,.011,f),soft=fbm(u,v,3,191,3),run=noise(u,v,90,193,3),d=fbm(u,v,24,195,5),k=.9+.12*run+.12*(d-.5)-.25*smooth(.03,.016,f)*(1-seam);return[.12*soft+seam*.86,.5*k,.5*k,.5*k,.44+.22*d+.1*run]})},
};

/** What only shows from a hand's breadth away, added above 1024 pixels down to the size of a pixel: mineral grain with small pits, or
 * wood fibre with pores. [height, colour, stretch along v]. Grass, gravel, cloth and metal already have edges that sharp. */
const FINE={rock:[.075,.34,1],masonry:[.06,.3,1],timber:[.12,.2,22],plaster:[.05,.12,1],soil:[.05,.26,1]};
function fine(t,[lift,tone,long]){const{n,h,c}=t,ps=[];for(let p=512;p<=n/3;p*=2)ps.push(p);if(!ps.length)return t;const w=ps.map((_,i)=>.8**i),sum=w.reduce((a,b)=>a+b),pits=Math.floor(n/14);
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){const u=(x+.5)/n,v=(y+.5)/n;let g=0;for(let k=0;k<ps.length;k++)g+=(noise(u,v,ps[k],211+k,Math.max(8,Math.round(ps[k]/long)))-.5)*w[k];g=g/sum*1.7;
  const[d]=long===1?cells(u,v,pits,223,.8):[1],pit=d<.3?(1-d/.3)*(hash(Math.floor(u*pits),Math.floor(v*pits),227)*.7):0;
  h[i]+=lift*(g-pit*.7);const k=1+tone*(g-pit*.6);c[i*3]*=k;c[i*3+1]*=k;c[i*3+2]*=k}
 return t}

/** Box blur that wraps, two passes each way: enough for occlusion. */
function blur(src,n,rad){let a=src,b=new Float32Array(n*n);const w=2*rad+1;for(let pass=0;pass<2;pass++){for(let y=0;y<n;y++){const o=y*n;let s=0;for(let k=-rad;k<=rad;k++)s+=a[o+(k+n)%n];for(let x=0;x<n;x++){b[o+x]=s/w;s+=a[o+(x+rad+1)%n]-a[o+(x-rad+n)%n]}}
  const c=pass?a:new Float32Array(n*n),s=new Float64Array(n);for(let k=-rad;k<=rad;k++){const o=((k+n)%n)*n;for(let x=0;x<n;x++)s[x]+=b[o+x]}for(let y=0;y<n;y++){const o=y*n,p=((y+rad+1)%n)*n,q=((y-rad+n)%n)*n;for(let x=0;x<n;x++){c[o+x]=s[x]/w;s[x]+=b[p+x]-b[q+x]}}a=c}return a}

/** One surface at `n` pixels: colour and relief as RGBA bytes. */
export function surface(id,n){
 const spec=SURFACES.find(s=>s.id===id),of=spec.like??id,t=FINE[of]?fine(MAKE[of](n),FINE[of]):MAKE[of](n),{h,c,r}=t,N=n*n,colour=new Uint8Array(N*4),relief=new Uint8Array(N*4),b8=v=>v<=0?0:v>=1?255:Math.round(v*255);
 let lo=Infinity,hi=-Infinity;const m=[0,0,0];let mr=0;for(let i=0;i<N;i++){const v=h[i];if(v<lo)lo=v;if(v>hi)hi=v;m[0]+=c[i*3];m[1]+=c[i*3+1];m[2]+=c[i*3+2];mr+=r[i]}
 // Occlusion at two scales: how far a point lies under the ground around it.
 const near=blur(h,n,Math.max(1,Math.round(n*.004))),wide=blur(h,n,Math.max(2,Math.round(n*.018))),span=hi-lo||1,mean=(m[0]+m[1]+m[2])/3/N,k=spec.relief/span/spec.metres*n;
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){
  // Colour keeps its hue but its middle is 0.5 on every channel's shared mean.
  for(let q=0;q<3;q++)colour[i*4+q]=b8(Math.pow(clamp(c[i*3+q]/mean*.2140),1/2.2));// linear .214 is sRGB .5
  colour[i*4+3]=b8((h[i]-lo)/span);
  const L=h[y*n+(x+n-1)%n],Rr=h[y*n+(x+1)%n],U=h[((y+n-1)%n)*n+x],D=h[((y+1)%n)*n+x],dx=(L-Rr)*k*.5,dy=(U-D)*k*.5,l=Math.hypot(dx,dy,1);
  relief[i*4]=b8(dx/l*.5+.5);relief[i*4+1]=b8(dy/l*.5+.5);relief[i*4+2]=b8(clamp(r[i]-mr/N+.5));
  relief[i*4+3]=b8(clamp(1-Math.max(0,(near[i]-h[i])/span)*2.1-Math.max(0,(wide[i]-h[i])/span)*1.5,.12,1))}
 return{colour,relief,roughness:mr/N};
}
