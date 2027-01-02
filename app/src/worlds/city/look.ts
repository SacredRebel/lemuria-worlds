// How the city takes the light: the few materials it is made of, one low sun from the left whose shadow over the whole city is drawn
// once, and a second small shadow that belongs to whoever moves. Air, leaves in the wind, the path in the grass, water, falls and sky.
import {AdditiveBlending,BackSide,Color,DataTexture,DoubleSide,FogExp2,LinearFilter,LinearMipmapLinearFilter,MeshBasicMaterial,MeshLambertMaterial,MeshStandardMaterial,RepeatWrapping,ShaderChunk,ShaderMaterial,SRGBColorSpace,TextureLoader,Vector2,Vector3,type Camera,type Material,type Object3D,type Scene,type Texture,type WebGLRenderer,type WebGLProgramParametersWithUniforms} from 'three';
export type Level='low'|'middle'|'high';
export const SUN=new Vector3(-.80,.53,.24).normalize(),ROOT='/worlds/city/';
export const LIGHT={sun:new Color('#ffdba4'),power:4.7,sky:new Color('#c3d6ee'),earth:new Color('#c0a271'),fill:1.75,fog:new Color('#9cc2ea'),glow:new Color('#ffe2b0'),thick:.0027};
/** Everything new is made ready to be drawn before it is shown, so that no picture waits for a shader. Set by the canvas that draws the city. */
export const warm:{up:(o:Object3D)=>Promise<unknown>}={up:()=>Promise.resolve()};
/** For a renderer, a camera and the scene whose light falls on it; at most three seconds, then it is shown all the same. */
export const warmer=(gl:WebGLRenderer,scene:Scene,camera:Camera)=>(o:Object3D):Promise<unknown>=>{if(!gl.extensions.has('KHR_parallel_shader_compile')){gl.compile(o,camera,scene);return Promise.resolve()}return Promise.race([gl.compileAsync(o,camera,scene).catch(()=>{}),new Promise(r=>setTimeout(r,3000))])};
export const time={value:0},gust={value:1},/** Evening: 0 by day, 1 when the fire is the light. */dusk={value:0};
export const airOf=()=>new FogExp2(LIGHT.fog,LIGHT.thick);

// The second light's shadow falls into the first light's sun; the second itself shines not at all.
const lights=ShaderChunk.lights_fragment_begin.replace(/(getDirectionalLightInfo\( directionalLight, directLight \);[\s\S]*?#endif\s*)(RE_Direct\([^;]*;)/,(_,a:string,b:string)=>`${a}
#if ( UNROLLED_LOOP_INDEX == 0 ) && defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 1 )
 directLight.color *= receiveShadow ? getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowIntensity, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] ) : 1.0;
#endif
#if UNROLLED_LOOP_INDEX == 0
 sunSeen = directLight.color;
#endif
#if UNROLLED_LOOP_INDEX != 1
 ${b}
#endif
`);
/** Four looks into the shadow instead of seventeen, blended by where the point lies between them: the same soft edge, one step narrower. */
const FEW=ShaderChunk.shadowmap_pars_fragment.replace(/(#if defined\( SHADOWMAP_TYPE_PCF \))[\s\S]*?(#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \))/,(_,a:string,b:string)=>`${a}
 { vec2 grid_ = shadowCoord.xy * shadowMapSize - .5, at_ = fract( grid_ ), st_ = 1.0 / shadowMapSize, uv_ = ( floor( grid_ ) + .5 ) * st_;
 shadow = mix( mix( texture2DCompare( shadowMap, uv_, shadowCoord.z ), texture2DCompare( shadowMap, uv_ + vec2( st_.x, 0.0 ), shadowCoord.z ), at_.x ), mix( texture2DCompare( shadowMap, uv_ + vec2( 0.0, st_.y ), shadowCoord.z ), texture2DCompare( shadowMap, uv_ + st_, shadowCoord.z ), at_.x ), at_.y ); }
