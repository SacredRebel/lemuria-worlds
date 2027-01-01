// What years outdoors do to a building: corners rubbed pale and never quite sharp, soil splashed up the foot of a wall,
// rain marks, uneven tone over large areas. And window glass, which mirrors more the flatter you look along it.
import {BufferAttribute,Vector3,type BufferGeometry,type IUniform,type MeshStandardMaterial} from 'three';

/** Metres from each point to the convex corners of its own triangle, one number a side; far away where a side is not a corner.
 * Read across the triangle, the least of the three is the distance to the nearest corner. `g` has no index. */
export function layRims(g:BufferGeometry):BufferGeometry{
 const p=(g.getAttribute('spot')??g.getAttribute('position')).array as Float32Array,n=p.length/3,rim=new Float32Array(n*3).fill(9),ids=new Map<number,number>(),id=new Int32Array(n),B=2**17,N=new Float32Array(n);
 // Corners that meet are the same corner to 2 mm.
 for(let i=0;i<n;i++){const q=(k:number)=>(Math.round(p[i*3+k]*500)%B+B)%B,key=(q(0)*B+q(1))*B+q(2);let v=ids.get(key);if(v===undefined){v=ids.size;ids.set(key,v)}id[i]=v}
 for(let i=0;i+2<n;i+=3){const o=i*3,ax=p[o+3]-p[o],ay=p[o+4]-p[o+1],az=p[o+5]-p[o+2],bx=p[o+6]-p[o],by=p[o+7]-p[o+1],bz=p[o+8]-p[o+2],x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,l=Math.hypot(x,y,z)||1;N[i]=x/l;N[i+1]=y/l;N[i+2]=z/l}
 const seen=new Map<number,number>(),mark=(side:number)=>{// the side opposite corner `side` of its triangle
  const t=side-side%3,k=side%3,a=t+(k+1)%3,b=t+(k+2)%3,ex=p[b*3]-p[a*3],ey=p[b*3+1]-p[a*3+1],ez=p[b*3+2]-p[a*3+2],l=Math.hypot(ex,ey,ez)||1,cx=p[side*3]-p[a*3],cy=p[side*3+1]-p[a*3+1],cz=p[side*3+2]-p[a*3+2];
  rim[a*3+k]=rim[b*3+k]=0;rim[side*3+k]=Math.hypot(cy*ez-cz*ey,cz*ex-cx*ez,cx*ey-cy*ex)/l};
 for(let i=0;i<n-n%3;i++){const t=i-i%3,a=id[t+(i+1)%3],b=id[t+(i+2)%3];if(a===b)continue;const key=Math.min(a,b)*2**26+Math.max(a,b),j=seen.get(key);if(j===undefined){seen.set(key,i);continue}
  const u=j-j%3,dot=N[t]*N[u]+N[t+1]*N[u+1]+N[t+2]*N[u+2],w=t+(i+1)%3;
  // Convex: the far point of the other triangle lies behind this one.
  if(dot<.7&&dot>-.98&&(p[j*3]-p[w*3])*N[t]+(p[j*3+1]-p[w*3+1])*N[t+1]+(p[j*3+2]-p[w*3+2])*N[t+2]<-1e-4){mark(i);mark(j)}}
 g.setAttribute('rim',new BufferAttribute(rim,3));return g;
}

