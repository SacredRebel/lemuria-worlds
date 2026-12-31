/* eslint-disable @typescript-eslint/no-explicit-any -- patched shader materials, merged buffers and saved data have no useful static type */
// Living light: portals, mandalas, motes, winged crowds, water, falls, beams and a ray-marched fractal.
import * as THREE from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {NOISE, SKY} from './glsl';
import {C, U, V, TAU, rng, painted, mat} from './core';

const std = 'varying vec2 vUv;varying vec3 vW,vN;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}';
const add = {transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide};
export type SkyArr = THREE.Vector3[];
/** A window into another realm: the far side's own sky, seen with true parallax, held behind moving line work. */
export function portalSurface(sky: SkyArr, tint: any, open = 1) {
  return new THREE.ShaderMaterial({uniforms: {uTime: U.uTime, uBeat: U.uBeat, uSky: {value: sky}, uTint: {value: C(tint)}, uOpen: {value: open}, uGlow: U.uGlow}, side: THREE.DoubleSide, transparent: true, vertexShader: std,
    fragmentShader: NOISE + SKY + `varying vec2 vUv;varying vec3 vW,vN;uniform float uTime,uBeat,uOpen,uGlow;uniform vec3 uTint;void main(){vec2 p=vUv*2.-1.;float r=length(p);if(r>1.)discard;vec3 rd=normalize(vW-cameraPosition);
     float ripple=sin(r*16.-uTime*.8)*.02*(1.-r);vec3 n=normalize(vN+vec3(p.x,p.y,0.)*ripple*3.);vec3 q=refract(rd,faceforward(n,rd,n),.985);q.y=q.y*.9+.16+p.y*.16;
     vec3 c=dreamSky(normalize(q),uSky,uTime,1.);float hill=.10+.10*fbm(vec3(q.x*3.+4.,q.z*3.,1.))-.02;c=mix(c,uSky[3]*.7+uSky[2]*.12,smoothstep(.012,-.012,normalize(q).y-hill));
     float a=atan(p.y,p.x);float sw=fbm(vec3(cos(a+r*3.-uTime*.12)*2.*r,sin(a+r*3.-uTime*.12)*2.*r,uTime*.07));
     float m=mandala(p*1.0,9.,uTime,.5+.5*sin(uTime*.11));float edge=smoothstep(.55,1.,r);
     vec3 e=uTint*(edge*edge*(.35+1.5*sw)+m*(.10+.55*edge)+.05)*(1.+.4*uBeat);
     vec3 shut=c*.34+uTint*(.04+.30*m+.30*sw*sw*edge);c=mix(shut,c*.95+e,uOpen);gl_FragColor=vec4(c*mix(.7,1.,uGlow),1.);}`});
}
/** Glowing line mandala on any flat piece. progress 0..1 lights it from the middle. */
export function mandalaMaterial(color: any, n = 12, o: {gain?: number; progress?: number; color2?: any} = {}) {
  return new THREE.ShaderMaterial({uniforms: {uTime: U.uTime, uBeat: U.uBeat, uGlow: U.uGlow, uC: {value: C(color)}, uC2: {value: C(o.color2 ?? color)}, uN: {value: n}, uGain: {value: o.gain ?? 1}, uP: {value: o.progress ?? 1}}, ...add, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: std,
    fragmentShader: NOISE + `varying vec2 vUv;varying vec3 vW;uniform float uTime,uBeat,uGlow,uN,uGain,uP;uniform vec3 uC,uC2;void main(){vec2 p=vUv*2.-1.;float r=length(p);if(r>1.)discard;float m=mandala(p,uN,uTime,.5+.5*sin(uTime*.09));
     float lit=smoothstep(uP+.02,uP-.1,r);float wave=.5+.5*sin(r*9.-uTime*.7);vec3 c=mix(uC,uC2,wave);c=mix(c,spectrum(r*.6-uTime*.015),.22);float k=m*(.16+.84*lit)*(.65+.35*wave)*(1.+.7*uBeat)+.045*lit*(1.-r);gl_FragColor=vec4(c*k*uGain*uGlow,1.);}`});
}
export function mandalaDisc(R: number, color: any, n = 12, o: any = {}) { const m = new THREE.Mesh(new THREE.CircleGeometry(R, 64), mandalaMaterial(color, n, o)); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; return m; }
/** A puzzle ring: one turning band of a mandala with a bright mark that must meet its neighbours'. */
export function ringBand(r0: number, r1: number, color: any, marks: number[]) {
  const g = new THREE.RingGeometry(r0, r1, 128, 1), m = new THREE.ShaderMaterial({uniforms: {uTime: U.uTime, uGlow: U.uGlow, uC: {value: C(color)}, uLit: {value: 0}, uR: {value: new THREE.Vector2(r0, r1)}, uM: {value: [...marks, 9, 9, 9].slice(0, 3)}}, ...add, vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: NOISE + `varying vec2 vP;uniform float uTime,uGlow,uLit,uM[3];uniform vec2 uR;uniform vec3 uC;void main(){float r=length(vP),a=atan(vP.y,vP.x),k=(r-uR.x)/(uR.y-uR.x);float w=fwidth(k);
     float e=smoothstep(.05+w,.05,k)+smoothstep(.95-w,.95,k);float N=24.;float pt=abs(sin(a*N*.5));e+=.8*(1.-smoothstep(.04,.04+w*2.,abs(k-.18-.5*pt)))+.5*(1.-smoothstep(.03,.03+w*2.,abs(k-.8+.5*pt)));
     float mk=0.;for(int i=0;i<3;i++){float d=abs(mod(a-uM[i]+3.14159,6.28318)-3.14159)*r;mk+=smoothstep(.34,.0,d);}vec3 c=uC*(e*.55*(.6+uLit)+.03)+mix(vec3(1.,.93,.75),spectrum(k*.4+.1),.3)*mk*(1.+uLit)*1.2;gl_FragColor=vec4(c*uGlow,1.);}`});
  const mesh = new THREE.Mesh(g, m); mesh.rotation.x = -Math.PI / 2; mesh.renderOrder = 2; return mesh;
}
/** Drifting light around the camera, endless in every direction, that gathers toward whoever walks through it. */
export function motes(count: number, o: {color: any; color2?: any; size?: number; box?: number; rise?: number; y0?: number; y1?: number; gain?: number}) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), r = rng(count), s = new Float32Array(count * 4); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv; for (let i = 0; i < count * 4; i++) s[i] = r(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = count;
  const box = o.box ?? 46, m = new THREE.ShaderMaterial({uniforms: {uTime: U.uTime, uPlayer: U.uPlayer, uMotion: U.uMotion, uTouch: U.uTouch, uHigh: U.uHigh, uGlow: U.uGlow, uAwake: U.uAwake, uA: {value: C(o.color)}, uB: {value: C(o.color2 ?? o.color)}, uS: {value: o.size ?? .06}, uBox: {value: box}, uRise: {value: o.rise ?? .15}, uYr: {value: new THREE.Vector2(o.y0 ?? 0, o.y1 ?? 14)}, uGain: {value: o.gain ?? 1}}, ...add,
    vertexShader: `attribute vec4 seed;uniform float uTime,uS,uBox,uRise,uMotion,uTouch;uniform vec3 uPlayer;uniform vec2 uYr;varying vec2 vUv;varying float vS,vF;void main(){vUv=uv*2.-1.;float t=uTime*mix(.25,1.,uMotion);vec3 p=seed.xyz*uBox;float hy=uYr.y-uYr.x;
      p+=vec3(sin(t*.21+seed.w*40.)+.5*sin(t*.5+seed.x*30.),0.,cos(t*.17+seed.y*50.))*1.1;p.x=mod(p.x-cameraPosition.x,uBox)-uBox*.5+cameraPosition.x;p.z=mod(p.z-cameraPosition.z,uBox)-uBox*.5+cameraPosition.z;p.y=uYr.x+mod(seed.y*hy+t*uRise*(.4+seed.w),hy);
      vec3 to=uPlayer+vec3(0.,1.3,0.)-p;float d=length(to);float pull=smoothstep(6.,1.,d)*uTouch;vec3 sw=normalize(cross(to,vec3(0.,1.,0.))+1e-4);p+=to*pull*.45+sw*pull*1.4*sin(t*.6+seed.w*6.28);
      vS=seed.w;float e=distance(p,cameraPosition);vF=smoothstep(uBox*.5,uBox*.3,e)*smoothstep(.6,2.,e)*smoothstep(0.,.12,seed.y*.0+mod(seed.y*hy+t*uRise*(.4+seed.w),hy)/hy);
      vec4 mv=viewMatrix*vec4(p,1.);mv.xy+=position.xy*uS*(.5+1.2*seed.x)*(1.+pull*.8);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec2 vUv;varying float vS,vF;uniform vec3 uA,uB;uniform float uTime,uHigh,uGlow,uGain,uAwake;void main(){float r=length(vUv);float g=exp(-r*r*7.)+.6*smoothstep(.22,.0,r);gl_FragColor=vec4(mix(uA,uB,vS)*g*vF*uGain*(1.2+.35*sin(uTime*.8+vS*60.)+uHigh)*(.7+.5*uAwake)*uGlow,1.);}`});
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; return mesh;
}
export type Wing = 'moth' | 'butterfly' | 'fairy' | 'bird' | 'dragonfly' | 'fish';
/** Winged things that fly on the GPU: each has a home, an orbit and a beat. */
export function flyers(kind: Wing, homes: {p: THREE.Vector3; r: number; h?: number; c?: any}[], per: number, o: {size?: number; speed?: number; glow?: number} = {}) {
  const r = rng(homes.length * 7 + per), parts: any[] = [], wing = (sx: number, sz: number, z: number, ang: number, c: any, c2: any) => { for (const s of [-1, 1]) { const n = 14, pos = [0, 0, z], col: number[] = [], idx: number[] = []; for (let i = 0; i <= n; i++) { const a = (i / n - .5) * 2.1 + ang, k = Math.pow(Math.cos((i / n - .5) * 2.6), .6) || 0; pos.push(s * Math.cos(a) * sx * (.35 + .65 * k), 0, z + Math.sin(a) * sz * (.4 + .6 * k)); } for (let i = 1; i <= n; i++) idx.push(0, i, i + 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); parts.push([g, null, {color: '#ffffff', fn: (p: THREE.Vector3, _n: any, cc: THREE.Color) => cc.copy(C(c)).lerp(C(c2), Math.min(1, Math.hypot(p.x / sx, (p.z - z) / sz))), swayFn: (p: THREE.Vector3) => p.x / sx}]); } };
  const body = (g: THREE.BufferGeometry, m: THREE.Matrix4, c: any) => parts.push([g, m, {color: c}]);
  if (kind === 'moth' || kind === 'butterfly') { wing(1, .8, .1, .35, '#2a1a14', '#ffffff'); wing(.75, .7, -.15, -.7, '#ffffff', '#6b5a78'); body(new THREE.CapsuleGeometry(.07, .5, 3, 8), mat(0, 0, 0, 0, 1, Math.PI / 2), '#2a201c'); }
  if (kind === 'dragonfly') { wing(1.1, .3, .22, .12, '#ffffff', '#bfefff'); wing(1, .3, -.02, -.12, '#ffffff', '#bfefff'); body(new THREE.CylinderGeometry(.03, .06, 1.3, 6), mat(0, 0, -.35, 0, 1, Math.PI / 2), '#8fe0ff'); body(new THREE.SphereGeometry(.1, 8, 6), mat(0, 0, .35), '#ffffff'); }
  if (kind === 'bird') { wing(1.35, .42, .05, -.1, '#ffffff', '#ffffff'); body(new THREE.ConeGeometry(.13, 1, 8), mat(0, 0, .15, 0, 1, Math.PI / 2), '#ffffff'); body(new THREE.ConeGeometry(.16, .5, 3), mat(0, 0, -.5, 0, 1, Math.PI / 2), '#ffffff'); }
  if (kind === 'fish') { wing(.55, .4, .1, -.3, '#ffffff', '#ffffff'); body(new THREE.SphereGeometry(.2, 10, 8), mat(0, 0, .1, 0, [.6, .8, 2.4]), '#ffffff'); body(new THREE.ConeGeometry(.22, .5, 4), mat(0, 0, -.65, 0, [.3, 1, 1], Math.PI / 2), '#ffffff'); }
  if (kind === 'fairy') { wing(.9, .55, -.12, .75, '#ffffff', '#d9f4ff'); wing(.6, .45, -.12, -.5, '#ffffff', '#ffe3f4');
    body(new THREE.LatheGeometry([[0, .16], [.09, .14], [.07, .02], [.16, -.22], [.27, -.5], [.24, -.52], [0, -.46]].map(([a, b]) => new THREE.Vector2(a, b)).reverse(), 14), mat(0, 0, 0), '#ffe9c9'); body(new THREE.SphereGeometry(.105, 12, 10), mat(0, .27, .01), '#ffd9bd'); body(new THREE.SphereGeometry(.115, 12, 10), mat(0, .3, -.025), '#8a4f2c'); body(new THREE.SphereGeometry(.06, 8, 6), mat(0, .42, -.03), '#8a4f2c');
    for (const s of [-1, 1]) { body(new THREE.CapsuleGeometry(.025, .3, 2, 6), mat(s * .15, -.02, .08, 0, 1, -.7, s * .5), '#ffd9bd'); body(new THREE.CapsuleGeometry(.03, .3, 2, 6), mat(s * .06, -.64, 0), '#ffd9bd'); } }
  const g0 = painted(parts), g = new THREE.InstancedBufferGeometry(); g.index = g0.index; for (const k of ['position', 'normal', 'color', 'fx']) g.setAttribute(k, g0.attributes[k]);
  const n = homes.length * per, A = new Float32Array(n * 4), B = new Float32Array(n * 4), D = new Float32Array(n * 3); homes.forEach((h, i) => { for (let j = 0; j < per; j++) { const k = i * per + j, c = C(h.c ?? '#ffffff').offsetHSL(r.r(-.05, .05), 0, r.r(-.08, .08)); A.set([h.p.x, h.p.y, h.p.z, r()], k * 4); B.set([h.r * r.r(.35, 1), (h.h ?? 1) * r.r(.4, 1), r.r(.6, 1.4) * (r() < .5 ? -1 : 1), r.r(.7, 1.3)], k * 4); D.set([c.r, c.g, c.b], k * 3); } });
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(D, 3)); g.instanceCount = n;
  const beat = {moth: 9, butterfly: 7, fairy: 15, bird: 4.2, dragonfly: 22, fish: 3}[kind], m = new THREE.ShaderMaterial({uniforms: {uTime: U.uTime, uMotion: U.uMotion, uGlow: U.uGlow, uS: {value: o.size ?? .2}, uSp: {value: o.speed ?? .3}, uBt: {value: beat}, uG: {value: o.glow ?? .5}, uSun: {value: V(0, 1, 0)}, uSunC: {value: C('#fff')}, uAmb: {value: C('#445')}}, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 iA,iB;attribute vec3 iC,color;attribute vec2 fx;uniform float uTime,uS,uSp,uBt,uMotion;varying vec3 vC,vN;varying float vW;
     vec3 path(float t){float a=t*iB.z+iA.w*6.283;return vec3(cos(a)+.35*cos(a*2.3+iA.w*9.),.5*sin(a*1.7+iA.w*20.)*iB.y/iB.x+.25*sin(a*3.1)*iB.y/iB.x,sin(a)+.35*sin(a*1.9+iA.w*5.))*iB.x+iA.xyz;}
     void main(){float t=uTime*uSp*mix(.35,1.,uMotion);vec3 c=path(t),f=normalize(path(t+.04)-c+1e-5);vec3 r=normalize(cross(vec3(0.,1.,0.),f)),u=cross(f,r);vec3 p=position;float w=fx.x;
      float fl=sin(uTime*uBt*mix(.3,1.,uMotion)*iB.w+iA.w*40.)*.75+.18;if(abs(w)>.001){float g=fl;p=vec3(p.x*cos(g),p.y+abs(p.x)*sin(g),p.z);}
      vec3 q=c+(r*p.x+u*p.y+f*p.z)*uS*iB.w;vC=color*iC;vN=normalize(r*normal.x+u*normal.y+f*normal.z);vW=abs(w);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
    fragmentShader: `varying vec3 vC,vN;varying float vW;uniform float uG,uGlow;uniform vec3 uSun,uSunC,uAmb;void main(){float l=abs(dot(normalize(vN),uSun));gl_FragColor=vec4(vC*(uAmb+uSunC*(.25+.75*l)*.35)+vC*uG*(.4+vW)*uGlow,1.);}`});
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.userData.lit = m; return mesh;
}
const WATER_F = /* glsl */`varying vec3 vW;varying vec4 vR;varying float vD;uniform float uTime,uBeat,uGlow,uMirror,uRip,uIrid;uniform vec3 uDeep,uShal,uLum,uSunC,uPlayer;uniform sampler2D tDiffuse;uniform vec2 uFlow;
 vec2 rip(vec2 p,float t){float e=.09;float a=fbm2(vec3(p,t)),b=fbm2(vec3(p+vec2(e,0.),t)),c=fbm2(vec3(p+vec2(0.,e),t));return vec2(a-b,a-c)/e;}
 void main(){vec3 v=normalize(cameraPosition-vW);float d=distance(cameraPosition,vW);vec2 f=uFlow*uTime;vec2 g=rip(vW.xz*.55-f*.5,uTime*.22)*.6+rip(vW.xz*2.1-f,uTime*.4)*.32*smoothstep(50.,5.,d);
  float pd=distance(vW.xz,uPlayer.xz);g+=normalize(vW.xz-uPlayer.xz+1e-4)*sin(pd*6.-uTime*3.)*exp(-pd*.9)*.35*step(abs(vW.y-uPlayer.y),1.);
  vec3 n=normalize(vec3(g.x*uRip,1.,g.y*uRip));float fr=.03+.97*pow(1.-max(dot(n,v),0.),5.);vec3 r=reflect(-v,n);r.y=abs(r.y);
  vec3 sky=dreamSky(normalize(r),uSky,uTime,0.);vec3 rf=sky;if(uMirror>.5){vec2 q=vR.xy/vR.w+n.xz*.045;rf=texture2D(tDiffuse,q).rgb;}
  float dp=clamp(vD,0.,1.);vec3 b=mix(uShal,uDeep,smoothstep(0.,.8,dp));float ca=pow(1.-abs(2.*fbm2(vec3(vW.xz*1.3-f*.7,uTime*.25))-1.),7.);b+=uLum*(ca*.55+.10+.25*uBeat)*uGlow*(1.-.35*dp);
  vec3 sd=normalize(uSky[4]);float sp=pow(max(dot(r,sd),0.),260.);vec3 c=mix(b,rf,clamp(fr+uIrid*.35,0.,1.));c+=uIrid*.12*spectrum(fr*2.+g.x)*rf;c+=uSunC*sp*1.6;
  float ed=smoothstep(.0,.07,dp);float foam=smoothstep(.55,.8,vn(vec3(vW.xz*3.-f*1.4,uTime*.4)))*smoothstep(.16,.02,dp)*.35;c+=foam*(.35+uLum);gl_FragColor=vec4(c,ed);}`;
