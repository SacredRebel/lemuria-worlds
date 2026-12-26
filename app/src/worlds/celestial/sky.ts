// The sky: a painted nebula made once at the start, five thousand real stars, a ringed planet nobody has named,
// the real Moon, and a sea of volumetric cloud underneath everything.
import * as THREE from 'three';
import {AIR,NOISE,SUN,U} from './materials';
import {STARS} from './stars';
import {TRIANGLE,type Star} from './gates';
import {ISLES} from './plan';
const rad=Math.PI/180,DOME=5200;
/** Turns the catalogue's sky so that Vega, Altair and Deneb hang before the open side of the observatory. */
export const SKY_TURN=(()=>{const v=(s:Star)=>equatorial(s.ra,s.dec),c=TRIANGLE.reduce((a,s)=>a.add(v(s)),new THREE.Vector3()).normalize(),yaw=ISLES[2].yaw+Math.PI,up=47*rad,to=new THREE.Vector3(Math.sin(yaw)*Math.cos(up),Math.sin(up),Math.cos(yaw)*Math.cos(up));
 const frame=(z:THREE.Vector3,u:THREE.Vector3)=>{const x=u.clone().cross(z).normalize(),y=z.clone().cross(x);return new THREE.Matrix4().makeBasis(x,y,z)};
 return new THREE.Quaternion().setFromRotationMatrix(frame(to,new THREE.Vector3(0,1,0)).multiply(frame(c,equatorial(0,90)).transpose()))})();
