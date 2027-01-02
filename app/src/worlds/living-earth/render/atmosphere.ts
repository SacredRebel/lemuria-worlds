// One physical model of the air for the whole picture: the sky's colour, the sun's colour on the ground, the light the sky
// sends into shade and the haze over distance all come from the same scattering, so they always agree.
// Rayleigh, Mie and ozone coefficients: Hillaire, "A Scalable and Production Ready Sky and Atmosphere Rendering Technique"
// (EGSR 2020). Single scattering, plus a small even term for light scattered more than once. Pure: no React, no three.js.
export type V=readonly[number,number,number];
export const AIR={ground:6360,top:6460,rayleigh:[5.802e-3,13.558e-3,33.1e-3] as V,rayleighH:8,mie:3.996e-3,mieTake:4.44e-3,mieH:1.2,ozone:[.65e-3,1.881e-3,.085e-3] as V,g:.8,
 /** Sunlight above the air, in the picture's own units (about 3 reaches the ground at noon). */sun:3.7,
 /** Share of light that scatters again and arrives from everywhere: most for blue, which is what keeps a clear horizon pale. */again:[.93,1.17,1.62] as V};
const SUN_STEPS=8,VIEW_STEPS=24;
type Dir={x:number;y:number;z:number};
/** Way to the top of the air from height h (km), and whether the ground is in between. */
function reach(h:number,mu:number){const r=AIR.ground+h,b=r*mu,d=b*b-r*r+AIR.top**2,g=b*b-r*r+AIR.ground**2;return{far:-b+Math.sqrt(Math.max(0,d)),ground:mu<0&&g>0?-b-Math.sqrt(g):-1}}
function thick(h:number,haze:number):[number,number,number,number]{const r=Math.exp(-h/AIR.rayleighH),m=Math.exp(-h/AIR.mieH)*haze,o=Math.max(0,1-Math.abs(h-25)/15);return[r,m,o,0]}
/** What is left of sunlight at height h when the sun stands at height `mu` (sine). */
export function sunThrough(h:number,mu:number,haze=1):[number,number,number]{
 const{far,ground}=reach(h,mu);if(ground>0)return[0,0,0];const ds=far/SUN_STEPS;let R=0,M=0,O=0;const r0=AIR.ground+h;
 for(let i=0;i<SUN_STEPS;i++){const t=(i+.5)*ds,y=Math.sqrt(r0*r0+t*t+2*r0*t*mu)-AIR.ground,q=thick(y,haze);R+=q[0]*ds;M+=q[1]*ds;O+=q[2]*ds}
 return[0,1,2].map(k=>Math.exp(-(AIR.rayleigh[k]*R+AIR.mieTake*M+AIR.ozone[k]*O))) as[number,number,number];
}
const phaseR=(c:number)=>3/(16*Math.PI)*(1+c*c),phaseM=(c:number,g=AIR.g)=>{const k=3/(8*Math.PI)*(1-g*g)/(2+g*g);return k*(1+c*c)/Math.pow(1+g*g-2*g*c,1.5)};
/** Light arriving from direction `d` (unit) with the sun at `s`. Below the horizon it looks along the horizon. */
export function skyLight(d:Dir,s:Dir,haze=1):[number,number,number]{
 const mu=Math.max(d.y,.002),h0=.2,{far}=reach(h0,mu),c=d.x*s.x+d.y*s.y+d.z*s.z,pr=phaseR(c),pm=phaseM(c),r0=AIR.ground+h0,out:[number,number,number]=[0,0,0];let R=0,M=0,O=0;
 for(let i=0;i<VIEW_STEPS;i++){
  // Steps are short near the eye, where the air is thick.
  const a=(i/VIEW_STEPS)**2*far,b=((i+1)/VIEW_STEPS)**2*far,t=(a+b)/2,w=b-a,r=Math.sqrt(r0*r0+t*t+2*r0*t*mu),y=r-AIR.ground,q=thick(y,haze);R+=q[0]*w;M+=q[1]*w;O+=q[2]*w;
  const nx=(d.x*t)/r,ny=(r0+mu*t)/r,nz=(d.z*t)/r,at=sunThrough(y,nx*s.x+ny*s.y+nz*s.z,haze),low=sunThrough(y,Math.max(.03,s.y+.08),haze),even=Math.min(1,Math.max(0,(s.y+.16)/.26))/(4*Math.PI);
  for(let k=0;k<3;k++){const T=Math.exp(-(AIR.rayleigh[k]*R+AIR.mieTake*M+AIR.ozone[k]*O)),sr=AIR.rayleigh[k]*q[0],sm=AIR.mie*q[1];out[k]+=T*w*(at[k]*(sr*pr+sm*pm)+low[k]*(sr+sm)*even*AIR.again[k])}
 }
 return out.map(v=>v*AIR.sun) as[number,number,number];
}

