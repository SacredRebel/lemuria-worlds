/* eslint-disable @typescript-eslint/no-explicit-any -- patched shader materials, merged buffers and saved data have no useful static type */
// The picture after the picture: contact shading, ray-marched mist with real light shafts, wide soft bloom, dream-lens distortion
// and one tone curve. Everything runs in linear half-float until the last pass.
import * as THREE from 'three';
import {NOISE} from './glsl';
import {U, V, C} from './core';

export interface Quality { name: string; scale: number; samples: number; mist: number; ao: number; shadow: number; mirror: number; grass: number; far: number; fractal: number }
export const QUALITY: Record<string, Quality> = {
  low: {name: 'Low', scale: .7, samples: 0, mist: 0, ao: 0, shadow: 1024, mirror: 0, grass: .25, far: .6, fractal: 40},
  medium: {name: 'Medium', scale: .85, samples: 2, mist: 12, ao: 0, shadow: 2048, mirror: .35, grass: .55, far: .8, fractal: 60},
  high: {name: 'High', scale: 1, samples: 4, mist: 20, ao: 8, shadow: 2048, mirror: .5, grass: 1, far: 1, fractal: 90},
  cinematic: {name: 'Cinematic', scale: 1, samples: 4, mist: 40, ao: 14, shadow: 4096, mirror: 1, grass: 1, far: 1.6, fractal: 140},
};
const QUAD = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DEPTH = /* glsl */`
uniform sampler2D tDepth;uniform mat4 uInvP,uCam;uniform float uNear,uFar;
vec3 viewAt(vec2 uv){float d=texture2D(tDepth,uv).r;vec4 q=uInvP*vec4(vec3(uv,d)*2.-1.,1.);return q.xyz/q.w;}`;
export class Post {
  scene!: THREE.WebGLRenderTarget; mist!: THREE.WebGLRenderTarget; ao!: THREE.WebGLRenderTarget; hdr!: THREE.WebGLRenderTarget; mips: THREE.WebGLRenderTarget[] = []; ups: THREE.WebGLRenderTarget[] = [];
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); w = 0; h = 0;
  fog = {uFogC: {value: C('#88a')}, uFogD: {value: .01}, uFogH: {value: .1}, uFogY: {value: 0}, uSunC: {value: C('#fff')}, uSunD: {value: V(0, 1, 0)}, uBow: {value: 0}, uMistK: {value: 1}, uPl: {value: [V(), V(), V(), V()]}, uPlC: {value: [C(0), C(0), C(0), C(0)]}};
  look = {uExposure: {value: 1}, uBloom: {value: .6}, uSat: {value: 1.05}, uWarp: {value: 0}, uDream: {value: .2}, uFade: {value: 0}, uFadeC: {value: C('#05060f')}, uTint: {value: C('#ffffff')}, uVig: {value: .35}};
  mAo: THREE.ShaderMaterial; mMist: THREE.ShaderMaterial; mMix: THREE.ShaderMaterial; mDown: THREE.ShaderMaterial; mUp: THREE.ShaderMaterial; mOut: THREE.ShaderMaterial;
  constructor(public r: THREE.WebGLRenderer, public q: Quality) {
    const cam = {uInvP: {value: new THREE.Matrix4()}, uCam: {value: new THREE.Matrix4()}, uNear: {value: .1}, uFar: {value: 1000}, tDepth: {value: null as any}};
    const mk = (fragmentShader: string, uniforms: any, defines: any = {}) => new THREE.ShaderMaterial({vertexShader: QUAD, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false});
    this.mAo = mk(DEPTH + NOISE + `varying vec2 vUv;uniform vec2 uPx;uniform mat4 uProj;void main(){vec3 p=viewAt(vUv);if(-p.z>120.){gl_FragColor=vec4(1.);return;}
      vec3 a=viewAt(vUv+vec2(uPx.x,0.))-p,b=p-viewAt(vUv-vec2(uPx.x,0.)),c=viewAt(vUv+vec2(0.,uPx.y))-p,d=p-viewAt(vUv-vec2(0.,uPx.y));
      vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));float r=.35+.02*-p.z,o=0.,ph=6.28*h21(gl_FragCoord.xy);
      for(int i=0;i<AO_N;i++){float k=(float(i)+.5)/float(AO_N);float an=ph+k*17.;vec2 off=vec2(cos(an),sin(an))*sqrt(k)*r;vec4 s=uProj*vec4(p+vec3(off,0.),1.);vec3 q=viewAt(s.xy/s.w*.5+.5);vec3 v=q-p;float l=length(v)+1e-4;o+=max(0.,dot(n,v/l)-.12)*smoothstep(r*2.4,r*.4,l);}
      gl_FragColor=vec4(clamp(1.-1.9*o/float(AO_N),0.,1.));}`, {...cam, uPx: {value: new THREE.Vector2()}, uProj: {value: new THREE.Matrix4()}}, {AO_N: 8});
    this.mMist = mk(DEPTH + NOISE + /* glsl */`varying vec2 vUv;uniform vec3 uFogC,uSunC,uSunD,uPl[4],uPlC[4];uniform float uFogD,uFogH,uFogY,uBow,uMistK,uTime,uBeat;uniform sampler2D tShadow;uniform mat4 uShadowM;uniform float uHasShadow;
      float unpackD(vec4 v){return dot(v,vec4(255./256.,255./256./256.,255./256./65536.,1./16777216.));}
      float dens(vec3 p){return uFogD*exp(-max(p.y-uFogY,0.)*uFogH);}
      void main(){vec3 vp=viewAt(vUv);float L=min(length(vp),uFar);vec3 vd=normalize(vp);vec3 rd=normalize((uCam*vec4(vd,0.)).xyz),ro=uCam[3].xyz;bool sky=texture2D(tDepth,vUv).r>.99999;
       float mu=dot(rd,uSunD);vec3 inS=vec3(0.);float T=1.;vec3 phase=uFogC+uSunC*(.10*pow(max(mu,0.),3.)+.32*pow(max(mu,0.),18.));
       if(sky)L=min(L,260.);
       #if MIST_N>0
       float R=min(L,90.),dt=R/float(MIST_N),t=dt*(h21(gl_FragCoord.xy)+.0);
       for(int i=0;i<MIST_N;i++){float k=(float(i)+h21(gl_FragCoord.xy))/float(MIST_N);t=R*k*k;float st=R*(2.*k+1./float(MIST_N))/float(MIST_N);vec3 p=ro+rd*t;
        float d=dens(p)*(.25+1.5*smoothstep(.25,.75,vn(p*.11+vec3(uTime*.03,-uTime*.012,uTime*.02))*.65+.35*vn(p*.37-vec3(uTime*.05,0.,0.))));
        float sh=1.;if(uHasShadow>.5){vec4 q=uShadowM*vec4(p,1.);q.xyz/=q.w;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)sh=step(q.z-.002,unpackD(texture2D(tShadow,q.xy)));}
        vec3 l=uFogC*(.55+.45*sh)+uSunC*sh*(.05+.55*pow(max(mu,0.),4.));
        for(int j=0;j<4;j++){vec3 e=uPl[j]-p;l+=uPlC[j]*(1.+.6*uBeat)*1.6/(1.+dot(e,e)*.55);}
        float a=1.-exp(-d*uMistK*st*1.6);inS+=T*a*l;T*=1.-a;}
       L=max(L-R,0.);ro+=rd*R;
       #endif
       /* the rest of the way: height fog in closed form */
       float ky=rd.y*uFogH;float od=dens(ro)*uMistK*(abs(ky)<1e-4?L:(1.-exp(-clamp(ky*L,-20.,20.)))/ky);float a=1.-exp(-max(od,0.));if(sky)a*=.75;inS+=T*a*phase;T*=1.-a;
       if(uBow>.001){float an=degrees(acos(clamp(dot(rd,normalize(vec3(-uSunD.x,-uSunD.y*.35,-uSunD.z))),-1.,1.)));float b=(an-39.5)/3.4;vec3 c=clamp(vec3(1.-abs(b-1.)*1.7,1.-abs(b-.5)*1.8,1.-abs(b-.05)*1.9),0.,1.);float b2=(an-51.)/4.;vec3 c2=clamp(vec3(1.-abs(b2)*1.8,1.-abs(b2-.5)*1.8,1.-abs(b2-1.)*1.8),0.,1.);
        inS+=uBow*(c+.28*c2)*smoothstep(12.,70.,length(vp))*.55*smoothstep(-.12,.08,rd.y+.1);}
       gl_FragColor=vec4(inS,T);}`, {...cam, ...this.fog, uTime: U.uTime, uBeat: U.uBeat, tShadow: {value: null}, uShadowM: {value: new THREE.Matrix4()}, uHasShadow: {value: 0}}, {MIST_N: 20});
    this.mMix = mk(`varying vec2 vUv;uniform sampler2D tScene,tMist,tAo;uniform vec2 uPx;uniform float uAo;
      vec4 soft(sampler2D t){return .25*(texture2D(t,vUv+uPx*vec2(.5,.5))+texture2D(t,vUv+uPx*vec2(-.5,.5))+texture2D(t,vUv+uPx*vec2(.5,-.5))+texture2D(t,vUv+uPx*vec2(-.5,-.5)));}
      void main(){vec3 c=min(max(texture2D(tScene,vUv).rgb,0.),vec3(12.));if(!(c.r+c.g+c.b<40.))c=vec3(0.);if(uAo>.5)c*=mix(vec3(.34,.3,.38),vec3(1.),soft(tAo).r);vec4 m=soft(tMist);gl_FragColor=vec4(c*m.a+m.rgb,1.);}`, {tScene: {value: null}, tMist: {value: null}, tAo: {value: null}, uPx: {value: new THREE.Vector2()}, uAo: {value: 1}});
    this.mDown = mk(`varying vec2 vUv;uniform sampler2D t;uniform vec2 uPx;uniform float uFirst;vec3 s(vec2 o){vec3 c=texture2D(t,vUv+o*uPx).rgb;if(uFirst>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.55,1.7,l)/(1.+l*.12);}return c;}
      void main(){vec3 c=s(vec2(0.))*.25+(s(vec2(1.,1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.)))*.125+(s(vec2(2.,0.))+s(vec2(-2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625;gl_FragColor=vec4(c,1.);}`, {t: {value: null}, uPx: {value: new THREE.Vector2()}, uFirst: {value: 0}});
    this.mUp = mk(`varying vec2 vUv;uniform sampler2D t,tB;uniform vec2 uPx;uniform float uK;vec3 s(float x,float y){return texture2D(t,vUv+vec2(x,y)*uPx).rgb;}
      void main(){vec3 c=(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.)+2.*(s(-1.,0.)+s(1.,0.)+s(0.,-1.)+s(0.,1.))+4.*s(0.,0.))/16.;gl_FragColor=vec4(texture2D(tB,vUv).rgb+c*uK,1.);}`, {t: {value: null}, tB: {value: null}, uPx: {value: new THREE.Vector2()}, uK: {value: .85}});
    this.mOut = mk(NOISE + /* glsl */`varying vec2 vUv;uniform sampler2D t,tBloom;uniform float uExposure,uBloom,uSat,uWarp,uDream,uFade,uTime,uVig,uAspect;uniform vec3 uFadeC,uTint;
      vec3 aces(vec3 x){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=A*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(B*x,0.,1.);}
      void main(){vec2 q=vUv-.5,a=vec2(q.x*uAspect,q.y);float r=length(a);vec2 uv=vUv;
       /* slow lens breathing at the rim only; the middle of the picture never moves */
       float rim=smoothstep(.42,1.,r)*uDream;uv+=rim*.006*vec2(sin(vUv.y*7.+uTime*.35),cos(vUv.x*6.+uTime*.3));
       /* portal passage: a turning funnel */
       if(uWarp>.001){float w=uWarp*uWarp*exp(-r*1.6);float g=w*2.6;vec2 z=mat2(cos(g),sin(g),-sin(g),cos(g))*a*(1.-.55*uWarp);uv=vec2(z.x/uAspect,z.y)+.5;}
       vec2 ca=q*(.0012*uDream+.010*uWarp+rim*.004);vec3 c=vec3(texture2D(t,uv+ca).r,texture2D(t,uv).g,texture2D(t,uv-ca).b);
       vec3 b=texture2D(tBloom,uv).rgb;c+=b*uBloom*.20;
       if(uWarp>.001){float an=atan(a.y,a.x);c=mix(c,c*.6+.55*spectrum(an*.159+r*.5-uTime*.03)*smoothstep(0.,.5,r),uWarp*.55);}
       c*=uExposure*uTint;c*=1.-uVig*smoothstep(.35,1.15,r);c=aces(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat);
       c=mix(c,uFadeC,uFade);c=clamp(c,0.,1.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));c+=(h21(gl_FragCoord.xy+fract(uTime)*61.)-.5)/160.;gl_FragColor=vec4(c,1.);}`, {t: {value: null}, tBloom: {value: null}, uTime: U.uTime, uAspect: {value: 1}, ...this.look});
    this.setQuality(q);
  }
  setQuality(q: Quality) { this.q = q; this.mMist.defines.MIST_N = q.mist; this.mMist.needsUpdate = true; this.mAo.defines.AO_N = Math.max(1, q.ao); this.mAo.needsUpdate = true; if (this.w) this.size(this.w, this.h); }
  size(w: number, h: number) {
    this.w = w; this.h = h; this.dispose(); const f = {type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter}, T = (a: number, b: number) => new THREE.WebGLRenderTarget(Math.max(1, Math.round(a)), Math.max(1, Math.round(b)), f);
    this.scene = new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, samples: this.q.samples, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType)});
    this.mist = T(w / 2, h / 2); this.ao = T(w / 2, h / 2); this.hdr = T(w, h); this.mips = []; this.ups = []; for (let i = 1, a = w / 2, b = h / 2; i <= 6 && b > 6; i++, a /= 2, b /= 2) { this.mips.push(T(a, b)); this.ups.push(T(a, b)); }
  }
  dispose() { for (const t of [this.scene, this.mist, this.ao, this.hdr, ...this.mips, ...this.ups]) { t?.depthTexture?.dispose(); t?.dispose(); } }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.tri.material = m; this.r.setRenderTarget(to); this.r.render(this.tri, this.cam); }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, sun: THREE.DirectionalLight, to: THREE.WebGLRenderTarget | null = null) {
    const r = this.r; r.setRenderTarget(this.scene); r.clear(); r.render(scene, cam);
    for (const m of [this.mAo, this.mMist]) { m.uniforms.uInvP.value.copy(cam.projectionMatrixInverse); m.uniforms.uCam.value.copy(cam.matrixWorld); m.uniforms.tDepth.value = this.scene.depthTexture; m.uniforms.uFar.value = cam.far; }
    if (this.q.ao) { this.mAo.uniforms.uProj.value.copy(cam.projectionMatrix); this.mAo.uniforms.uPx.value.set(1 / this.w, 1 / this.h); this.pass(this.mAo, this.ao); }
    const sm = sun.shadow.map; this.mMist.uniforms.uHasShadow.value = sm && sun.castShadow ? 1 : 0; this.mMist.uniforms.tShadow.value = sm?.texture ?? null; this.mMist.uniforms.uShadowM.value.copy(sun.shadow.matrix); this.pass(this.mMist, this.mist);
    const u = this.mMix.uniforms; u.tScene.value = this.scene.texture; u.tMist.value = this.mist.texture; u.tAo.value = this.ao.texture; u.uAo.value = this.q.ao ? 1 : 0; u.uPx.value.set(1 / this.mist.width, 1 / this.mist.height); this.pass(this.mMix, this.hdr);
    let src = this.hdr; this.mips.forEach((m, i) => { this.mDown.uniforms.t.value = src.texture; this.mDown.uniforms.uFirst.value = i ? 0 : 1; this.mDown.uniforms.uPx.value.set(1 / src.width, 1 / src.height); this.pass(this.mDown, m); src = m; });
    let up = this.mips[this.mips.length - 1]; for (let i = this.mips.length - 2; i >= 0; i--) { const n = this.mUp.uniforms; n.t.value = up.texture; n.tB.value = this.mips[i].texture; n.uPx.value.set(1 / up.width, 1 / up.height); this.pass(this.mUp, this.ups[i]); up = this.ups[i]; }
    this.mOut.uniforms.t.value = this.hdr.texture; this.mOut.uniforms.tBloom.value = up.texture; this.mOut.uniforms.uAspect.value = this.w / this.h; this.pass(this.mOut, to); r.setRenderTarget(null);
  }
}