export interface WaterOpts { deep: any; shallow: any; lum?: any; flow?: [number, number]; ripple?: number; irid?: number }
/** Water with true planar reflection where the device allows it, a sky reflection otherwise. */
export function water(sky: SkyArr, y: number, size: number, seg: number, depth: (x: number, z: number) => number, o: WaterOpts, mirror: number, at = V()) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg), p = g.attributes.position, d = new Float32Array(p.count); for (let i = 0; i < p.count; i++) d[i] = (y - depth(p.getX(i) + at.x, -p.getY(i) + at.z)) / 2.2; g.setAttribute('dep', new THREE.BufferAttribute(d, 1));
  // Drop dry quads so the mirror only covers wet ground.
  const ix = g.index!, keep: number[] = []; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (Math.max(d[a], d[b], d[c]) > -.02) keep.push(a, b, c); } g.setIndex(keep);
  const shader = {name: 'DreamWater', uniforms: {uSky: {value: null}, tDiffuse: {value: null}, textureMatrix: {value: null}, color: {value: null}, uDeep: {value: C(o.deep)}, uShal: {value: C(o.shallow)}, uLum: {value: C(o.lum ?? 0)}, uFlow: {value: new THREE.Vector2(...(o.flow ?? [0, 0]))}, uRip: {value: o.ripple ?? .5}, uIrid: {value: o.irid ?? 0}, uMirror: {value: mirror ? 1 : 0}, uSunC: {value: C('#fff')}},
    vertexShader: 'attribute float dep;uniform mat4 textureMatrix;varying vec3 vW;varying vec4 vR;varying float vD;void main(){vD=dep;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=textureMatrix*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: NOISE + SKY + WATER_F};
  let mesh: any; if (mirror) mesh = new Reflector(g, {textureWidth: Math.round(1600 * mirror), textureHeight: Math.round(900 * mirror), clipBias: .02, multisample: mirror > .6 ? 4 : 0, shader} as any); else mesh = new THREE.Mesh(g, new THREE.ShaderMaterial(shader as any));
  const m = mesh.material as THREE.ShaderMaterial; if (!mirror) m.uniforms.textureMatrix.value = new THREE.Matrix4(); m.uniforms.uSky.value = sky; for (const k of ['uTime', 'uBeat', 'uGlow', 'uPlayer'] as const) m.uniforms[k] = U[k]; m.uniforms.uSunC.value = sky[5]; m.transparent = true; m.needsUpdate = true;
  mesh.rotation.x = -Math.PI / 2; mesh.position.set(at.x, y, at.z); mesh.renderOrder = 1; mesh.userData.water = true; return mesh as THREE.Mesh;
}
export function waterfall(w: number, h: number, color: any, bend = 1) {
  const g = new THREE.PlaneGeometry(w, h, 18, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = .5 - p.getY(i) / h, x = p.getX(i); p.setZ(i, bend * Math.sqrt(t) * 1.6 - Math.abs(x / w) * .6 + Math.sin(x * 2.3) * .15); } g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.ShaderMaterial({uniforms: {uTime: U.uTime, uGlow: U.uGlow, uC: {value: C(color)}, uH: {value: h}}, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: std, fragmentShader: NOISE + `varying vec2 vUv;varying vec3 vW;uniform float uTime,uGlow,uH;uniform vec3 uC;void main(){float s=vn(vec3(vUv.x*22.,vUv.y*uH*.28+uTime*1.3,0.))*.6+.4*vn(vec3(vUv.x*60.,vUv.y*uH*.7+uTime*2.2,4.));float e=smoothstep(0.,.12,vUv.x)*smoothstep(1.,.88,vUv.x);
   float b=smoothstep(.25,0.,vUv.y);vec3 c=mix(uC*.55,vec3(.95,.98,1.),smoothstep(.35,.85,s+b*.4));gl_FragColor=vec4(c*1.05,e*(.35+.6*smoothstep(.25,.7,s)+b*.25));}`}));
}
export function beam(from: THREE.Vector3, to: THREE.Vector3, color: any, r = .12, gain = 1) {
  const d = to.clone().sub(from), g = new THREE.CylinderGeometry(r, r, 1, 12, 1, true); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({uniforms: {uTime: U.uTime, uGlow: U.uGlow, uC: {value: C(color)}, uK: {value: gain}}, ...add, vertexShader: std, fragmentShader: NOISE + `varying vec2 vUv;varying vec3 vW,vN;uniform float uTime,uGlow,uK;uniform vec3 uC;void main(){float f=pow(abs(dot(normalize(vN),normalize(cameraPosition-vW))),2.5);gl_FragColor=vec4(uC*f*uK*(.6+.5*vn(vec3(vUv.y*14.-uTime*.7,vUv.x*4.,0.)))*uGlow,1.);}`}));
  m.position.copy(from).addScaledVector(d, .5); m.scale.y = d.length(); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.renderOrder = 4; return m;
}
/** Soft upright pillar of light that marks something waiting. */
export function pillar(color: any, h = 9, r = .5) { return new THREE.Mesh(new THREE.CylinderGeometry(r * 1.5, r, h, 20, 1, true).translate(0, h / 2, 0), new THREE.ShaderMaterial({uniforms: {uTime: U.uTime, uGlow: U.uGlow, uC: {value: C(color)}, uK: {value: 1}}, ...add, vertexShader: std, fragmentShader: `varying vec2 vUv;varying vec3 vW,vN;uniform float uTime,uGlow,uK;uniform vec3 uC;void main(){float f=pow(abs(dot(normalize(vN),normalize(cameraPosition-vW))),2.);gl_FragColor=vec4(uC*f*uK*pow(max(1.-vUv.y,0.),1.6)*(.35+.08*sin(uTime*.9))*uGlow,1.);}`})); }
/** A folding power fractal, marched inside a sphere, that writes true depth so mist and shadows of the scene still sit around it. */
export function fractal(R: number, colors: [any, any, any], steps: number) {
  return new THREE.Mesh(new THREE.SphereGeometry(R, 32, 24), new THREE.ShaderMaterial({uniforms: {uTime: U.uTime, uBeat: U.uBeat, uGlow: U.uGlow, uMotion: U.uMotion, uAwake: U.uAwake, uC: {value: V()}, uR: {value: R}, uInv: {value: new THREE.Matrix4()}, uVP: {value: new THREE.Matrix4()}, uA: {value: C(colors[0])}, uB: {value: C(colors[1])}, uD: {value: C(colors[2])}, uSun: {value: V(0, 1, 0)}}, defines: {STEPS: steps}, side: THREE.FrontSide,
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: NOISE + /* glsl */`varying vec3 vW;uniform mat4 uInv,uVP;uniform float uTime,uBeat,uR,uGlow,uMotion,uAwake;uniform vec3 uA,uB,uD,uSun;vec4 trap;
     float de(vec3 p){vec3 z=p;float dr=1.,r=0.;float P=7.+1.2*sin(uTime*.045*uMotion);trap=vec4(9.);for(int i=0;i<6;i++){r=length(z);if(r>2.)break;float th=acos(clamp(z.y/r,-1.,1.))*P+uTime*.06*uMotion,ph=atan(z.z,z.x)*P;dr=pow(r,P-1.)*P*dr+1.;float q=pow(r,P);z=q*vec3(sin(th)*cos(ph),cos(th),sin(th)*sin(ph))+p;trap=min(trap,vec4(abs(z),dot(z,z)));}return .5*log(r)*r/dr;}
     void main(){vec3 ro=(uInv*vec4(cameraPosition,1.)).xyz*1.22,rd=normalize((uInv*vec4(vW,1.)).xyz*1.22-ro);float b=dot(ro,rd),c=dot(ro,ro)-1.48,h=b*b-c;if(h<0.)discard;float t=max(-b-sqrt(h),0.),e=-b+sqrt(h);bool hit=false;float px=.0012;float n=0.;
      for(int i=0;i<STEPS;i++){float d=de(ro+rd*t);if(d<px*max(t,.4)){hit=true;break;}t+=d*.9;n+=1.;if(t>e)break;}if(!hit)discard;
      vec3 p=ro+rd*t;vec4 tr=trap;vec2 k=vec2(.0012,0.);vec3 N=normalize(vec3(de(p+k.xyy)-de(p-k.xyy),de(p+k.yxy)-de(p-k.yxy),de(p+k.yyx)-de(p-k.yyx)));float ao=clamp(1.-n/float(STEPS)*1.15,0.,1.);
      vec3 al=mix(uA,uB,clamp(tr.w*1.1,0.,1.));al=mix(al,uD,clamp(pow(tr.x,1.5)*2.,0.,1.));vec3 s=normalize((uInv*vec4(uSun,0.)).xyz);float df=max(dot(N,s),0.);float fr=pow(1.-max(dot(N,-rd),0.),3.);
      vec3 col=al*(df*1.5+.35+.3*N.y)*ao*ao;col+=spectrum(dot(N,-rd)*.8+tr.y)*fr*.35*ao;col+=uD*exp(-tr.y*24.)*(.5+.8*uBeat)*uGlow*ao*(.6+.6*uAwake);gl_FragColor=vec4(col,1.);
      vec4 w=inverse(uInv)*vec4(p/1.22,1.);vec4 q=uVP*w;gl_FragDepth=clamp(q.z/q.w*.5+.5,0.,1.);}`}));
}
/** Must run every frame for each fractal in view. */
export function aimFractal(m: THREE.Mesh, cam: THREE.Camera, R: number, sun: THREE.Vector3) { const u = (m.material as THREE.ShaderMaterial).uniforms; m.updateMatrixWorld(); u.uInv.value.copy(m.matrixWorld).multiply(new THREE.Matrix4().makeScale(R, R, R)).invert(); u.uVP.value.multiplyMatrices((cam as any).projectionMatrix, cam.matrixWorldInverse); u.uSun.value.copy(sun); }
export function skyDome(sky: SkyArr) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({uniforms: {uSky: {value: sky}, uTime: U.uTime, uDetail: {value: 1}}, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position*400.,1.);gl_Position=p.xyww;}', fragmentShader: NOISE + SKY + 'varying vec3 vD;uniform float uTime,uDetail;void main(){gl_FragColor=vec4(dreamSky(normalize(vD),uSky,uTime,uDetail),1.);}'})); m.frustumCulled = false; m.renderOrder = -10; return m; }
