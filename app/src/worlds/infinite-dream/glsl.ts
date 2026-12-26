// Shared GLSL: noise, palettes and the mandala field. Original code; no texture is ever sampled for surface detail.
export const NOISE = /* glsl */`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec3(17.1,3.7,9.2);a*=.5;}return s;}
float fbm2(vec3 p){return .64*vn(p)+.36*vn(p*2.1+7.3);}
/* A soft spectrum, evenly bright so moving through it never reads as a flash. */
vec3 spectrum(float t){return .56+.44*cos(6.28318*(t+vec3(0.,.34,.67)));}
/* Line-work mandala: interlaced petals, bead rings and a six-fold seed. p in [-1,1], n = symmetry, m = morph 0..1 */
float mline(float d,float w){float a=fwidth(d)+1e-4;return 1.-smoothstep(w,w+a*1.5,abs(d));}
float mandala(vec2 p,float n,float t,float m){
 float r=length(p),a=atan(p.y,p.x),v=0.;if(r>1.02)return 0.;
 for(int i=1;i<=4;i++){float k=float(i),R=k*.21+.06,N=n*(i>2?2.:1.),s=mod(k,2.)<.5?1.:-1.,b=a+s*t*(.05+.02*k);
  float amp=.085+.03*sin(m*3.14159+k*1.7);
  float c1=abs(sin(b*N*.5)),c2=abs(cos(b*N*.5));
  v+=mline(r-R-amp*(c1*2.-1.),.0035)+mline(r-R-amp*(c2*2.-1.),.0035);
  v+=.7*mline(r-R-.105,.0022);
  float w=6.28318/N,q=mod(b+w*.5,w)-w*.5;vec2 e=vec2(cos(q),sin(q))*r-vec2(R+.105,0.);
  v+=mline(length(e)-.018-.006*k,.003)+.5*smoothstep(.012,.004,length(e));}
 for(int i=0;i<6;i++){float b=float(i)*1.0472+t*.05;v+=.8*mline(length(p-.115*vec2(cos(b),sin(b)))-.115,.0028);}
 v+=mline(r-.115,.0028)+mline(r-.985,.006);
 return min(v,1.6);}
`;
/** The sky as one function of a direction, so portals, water, reflections and the dome all agree. */
export const SKY = /* glsl */`
uniform vec3 uSky[9];
/* 0 zenith 1 mid 2 horizon 3 below 4 sun dir 5 sun colour 6 stars,nebula,aurora 7 clouds,planets,mandala 8 nebula colour */
vec3 dreamSky(vec3 d,vec3 S[9],float t,float detail){
 float y=d.y;vec3 c=mix(S[1],S[0],smoothstep(.12,.85,y));c=mix(S[2],c,smoothstep(-.02,.34,y));c=mix(S[3],c,smoothstep(-.32,.015,y));
 vec3 sd=normalize(S[4]);float mu=max(dot(d,sd),0.);
 c+=S[5]*(pow(mu,6.)*.10+pow(mu,48.)*.22);
 if(detail>.5)c+=S[5]*smoothstep(.99935,.9997,mu)*7.;
 float up=smoothstep(-.05,.25,y);
 if(S[6].y>.01){vec3 q=d*2.1+vec3(t*.004,0.,t*.003);float w=fbm(q+1.7*fbm2(q*1.3));float n=smoothstep(.42,.86,w);
  c+=S[6].y*up*(n*S[8]*.9+pow(n,3.)*mix(S[8].zxy,vec3(1.,.85,.7),.5)*.9);}
 if(S[6].x>.01&&detail>.5){for(int k=0;k<2;k++){float s=k==0?90.:170.;vec3 g=d*s,i=floor(g),f=fract(g)-.5;float h=h31(i);
  vec3 o=(vec3(h31(i+3.1),h31(i+5.7),h31(i+8.3))-.5)*.6;float b=step(.955,h)*smoothstep(.16,.0,length(f-o));
  c+=S[6].x*up*b*(.7+.3*sin(t*.5+h*90.))*mix(vec3(.75,.85,1.),vec3(1.,.86,.7),h31(i+1.3))*(k==0?2.6:1.2);}}
 if(S[6].z>.01&&y>.0){vec2 q=d.xz/(y+.18);float f=0.;vec3 a=vec3(0.);for(int k=0;k<3;k++){float z=float(k);
   float l=q.y*.8+z*.9-1.2+.55*sin(q.x*.9+t*.05+z)+.5*vn(vec3(q.x*1.4,z*4.,t*.05));
   float b=exp(-abs(l)*3.2)*(.45+.55*vn(vec3(q.x*7.,z,t*.12)));a+=b*mix(vec3(.12,.95,.62),vec3(.62,.32,1.),smoothstep(-.6,.5,l)+z*.16);}
  c+=S[6].z*a*.5*smoothstep(.02,.3,y)*(1.-smoothstep(.75,1.,y));}
 if(S[7].x>.01&&y>.0){vec2 q=d.xz/(y+.22)*1.15;float w=fbm(vec3(q+t*.006,t*.008));float w2=fbm(vec3(q+sd.xz*.16+t*.006,t*.008));
  float k=smoothstep(.46,.78,w)*smoothstep(.0,.16,y);vec3 lit=mix(S[1]*.55+S[2]*.35,S[5]*.42+S[2]*.75,clamp((w-w2)*3.2+.5,0.,1.));c=mix(c,lit,k*S[7].x);}
 if(S[7].y>.01){
  for(int k=0;k<2;k++){vec3 pd=normalize(k==0?vec3(-.62,.46,-.72):vec3(.55,.62,-.35));float R=k==0?.24:.075;
   float cs=dot(d,pd);if(cs>.8){vec3 ux=normalize(cross(vec3(0,1,0),pd)),uy=cross(pd,ux);vec2 q=vec2(dot(d,ux),dot(d,uy))/R;float r=length(q);
    if(k==0){vec2 e=vec2(q.x*.94+q.y*.34,(q.y*.94-q.x*.34)*4.2);float er=length(e);float rg=smoothstep(1.35,1.42,er)*smoothstep(2.35,2.2,er)*(.35+.65*vn(vec3(er*22.,1.,2.)));
     if(r>1.||e.y<0.)c+=S[7].y*rg*S[5]*.33*(r<1.?.6:1.);}
    if(r<1.){vec3 n=vec3(q,sqrt(1.-r*r));float l=clamp(dot(n,normalize(vec3(dot(sd,ux),dot(sd,uy),.35))),0.,1.);
     float b=fbm(vec3(n.x*1.2+n.y*.3,n.y*(k==0?6.:3.)+n.x*.8,float(k)*9.)+.6*vn(n*3.));
     vec3 s=mix(S[1]*1.2+.05,S[5]*.5,b)*(l*1.1+.03);c=mix(c,s+c*.25,S[7].y*smoothstep(1.,.97,r));}
    c+=S[7].y*S[5]*.03*exp(-max(r-1.,0.)*4.);}}}
 if(S[7].z>.01&&y>.05){vec2 q=d.xz/(1.+y)*1.25;float g=mandala(q,12.,t,.5+.5*sin(t*.05));c+=S[7].z*g*smoothstep(.05,.45,y)*(S[5]*.045+.035*spectrum(length(q)*.7-t*.01));}
 return max(c,0.);}
`;
