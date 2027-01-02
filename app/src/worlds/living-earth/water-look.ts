// How the pond looks: the shader text and the shapes of fish and reeds, as plain strings and numbers, so they can be drawn
// and checked without the app. Water.tsx puts them on the land. No picture files.
import {SKY_MAP} from './render/atmosphere';
import {hash,patch} from './scatter';
import {depthAt,RINGS,shore,type Water} from './water';

export const WATER_NOISE=`float wh(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1.,0.)),f.x),mix(wh(i+vec2(0.,1.)),wh(i+vec2(1.,1.)),f.x),f.y);}
float wf(vec2 p){return wn(p)*.55+wn(p*2.07+5.3)*.29+wn(p*4.3+1.7)*.16;}
// Sunlight gathered by ripples: thin bright lines where two drifting fields fold together.
float caustic(vec2 p,float t){vec2 q=p+.35*vec2(wn(p*.9+t*.21),wn(p*.9+7.-t*.18));float a=1.-abs(2.*wn(q*1.7+vec2(t*.32,-t*.21))-1.),b=1.-abs(2.*wn(q*2.3+vec2(-t*.27,t*.3)+4.)-1.);return pow(a*b,3.)*2.4+pow(a,9.)*.5;}
`;
/** What light is left after a way through this water, metres. Red goes first; a living pond is green, not blue. */
export const CLEAR=`const vec3 TAKE=vec3(.52,.2,.31),GIVE=vec3(.032,.088,.062);\n`;

// Two long gravity waves on the existing depth mesh. k in radians/m, omega²=g|k|.
// Carry the same phase gradient into the reflection and refraction normals.
export const SWELL_VERT=`attribute float deep;
uniform float uTime,uWind;
varying vec3 vP;
varying float vDeep;
varying vec2 vSwell;
void wave(vec2 k,float height){
 float phase=dot(k,vP.xz)-sqrt(9.81*length(k))*uTime;
 vP.y+=height*sin(phase);
 vSwell+=height*cos(phase)*k;
}
void main(){
 vP=(modelMatrix*vec4(position,1.)).xyz;
 vDeep=deep;
 vSwell=vec2(0.);
 float strength=smoothstep(.15,1.3,deep)*clamp(uWind,0.,1.);
 wave(vec2(.31,.12),strength*.048);
 wave(vec2(.18,-.43),strength*.024);
 gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`;
export const WATER_VERT=`attribute float deep;varying vec3 vP;varying float vDeep;
void main(){vP=(modelMatrix*vec4(position,1.)).xyz;vDeep=deep;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
/** `real`: mirrors the physical sky picture; `glass`: and the land itself (render/Mirror.tsx). */
export const waterFrag=(real:boolean,glass:boolean,swell=false)=>`${swell?'varying vec2 vSwell;':''}${real?'uniform sampler2D uSky;\n'+SKY_MAP:''}${glass?'uniform sampler2D uGlass;uniform mat4 uGlassAt;uniform float uGlassOn;':''}uniform vec3 top,low,glow,lit,sun,fogTint;uniform float uTime,uNow,uWind,uRain,uCloud,uDay,fogNear,fogFar;uniform vec4 uRings[${RINGS}];varying vec3 vP;varying float vDeep;
${WATER_NOISE}${CLEAR}
// The slope of the surface: long swell, wind ripples and fine chop, each let go before it is too small to draw.
vec2 slope(vec2 p,float away){
 float t=uTime,w=.25+uWind;vec2 s=vec2(0.);
 s+=.016*w*vec2(cos(p.x*.55+p.y*.21+t*1.1),cos(p.y*.62-p.x*.17+t*.9));
 for(int i=0;i<3;i++){float k=i==0?1.1:i==1?3.1:8.3,a=i==0?.05:i==1?.075:.06,keep=1.-smoothstep(26./k*2.2,95./k*2.2,away);if(keep<=0.)continue;
  vec2 q=p*k+vec2(t*(.5+float(i)*.45),t*(.22+float(i)*.2));float e=.13,c=wn(q);s+=keep*a*w*vec2(wn(q+vec2(e,0.))-c,wn(q+vec2(0.,e))-c)/e;}
 // Cat's paws: wind touches the pond in patches and leaves others smooth.
 s*=.35+1.1*smoothstep(.3,.72,wn(p*.055+vec2(t*.05,t*.02)));
 for(int i=0;i<${RINGS};i++){vec4 r=uRings[i];float age=uNow-r.z;if(r.w<=0.||age<0.||age>5.)continue;vec2 d=p-r.xy;float l=length(d)+1e-4,f=l-age*.85;s+=d/l*sin(f*13.)*exp(-f*f*5.)*exp(-age*1.05)*r.w*.34;}
 if(uRain>.02){vec2 g=floor(p*3.),o=fract(p*3.)-.5;float h=wh(g),a=fract(uNow*1.6+h*7.);o-=(vec2(wh(g+3.1),wh(g+9.7))-.5)*.5;float l=length(o)+1e-4;s+=o/l*sin((l-a*.45)*42.)*smoothstep(.09,0.,abs(l-a*.45))*(1.-a)*step(h,uRain)*.32*(1.-smoothstep(12.,40.,away));}
 return s;}
