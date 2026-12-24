// Q4, the browser half: one building three ways, all lit by the same few lines, so that only the way of storing it differs.
//   full  every triangle (the yardstick)      A  today's far copy
//   B     a sphere of views: pictures from an octahedral grid of directions, with colour, normal and depth, the nearest three blended
//   C     Gaussian splats: soft flat ellipses lying on the surface in space, sorted from back to front
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const LIGHT = `const vec3 SUN=vec3(.48,.72,.5);
vec3 lit(vec3 c,vec3 n){ n=normalize(n); float s=max(dot(n,normalize(SUN)),0.); vec3 l=mix(vec3(.30,.26,.21),vec3(.42,.50,.62),n.y*.5+.5)+vec3(1.9,1.72,1.45)*s; c*=l; c=c/(1.+c*.35); return mix(1.055*pow(max(c,0.),vec3(1./2.4))-.055,c*12.92,step(c,vec3(.0031308))); }`;
const plain = () => new THREE.ShaderMaterial({side:THREE.DoubleSide, vertexColors:true, vertexShader:'varying vec3 vN,vC; void main(){ vN=normal; vC=color; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:`varying vec3 vN,vC; ${LIGHT} void main(){ gl_FragColor=vec4(lit(vC,vN*(gl_FrontFacing?1.:-1.)),1.); }`});

/** Everything a model holds as one plain mesh: position, normal, colour. Glass is drawn as dark glass, the same for all. */
export async function load(url){ const {scene}=await new GLTFLoader().loadAsync(url); scene.updateMatrixWorld(true); const P=[], N=[], C=[], v=new THREE.Vector3(), nm=new THREE.Matrix3();
  scene.traverse(o=>{ if (!o.isMesh) return; const g=o.geometry, i=g.index, n=i?i.count:g.attributes.position.count, c=o.material.color, col=o.material.vertexColors&&g.attributes.color; nm.getNormalMatrix(o.matrixWorld);
    for (let k=0;k<n;k++){ const q=i?i.getX(k):k; v.fromBufferAttribute(g.attributes.position,q).applyMatrix4(o.matrixWorld); P.push(v.x,v.y,v.z); v.fromBufferAttribute(g.attributes.normal,q).applyMatrix3(nm).normalize(); N.push(v.x,v.y,v.z); for (const [a,m] of [['r','getX'],['g','getY'],['b','getZ']]) C.push(c[a]*(col?col[m](q):1)); } });
  const g=new THREE.BufferGeometry(); for (const [n,a] of [['position',P],['normal',N],['color',C]]) g.setAttribute(n,new THREE.Float32BufferAttribute(a,3)); g.computeBoundingBox(); g.computeBoundingSphere(); return g; }

/** Upper half of an octahedron laid flat: a square of directions with the zenith in the middle and the horizon at the rim. */
export const toDir=(u,v)=>{ const x=u+v-1, z=u-v; return new THREE.Vector3(x,1-Math.abs(x)-Math.abs(z),z).normalize(); };
const HEMI='vec2 grid(vec3 d){ d.y=max(d.y,.0); d/=abs(d.x)+abs(d.y)+abs(d.z); return vec2(d.x+d.z,d.x-d.z)*.5+.5; } vec3 dirAt(vec2 g){ vec2 q=vec2(g.x+g.y-1.,g.x-g.y); return normalize(vec3(q.x,1.-abs(q.x)-abs(q.y),q.y)); } void frame(vec3 d,out vec3 r,out vec3 u){ vec3 up=abs(d.y)>.999?vec3(0.,0.,-1.):vec3(0.,1.,0.); r=normalize(cross(up,d)); u=cross(d,r); }';

export function bake(renderer, geometry, n, px, precise=false){ const c=new THREE.Vector3(), b=geometry.boundingBox; b.getCenter(c); const p=geometry.attributes.position; let R=0; const v=new THREE.Vector3(); for (let i=0;i<p.count;i++) R=Math.max(R,v.fromBufferAttribute(p,i).distanceTo(c)); R*=1.01;
  const size=n*px, make=()=>new THREE.WebGLRenderTarget(size,size,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false,samples:4}), colour=make(), shape=new THREE.WebGLRenderTarget(size,size,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
  const cam=new THREE.OrthographicCamera(-R,R,R,-R,0,4*R), S=new THREE.Scene(), vs='varying vec3 vN,vC; varying float vD; void main(){ vN=normal; vC=color; vec4 e=modelViewMatrix*vec4(position,1.); vD=-e.z; gl_Position=projectionMatrix*e; }';
  const mats=['gl_FragColor=vec4(sqrt(vC),1.);',`vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.); gl_FragColor=vec4(n*.5+.5,1.-(vD-${R.toFixed(4)})/${(2*R).toFixed(4)});`].map(f=>new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexColors:true,blending:THREE.NoBlending,vertexShader:vs,fragmentShader:'varying vec3 vN,vC; varying float vD; void main(){ '+f+' }'}));
  const mesh=new THREE.Mesh(geometry,mats[0]); mesh.frustumCulled=false; S.add(mesh); const old=renderer.getClearColor(new THREE.Color()), oa=renderer.getClearAlpha();
  [colour,shape].forEach((t,k)=>{ mesh.material=mats[k]; renderer.setClearColor(k?'#8080ff':'#5a5048',0); renderer.setRenderTarget(t); t.scissorTest=true;
    for (let i=0;i<n;i++) for (let j=0;j<n;j++){ const d=toDir(i/(n-1),j/(n-1)); cam.up.set(0,Math.abs(d.y)>.999?0:1,Math.abs(d.y)>.999?-1:0); cam.position.copy(c).addScaledVector(d,2*R); cam.lookAt(c); t.viewport.set(i*px,j*px,px,px); t.scissor.set(i*px,j*px,px,px); renderer.setRenderTarget(t); renderer.clear(); renderer.render(S,cam); } });
  let exact=null; if (precise){ const f=new THREE.WebGLRenderTarget(size,size,{type:THREE.FloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}); mesh.material=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexColors:true,blending:THREE.NoBlending,vertexShader:vs,fragmentShader:`varying float vD; void main(){ gl_FragColor=vec4(${(2*R).toFixed(4)}-vD,0.,0.,1.); }`}); renderer.setClearColor('#000000',0);
    for (let i=0;i<n;i++) for (let j=0;j<n;j++){ const d=toDir(i/(n-1),j/(n-1)); cam.up.set(0,Math.abs(d.y)>.999?0:1,Math.abs(d.y)>.999?-1:0); cam.position.copy(c).addScaledVector(d,2*R); cam.lookAt(c); f.scissorTest=true; f.viewport.set(i*px,j*px,px,px); f.scissor.set(i*px,j*px,px,px); renderer.setRenderTarget(f); renderer.clear(); renderer.render(S,cam); }
    const a=new Float32Array(size*size*4); renderer.readRenderTargetPixels(f,0,0,size,size,a); exact=new Float32Array(size*size); for (let i=0;i<exact.length;i++) exact[i]=a[i*4+3]?a[i*4]:-1e9; f.dispose(); }
  renderer.setRenderTarget(null); renderer.setClearColor(old,oa); const read=t=>{ const a=new Uint8Array(size*size*4); renderer.readRenderTargetPixels(t,0,0,size,size,a); return a; };
  return {n,px,size,R,c,colour:read(colour),shape:read(shape),exact}; }

