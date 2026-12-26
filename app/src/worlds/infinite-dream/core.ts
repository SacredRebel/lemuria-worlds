/* eslint-disable @typescript-eslint/no-explicit-any -- patched shader materials, merged buffers and saved data have no useful static type */
// The material and geometry core of the Infinite Dream: shared uniforms, one patched physical material for every solid thing,
// a builder that merges geometry with baked glow light, and a signed-distance mesher for organic forms.
import * as THREE from 'three';
import {NOISE} from './glsl';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const C = (c: any) => new THREE.Color(c);
export const TAU = Math.PI * 2;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function rng(seed: number) { let s = seed >>> 0; const f = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return Object.assign(f, {r: (a: number, b: number) => a + (b - a) * f(), pick: <T,>(l: T[]) => l[Math.floor(f() * l.length)]}); }
export type Rng = ReturnType<typeof rng>;
const hash2 = (x: number, y: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise2(x: number, y: number) { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return lerp(lerp(hash2(i, j), hash2(i + 1, j), f), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), f), g); }
export const fbm = (x: number, y: number, o = 4) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * noise2(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= .5; } return s; };

/** Uniforms every shader shares. Audio values are already smoothed by the flash guard before they arrive here. */
export const U = {
  uTime: {value: 0}, uBeat: {value: 0}, uMid: {value: 0}, uHigh: {value: 0}, uAwake: {value: 0}, uGlow: {value: 1},
  uPlayer: {value: V()}, uEye: {value: V()}, uMotion: {value: 1}, uWind: {value: 1}, uMoss: {value: C('#3d5a2c')}, uTouch: {value: 1},
};
export type Kind = 'organic' | 'stone' | 'crystal' | 'gold' | 'skin' | 'ground' | 'leaf' | 'hair' | 'gloss';
const BASE: Record<Kind, THREE.MeshPhysicalMaterialParameters> = {
  organic: {roughness: .62, metalness: 0, clearcoat: .25, clearcoatRoughness: .45}, stone: {roughness: .82, metalness: 0},
  crystal: {roughness: .07, metalness: 0, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [180, 620], ior: 1.9, envMapIntensity: 1.25},
  gold: {roughness: .27, metalness: 1, envMapIntensity: 1.3}, skin: {roughness: .56, metalness: 0, sheen: .5, sheenRoughness: .5, sheenColor: C('#fff4ea')},
  ground: {roughness: .95, metalness: 0}, leaf: {roughness: .55, metalness: 0, side: THREE.DoubleSide}, hair: {roughness: .42, metalness: 0, side: THREE.DoubleSide},
  gloss: {roughness: .06, metalness: 0, clearcoat: 1, clearcoatRoughness: .03},
};
const VERT_HEAD = /* glsl */`
attribute vec3 glow;attribute vec3 bake;attribute vec2 fx;
uniform float uTime,uMotion,uWind,uTouch;uniform vec3 uPlayer,uEye;
#ifdef MORPH
attribute vec4 morph;
float mAng(){return morph.z*uMotion*sin(uTime*.07+morph.w*6.28);}
#endif
varying vec3 vWp,vGlow,vBake,vLp;varying vec2 vFx;varying vec3 vWn;`;
const PROJECT = /* glsl */`
vec4 wp4=vec4(transformed,1.);vLp=position;
#ifdef USE_INSTANCING
wp4=instanceMatrix*wp4;
#endif
wp4=modelMatrix*wp4;
if(fx.x>0.){float s=fx.x;float ph=dot(wp4.xz,vec2(.13,.17));
 vec2 w=vec2(sin(uTime*.9+ph*3.)+.5*sin(uTime*1.7+ph*7.),cos(uTime*.75+ph*2.6))*.12*uWind*uMotion;
 wp4.xz+=w*s;wp4.y-=dot(w,w)*s*.4;
 #ifdef TOUCH
 vec2 d=wp4.xz-uPlayer.xz;float q=length(d)+.001,near=smoothstep(1.5,.2,q)*uTouch*step(abs(wp4.y-uPlayer.y),2.2);wp4.xz+=d/q*near*.55*s;wp4.y-=near*.35*s;
 #endif
}
vWp=wp4.xyz;vec4 mvPosition=viewMatrix*wp4;gl_Position=projectionMatrix*mvPosition;`;
const MORPH = /* glsl */`
#ifdef MORPH
{float g=mAng();float cs=cos(g),sn=sin(g);vec2 q=transformed.xz-morph.xy;transformed.xz=morph.xy+mat2(cs,sn,-sn,cs)*q;}
#endif`;
const FRAG_HEAD = /* glsl */`
uniform float uTime,uBeat,uMid,uHigh,uAwake,uGlow,uTouch;uniform vec3 uPlayer,uMoss;
varying vec3 vWp,vGlow,vBake,vLp;varying vec2 vFx;varying vec3 vWn;
${NOISE}
vec3 bumpN(vec3 N,vec3 p,float h,float k,float fd){vec3 sx=dFdx(p),sy=dFdy(p),R1=cross(sy,N),R2=cross(N,sx);float dt=dot(sx,R1)*fd;if(abs(dt)<1e-12)return N;
 vec3 g=sign(dt)*(dFdx(h)*R1+dFdy(h)*R2);return normalize(abs(dt)*N-k*g);}
float dH=0.,dK=0.,dR=0.,dG=1.;`;
/** Surface detail per kind: writes colour, bump height dH with strength dK, roughness shift dR and a glow mask dG. */
const DETAIL: Record<Kind, string> = {
  organic: `float n=fbm(p*1.4),f=vn(vec3(p.x*15.,p.y*2.2,p.z*15.)),g=vn(p*38.);
   diffuseColor.rgb*=.66+.62*n;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,.9,.78),f*.7);
   dH=n*.05+f*.012+g*.003*fd;dK=1.;dR=f*.18-.1+.2*(n-.5);dG=.7+.6*n;
   if(vFx.y>.5){float s=0.;vec3 q=vLp*vFx.y;vec3 i=floor(q),e=fract(q)-.5;float h=h31(i);s=step(.45,h)*smoothstep(.4*h,.4*h-.12,length(e));dG=mix(.12,2.1,s);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.95,.86),s*.75);dH+=s*.03;}`,
  stone: `float n=fbm(p*.8),f=fbm2(p*5.5),g=vn(p*31.);float cr=pow(1.-abs(2.*vn(p*1.1+f*.35)-1.),20.)*smoothstep(.45,.7,vn(p*.5+3.))*(.35+.65*fd);
   diffuseColor.rgb*=.62+.5*n+.28*f;diffuseColor.rgb*=1.-.38*cr;float ms=smoothstep(.45,.8,vWn.y*.55+n*.75)*uMossK;
   diffuseColor.rgb=mix(diffuseColor.rgb,uMoss*(.55+.8*f),ms);dH=n*.05+f*.022+g*.0022*fd*fd-cr*.012+ms*.02;dK=1.;dR=.1*g-.12*n;
   if(vFx.y>.5){vec2 q=abs(vWn.y)>.6?vLp.xz:vec2(vLp.x+vLp.z,vLp.y);q*=vFx.y;vec2 c=fract(q)-.5;float l=abs(sin(atan(c.y,c.x)*3.+uTime*.05))*.12+.22;
    float w=fwidth(q.x)+fwidth(q.y);float e=1.-smoothstep(.018,.018+w*1.5+.01,abs(length(c)-l));e+=1.-smoothstep(.016,.016+w*1.5+.01,abs(length(c)-.44));dG=e*2.2;dH-=e*.02;}`,
  crystal: `float n=fbm2(p*.9),f=vn(p*7.);diffuseColor.rgb*=.5+.7*n;dH=n*.012+f*.0022;dK=.5;dR=n*.09;dG=.5+n;`,
  gold: `float n=fbm(p*2.),g=vn(p*26.);diffuseColor.rgb*=.75+.4*n;dH=n*.012+g*.003*fd;dK=1.;dR=.22*n-.06+.1*g;`,
  skin: `float n=fbm2(vLp*3.),f=vn(vec3(vLp.x*70.,vLp.y*70.,vLp.z*22.));diffuseColor.rgb*=.88+.16*n+.08*f*fd;dH=n*.006+f*.0014*fd;dK=1.;dR=.12*f;`,
  ground: `float n=fbm(p*.35),f=fbm2(p*3.1),g=vn(p*17.),pb=smoothstep(.62,.72,vn(p*6.3));
   diffuseColor.rgb*=.5+.62*n+.36*f;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.22,1.05,.8),smoothstep(.45,.75,f)*.6);diffuseColor.rgb*=.9+.2*g*fd;
   dH=n*.14+f*.06+g*.006*fd*fd+pb*.003*fd;dK=1.;dR=-.18*pb;`,
  leaf: `float n=vn(p*3.);diffuseColor.rgb*=.75+.5*n;dG=.8+.4*n;`,
  hair: `float f=vn(vec3(vLp.x*40.,vLp.y*6.,vLp.z*40.));diffuseColor.rgb*=.8+.35*f;dR=.25*f;`,
  gloss: `dH=0.;`,
};
const cache = new Map<string, THREE.MeshPhysicalMaterial>();
export interface MatOpts { morph?: boolean; touch?: boolean; moss?: number; facets?: boolean; tint?: string }
export function dreamMaterial(kind: Kind, o: MatOpts = {}) {
  const key = kind + JSON.stringify(o), hit = cache.get(key); if (hit) return hit;
  const m = new THREE.MeshPhysicalMaterial({...BASE[kind], vertexColors: true, flatShading: !!o.facets});
  if (o.tint) m.color.set(o.tint);
  m.defines = {...m.defines, ['K_' + kind.toUpperCase()]: '', ...(o.morph ? {MORPH: ''} : {}), ...(o.touch ? {TOUCH: ''} : {})};
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, {uMossK: {value: o.moss ?? .6}});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        #ifdef MORPH
        {float g=mAng();float cs=cos(g),sn=sin(g);objectNormal.xz=mat2(cs,sn,-sn,cs)*objectNormal.xz;}
        #endif`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>' + MORPH)
      .replace('#include <project_vertex>', PROJECT + `
        vGlow=glow;vBake=bake;vFx=fx;
        #ifdef USE_INSTANCING_COLOR
        vGlow*=instanceColor;
        #endif
        vWn=inverseTransformDirection(transformedNormal,viewMatrix);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uMossK;\n' + FRAG_HEAD)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {vec3 p=vWp;float dist=length(vViewPosition);float fd=1.-smoothstep(8.,30.,dist);${DETAIL[kind]}dK*=mix(1.,.3,smoothstep(12.,70.,dist));}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+dR,.03,1.);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif(!(dot(normal,normal)>.5)){normal=normalize(vViewPosition);nonPerturbedNormal=normal;}')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(dK>0.)normal=bumpN(normal,-vViewPosition,dH,dK,faceDirection);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {vec3 vd=normalize(vViewPosition);float nv=clamp(abs(dot(normal,vd)),0.,1.);
         float pulse=.86+.14*sin(uTime*.55+dot(vWp,vec3(.21,.33,.17)))+.38*uBeat;
         vec3 e=vGlow*dG*pulse*mix(.62,1.25,uAwake)*uGlow;
         #if defined(TOUCH)
         e*=1.+2.2*uTouch*smoothstep(3.2,.4,distance(vWp,uPlayer));
         #endif
         #if defined(K_ORGANIC)||defined(K_LEAF)
         e+=diffuseColor.rgb*vGlow*pow(1.-nv,2.5)*.6*uGlow;
         #endif
         totalEmissiveRadiance+=e+diffuseColor.rgb*vBake*(.75+.35*uAwake+.3*uBeat)*uGlow;
         #ifdef K_CRYSTAL
         #if defined(USE_ENVMAP)&&defined(ENVMAP_TYPE_CUBE_UV)
         {vec3 wn=inverseTransformDirection(normal,viewMatrix),wv=normalize(vWp-cameraPosition);
          vec3 cell=floor(vWp*1.6+wn*2.);vec3 jt=(vec3(h31(cell),h31(cell+4.),h31(cell+9.))-.5)*.55;vec3 rn=normalize(wn+jt);
          vec3 cr=vec3(textureCubeUV(envMap,refract(wv,rn,.70),.12).r,textureCubeUV(envMap,refract(wv,rn,.655),.12).g,textureCubeUV(envMap,refract(wv,rn,.61),.12).b);
          float ph=dot(rn,wv)*1.4+dot(vWp,vec3(.05,.08,.03));vec3 sp=spectrum(ph+uTime*.008);
          totalEmissiveRadiance+=cr*diffuseColor.rgb*1.5+sp*pow(1.-nv,2.2)*(.10+.22*uHigh)*uGlow+sp*diffuseColor.rgb*smoothstep(.72,1.,h31(cell+2.))*.32*uGlow;}
         #endif
         #endif
        }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if (defined(K_LEAF)||defined(K_HAIR))&&NUM_DIR_LIGHTS>0
        {float tr=pow(clamp(dot(-normalize(vViewPosition),directionalLights[0].direction)*.5+.5,0.,1.),3.);reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*tr*.22;}
        #endif`);
  };
  m.customProgramCacheKey = () => key;
  cache.set(key, m); return m;
}
const depthCache = new Map<string, THREE.Material>();
/** Shadows follow the same sway and slow turning as the surface that casts them. */
export function dreamDepth(o: MatOpts) {
  const key = JSON.stringify([o.morph, o.touch]), hit = depthCache.get(key); if (hit) return hit;
  const m = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide});
  m.defines = {...(o.morph ? {MORPH: ''} : {}), ...(o.touch ? {TOUCH: ''} : {})} as any;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>' + MORPH).replace('#include <project_vertex>', PROJECT); };
  m.customProgramCacheKey = () => 'depth' + key; depthCache.set(key, m); return m;
}
export function disposeMaterials() { for (const m of [...cache.values(), ...depthCache.values()]) m.dispose(); cache.clear(); depthCache.clear(); }