/** Nine numbers a colour that hold soft light from every side (order 2 spherical harmonics, three.js LightProbe order). */
export type Soft=[number,number,number][];
const basis=(x:number,y:number,z:number)=>[.282095,.488603*y,.488603*z,.488603*x,1.092548*x*y,1.092548*y*z,.315392*(3*z*z-1),1.092548*x*z,.546274*(x*x-y*y)];
export type Daylight={/** Direct sunlight on a surface facing the sun. */sun:[number,number,number];/** From everywhere, for shade. */soft:Soft;/** On level open ground, from the sky alone. */sky:[number,number,number];/** Average brightness of a mid-grey world, for the eye to settle on. */level:number};
export type Weather={cloud:number;rain:number};
/** The open sky, greyed and evened out by cloud. `night` is light added where the model has none (moon, stars, airglow). */
/** How much light one metre of morning mist takes, a share: thickest about sunrise, after a still and clear night, gone by mid-morning. Never in the evening. */
export function mistAt(hour:number,sunY:number,wind:number,cloud:number):number{
 if(hour<3||hour>11)return 0;const rise=Math.min(1,Math.max(0,(sunY+.3)/.3)),burn=Math.min(1,Math.max(0,(.42-sunY)/.34));
 return .011*rise*burn*burn*Math.max(0,1-wind*1.25)*(1-.55*cloud);
}
export function daylight(s:Dir,w:Weather,night:readonly[number,number,number],earth:readonly[number,number,number],haze=1):Daylight{
 const over=Math.min(1,Math.max(w.rain*1.25,w.cloud*.45)),mu=Math.max(s.y,-.03),seen=Math.min(1,Math.max(0,(s.y+.03)/.05)),sun=sunThrough(.2,Math.max(.004,mu),haze).map(v=>v*AIR.sun*seen*(1-over*.86)) as[number,number,number];
 const soft:Soft=Array.from({length:9},()=>[0,0,0]),sky:[number,number,number]=[0,0,0],rows:{d:[number,number,number];w:number;c:number[]}[]=[];let grey=0;
 // Even points on a ball (golden spiral).
 const N=96;for(let i=0;i<N;i++){const y=1-(i+.5)*2/N,r=Math.sqrt(1-y*y),a=i*2.399963,d:[number,number,number]=[Math.cos(a)*r,y,Math.sin(a)*r];if(y<=0)continue;const c=skyLight({x:d[0],y,z:d[2]},s,haze).map((v,k)=>v+night[k]);rows.push({d,w:4*Math.PI/N,c});for(let k=0;k<3;k++)sky[k]+=c[k]*y*4*Math.PI/N}
 // Cloud takes sunlight, spreads it and hands part of it down as grey.
 const spread=AIR.sun*Math.max(0,s.y)*.42*over/Math.PI;grey=(sky[0]*.25+sky[1]*.55+sky[2]*.2)/Math.PI;
 for(let k=0;k<3;k++)sky[k]=0;for(const q of rows){q.c=q.c.map((v,k)=>v*(1-over*.75)+(grey*over*.55+spread)*[.97,1,1.03][k]);for(let k=0;k<3;k++)sky[k]+=q.c[k]*q.d[1]*q.w}
 const up=sun.map((v,k)=>(v*Math.max(0,s.y)+sky[k])*earth[k]/Math.PI);
 const put=(d:readonly number[],c:readonly number[],q:number)=>{const b=basis(d[0],d[1],d[2]);for(let i=0;i<9;i++)for(let k=0;k<3;k++)soft[i][k]+=c[k]*b[i]*q};
 for(const q of rows){put(q.d,q.c,q.w);put([q.d[0],-q.d[1],q.d[2]],up,q.w)}
 const lum=(c:readonly number[])=>c[0]*.2126+c[1]*.7152+c[2]*.0722;
 return{sun,soft,sky,level:(lum(sun)*Math.max(0,s.y)*.8+lum(sky))*.18/Math.PI};
}
/** How far the eye may open indoors, over its setting for the open air: wide by day, little at night, so that night stays night. It changes
 * over the half hour round sunrise and sunset; a step there would make the picture jump. */
export const openTo=(sunY:number)=>{const t=Math.min(1,Math.max(0,(sunY+.02)/.12));return 1.9+5.6*t*t*(3-2*t)};
/** How far the eye opens. 1 at midday; it opens in the evening but never enough to make night look like day. */
export const exposureFor=(level:number,noon=.215)=>Math.min(24,Math.max(.85,Math.pow(noon/Math.max(1e-4,level),.72)));