/** Colour runs past the outline, so blending at the edge never picks up the empty background. */
export function bleed(a, size, px, steps=6){ const out=a.slice(); let alpha=new Uint8Array(size*size); for (let i=0;i<alpha.length;i++) alpha[i]=a[i*4+3]>8?1:0;
  for (let s=0;s<steps;s++){ const next=alpha.slice(); for (let y=0;y<size;y++) for (let x=0;x<size;x++){ const i=y*size+x; if (alpha[i]) continue; let r=0,g=0,b=0,k=0; for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const X=x+dx, Y=y+dy; if (X<0||Y<0||X>=size||Y>=size||(X/px|0)!==(x/px|0)||(Y/px|0)!==(y/px|0)) continue; const j=Y*size+X; if (alpha[j]){ r+=out[j*4]; g+=out[j*4+1]; b+=out[j*4+2]; k++; } } if (k){ out[i*4]=r/k; out[i*4+1]=g/k; out[i*4+2]=b/k; next[i]=1; } } alpha=next; } return out; }

export function viewSphere(b, colour, shape){ const tex=(a,srgb)=>{ const t=a.isTexture?a:new THREE.DataTexture(a,b.size,b.size); t.minFilter=t.magFilter=THREE.LinearFilter; t.generateMipmaps=false; t.needsUpdate=true; return t; };
  const m=new THREE.ShaderMaterial({uniforms:{uC:{value:tex(colour)},uS:{value:tex(shape)}}, transparent:false, vertexShader:`attribute vec3 at; varying vec3 vP,vO,vE; varying vec2 vZ; void main(){ vec3 o=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-at; vec3 d=normalize(o), r=normalize(cross(vec3(0.,1.,.0001),d)), u=cross(d,r); float far=length(o), grow=far/sqrt(max(far*far-${(b.R*b.R).toFixed(4)},1e-3)); vec3 p=(r*position.x+u*position.y)*${b.R.toFixed(4)}*grow; vP=p; vO=o; vec4 e=modelViewMatrix*vec4(p+at,1.); vE=e.xyz; vZ=vec2(projectionMatrix[2][2],projectionMatrix[3][2]); gl_Position=projectionMatrix*e; }`,
    fragmentShader:`uniform sampler2D uC,uS; varying vec3 vP,vO,vE; varying vec2 vZ; ${LIGHT} ${HEMI}
const float N=${b.n}.,R=${b.R.toFixed(4)},PX=${b.px}.;
vec2 cell(vec2 g,vec2 uv){ return (g+clamp(uv,.75/PX,1.-.75/PX))/N; }
float deep(vec2 g,vec2 uv){ ivec2 q=ivec2(g*PX+clamp(floor(uv*PX),0.,PX-1.)); return (texelFetch(uS,q,0).a*2.-1.)*R; }
// one stored picture: the sight line walks down through the relief it holds until it is under the surface, then closes in on it.
// Where the relief jumps there, this picture could not see the place: it hardly counts, and its neighbours fill in.
void view(vec2 g,vec3 o,vec3 v,float w,inout vec4 c,inout vec3 n,inout float t,inout float sum){ if (w<.004) return; vec3 d=dirAt(g/(N-1.)),r,u; frame(d,r,u); float vd=dot(v,d), od=dot(o,d), hi=R, lo=-R; vec2 o2=vec2(dot(o,r),dot(o,u))/R*.5+.5, v2=vec2(dot(v,r),dot(v,u))/R*.5; bool hit=false;
  for (int k=1;k<=20;k++){ float h=R-2.*R*float(k)/20.; vec2 uv=o2+v2*((h-od)/vd); if (uv.x>0.&&uv.y>0.&&uv.x<1.&&uv.y<1.&&deep(g,uv)>=h&&h>-R*.998){ lo=h; hit=true; break; } hi=h; }
  if (!hit){ sum+=w; return; }
  for (int k=0;k<6;k++){ float h=(lo+hi)*.5; if (deep(g,o2+v2*((h-od)/vd))>=h) lo=h; else hi=h; }
  float tt=(lo-od)/vd; vec2 uv=o2+v2*tt; float gap=abs(deep(g,uv)-lo); w*=mix(1.,.02,smoothstep(.02,.05,gap/R)); vec2 at=cell(g,uv); vec4 a=texture2D(uC,at); sum+=w; c+=vec4(a.rgb*a.rgb,1.)*w; n+=(texture2D(uS,at).rgb*2.-1.)*w; t+=tt*w; }
void main(){ vec3 v=normalize(vP-vO); vec2 q=clamp(grid(normalize(vO)),0.,1.)*(N-1.), g=min(floor(q),N-2.), f=q-g; vec4 c=vec4(0.); vec3 n=vec3(0.); float t=0.,sum=0.;
  // the three corners of the triangle the direction falls in
  bool low=f.x+f.y<1.; vec2 a=low?g:g+1.; float wa=low?1.-f.x-f.y:f.x+f.y-1.; view(a,vO,v,wa,c,n,t,sum); view(g+vec2(1.,0.),vO,v,low?f.x:1.-f.y,c,n,t,sum); view(g+vec2(0.,1.),vO,v,low?f.y:1.-f.x,c,n,t,sum);
  if (c.a<.5*sum||c.a<1e-4) discard; float z=normalize(vE).z*t/c.a; gl_FragDepth=clamp((vZ.x*z+vZ.y)/-z*.5+.5,0.,1.); gl_FragColor=vec4(lit(c.rgb/c.a,n),1.); }`});
  return m; }