function equatorial(ra:number,dec:number){return new THREE.Vector3(Math.cos(dec*rad)*Math.cos(ra*rad),Math.sin(dec*rad),-Math.cos(dec*rad)*Math.sin(ra*rad))}
/** Where a real star stands in this sky. */
export const starDir=(s:Star)=>equatorial(s.ra,s.dec).applyQuaternion(SKY_TURN);
const PAINT=`varying vec3 vD;uniform vec3 uSun;${NOISE}
float f5(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*vn(p);p=p*2.02+vec3(3.1,7.7,1.3);a*=.5;}return s;}
void main(){vec3 d=normalize(vD);float h=d.y,s=max(dot(d,uSun),0.);
vec3 low=mix(vec3(.31,.32,.72),vec3(1.22,.58,.26),.08+.92*pow(s,2.8)),mid=mix(vec3(.07,.125,.50),vec3(.36,.22,.55),pow(s,3.)),top=vec3(.012,.026,.135);
float e=max(h,0.);vec3 c=mix(low,mid,smoothstep(0.,.26,e));c=mix(c,top,smoothstep(.16,.80,e));
// a river of light across the sky, and clouds of colour in it
vec3 n=normalize(vec3(.42,.46,.78));float band=dot(d,n);vec3 q=d*2.1+vec3(1.7,0.,4.);vec3 w=vec3(f5(q+1.3),f5(q*1.1+5.2),f5(q+9.4))-.5;float g=exp(-pow((band+w.x*.35)/.27,2.));
float a=f5(d*3.3+w*2.4),b=f5(d*4.6-w*2.1+11.),k=f5(d*9.5+w*3.);float up=smoothstep(.04,.34,h);
float cl=smoothstep(.34,.78,a)*(.32+g),cl2=smoothstep(.42,.80,b)*(.22+.9*g),dust=smoothstep(.46,.72,k)*g;
vec3 neb=vec3(.92,.22,.50)*pow(cl,1.5)*.95+vec3(.10,.46,.92)*pow(cl2,1.4)*1.0+vec3(1.15,.70,.32)*pow(cl*cl2,1.2)*1.9+vec3(.40,.38,.85)*g*.17;neb*=1.-.72*dust;
neb+=vec3(.9,.95,1.2)*pow(max(0.,k-.42),2.)*g*1.3;c+=neb*up*.85;
c+=vec3(1.5,.80,.34)*pow(s,28.)*.45+vec3(1.4,.62,.28)*pow(s,6.)*.10;
if(h<0.)c=mix(low,mix(vec3(.38,.37,.72),vec3(.95,.54,.36),pow(s,3.)),smoothstep(0.,-.12,h));
gl_FragColor=vec4(c,1.);}`;
export type Sky={group:THREE.Group;env:THREE.Texture;background:THREE.CubeTexture|THREE.Texture;update:(cam:THREE.Camera,t:number,dim:number)=>void;sea:(r:THREE.WebGLRenderer,cam:THREE.PerspectiveCamera,scale:number)=>void;dispose:()=>void};
export function makeSky(renderer:THREE.WebGLRenderer,moonMap:THREE.Texture,rich:boolean):Sky{
 // ---- painted once
 const bake=new THREE.WebGLCubeRenderTarget(rich?1024:512,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),paint=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{uSun:U.sun},vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:PAINT.replace('vec3 d=normalize(vD);','vec3 d=normalize(vD);')});
 const s0=new THREE.Scene(),ball=new THREE.Mesh(new THREE.BoxGeometry(10,10,10),paint);s0.add(ball);new THREE.CubeCamera(.1,100,bake).update(renderer,s0);
 const pm=new THREE.PMREMGenerator(renderer),env=pm.fromCubemap(bake.texture as unknown as THREE.CubeTexture);pm.dispose();ball.geometry.dispose();paint.dispose();
 const group=new THREE.Group();group.name='sky';
 // ---- real stars
 const bin=atob(STARS),n=bin.length/6,P=new Float32Array(n*3),C=new Float32Array(n*3),S=new Float32Array(n),u16=(i:number)=>bin.charCodeAt(i)|bin.charCodeAt(i+1)<<8;
 for(let i=0;i<n;i++){const o=i*6,dec=(u16(o+2)<<16>>16)/32767*90,v=equatorial(u16(o)/65535*360,dec).applyQuaternion(SKY_TURN),mag=bin.charCodeAt(o+4)/32-1.5,bv=bin.charCodeAt(o+5)/100-.4;v.multiplyScalar(DOME*.9).toArray(P,i*3);S[i]=mag;
  const t=THREE.MathUtils.clamp((bv+.3)/1.9,0,1);C.set([.70+.42*t,.82+.02*t,1.12-.62*t],i*3)}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(P,3));sg.setAttribute('color',new THREE.BufferAttribute(C,3));sg.setAttribute('mag',new THREE.BufferAttribute(S,1));
 const px={value:1},gain={value:1},stars=new THREE.Points(sg,new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:U.time,px,gain,uSun:U.sun},
  vertexShader:`attribute float mag;attribute vec3 color;uniform float uTime,px,gain;uniform vec3 uSun;varying vec3 vC;void main(){vec3 d=normalize(position);float b=pow(10.,-.24*mag);float up=smoothstep(.02,.34,d.y);float tw=1.+.22*sin(uTime*(1.4+fract(mag*7.3)*3.)+position.x*.013);
gl_PointSize=px*clamp(1.6+3.9*b,1.5,8.)*sqrt(gain);vC=color*(.22+1.5*b)*up*tw*gain*(1.-.7*pow(max(dot(d,uSun),0.),4.));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*5.)+.25*exp(-r*2.2);gl_FragColor=vec4(vC*a*(1.-smoothstep(.8,1.,r)),1.);}'}));
 stars.renderOrder=-9;stars.frustumCulled=false;group.add(stars);
 // ---- the ringed planet
 const at=new THREE.Vector3(-.30,.40,-.87).normalize().multiplyScalar(DOME*.8),R=640,tilt=new THREE.Quaternion().setFromEuler(new THREE.Euler(.42,.2,-.36)),ax=new THREE.Vector3(0,1,0).applyQuaternion(tilt);
 const planet=new THREE.Mesh(new THREE.SphereGeometry(R,72,48),new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{uSun:U.sun,ax:{value:ax},ce:{value:at},R:{value:R},uTime:U.time},vertexShader:'varying vec3 vN,vQ,vP;void main(){vN=normalize(mat3(modelMatrix)*normal);vQ=normal;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform vec3 uSun,ax,ce;uniform float R,uTime;varying vec3 vN,vQ,vP;${NOISE}
void main(){vec3 n=normalize(vN),v=normalize(-vP);vec3 q=normalize(vQ);float l=q.y;float w=fbm(vec3(q.xz*3.,l*9.))-.5;float b=l*7.+w*.9+.25*fbm(q*vec3(7.,26.,7.));
vec3 c=mix(vec3(.93,.70,.56),vec3(.70,.42,.55),.5+.5*sin(b*2.6));c=mix(c,vec3(1.,.90,.74),smoothstep(.3,1.,sin(b*4.7+1.)));c*=.8+.4*fbm(q*vec3(9.,40.,9.)+w);
float nl=dot(n,normalize(uSun+vec3(0.,.12,0.)));float day=smoothstep(-.12,.62,nl);
vec3 p=n*R;float t=-dot(p,ax)/dot(uSun,ax);vec3 hh=p+uSun*t;float rr=length(hh)/R;float sh=(t>0.&&rr>1.35&&rr<2.35)?.55:1.;
float fr=pow(1.-max(dot(n,v),0.),3.);vec3 o=c*day*sh*1.05+vec3(.16,.18,.42)*.55+vec3(.75,.62,.95)*fr*(.25+.9*day);gl_FragColor=vec4(o,.94*smoothstep(-.02,.16,normalize(vP).y));}`}));
 planet.position.copy(at);planet.quaternion.copy(tilt);planet.renderOrder=-8;
 const ringG=new THREE.RingGeometry(R*1.32,R*2.4,160,1);ringG.rotateX(-Math.PI/2);
 const ring=(front:boolean)=>{const m=new THREE.Mesh(ringG,new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,uniforms:{uSun:U.sun,ce:{value:at},R:{value:R}},vertexShader:'varying vec3 vP,vL;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform vec3 uSun,ce;uniform float R;varying vec3 vP,vL;${NOISE}
void main(){vec3 g=vP-(ce+cameraPosition);vec3 v=normalize(vP-cameraPosition);float dp=dot(g,normalize(ce));if(${front?'dp>0.':'dp<=0.'})discard;float r=length(vL.xz)/R;float b=vn(vec3(r*34.,0.,1.))*.6+vn(vec3(r*110.,3.,1.))*.4;float a=smoothstep(1.32,1.42,r)*smoothstep(2.4,2.25,r)*(.25+.75*b)*(1.-.85*smoothstep(.03,.0,abs(r-1.98)));
float al=dot(g,uSun);float d=length(g-uSun*al);float sh=al<0.&&d<R?.12:1.;gl_FragColor=vec4(mix(vec3(.80,.60,.56),vec3(1.1,.95,.78),b)*sh+vec3(.05,.06,.14),a*.85*smoothstep(-.02,.16,v.y));}`}));m.position.copy(at);m.quaternion.copy(tilt);m.renderOrder=front?-7:-8.5;return m};
 group.add(ring(false),planet,ring(true));
 // ---- the Moon, from NASA's map, and a smaller companion
 const moonM=(tint:string)=>new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{map:{value:moonMap},uSun:U.sun,tint:{value:new THREE.Color(tint)}},vertexShader:'varying vec3 vN;varying vec2 vU;varying vec3 vP;void main(){vU=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'uniform sampler2D map;uniform vec3 uSun,tint;varying vec3 vN,vP;varying vec2 vU;void main(){float l=smoothstep(-.06,.55,dot(normalize(vN),uSun));vec3 c=texture2D(map,vU).rgb*tint;gl_FragColor=vec4(c*l*1.7+vec3(.10,.13,.33)*(1.-l),1.);}'});
 for(const[d,r,t]of[[[.62,.52,.62],150,'#fff4e2'],[[-.86,.30,.36],64,'#ffcfa6']] as const){const m=new THREE.Mesh(new THREE.SphereGeometry(r,40,28),moonM(t));m.position.set(d[0],d[1],d[2]).normalize().multiplyScalar(DOME*.78);m.rotation.set(.2,2.2,.1);m.renderOrder=-7;group.add(m)}
 // ---- the sun's own disc
 const glow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 vU;void main(){vU=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 vU;void main(){float r=length(vU)*2.;float a=smoothstep(.085,.07,r)*5.+.55*exp(-r*10.)+.12*exp(-r*3.6);gl_FragColor=vec4(vec3(1.35,.88,.50)*a*(1.-smoothstep(.7,1.,r)),1.);}'}));
 glow.position.copy(SUN).multiplyScalar(DOME*.75);glow.scale.setScalar(2100);glow.renderOrder=-6;group.add(glow);
 for(const o of group.children)o.frustumCulled=false;
 // ---- the sea of cloud
 const rt=new THREE.WebGLRenderTarget(16,16,{type:THREE.HalfFloatType,depthBuffer:false}),N=rich?48:32,vol=new THREE.Data3DTexture(billow(N),N,N,N);vol.format=THREE.RedFormat;vol.wrapS=vol.wrapT=vol.wrapR=THREE.RepeatWrapping;vol.minFilter=vol.magFilter=THREE.LinearFilter;vol.unpackAlignment=1;vol.needsUpdate=true;
 const inv={value:new THREE.Matrix4()},eye={value:new THREE.Vector3()},seaM=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,glslVersion:THREE.GLSL3,defines:{STEPS:rich?26:12},uniforms:{inv,eye,vol:{value:vol},uTime:U.time,uSun:U.sun},vertexShader:'out vec2 vU;void main(){vU=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`precision highp float;precision highp sampler3D;in vec2 vU;out vec4 o;uniform mat4 inv;uniform vec3 eye,uSun;uniform float uTime;uniform sampler3D vol;
float den(vec3 p,float far){float h=clamp((p.y+150.)/88.,0.,1.);vec3 q=p*vec3(.0042,.0070,.0042)+vec3(uTime*.0016,0.,uTime*.0009);float b=texture(vol,q).r;float big=texture(vol,p*vec3(.00083,.0,.00083)+vec3(.0,.3,uTime*.0002)).r;float c=mix(.34,.72,big)*(1.-pow(h,3.2))+.16*(1.-h);float d=smoothstep(0.,.20,b*.75+big*.4-1.02+c);if(far<900.)d-=(1.-texture(vol,p*.021+uTime*.004).r)*.42*(1.-far/900.)*(1.-d*.6);return clamp(d,0.,1.);}
void main(){vec4 a=inv*vec4(vU,1.,1.);vec3 rd=normalize(a.xyz/a.w-eye);o=vec4(0.);float s=max(dot(rd,uSun),0.);vec3 haze=mix(vec3(.32,.33,.72),vec3(1.10,.55,.30),pow(s,2.8));
if(rd.y>-.0004&&eye.y>-62.){return;}
float t0=eye.y>-62.?(-62.-eye.y)/rd.y:0.,t1=rd.y<0.?min((-150.-eye.y)/rd.y,t0+620.):t0+400.;float ln=(t1-t0)/float(STEPS);float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
vec3 sum=vec3(0.);float T=1.;float g=mix(1.,.62/pow(1.36-1.2*s,1.5)*.5+.75,.7);
for(int i=0;i<STEPS;i++){float t=t0+(float(i)+jit)*ln;vec3 p=eye+rd*t;float d=den(p,t);if(d>.01){float h=(p.y+150.)/88.;float sh=den(p+uSun*16.,t)+den(p+uSun*42.,t)*.8;float lit=exp(-sh*1.7);vec3 c=vec3(1.12,.66,.42)*lit*g+mix(vec3(.13,.15,.42),vec3(.33,.33,.68),h)*.85;float al=1.-exp(-d*ln*.055);sum+=T*al*c;T*=1.-al;if(T<.02)break;}}
vec3 deep=mix(vec3(.18,.19,.50),vec3(.48,.32,.48),pow(s,2.));sum+=T*deep;float f=1.-exp(-pow(t0*.00062,1.25));sum=mix(sum,haze,f);o=vec4(sum,smoothstep(0.,.010,-rd.y+(eye.y>-62.?0.:1.)));}`});
 const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));const seaScene=new THREE.Scene(),seaMesh=new THREE.Mesh(tri,seaM);seaMesh.frustumCulled=false;seaScene.add(seaMesh);const flat=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 const show=new THREE.Mesh(tri,new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{t:{value:rt.texture}},vertexShader:'varying vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;varying vec2 vU;void main(){vec2 e=1.1/vec2(textureSize(t,0));gl_FragColor=texture2D(t,vU)*.28+.18*(texture2D(t,vU+e*vec2(1.,.4))+texture2D(t,vU+e*vec2(-1.,-.4))+texture2D(t,vU+e*vec2(-.4,1.))+texture2D(t,vU+e*vec2(.4,-1.)));}'}));show.frustumCulled=false;show.renderOrder=-5;show.name='cloud sea';
 const root=new THREE.Group();root.add(group,show);
 // Drawn with the solid things and before them, so land covers sky and cloud wherever it stands in front.
 root.traverse(o=>{const m=(o as THREE.Mesh).material as THREE.ShaderMaterial|undefined;if(!m)return;m.transparent=false;if(m.blending===THREE.NormalBlending){m.blending=THREE.CustomBlending;m.blendSrc=THREE.SrcAlphaFactor;m.blendDst=THREE.OneMinusSrcAlphaFactor;m.blendSrcAlpha=THREE.ZeroFactor;m.blendDstAlpha=THREE.OneFactor}});const size=new THREE.Vector2();
 return{group:root,env:env.texture,background:bake.texture,
  update(cam,_t,dim){group.position.setFromMatrixPosition(cam.matrixWorld);px.value=renderer.getPixelRatio()*Math.max(.7,renderer.domElement.clientHeight/900||1);gain.value=dim;glow.quaternion.setFromRotationMatrix(cam.matrixWorld)},
  sea(r,cam,scale){r.getDrawingBufferSize(size);const w=Math.max(64,Math.round(size.x*scale)),h=Math.max(64,Math.round(size.y*scale));if(rt.width!==w||rt.height!==h)rt.setSize(w,h);inv.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse).invert();eye.value.setFromMatrixPosition(cam.matrixWorld);const old=r.getRenderTarget(),tm=r.toneMapping;r.toneMapping=THREE.NoToneMapping;r.setRenderTarget(rt);r.render(seaScene,flat);r.setRenderTarget(old);r.toneMapping=tm},
  dispose(){bake.dispose();env.dispose();rt.dispose();vol.dispose()}};
}
/** Round, repeating billows: how far each point is from the nearest of a few scattered centres, at three sizes. */
function billow(n:number){const out=new Uint8Array(n*n*n),r=(i:number,k:number,l:number,s:number)=>{const h=Math.sin(i*127.1+k*311.7+l*74.7+s*19.19)*43758.5453;return h-Math.floor(h)};
 const layers=[4,8,16].map((c,s)=>{const pts=new Float32Array(c*c*c*3);let q=0;for(let z=0;z<c;z++)for(let y=0;y<c;y++)for(let x=0;x<c;x++){pts[q++]=x+r(x,y,z,s);pts[q++]=y+r(x,y,z,s+7);pts[q++]=z+r(x,y,z,s+13)}return{c,pts}});
 const at=(L:{c:number;pts:Float32Array},x:number,y:number,z:number)=>{const c=L.c,px=x*c,py=y*c,pz=z*c,ix=Math.floor(px),iy=Math.floor(py),iz=Math.floor(pz);let m=9;for(let k=-1;k<2;k++)for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const a=(ix+i+c)%c,b=(iy+j+c)%c,d=(iz+k+c)%c,q=(d*c*c+b*c+a)*3,dx=L.pts[q]-a+ix+i-px,dy=L.pts[q+1]-b+iy+j-py,dz=L.pts[q+2]-d+iz+k-pz,v=dx*dx+dy*dy+dz*dz;if(v<m)m=v}return 1-Math.min(1,Math.sqrt(m))};
 let o=0;for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=(x+.5)/n,v=(y+.5)/n,w=(z+.5)/n;out[o++]=255*Math.min(1,at(layers[0],u,v,w)*.62+at(layers[1],u,v,w)*.28+at(layers[2],u,v,w)*.16)}return out}
void AIR;