${b}`);
let few=false;
const FOG=`#ifdef USE_FOG
 { float far_ = vFogDepth * fogDensity; float fog_ = AIR_MOST * ( 1.0 - exp( - far_ * far_ ) ); vec3 look_ = - normalize( vViewPosition ); float warm_ = 0.0;
 #if NUM_DIR_LIGHTS > 0
 warm_ = pow( max( dot( look_, directionalLights[ 0 ].direction ), 0.0 ), 5.0 );
 #endif
 gl_FragColor.rgb = mix( gl_FragColor.rgb, mix( fogColor, vec3( 1.0, .86, .64 ), warm_ * .55 ), fog_ ); }
#endif`;
type Shader=WebGLProgramParametersWithUniforms;
/** Every material of the city: the moving shadow, the air towards the sun, and what `more` adds. */
export function dress<M extends Material>(m:M,name:string,more?:(s:Shader)=>void):M{
 const cheap=few;m.onBeforeCompile=s=>{if(cheap)s.fragmentShader=s.fragmentShader.replace('#include <shadowmap_pars_fragment>',FEW);s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>','vec3 sunSeen = vec3( 0.0 );\n'+lights).replace('#include <fog_fragment>',FOG.replace('AIR_MOST',name.startsWith('far')?'.40':'.56'));
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',ShaderChunk.normal_fragment_maps.replace(/vec3 mapN = [^;]*;/,'vec3 mapN; mapN.xy = texture2D( normalMap, vNormalMapUv ).xy * 2.0 - 1.0; mapN.z = sqrt( max( .04, 1.0 - dot( mapN.xy, mapN.xy ) ) );'));more?.(s)};
 m.customProgramCacheKey=()=>'city-'+name+(cheap?'-few':'');return m;
}
/** Slanting floors stay sharp at a price; the light drawing pays less. */
let sharp=8;
const loader=new TextureLoader(),kept=new Map<string,Texture>();
/** A picture that failed is asked for once more, then a plain colour stands in: the city must never wait for it for good. */
const again=(t:Texture,name:string,colour:boolean)=>{const put=(image:unknown)=>{t.image=image;t.needsUpdate=true};
 loader.load(ROOT+name+'.webp?again',n=>put(n.image),undefined,()=>{const c=document.createElement('canvas'),g=c.getContext('2d')!;c.width=c.height=1;g.fillStyle=colour?'#8f8a78':'#8080ff';g.fillRect(0,0,1,1);put(c)})};
export function picture(name:string,colour=true,repeat=true){const k=name;let t=kept.get(k);if(!t){const own=t=loader.load(ROOT+name+'.webp',undefined,undefined,()=>again(own,name,colour));if(colour)t.colorSpace=SRGBColorSpace;if(repeat)t.wrapS=t.wrapT=RepeatWrapping;t.anisotropy=sharp;kept.set(k,t)}return t}
/** Resolves when every picture asked for so far is here. */
export const pictures=()=>Promise.all([...kept.values()].map(t=>new Promise<void>(r=>{const im=()=>t.image as HTMLImageElement|undefined,on=()=>{const i=im();if(i&&i.complete!==false)r();else setTimeout(on,30)};on()})));

/** While two people talk, leaves nearer than this many metres make room in the middle of the picture; 0 is never. */
export const clearing={value:0};
const WIND=`float w_ = uTime; vec3 wp_ = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; float s_ = sin( w_ * 1.1 + wp_.x * .35 + wp_.z * .27 ) + .5 * sin( w_ * 2.7 + wp_.x * 1.3 - wp_.z * .9 );
 transformed.xz += vec2( .8, .45 ) * s_ * sway * uGust; transformed.y += sin( w_ * 3.1 + wp_.x * 2.1 + wp_.y ) * sway * .28 * uGust;`;
export function materials(level:Level){
 few=level==='low';sharp=few?1:8;for(const t of kept.values())if(t.anisotropy!==sharp){t.anisotropy=sharp;if(t.image)t.needsUpdate=true}
 const relief=level!=='low',stoneRelief=relief?{normalMap:picture('stone-relief',false),normalScale:new Vector2(.75,.75)}:{};
 const stone=dress(new MeshLambertMaterial({map:picture('stone'),vertexColors:true,...stoneRelief}),'stone'+level);
 // What is turned towards a sunlit floor gets some of it back.
 const paved=dress(new MeshLambertMaterial({map:picture('paving'),vertexColors:true,...(relief?{normalMap:picture('paving-relief',false),normalScale:new Vector2(1,1)}:{})}),'paved'+level);
 const wood=dress(new MeshLambertMaterial({map:picture('bark'),vertexColors:true,...(relief?{normalMap:picture('bark-relief',false),normalScale:new Vector2(1.2,1.2)}:{})}),'bark'+level);
 const plain=dress(new MeshLambertMaterial({vertexColors:true}),'plain'),cloth=dress(new MeshLambertMaterial({vertexColors:true,side:DoubleSide}),'cloth',s=>{wind(s,true);glow(s,.55)});
 const gold=dress(new MeshStandardMaterial({color:'#e3b45c',metalness:.85,roughness:.32,emissive:'#6b4412',emissiveIntensity:.55}),'gold');
 const wind=(s:Shader,cloth=false)=>{s.uniforms.uTime=time;s.uniforms.uGust=gust;s.vertexShader='attribute float sway;uniform float uTime;uniform float uGust;\n'+s.vertexShader.replace('#include <project_vertex>',WIND+'\n#include <project_vertex>');if(!cloth)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal; float faceDirection = 1.0;')};
 // Light that comes through a leaf or a cloth from behind.
 const glow=(s:Shader,k:number)=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n reflectedLight.directDiffuse += sunSeen * diffuseColor.rgb * RECIPROCAL_PI * ${k.toFixed(2)} * ( .55 + 1.7 * pow( max( dot( - normalize( vViewPosition ), directionalLights[ 0 ].direction ), 0.0 ), 2.0 ) ) * vec3( 1.1, 1.05, .6 );\n#endif`)};
 const leaves=dress(new MeshLambertMaterial({map:picture(level==='low'?'leaves-small':'leaves',true,false),vertexColors:true,side:DoubleSide,alphaTest:.42}),'leaves',s=>{wind(s);glow(s,1);s.uniforms.uClear=clearing;s.fragmentShader='uniform float uClear;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
 if ( vViewPosition.z < uClear && fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) > smoothstep( .42, .8, length( vViewPosition.xy ) / vViewPosition.z ) ) discard;`)});
 return{stone,paved,wood,plain,cloth,gold,leaves};
}
export type Materials=ReturnType<typeof materials>;

/** The ground: grass, and the paths in it, drawn from how far every point is from a path. */
export function groundMaterial(level:Level,mask:DataTexture){
 const m=new MeshLambertMaterial({map:picture('grass'),vertexColors:true});
 return dress(m,'ground'+level,s=>{Object.assign(s.uniforms,{uMask:{value:mask},uPave:{value:picture('paving')},uRelief:{value:picture('paving-relief',false)}});
  s.vertexShader='varying vec3 vAt;\n'+s.vertexShader.replace('#include <project_vertex>','vAt=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
  s.fragmentShader=(level==='low'?'#define CITY_FEW\n':'')+'varying vec3 vAt;uniform sampler2D uMask,uPave,uRelief;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec4 mask_ = texture2D( uMask, vAt.xz / 200.0 + .5 ); vec2 q_ = vAt.xz; float mott_ = texture2D( map, q_ * .013 ).g;
   #ifdef CITY_FEW
   vec3 lawn_ = mix( texture2D( map, q_ * .37 ).rgb, vec3( .172, .218, .042 ), smoothstep( 25.0, 90.0, vFogDepth ) ) * ( .62 + 1.0 * mott_ ) * 1.12; lawn_ = mix( lawn_, lawn_ * vec3( 1.25, 1.08, .62 ), smoothstep( .42, .3, mott_ ) );
   vec3 pave_ = vec3( 0.0 ), rel_ = vec3( .5, .5, .6 ); if ( mask_.r > .3 ) pave_ = texture2D( uPave, q_ * .25 ).rgb * 1.12;
   #else
   vec3 lawn_ = mix( texture2D( map, q_ * .37 ).rgb, texture2D( map, q_.yx * .083 + .37 ).rgb, .45 ) * ( .62 + 1.0 * mott_ ) * 1.12; lawn_ = mix( lawn_, lawn_ * vec3( 1.25, 1.08, .62 ), smoothstep( .3, .55, texture2D( map, q_ * .0051 + .3 ).g ) );
   vec3 pave_ = texture2D( uPave, q_ * .25 ).rgb * 1.12, rel_ = texture2D( uRelief, q_ * .25 ).rgb;
   #endif
   float ragged_ = ( mott_ - .35 ) * .5 + ( rel_.b - .6 ) * .32, way_ = smoothstep( .47, .53, mask_.r + ragged_ * .12 );
   vec3 mud_ = vec3( .30, .235, .15 ) * ( .7 + mott_ ); lawn_ = mix( lawn_, mud_, smoothstep( .62, .9, mask_.g ) * .85 );
   float hill_ = smoothstep( .80, .62, normalize( vWorldUp ).y ); lawn_ = mix( lawn_, vec3( .46, .41, .33 ) * ( .6 + mott_ ), hill_ );
   diffuseColor.rgb = mix( lawn_, pave_, way_ ) * vColor * ( 1.0 - .62 * mask_.b );`).replace('#include <color_fragment>','').replace('#include <normal_fragment_maps>',level==='low'?'':`normal = normalize( normal + way_ * ( viewMatrix * vec4( ( rel_.x - .5 ) * 1.5, 0.0, ( .5 - rel_.y ) * 1.5, 0.0 ) ).xyz );`);
  s.vertexShader='varying vec3 vWorldUp;\n'+s.vertexShader.replace('vAt=','vWorldUp=normalize(mat3(modelMatrix)*objectNormal);vAt=');s.fragmentShader='varying vec3 vWorldUp;\n'+s.fragmentShader});
}
export function maskOf(data:Uint8Array,n:number){const t=new DataTexture(data,n,n);t.magFilter=LinearFilter;t.minFilter=LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}