export interface Light { p: THREE.Vector3; c: THREE.Color; i: number; r: number }
export interface Paint { color?: any; top?: any; glow?: any; glowTop?: any; gi?: number; sway?: number; pat?: number; jitter?: number; morph?: [number, number, number, number]; fn?: (p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color, g: THREE.Color, uv: [number, number]) => void; swayFn?: (p: THREE.Vector3) => number }
interface Acc { kind: Kind; opts: MatOpts; pos: number[]; nor: number[]; col: number[]; glow: number[]; fx: number[]; mor: number[]; idx: number[] }
const M4 = new THREE.Matrix4(), N3 = new THREE.Matrix3(), P = V(), Nn = V(), Cc = C(0), Gc = C(0);
export const mat = (x = 0, y = 0, z = 0, ry = 0, s: number | [number, number, number] = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? V(...s) : V(s, s, s));

/** Collects static geometry, merges it by material and place, and bakes nearby glow lights into the vertices. */
export class Builder {
  accs = new Map<string, Acc>(); lights: Light[] = []; group = new THREE.Group(); tris = 0;
  constructor(public cell = 70) {}
  light(p: THREE.Vector3, c: any, i = 1, r = 9) { this.lights.push({p: p.clone(), c: C(c), i, r}); }
  add(g: THREE.BufferGeometry, kind: Kind, m: THREE.Matrix4 = M4.identity(), paint: Paint = {}, opts: MatOpts = {}) {
    const cx = Math.round(m.elements[12] / this.cell), cz = Math.round(m.elements[14] / this.cell), o = paint.morph ? {...opts, morph: true} : opts, key = kind + JSON.stringify(o) + (paint.morph ? '' : cx + ',' + cz);
    let a = this.accs.get(key); if (!a) this.accs.set(key, a = {kind, opts: o, pos: [], nor: [], col: [], glow: [], fx: [], mor: [], idx: []});
    writeInto(a, g, m, paint); return this;
  }
  /** Everything collected so far as one geometry, for instancing. */
  single() { const all: Acc = {kind: 'organic', opts: {}, pos: [], nor: [], col: [], glow: [], fx: [], mor: [], idx: []}; for (const a of this.accs.values()) { const o = all.pos.length / 3; for (const k of ['pos', 'nor', 'col', 'glow', 'fx'] as const) for (const v of a[k]) all[k].push(v); for (const i of a.idx) all.idx.push(i + o); } this.accs.clear(); return toGeometry(all, []); }
  /** Turns everything collected into meshes. */
  finish() {
    for (const a of this.accs.values()) {
      const g = toGeometry(a, this.lights), mesh = new THREE.Mesh(g, dreamMaterial(a.kind, a.opts)); this.tris += a.idx.length / 3;
      mesh.castShadow = a.kind !== 'ground'; mesh.receiveShadow = true; if (a.opts.morph) { mesh.customDepthMaterial = dreamDepth(a.opts) as any; mesh.frustumCulled = false; }
      this.group.add(mesh);
    }
    this.accs.clear(); return this.group;
  }
}
function writeInto(a: Acc, g: THREE.BufferGeometry, m: THREE.Matrix4, q: Paint) {
  const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, base = a.pos.length / 3; N3.getNormalMatrix(m);
  g.computeBoundingBox(); const y0 = g.boundingBox!.min.y, yh = Math.max(1e-4, g.boundingBox!.max.y - y0);
  const c0 = C(q.color ?? '#ffffff'), c1 = q.top != null ? C(q.top) : null, g0 = C(q.glow ?? 0).multiplyScalar(q.gi ?? 1), g1 = q.glowTop != null ? C(q.glowTop).multiplyScalar(q.gi ?? 1) : null;
  const src = (g.attributes.color as any), sg = (g.attributes.glow as any), flip = m.determinant() < 0;
  for (let i = 0; i < pos.count; i++) {
    P.fromBufferAttribute(pos, i); const t = clamp((P.y - y0) / yh); Nn.fromBufferAttribute(nor, i);
    Cc.copy(c0); if (c1) Cc.lerp(c1, t); if (src) Cc.multiply(C(0).setRGB(src.getX(i), src.getY(i), src.getZ(i)));
    Gc.copy(g0); if (g1) Gc.lerp(g1, t); if (sg) Gc.setRGB(sg.getX(i), sg.getY(i), sg.getZ(i));
    q.fn?.(P, Nn, Cc, Gc, uv ? [uv.getX(i), uv.getY(i)] : [0, 0]);
    const sw = q.swayFn ? q.swayFn(P) : (q.sway ?? 0) * t * t;
    P.applyMatrix4(m); Nn.applyMatrix3(N3).normalize();
    a.pos.push(P.x, P.y, P.z); a.nor.push(Nn.x, Nn.y, Nn.z); a.col.push(Cc.r, Cc.g, Cc.b); a.glow.push(Gc.r, Gc.g, Gc.b); a.fx.push(sw, q.pat ?? 0); if (q.morph) a.mor.push(...q.morph);
  }
  const ix = g.index, n = ix ? ix.count : pos.count;
  for (let i = 0; i < n; i += 3) { const A = ix ? ix.getX(i) : i, B = ix ? ix.getX(i + 1) : i + 1, D = ix ? ix.getX(i + 2) : i + 2; if (flip) a.idx.push(base + A, base + D, base + B); else a.idx.push(base + A, base + B, base + D); }
}
export function bakeAt(lights: Light[], x: number, y: number, z: number, nx: number, ny: number, nz: number, flat = .35) {
  let r = 0, g = 0, b = 0;
  for (const l of lights) { const dx = l.p.x - x, dy = l.p.y - y, dz = l.p.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > l.r * l.r) continue; const d = Math.sqrt(d2) + .001, f = 1 - d / l.r, w = l.i * f * f / (1 + d2 * .06) * (flat + (1 - flat) * Math.max(0, (nx * dx + ny * dy + nz * dz) / d)); r += l.c.r * w; g += l.c.g * w; b += l.c.b * w; }
  return [r, g, b];
}
function toGeometry(a: Acc, lights: Light[]) {
  const g = new THREE.BufferGeometry(), n = a.pos.length / 3, bake = new Float32Array(n * 3); let near = lights;
  if (lights.length > 12) { const s = new THREE.Box3().setFromArray(a.pos); near = lights.filter((l) => s.distanceToPoint(l.p) < l.r); }
  if (near.length) for (let i = 0; i < n; i++) { const j = i * 3, v = bakeAt(near, a.pos[j], a.pos[j + 1], a.pos[j + 2], a.nor[j], a.nor[j + 1], a.nor[j + 2]); bake[j] = v[0]; bake[j + 1] = v[1]; bake[j + 2] = v[2]; }
  const F = (l: number[] | Float32Array, k: number) => new THREE.Float32BufferAttribute(l, k);
  g.setAttribute('position', F(a.pos, 3)); g.setAttribute('normal', F(a.nor, 3)); g.setAttribute('color', F(a.col, 3)); g.setAttribute('glow', F(a.glow, 3)); g.setAttribute('bake', F(bake, 3)); g.setAttribute('fx', F(a.fx, 2)); if (a.mor.length) g.setAttribute('morph', F(a.mor, 4)); g.setIndex(a.idx); g.computeBoundingSphere(); return g;
}
/** One painted geometry on its own, for instancing, creatures and export. */
export function painted(parts: [THREE.BufferGeometry, THREE.Matrix4 | null, Paint][]) {
  const a: Acc = {kind: 'organic', opts: {}, pos: [], nor: [], col: [], glow: [], fx: [], mor: [], idx: []}; for (const [g, m, p] of parts) writeInto(a, g, m ?? new THREE.Matrix4(), p); return toGeometry(a, []);
}
export interface Spot { x: number; y: number; z: number; ry?: number; s?: number; sy?: number; tilt?: number; tiltDir?: number; c?: any }
/** Instanced scatter, split into cells that disappear past `far`. */
/** A lighter copy for far away: corners that share a small cell become one, and triangles that collapse are dropped. */
export function coarse(g: THREE.BufferGeometry) {
  const n = (g.index?.count ?? 0) / 3; if (n < 40) return null; g.computeBoundingBox(); const bb = g.boundingBox!, s = bb.getSize(V()), step = Math.max(s.x, s.y, s.z) / (n > 700 ? 15 : n > 200 ? 9 : 4), names = Object.keys(g.attributes), map = new Map<string, number>(), to: number[] = [], sum: Record<string, number[]> = {}, cnt: number[] = []; names.forEach((k) => (sum[k] = [])); const p = g.attributes.position, nr = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const k = [Math.round(p.getX(i) / step), Math.round(p.getY(i) / step), Math.round(p.getZ(i) / step), nr.getY(i) > 0 ? 1 : 0].join(); let j = map.get(k); if (j == null) { j = map.size; map.set(k, j); cnt[j] = 0; names.forEach((a) => { for (let c = 0; c < g.attributes[a].itemSize; c++) sum[a].push(0); }); } to[i] = j; cnt[j]++; names.forEach((a) => { const A = g.attributes[a] as THREE.BufferAttribute; for (let c = 0; c < A.itemSize; c++) sum[a][j! * A.itemSize + c] += A.array[i * A.itemSize + c]; }); }
  const out = new THREE.BufferGeometry(), seen = new Set<string>(), idx: number[] = []; names.forEach((a) => { const z = g.attributes[a].itemSize; for (let j = 0; j < cnt.length; j++) for (let c = 0; c < z; c++) sum[a][j * z + c] /= cnt[j]; out.setAttribute(a, new THREE.Float32BufferAttribute(sum[a], z)); }); for (let i = 0; i < n * 3; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => to[g.index!.getX(i + k)]); if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((x, y) => x - y).join(); if (!seen.has(k)) { seen.add(k); idx.push(a, b, c); } } if (idx.length < 6) return null; out.setIndex(idx); out.normalizeNormals(); return out;
}
export function scatter(group: THREE.Object3D, g: THREE.BufferGeometry, kind: Kind, spots: Spot[], lights: Light[], o: {far?: number; cell?: number; opts?: MatOpts; shadow?: boolean} = {}) {
  const cells = new Map<string, Spot[]>(), size = o.cell ?? 40; for (const s of spots) { const k = Math.floor(s.x / size) + ',' + Math.floor(s.z / size); (cells.get(k) ?? cells.set(k, []).get(k)!).push(s); }
  const far = coarse(g), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), ax = V(), up = V(0, 1, 0), m = new THREE.Matrix4(), out: THREE.InstancedMesh[] = [];
  for (const list of cells.values()) {
    const gg = g.clone(), im = new THREE.InstancedMesh(gg, dreamMaterial(kind, o.opts), list.length), bk = new Float32Array(list.length * 3);
    list.forEach((s, i) => { q.setFromAxisAngle(up, s.ry ?? 0); if (s.tilt) { ax.set(Math.cos(s.tiltDir ?? 0), 0, Math.sin(s.tiltDir ?? 0)); q.premultiply(q2.setFromAxisAngle(ax, s.tilt)); } const k = s.s ?? 1; m.compose(V(s.x, s.y, s.z), q, V(k, k * (s.sy ?? 1), k)); im.setMatrixAt(i, m); im.setColorAt(i, C(s.c ?? '#ffffff')); const b = bakeAt(lights, s.x, s.y + .3, s.z, 0, 1, 0, .8); bk.set(b, i * 3); });
    const bake = new THREE.InstancedBufferAttribute(bk, 3); gg.setAttribute('bake', bake); if (far) { const f = far.clone(); f.setAttribute('bake', bake); im.userData.lod = [gg, f]; } if (o.far && !o.shadow) im.layers.set(1); im.computeBoundingSphere(); im.castShadow = !!o.shadow; im.receiveShadow = true; if (o.shadow) im.customDepthMaterial = dreamDepth({touch: o.opts?.touch}) as any;
    im.userData.far = o.far ?? 0; im.userData.at = V(im.boundingSphere!.center.x, 0, im.boundingSphere!.center.z); im.userData.rad = im.boundingSphere!.radius; im.userData.count = list.length; group.add(im); out.push(im);
  }
  return out;
}