export const quads=at=>{ const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]); g.setAttribute('at',new THREE.InstancedBufferAttribute(new Float32Array(at.flat()),3)); g.instanceCount=at.length; return g; };

/** Splats: points spread evenly over every surface that can be seen from outside, each a flat soft ellipse the size of its share, kept inside the outline of its triangle's plane. */
export function splats(geometry, b, count, seed=1){ const P=geometry.attributes.position.array, N=geometry.attributes.normal.array, C=geometry.attributes.color.array, T=P.length/9; let q=seed; const rnd=()=>(q=(q*16807)%2147483647)/2147483647; const areas=new Float64Array(T); let sum=0;
  for (let t=0;t<T;t++){ const o=t*9, ux=P[o+3]-P[o], uy=P[o+4]-P[o+1], uz=P[o+5]-P[o+2], vx=P[o+6]-P[o], vy=P[o+7]-P[o+1], vz=P[o+8]-P[o+2]; sum+=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2; areas[t]=sum; }
  const views=[]; for (let i=0;i<b.n;i+=1) for (let j=0;j<b.n;j+=1){ const d=toDir(i/(b.n-1),j/(b.n-1)), up=Math.abs(d.y)>.999?new THREE.Vector3(0,0,-1):new THREE.Vector3(0,1,0), r=new THREE.Vector3().crossVectors(up,d).normalize(), u=new THREE.Vector3().crossVectors(d,r); views.push([i,j,d,r,u]); }
  const p=new THREE.Vector3(), nn=new THREE.Vector3(), cell=2*b.R/b.px;
  // Seen from outside: some picture that looks at this side of the surface has nothing in front of it. The slope inside one pixel is allowed for.
  const seen=()=>{ for (const [i,j,d,r,u] of views){ const face=nn.dot(d); if (face<.12) continue; const x=(p.dot(r)/b.R*.5+.5)*b.px, y=(p.dot(u)/b.R*.5+.5)*b.px; if (x<0||y<0||x>=b.px||y>=b.px) continue; if (p.dot(d)>b.exact[(j*b.px+(y|0))*b.size+i*b.px+(x|0)]-.02-cell*.75*Math.sqrt(1-face*face)/face) return true; } return false; };
  const try1=(m)=>{ const out=[]; let tried=0; while (out.length<m&&tried<m*30){ tried++; const s=((tried-.5+rnd()*.9)*.6180339887%1)*sum; let lo=0, hi=T-1; while (lo<hi){ const k=(lo+hi)>>1; if (areas[k]<s) lo=k+1; else hi=k; } let a=rnd(), c=rnd(); if (a+c>1){ a=1-a; c=1-c; } const e=1-a-c, o=lo*9, at=k=>P[o+k]*e+P[o+3+k]*a+P[o+6+k]*c; p.set(at(0),at(1),at(2)).sub(b.c); nn.set(N[o],N[o+1],N[o+2]); if (!seen()) continue;
      out.push([p.x,p.y,p.z,N[o],N[o+1],N[o+2],C[o],C[o+1],C[o+2]]); } return {out,share:sum/tried}; };
  const {out,share}=try1(count), r=Math.sqrt(share/Math.PI)*1.55, n=out.length, A=new Float32Array(n*4), B=new Float32Array(n*3), D=new Uint8Array(n*4); out.forEach((s,i)=>{ A.set([s[0],s[1],s[2],r],i*4); B.set([s[3],s[4],s[5]],i*3); D.set([Math.sqrt(s[6])*255,Math.sqrt(s[7])*255,Math.sqrt(s[8])*255,255],i*4); });
  return {n,A,B,D,r}; }