const AIR=`uniform vec3 uFog;uniform float uThick;vec3 air(vec3 c,vec3 p,vec3 eye,vec3 sun){float d=distance(p,eye)*uThick;float w=pow(max(dot(normalize(p-eye),sun),0.),5.);return mix(c,mix(uFog,vec3(1.,.86,.64),w*.55),.56*(1.-exp(-d*d)));}`;
const airUniforms={uFog:{value:LIGHT.fog},uThick:{value:LIGHT.thick},uSun:{value:SUN},uTime:time};
const END='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/** Water one looks at from above. `flow` is a vertex attribute: which way and how fast. */
export function waterMaterial(){
 return new ShaderMaterial({uniforms:{...airUniforms,uNoise:{value:picture('stone-relief',false)},uSky:{value:new Color('#5f9fd0')},uDeep:{value:new Color('#07404a')},uShoal:{value:new Color('#2f8f88')}},transparent:true,
  vertexShader:`attribute vec3 flow;varying vec3 vP;varying vec3 vF;varying vec2 vUv;void main(){vUv=uv;vF=flow;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform sampler2D uNoise;uniform float uTime;uniform vec3 uSun,uSky,uDeep,uShoal;varying vec3 vP;varying vec3 vF;varying vec2 vUv;${AIR}
   vec2 rip(vec2 p){return texture2D(uNoise,p).rg-.5;}
   void main(){vec2 f=vF.xy;float t=uTime;vec2 q=vP.xz*.16;float a=fract(t*.32),b=fract(t*.32+.5);
    vec2 n=mix(rip(q-f*a*.42+.13),rip(q*1.07-f*b*.42+.61),abs(1.-2.*a))*1.25+(rip(q*2.6+vec2(t*.017,-t*.013))+rip(q*2.2-vec2(t*.015,t*.019)))*.55;
    vec3 N=normalize(vec3(n.x*.55,1.,n.y*.55)),V=normalize(cameraPosition-vP),R=reflect(-V,N);float fr=.035+.965*pow(1.-max(dot(N,V),0.),5.);float edge=vF.z;
    vec3 sky=mix(uSky*1.05,vec3(.30,.43,.50),pow(1.-clamp(R.y,0.,1.),3.));sky=mix(sky,vec3(.035,.075,.03),smoothstep(.5,.05,R.y)*.7*step(.2,edge+.3));
    vec3 body=mix(uShoal,uDeep,smoothstep(.0,.75,edge));body*=.85+n.x*.7;float spark=pow(max(dot(R,uSun),0.),240.)*3.+pow(max(dot(R,uSun),0.),24.)*.18;
    float foam=smoothstep(.16,.0,edge+n.y*.32)*.5+smoothstep(.62,.8,length(f)*.5+n.x*1.2+n.y*.7)*.65*step(.9,length(f));
    vec3 c=mix(body,sky,fr)+vec3(1.,.9,.7)*spark;c=mix(c,vec3(.93,.97,.98),clamp(foam,0.,.85));gl_FragColor=vec4(air(c,vP,cameraPosition,uSun),mix(.80,.97,smoothstep(.0,.5,edge)));${END}}`});
}
/** Falling water: white threads that run down a hanging sheet. */
export function fallMaterial(){
 return new ShaderMaterial({uniforms:{...airUniforms,uNoise:{value:picture('stone-relief',false)}},transparent:true,depthWrite:false,side:DoubleSide,
  vertexShader:`varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform sampler2D uNoise;uniform float uTime;uniform vec3 uSun;varying vec2 vUv;varying vec3 vP;${AIR}
   void main(){float x=vUv.x,y=vUv.y;float s=pow(1.-y,.6);float a=texture2D(uNoise,vec2(vP.x*.21+vP.z*.21,vP.y*.045+uTime*.30)).b,b=texture2D(uNoise,vec2(vP.x*.52+vP.z*.5+.3,vP.y*.085+uTime*.46)).b;
    float v=smoothstep(.56,.92,a*.55+b*.50);float side=smoothstep(0.,.18,x+(a-.5)*.2)*smoothstep(1.,.82,x-(b-.5)*.2);float k=(.35+.65*v)*side;vec3 c=mix(vec3(.10,.24,.33),vec3(.86,.88,.87),smoothstep(.10,.95,v));
    gl_FragColor=vec4(air(c,vP,cameraPosition,uSun),clamp(k*1.05,0.,.95)*smoothstep(0.,.03,1.-y));${END}}`});
}
export function mistMaterial(){return new MeshBasicMaterial({map:puff(),color:'#eef6f8',transparent:true,depthWrite:false,opacity:.5,fog:false})}
let soft:DataTexture|null=null;
/** A soft round nothing: mist, glow, dust. */
export function puff(){if(soft)return soft;const n=64,d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=Math.hypot(x-31.5,y-31.5)/32,k=(y*n+x)*4;d[k]=d[k+1]=d[k+2]=255;d[k+3]=255*Math.max(0,1-r)**2.2}soft=new DataTexture(d,n,n);soft.magFilter=soft.minFilter=LinearFilter;soft.needsUpdate=true;return soft}
export const glowMaterial=(colour:string,opacity=1)=>new MeshBasicMaterial({map:puff(),color:colour,transparent:true,depthWrite:false,blending:AdditiveBlending,opacity,fog:false,toneMapped:false});