// --- Signed distance modelling -------------------------------------------------------------------------------------------
export interface Prim { a: number[]; b?: number[]; ra: number; rb?: number; k?: number; bone?: number; sx?: number; sub?: boolean; c?: any; glow?: any }
function primD(p: Prim, x: number, y: number, z: number) {
  const a = p.a, b = p.b ?? a, sx = p.sx ?? 1, ex = (b[0] - a[0]), ey = b[1] - a[1], ez = b[2] - a[2], l = ex * ex + ey * ey + ez * ez; let t = l ? ((x - a[0]) * ex + (y - a[1]) * ey + (z - a[2]) * ez) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const dx = (x - a[0] - ex * t) / sx, dy = y - a[1] - ey * t, dz = z - a[2] - ez * t; return (Math.sqrt(dx * dx + dy * dy + dz * dz) - (p.ra + ((p.rb ?? p.ra) - p.ra) * t)) * Math.min(1, sx);
}
export function field(prims: Prim[]) { return (x: number, y: number, z: number) => { let d = 1e3; for (const p of prims) { const e = primD(p, x, y, z), k = p.k ?? .08; if (p.sub) { const h = clamp(.5 - .5 * (d + e) / k); d = lerp(d, -e, h) + k * h * (1 - h); } else if (e - d < k) { const h = clamp(.5 + .5 * (d - e) / k); d = lerp(d, e, h) - k * h * (1 - h); } } return d; }; }
/** Surface nets over a box: smooth, closed, organic meshes from a distance field. */
export function surfaceNets(f: (x: number, y: number, z: number) => number, lo: number[], hi: number[], step: number) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / step) + 1), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz).fill(9), at = (i: number, j: number, k: number) => i + nx * (j + ny * k), B = 4;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { // skip empty blocks
    const c = f(lo[0] + (i + B / 2) * step, lo[1] + (j + B / 2) * step, lo[2] + (k + B / 2) * step); if (Math.abs(c) > step * B * 1.5) { if (c < 0) for (let w = k; w < Math.min(nz, k + B); w++) for (let v = j; v < Math.min(ny, j + B); v++) for (let u = i; u < Math.min(nx, i + B); u++) D[at(u, v, w)] = -9; continue; }
    for (let w = k; w < Math.min(nz, k + B); w++) for (let v = j; v < Math.min(ny, j + B); v++) for (let u = i; u < Math.min(nx, i + B); u++) D[at(u, v, w)] = f(lo[0] + u * step, lo[1] + v * step, lo[2] + w * step);
  }
  const vid = new Int32Array(nx * ny * nz).fill(-1), pos: number[] = [], idx: number[] = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], c8 = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let mask = 0; for (let c = 0; c < 8; c++) { c8[c] = D[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]; if (c8[c] < 0) mask |= 1 << c; } if (mask === 0 || mask === 255) continue; let x = 0, y = 0, z = 0, m = 0; for (const [a, b] of E) { const A = c8[a], Bv = c8[b]; if ((A < 0) === (Bv < 0)) continue; const t = A / (A - Bv); x += lerp(a & 1, b & 1, t); y += lerp((a >> 1) & 1, (b >> 1) & 1, t); z += lerp(a >> 2, b >> 2, t); m++; } vid[at(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / m) * step, lo[1] + (j + y / m) * step, lo[2] + (k + z / m) * step); }
  const quad = (a: number, b: number, c: number, d: number, s: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (s) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const d = D[at(i, j, k)] < 0;
    if (d !== D[at(i + 1, j, k)] < 0) quad(vid[at(i, j - 1, k - 1)], vid[at(i, j, k - 1)], vid[at(i, j, k)], vid[at(i, j - 1, k)], d);
    if (d !== D[at(i, j + 1, k)] < 0) quad(vid[at(i - 1, j, k - 1)], vid[at(i - 1, j, k)], vid[at(i, j, k)], vid[at(i, j, k - 1)], d);
    if (d !== D[at(i, j, k + 1)] < 0) quad(vid[at(i - 1, j - 1, k)], vid[at(i, j - 1, k)], vid[at(i, j, k)], vid[at(i - 1, j, k)], d); }
  const g = new THREE.BufferGeometry(), nor = new Float32Array(pos.length), e = step * .5; for (let i = 0; i < pos.length; i += 3) { const x = pos[i], y = pos[i + 1], z = pos[i + 2], a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1; nor[i] = a / l; nor[i + 1] = b / l; nor[i + 2] = c / l; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
export function primsGeometry(prims: Prim[], step: number, warp?: (x: number, y: number, z: number) => number) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of prims) if (!p.sub) for (const [q, r] of [[p.a, p.ra], [p.b ?? p.a, p.rb ?? p.ra]] as [number[], number][]) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], q[i] - r * 1.25 - step * 3); hi[i] = Math.max(hi[i], q[i] + r * 1.25 + step * 3); }
  const base = field(prims), f = warp ? (x: number, y: number, z: number) => base(x, y, z) + warp(x, y, z) : base; return surfaceNets(f, lo, hi, step);
}
/** Weight of each bone at a point, from the distance to that bone's shapes. Returns the best four. */
export function weigh(prims: Prim[], x: number, y: number, z: number) {
  const w = new Map<number, number>(); for (const p of prims) { if (p.sub) continue; const d = Math.max(0, primD(p, x, y, z)) + .012, v = 1 / (d * d * d); w.set(p.bone ?? 0, (w.get(p.bone ?? 0) ?? 0) + v); }
  const l = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4); while (l.length < 4) l.push([0, 0]); const s = l.reduce((t, e) => t + e[1], 0) || 1; return l.map(([b, v]) => [b, v / s]);
}
export { primD };