export function splatMesh(s){ const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]); const order=new Uint32Array(s.n), key=new Float32Array(s.n), A=new THREE.InstancedBufferAttribute(new Float32Array(s.n*4),4), B=new THREE.InstancedBufferAttribute(new Float32Array(s.n*3),3), D=new THREE.InstancedBufferAttribute(new Uint8Array(s.n*4),4,true); for (const [k,a] of [['iA',A],['iB',B],['iD',D]]){ a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k,a); } g.instanceCount=s.n;
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,vertexShader:`attribute vec4 iA,iD; attribute vec3 iB; varying vec2 vQ; varying vec3 vN,vC; void main(){ vQ=position.xy*2.2; vN=iB; vC=iD.rgb*iD.rgb; vec3 r=normalize(cross(abs(iB.y)>.99?vec3(1.,0.,0.):vec3(0.,1.,0.),iB)), u=cross(iB,r); gl_Position=projectionMatrix*modelViewMatrix*vec4(iA.xyz+(r*vQ.x+u*vQ.y)*iA.w*.62,1.); }`,
    fragmentShader:`varying vec2 vQ; varying vec3 vN,vC; ${LIGHT} void main(){ float a=min(1.,1.6*exp(-.5*dot(vQ,vQ))); if (a<.02||!gl_FrontFacing&&false) discard; gl_FragColor=vec4(lit(vC,vN)*a,a); }`});
  const mesh=new THREE.Mesh(g,m); mesh.frustumCulled=false; mesh.userData.sort=camera=>{ const o=mesh.worldToLocal(camera.position.clone()), t0=performance.now(); for (let i=0;i<s.n;i++){ order[i]=i; key[i]=-Math.hypot(s.A[i*4]-o.x,s.A[i*4+1]-o.y,s.A[i*4+2]-o.z); } order.sort((a,b)=>key[a]-key[b]); for (let k=0;k<s.n;k++){ const i=order[k]; for (let c=0;c<4;c++){ A.array[k*4+c]=s.A[i*4+c]; D.array[k*4+c]=s.D[i*4+c]; } for (let c=0;c<3;c++) B.array[k*3+c]=s.B[i*3+c]; } A.needsUpdate=B.needsUpdate=D.needsUpdate=true; return performance.now()-t0; }; return mesh; }
export {THREE, plain};