/** The great crystal: light runs down its faces and it shines from inside. */
export function crystalMaterial(){
 return new ShaderMaterial({uniforms:{...airUniforms,uNoise:{value:picture('stone',false)}},transparent:true,
  vertexShader:`attribute vec3 face;varying vec3 vN,vP,vL,vFace;void main(){vL=position;vFace=face;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform sampler2D uNoise;uniform float uTime;uniform vec3 uSun;varying vec3 vN,vP,vL,vFace;${AIR}
   vec3 room(vec3 d){float u=d.y;vec3 c=mix(vec3(.005,.07,.26),vec3(.015,.30,.72),smoothstep(-.8,.25,u));c=mix(c,vec3(.35,.82,1.),smoothstep(.25,1.,u));return c+vec3(1.,.90,.72)*pow(max(dot(d,uSun),0.),12.)*1.3;}
   void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP),r1=refract(-V,N,.72),r2=refract(-V,normalize(N+vFace*.35),.66),R=reflect(-V,N);float fr=pow(1.-abs(dot(N,V)),3.);
    float inner=texture2D(uNoise,vec2(vL.x*.13+r1.x*.8,vL.y*.055+r1.y*.5+uTime*.008)).r,cut=texture2D(uNoise,vec2(dot(r2.xz,vec2(.7,.4))+vL.y*.09,r2.y*.7+vFace.x)).g;
    vec3 c=room(r1)*.55+room(r2)*.5;c*=.35+.85*smoothstep(.55,.95,inner)+.95*vFace.y;c+=vec3(.55,.92,1.)*smoothstep(.72,.95,cut)*.55;c=mix(c,room(R)*1.2+.05,.14+.70*fr);
    c=max(vec3(0.),mix(vec3(dot(c,vec3(.3,.5,.2))),c,1.35))*1.12;float glint=pow(max(dot(R,uSun),0.),18.)+.55*pow(max(dot(r2,uSun),0.),7.);c+=vec3(1.,.97,.88)*glint*1.1;float edge=smoothstep(.93,1.,vFace.z);c+=vec3(.80,.97,1.)*edge*.62;float heart=exp(-pow(length(vL.xz)/1.5,2.))*exp(-pow((vL.y)/5.,2.));c+=vec3(.30,.75,.95)*heart*(.30+.10*sin(uTime*.9));
    gl_FragColor=vec4(air(c,vP,cameraPosition,uSun),.93);${END}}`});
}
export function skyMaterial(){
 return new ShaderMaterial({uniforms:{uSun:{value:SUN},uClouds:{value:picture('clouds',false)},uTime:time,uDusk:dusk,uFog:{value:LIGHT.fog}},side:BackSide,depthWrite:false,depthTest:true,
  vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
  fragmentShader:`uniform vec3 uSun,uFog;uniform sampler2D uClouds;uniform float uTime,uDusk;varying vec3 vD;float star(vec3 d){vec3 p=d*170.,i=floor(p),f=fract(p)-.5;float h=fract(sin(dot(i,vec3(12.99,78.23,37.72)))*43758.5);return step(.9955,h)*smoothstep(.34,.0,length(f))*(.55+.45*sin(uTime*(1.+h*3.)+h*99.));}
   void main(){vec3 d=normalize(vD);float h=max(d.y,0.),s=max(dot(d,uSun),0.);vec3 c=mix(vec3(.42,.67,.92),vec3(.045,.20,.58),pow(smoothstep(0.,.60,h),.62));c=mix(c,vec3(.92,.91,.86),exp(-h*11.)*.5);
    float a=atan(d.x,-d.z)/6.2831853;vec2 q=vec2(a*3.+uTime*.0006+.31,clamp(h*1.75,0.02,.98));vec4 k=textureLod(uClouds,vec2(q.x,1.-q.y),0.);float m=smoothstep(.10,.75,k.r)*smoothstep(.0,.05,h)*smoothstep(.56,.42,h);
    vec3 cl=mix(vec3(.66,.73,.83),vec3(1.05,1.01,.94),k.g);cl+=vec3(1.,.8,.5)*pow(s,6.)*.35;c=mix(c,cl,m*.92);c+=vec3(1.,.82,.52)*(pow(s,7.)*.28+pow(s,60.)*.55+pow(s,900.)*4.);
    if(uDusk>.001){float w=.5+.5*dot(normalize(d.xz+1e-4),normalize(uSun.xz));vec3 n=mix(mix(vec3(.30,.20,.34),vec3(.98,.47,.22),w*w),vec3(.035,.055,.16),pow(smoothstep(0.,.5,h),.55));n=mix(n,mix(vec3(.30,.24,.40),vec3(1.05,.52,.34),w)*(.45+.6*k.g),m*.8);n+=star(d)*smoothstep(.06,.3,h)*(1.-m)*vec3(.9,.95,1.1);c=mix(c,n,uDusk);}gl_FragColor=vec4(c,1.);${END}}`});
}