/** Dirt, rubbed corners, and how round a corner is in metres. A material that is not listed stays as it is. */
export const WEAR:Record<string,readonly[dirt:number,rub:number,round:number]>={
 plaster:[1,.55,.014],lime_plaster:[1,.55,.014],ivory:[.8,.4,.012],rammed_earth:[.8,.6,.022],limestone:[.85,.6,.012],stone:[.85,.6,.014],honed_sandstone:[.7,.4,.01],fieldstone:[.7,.5,.03],travertine:[.35,.25,.006],paper:[.2,.1,.003],
 terracotta:[.9,.7,.006],clay:[.5,.6,.004],ceramic:[.15,.2,.003],
 timber:[.55,.8,.007],timber_light:[.55,.8,.007],cedar:[.6,.8,.007],oiled_cedar:[.4,.6,.007],weathered_cedar:[.9,1,.009],wood:[.6,.8,.007],oak_floor:[.25,.3,.003],charcoal:[.3,.7,.005],
 roof_metal:[.8,.6,.004],bronze:[.7,.8,.004],copper:[.7,.8,.004],brass:[.4,.8,.004],gold:[.2,.3,.004],brushed_bronze:[.3,.6,.004],clay_tile:[.9,.5,.004],fired_clay:[.6,.5,.004],
};
export const wearOf=(name:string):Vector3|null=>{const w=WEAR[name];return w?new Vector3(...w):null};
export const WEAR_VERTEX='attribute vec3 rim;varying vec3 vRim;\n';
/** Reads vSpot (metres in the building, 0 at the ground) and vSpotN. `uWear`: dirt, rub, round. */
export const WEAR_GLSL=`varying vec3 vRim;uniform vec3 uWear;
float wh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float wn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(wh(i),wh(i+vec3(1,0,0)),f.x),mix(wh(i+vec3(0,1,0)),wh(i+vec3(1,1,0)),f.x),f.y),mix(mix(wh(i+vec3(0,0,1)),wh(i+vec3(1,0,1)),f.x),mix(wh(i+vec3(0,1,1)),wh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float wRough,wRim,wDirt,wRub;
void weather(inout vec3 c,float sky){vec3 p=vSpot+64.;float big=wn(p*.42),mid=wn(p*1.9),fine=wn(p*vec3(11.,.9,11.)),grit=wn(p*23.),wall=1.-smoothstep(.35,.75,abs(vSpotN.y)),open=smoothstep(.06,.2,sky);
 wRim=min(min(vRim.x,vRim.y),vRim.z);
 // Tone wanders over a wall, a few metres at a time.
 c*=1.+((big-.5)*.3+(mid-.5)*.14)*min(uWear.x,1.)*mix(.35,1.,open);
 float foot=smoothstep(.85,.0,vSpot.y+(mid-.5)*.7+(grit-.5)*.12)*wall,run=smoothstep(.52,.82,fine)*wall*(.35+.65*big),lie=smoothstep(.6,.95,vSpotN.y)*smoothstep(.35,.75,mid*.6+grit*.4)*.6;
 float dirt=clamp((foot*.75+run*.3+lie*.45)*uWear.x*open,0.,.8);c=mix(c,c*vec3(.55,.47,.36)+vec3(.012,.009,.005),dirt);
 // Corners are touched, knocked and rained on first. Seen from afar the band is thinner than a pixel and fades out by itself.
 float band=uWear.z*(.5+1.5*mid),px=fwidth(wRim),rub=(1.-smoothstep(band*.35,band+px,wRim))*band/(band+px)*smoothstep(.28,.62,grit*.55+mid*.45)*uWear.y;
 c=mix(c,c*1.4+.03,rub*.75);wRough=dirt*.3-rub*.08;wDirt=dirt;wRub=rub;}
`;
/** Turns the normal over a corner by up to 40 degrees, so its edge catches light as a real one does. */
export const BEVEL=`{vec3 p1=dFdx(-vViewPosition),p2=dFdy(-vViewPosition);float r1=dFdx(wRim),r2=dFdy(wRim),q=1.-smoothstep(0.,uWear.z,wRim),px=abs(r1)+abs(r2);if(q>0.){vec3 a=cross(p2,normal),b=cross(normal,p1),g=a*r1+b*r2;float l=dot(g,g);if(l>1e-14)normal=normalize(normal-g*inversesqrt(l)*sign(dot(p1,a))*q*q*.8*uWear.z/(uWear.z+px));}}`;

/** Window glass, IOR 1.52. Light meets a pane twice, front and back, and what bounces between adds up to 2R/(1+R). Clear when faced, a mirror of the sky at a slant, with a dark line of land and trees at the horizon. */
export function glassLook(m:MeshStandardMaterial,uniforms:Record<string,IUniform>={}){
 m.roughness=.03;m.metalness=0;m.envMapIntensity=1;m.depthWrite=false;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms);
  s.vertexShader='varying vec3 vPane;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvPane=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader='varying vec3 vPane;\nfloat gh(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}\nfloat gn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}\n'+s.fragmentShader
   // No pane is perfectly flat.
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec3 q=mod(vPane,256.);normal=normalize(normal+(vec3(gn2(q.xy*1.7+q.z),gn2(q.zy*1.7+q.x),gn2(q.xz*1.3))-.5)*.035);}')
   .replace('#include <opaque_fragment>',`{float nv=clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),one=.0426+.9574*pow(1.-nv,5.),F=2.*one/(1.+one);
 vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);float at=atan(r.x,r.z)*9.,line=.05+.13*gn2(vec2(at,3.))+.05*gn2(vec2(at*5.,9.));
 vec3 mirror=totalSpecular*2./(1.+one)*mix(.22,1.,smoothstep(line-.02,line+.03,r.y));float film=diffuseColor.a*.42,a=clamp(film+F*(1.-film),0.,1.);
 gl_FragColor=vec4((totalDiffuse*film+mirror+totalEmissiveRadiance)/max(a,.05),a);}`)};
 m.customProgramCacheKey=()=>'earth-glass';return m;
}