vec3 skyAt(vec3 r,float away){
 float u=max(r.y,0.);vec3 c=${real?'texture2D(uSky,skyUV(normalize(vec3(r.x,max(r.y,.004),r.z)))).rgb':'mix(low,top,pow(u,.5))'};float s=max(dot(r,sun),0.),fair=1.-uRain*.95;c+=glow*(pow(s,6.)*.16+pow(s,48.)*.22)*fair;
 vec2 q=r.xz/(u+.16)*1.25+vec2(uTime*.006,uTime*.0022);float e=mix(.68,.2,uCloud);c=mix(c,mix(top*.6,lit*.8+.04,uDay)*(1.-.4*uRain),smoothstep(e,e+.3,wf(q))*smoothstep(.02,.2,u)*.7);
 // The hills around stand between the water and the lowest sky.
 float a=atan(r.x,r.z),ridge=.045+.075*wf(vec2(a*2.3+4.,1.))+.02*wn(vec2(a*17.,3.));vec3 hill=mix(vec3(.05,.062,.03),low*.55,.32)*(.12+.88*uDay);
 float soft=.014+.0011*away;return mix(hill,c,smoothstep(ridge-soft,ridge+soft,r.y));}
void main(){
 if(vDeep<=0.)discard;
 vec3 toEye=cameraPosition-vP;float away=length(toEye);vec3 v=toEye/away;vec2 s=slope(vP.xz,away);s*=smoothstep(0.,.25,vDeep)*.8+.2;
 ${swell?'s+=vSwell;':''}
 vec3 n=normalize(vec3(-s.x,1.,-s.y));float c=max(dot(n,v),.02);
 float f=.02+.98*pow(1.-c,5.);f*=mix(1.,.72,smoothstep(40.,300.,away));
 vec3 r=reflect(-v,n);r.y=abs(r.y)+.004;vec3 sky=skyAt(normalize(r),away);${glass?`
 // The mirrored land, shaken by the ripples: more up and down than sideways, as on real water.
 if(uGlassOn>.01){vec4 q=uGlassAt*vec4(vP+vec3(n.x,0.,n.z)*min(2.5+away*.045,9.),1.);vec2 w=clamp(q.xy/q.w,.002,.998);
  // Ripples too small to draw still blur the mirror, mostly up and down, the more the wind and the distance: long soft streaks far out, clear near the bank.
  float blur=.0015+(.004+.02*uWind)*smoothstep(4.,110.,away)*(.45+.55*c),turnBy=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;vec3 m=vec3(0.);float all=0.;
  for(int i=-2;i<3;i++){float k=(float(i)+turnBy*.8)*.5,part=1.-k*k*.55;vec2 at=w+vec2(k*blur*.16,k*blur);m+=min(texture2D(uGlass,clamp(at,.002,.998)).rgb,vec3(8.))*part;all+=part;}
  sky=mix(sky,m/all,uGlassOn);}`:''}
 // The sun's own path on the water, broken by the ripples.
 float g=max(dot(normalize(r),sun),0.);sky+=lit*(pow(g,900.)*26.+pow(g,140.)*1.1)*(1.-uRain)*(1.-uCloud*.5)*smoothstep(-.02,.06,sun.y);
 // Below the surface: the ray bends, so the bottom looks nearer than it is and wavers with the ripples.
 vec3 d=refract(-v,n,.752);vec2 bed=vP.xz+d.xz/max(-d.y,.3)*vDeep;float way=vDeep/max(-d.y,.3);
 vec3 light=lit*max(sun.y,0.)*.95*(1.-uCloud*.35)+mix(low,top,.4)*.42*(.15+.85*uDay);
 float silt=wf(bed*.5),weed=smoothstep(.52,.72,wf(bed*.19+9.))*smoothstep(.5,1.4,vDeep),grit=wn(bed*7.);
 vec3 ground=mix(vec3(.27,.225,.135),vec3(.17,.155,.09),silt)*(.78+.4*grit);ground=mix(ground,vec3(.055,.085,.028)*(.6+.8*wn(bed*3.7)),weed*.85);
 float shine=caustic(bed*1.15,uTime*1.2)*smoothstep(.03,.4,vDeep)*exp(-vDeep*.5)*max(sun.y,0.)*(1.-uCloud*.6)*(1.-uRain)*(1.-smoothstep(18.,60.,away));
 vec3 left=exp(-TAKE*(way+vDeep*.6)),body=ground*light*(1.+shine*1.1)*left+GIVE*light*1.5*(1.-left);
 // Motes in the water, close by.
 body+=light*.02*smoothstep(.95,1.,wn((vP.xz+d.xz*.5)*34.+uTime*.12))*(1.-smoothstep(3.,14.,away));
 // In the shallows the real ground, legs and stems show through; farther out the shaded bottom takes over.
 float own=smoothstep(.3,1.15,vDeep)*.9,mean=dot(left,vec3(.34,.4,.26));
 vec3 under=body*own+(1.-own)*(GIVE*light*1.5*(1.-left)+shine*light*left*.13);float a=f+(1.-f)*(own+(1.-own)*(1.-mean));
 vec3 col=(sky*f+under*(1.-f))/max(a,.001);
 ${swell?`
 // A broken windward wash confined to submerged shallows.
 float wash=smoothstep(.045,.13,vDeep)*(1.-smoothstep(.13,.38,vDeep));
 if(wash>0.){
  float lace=wn(vP.xz*3.-vec2(.31,.12)*uTime)+.18*sin(vDeep*32.-uTime*2.);
  float foam=wash*smoothstep(.52,.86,lace)*clamp(.52*uWind+.25*uRain,0.,.7);
  col=mix(col,light*.76,foam);
  a+=foam*(1.-a);
 }`:''}
 // The very edge thins to nothing over wet ground.
 a*=smoothstep(0.,.045,vDeep);
 col=mix(col,fogTint,smoothstep(fogNear,fogFar,away));gl_FragColor=vec4(col,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

export const FISH_VERT=`attribute vec3 act;attribute float tone;uniform float uLevel,uNow;varying vec3 vP,vN,vB;varying float vTone;
void main(){
 // A wave runs from head to tail; the tail swings widest. Body length is 1, the nose at z=.5.
 float back=.5-position.z,amp=(.012+.12*back*back)*(.35+act.y);vec3 q=position;q.x+=sin(act.x-back*5.2)*amp;
 vec3 n=normalize(normal+vec3(0.,0.,cos(act.x-back*5.2)*amp*3.));vB=position;vTone=tone;
 vec4 w=modelMatrix*instanceMatrix*vec4(q,1.);vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*n);
 // Seen from the air through a rippled surface: nearer to it than it is, and never quite still.
 float under=max(uLevel-w.y,0.);w.x+=under*.05*sin(w.z*4.3+uNow*2.1);w.z+=under*.05*sin(w.x*3.7+uNow*1.7);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const FISH_FRAG=`uniform vec3 top,low,lit,sun;uniform float uLevel,uTime,uCloud,uDay,uRain;varying vec3 vP,vN,vB;varying float vTone;
${WATER_NOISE}${CLEAR}
void main(){
 vec3 n=normalize(gl_FrontFacing?vN:-vN),v=normalize(cameraPosition-vP);float up=vB.y*7.;
 vec3 back=mix(vec3(.10,.095,.05),vec3(.15,.12,.06),vTone),side=mix(vec3(.42,.40,.30),vec3(.5,.46,.31),vTone),belly=vec3(.68,.66,.58);
 vec3 c=mix(mix(belly,side,smoothstep(-.75,-.1,up)),back,smoothstep(.05,.55,up));c*=.86+.28*wn(vec2(vB.z*70.,vB.y*90.));c=mix(c,vec3(.09,.08,.05),smoothstep(.1,.0,abs(up-.08))*.45*smoothstep(-.42,-.3,vB.z));
 vec2 e=vec2(vB.z-.4,vB.y-.018);c=mix(c,vec3(.02),smoothstep(.019,.013,length(e)));
 vec3 light=lit*max(sun.y,0.)*.95*(1.-uCloud*.35),sky=mix(low,top,.4)*.55*(.15+.85*uDay);float deep=max(uLevel-vP.y,0.);
 vec3 h=normalize(sun+v);c=c*(light*(max(dot(n,sun),0.)*.8+.2)*(1.+caustic(vP.xz*1.15,uTime*1.2)*.9*(1.-uRain))+sky*(.6+.4*n.y))+light*pow(max(dot(n,h),0.),28.)*.35*smoothstep(.5,-.2,up);
 float cosv=max(v.y,.05),f=.02+.98*pow(1.-cosv,5.);vec3 left=exp(-TAKE*deep*(1.+1./sqrt(1.-(1.-cosv*cosv)*.566)));
 c=c*left+GIVE*light*1.5*(1.-left);gl_FragColor=vec4(c,(1.-f)*clamp(dot(left,vec3(.34,.4,.26))*1.5,0.,1.)*(1.-smoothstep(45.,90.,length(cameraPosition-vP))));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

export type Shape={position:number[];normal:number[];color?:number[]};
/** One fish, one unit long, nose toward +z: a body of rings, and thin fins. */
export function fishShape():Shape{
 const position:number[]=[],normal:number[]=[],rows:[number,number,number,number][]=[[.5,.004,.006,-.002],[.455,.026,.034,-.003],[.38,.046,.062,0],[.26,.06,.088,.004],[.1,.062,.098,.004],[-.06,.05,.084,.004],[-.2,.032,.058,.004],[-.31,.017,.034,.004],[-.38,.01,.028,.004]],sides=10;
 const at=(r:number[],k:number)=>{const a=k/sides*6.28318,c=Math.cos(a),s=Math.sin(a);return{p:[c*r[1],r[3]+s*r[2],r[0]],n:[c/r[1],s/r[2],0]}},put=(q:{p:number[];n:number[]})=>{const l=Math.hypot(...q.n)||1;position.push(...q.p);normal.push(...q.n.map(v=>v/l))};
 for(let i=0;i<rows.length-1;i++)for(let k=0;k<sides;k++){const a=at(rows[i],k),b=at(rows[i],k+1),c=at(rows[i+1],k),d=at(rows[i+1],k+1);for(const q of[a,c,b,b,c,d])put(q)}
 const fan=(p:[number,number,number][],n:[number,number,number])=>{for(let i=1;i<p.length-1;i++)for(const q of[p[0],p[i],p[i+1]]){position.push(...q);normal.push(...n)}};
 fan([[0,.004,-.36],[0,.1,-.5],[0,.055,-.475],[0,.012,-.43]],[1,0,0]);fan([[0,.004,-.36],[0,-.092,-.5],[0,-.048,-.475],[0,.012,-.43]],[1,0,0]);
 fan([[0,.09,.1],[0,.155,.03],[0,.13,-.06],[0,.084,-.06]],[1,0,0]);fan([[0,-.07,-.1],[0,-.12,-.17],[0,-.098,-.22],[0,-.045,-.22]],[1,0,0]);
 for(const s of[1,-1])fan([[s*.05,-.03,.26],[s*.115,-.06,.16],[s*.1,-.055,.13],[s*.055,-.035,.19]],[s*.3,.95,0]);
 return{position,normal};
}
/** A clump of tule and cattail, about two metres tall: bent blades, and brown heads on some stems. */
export function reedShape(blades=15):Required<Shape>{
 const position:number[]=[],normal:number[]=[],color:number[]=[],low=[.035,.055,.016],high=[.24,.29,.085],dry=[.42,.33,.15];
 for(let i=0;i<blades;i++){
  const a=hash(i,1,300)*6.283,r=Math.sqrt(hash(i,2,300))*.27,x=Math.cos(a)*r,z=Math.sin(a)*r,tall=1.15+hash(i,3,300)*.95,lean=.1+hash(i,4,300)*.38,w=.011+hash(i,5,300)*.009,b=hash(i,6,300)*6.283,sx=Math.cos(b)*w,sz=Math.sin(b)*w,old=hash(i,7,300)>.76,n=4;
  const p=(t:number)=>{const k=lean*t*t;return[x+Math.cos(a)*k,tall*t*(1-.12*lean*t*t),z+Math.sin(a)*k]},tint=(t:number)=>{const h=old?dry:high,k=Math.min(1,t*1.25);return low.map((v,j)=>v+(h[j]-v)*k)};
  for(let q=0;q<n;q++){const t0=q/n,t1=(q+1)/n,A=p(t0),B=p(t1),wa=1-t0*t0*.75,wb=t1===1?.06:1-t1*t1*.75,v=[[A,-wa,t0],[A,wa,t0],[B,-wb,t1],[B,-wb,t1],[A,wa,t0],[B,wb,t1]] as [number[],number,number][];
   for(const[c,s,t]of v){position.push(c[0]+sx*s,c[1],c[2]+sz*s);const l=Math.hypot(Math.cos(a),.8,Math.sin(a));normal.push(Math.cos(a)/l,.8/l,Math.sin(a)/l);color.push(...tint(t))}}
  if(!old&&hash(i,8,300)>.66){const t=p(.86),e=p(.97),k=.017;for(let s=0;s<5;s++){const c=s/5*6.283,d=(s+1)/5*6.283,C=[Math.cos(c),0,Math.sin(c)],D=[Math.cos(d),0,Math.sin(d)];for(const[o,m]of[[t,C],[e,C],[t,D],[t,D],[e,C],[e,D]] as [number[],number[]][]){position.push(o[0]+m[0]*k,o[1],o[2]+m[2]*k);normal.push(...m);color.push(.13,.06,.022)}}}
 }
 return{position,normal,color};
}
export type Reed={x:number;y:number;z:number;yaw:number;size:number;tone:number};
/** Where reeds stand: in stretches of the shallows, thickest on the quiet side, with open shore between and none at the bank people use. */
export function reedsOf(g:Parameters<typeof depthAt>[0],w:Water,density=1):Reed[]{
 const out:Reed[]=[];let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;for(let i=0;i<w.ring.length;i+=2){x0=Math.min(x0,w.ring[i]);x1=Math.max(x1,w.ring[i]);z0=Math.min(z0,w.ring[i+1]);z1=Math.max(z1,w.ring[i+1])}
 const s=.8;for(let i=Math.floor((x0-4)/s);i<=(x1+4)/s;i++)for(let k=Math.floor((z0-4)/s);k<=(z1+4)/s;k++){
  if(hash(i,k,301)>.8*density)continue;const x=(i+hash(i,k,302))*s,z=(k+hash(i,k,303))*s,d=shore(w.ring,x,z);if(d<-2||d>7)continue;if(patch(x,z,21,304)*.7+patch(x,z,6,305)*.3<.53)continue;
  if(Math.hypot(x-w.bank.x,z-w.bank.z)<17)continue;const y=g.height(x,z),deep=w.level-y;if(deep<-.12||deep>.75)continue;
  out.push({x,y:y-.05,z,yaw:hash(i,k,306)*6.283,size:.75+hash(i,k,307)*.55,tone:hash(i,k,308)});
 }
 return out;
}