const f=(v:number)=>v.toFixed(8),vec=(v:V)=>`vec3(${v.map(f).join()})`;
/** The same model as shader text: `skyLight(dir)` with uniforms uSun and uHaze. Drawn into a small picture, not per pixel of the screen. */
export const SKY_GLSL=`const float RG=${f(AIR.ground)},RT=${f(AIR.top)};const vec3 BR=${vec(AIR.rayleigh)},BO=${vec(AIR.ozone)};const float BM=${f(AIR.mie)},BT=${f(AIR.mieTake)};
vec3 thickAt(float h,float haze){return vec3(exp(-h/${f(AIR.rayleighH)}),exp(-h/${f(AIR.mieH)})*haze,max(0.,1.-abs(h-25.)/15.));}
vec3 sunThrough(float h,float mu,float haze){float r=RG+h,b=r*mu;if(mu<0.&&b*b-r*r+RG*RG>0.)return vec3(0.);float ds=(-b+sqrt(max(0.,b*b-r*r+RT*RT)))/${f(SUN_STEPS)};vec3 q=vec3(0.);for(int i=0;i<${SUN_STEPS};i++){float t=(float(i)+.5)*ds;q+=thickAt(sqrt(r*r+t*t+2.*r*t*mu)-RG,haze)*ds;}return exp(-(BR*q.x+BT*q.y+BO*q.z));}
vec3 skyLight(vec3 d,vec3 s,float haze){float mu=max(d.y,.002),r0=RG+.2,b=r0*mu,far=-b+sqrt(b*b-r0*r0+RT*RT),c=dot(d,s),g=${f(AIR.g)};float pr=.0596831*(1.+c*c),pm=.1193662*(1.-g*g)/(2.+g*g)*(1.+c*c)/pow(1.+g*g-2.*g*c,1.5);
 vec3 even=${vec(AIR.again)}*clamp((s.y+.16)/.26,0.,1.)*.0795775;vec3 q=vec3(0.),o=vec3(0.);
 for(int i=0;i<${VIEW_STEPS};i++){float a=float(i)/${f(VIEW_STEPS)},e=float(i+1)/${f(VIEW_STEPS)};a*=a*far;e*=e*far;float t=(a+e)*.5,w=e-a,r=sqrt(r0*r0+t*t+2.*r0*t*mu),h=r-RG;vec3 k=thickAt(h,haze);q+=k*w;vec3 n=vec3(d.x*t,r0+mu*t,d.z*t)/r;
  vec3 T=exp(-(BR*q.x+BT*q.y+BO*q.z)),sr=BR*k.x;float sm=BM*k.y;o+=T*w*(sunThrough(h,dot(n,s),haze)*(sr*pr+sm*pm)+sunThrough(h,max(.03,s.y+.08),haze)*(sr+sm)*even);}
 return o*${f(AIR.sun)};}
`;
/** Where a direction lies in the sky picture, and back. Rows crowd together at the horizon, where the colour changes fastest. */
export const SKY_MAP=`vec2 skyUV(vec3 d){float e=asin(clamp(d.y,-1.,1.))/1.5707963;return vec2(atan(d.z,d.x)*.1591549+.5,.5+.5*sign(e)*sqrt(abs(e)));}
vec3 skyDir(vec2 u){float a=(u.x-.5)*6.2831853,k=u.y*2.-1.,e=sign(k)*k*k*1.5707963;return vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e));}
`;

/** Broad shadow over the local scene from the same two low frequencies as
 * Daylight's cloud layer. Sample halfway through the cloud along the sun ray.
 * Fine scattering stays in the sky shader. No GPU readback or network clock. */
export function cloudTransmission(s:Dir,time:number,cover:number){
 if(s.y<=.05||cover<=0)return 1;
 const fract=(n:number)=>n-Math.floor(n),ease=(f:number)=>f*f*(3-2*f);
 const noise=(x:number,z:number)=>{
  const i=Math.floor(x),j=Math.floor(z),u=ease(x-i),v=ease(z-j);
  const h=(a:number,b:number)=>{
   const p=fract(a*.1031),q=fract(b*.103);
   const k=p*(q+33.33)+q*(p+33.33);
   return fract((p+q+2*k)*(p+k));
  };
  return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v;
 };
 const ray=2.05*.42/s.y,x=s.x*ray+time*.0022,z=s.z*ray+time*.0008;
 const density=noise(x*.8+3,z*.8+3)*.62+noise(x*1.9+9,z*1.9+9)*.38;
 const depth=Math.max(0,density-(.66-.42*cover)-.08);
 return Math.exp(-1.8*depth*cover*ease(Math.min(1,(s.y-.05)/.18)));
}
