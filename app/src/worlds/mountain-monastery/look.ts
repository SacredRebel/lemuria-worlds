// How the mountain takes the light: the city's own low warm sun, air and pictures, and one material of its own for the rock.
import {BufferAttribute,BufferGeometry,DirectionalLight,FogExp2,HemisphereLight,IcosahedronGeometry,Mesh,MeshLambertMaterial,OrthographicCamera,PCFShadowMap,type Material,type Scene,type WebGLRenderer} from 'three';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {dress,LIGHT,picture,SUN,type Level} from '../city/look';
import {chance} from './draw';
import {lumps} from './land';

/** The sun with one shadow of all that stands, drawn once; the sky's fill; the air. */
export function lights(scene:Scene,gl:WebGLRenderer,light:boolean){
 const sun=new DirectionalLight(LIGHT.sun,LIGHT.power*.92),fill=new HemisphereLight('#c3d2f0','#b29a78',LIGHT.fill*.85),size=light?1024:2048;
 sun.position.copy(SUN).multiplyScalar(160);sun.target.position.set(0,25,0);sun.position.add(sun.target.position);sun.castShadow=true;sun.shadow.mapSize.set(size,size);
 const c=sun.shadow.camera as OrthographicCamera;c.left=-90;c.right=90;c.top=80;c.bottom=-80;c.near=20;c.far=340;sun.shadow.bias=-.0006;sun.shadow.normalBias=.12;sun.shadow.radius=2;sun.shadow.autoUpdate=false;
 gl.shadowMap.enabled=true;gl.shadowMap.type=PCFShadowMap;gl.toneMappingExposure=1.02;scene.fog=new FogExp2('#b7c6e0',.0031);scene.add(sun,sun.target,fill);
 let frames=0;
 return{ /** The great shadow is drawn once the pictures for the leaves are surely here. */
  tick(){if(++frames===30||frames===240)sun.shadow.needsUpdate=true},
  free(){scene.remove(sun,sun.target,fill);sun.shadow.dispose()}};
}

/** Rock: the stone picture laid on from three sides, grass and moss where it lies flat, dark and wet by the water. */
export function rockMaterial(level:Level){
 const relief=level!=='low',m=new MeshLambertMaterial({vertexColors:true});
 return dress(m,'mono-rock'+level,s=>{Object.assign(s.uniforms,{uStone:{value:picture('stone')},uGrass:{value:picture('grass')},uBump:{value:picture('stone-relief',false)}});
  s.vertexShader='varying vec3 vAt;varying vec3 vUpW;\n'+s.vertexShader.replace('#include <project_vertex>','vAt=(modelMatrix*vec4(transformed,1.)).xyz;vUpW=normalize(mat3(modelMatrix)*objectNormal);\n#include <project_vertex>');
  s.fragmentShader='varying vec3 vAt;varying vec3 vUpW;uniform sampler2D uStone,uGrass,uBump;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`
    vec3 n_=normalize(vUpW),w_=pow(abs(n_),vec3(4.));w_/=w_.x+w_.y+w_.z;vec3 p_=vAt*.23;
    vec3 rock_=texture2D(uStone,p_.zy).rgb*w_.x+texture2D(uStone,p_.xz).rgb*w_.y+texture2D(uStone,p_.xy).rgb*w_.z;
    // the same again much larger, for cracks and hollows that show from far off
    vec3 big_=texture2D(uBump,vAt.zy*.045).rgb*w_.x+texture2D(uBump,vAt.xz*.045).rgb*w_.y+texture2D(uBump,vAt.xy*.045).rgb*w_.z;
    float wide_=texture2D(uStone,vAt.xy*.031+vAt.z*.004).g*.5+texture2D(uStone,vAt.zy*.019).g*.5;
    rock_*=clamp(.8+(big_.r-.5)*1.1+(big_.g-.5)*.7+(wide_-.62)*1.6,.38,1.35);
    float mott_=texture2D(uGrass,vAt.xz*.067).g*w_.y+texture2D(uGrass,vAt.xy*.067).g*w_.z+texture2D(uGrass,vAt.zy*.067).g*w_.x;
    vec3 green_=texture2D(uGrass,vAt.xz*.27).rgb*(.6+1.3*texture2D(uGrass,vAt.xz*.031).g)*vec3(.9,1.,.82);
    float moss_=smoothstep(.68,.84,n_.y+(mott_-.2)*1.1);
    float lichen_=smoothstep(.2,.34,mott_)*smoothstep(-.1,.45,n_.y);
    rock_=mix(rock_,rock_*vec3(.42,.66,.22),lichen_*(1.-moss_));
    diffuseColor.rgb=mix(rock_*vColor.rgb,green_,moss_);
    float wet_=smoothstep(3.6,.4,abs(vAt.y-.35)+mott_*2.-.05);diffuseColor.rgb*=mix(vec3(1.),vec3(.34,.42,.46),wet_);`)
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>'+(relief?`
    {vec3 q_=vAt*.23,m_=pow(abs(normalize(vUpW)),vec3(4.));m_/=m_.x+m_.y+m_.z;vec2 a_=texture2D(uBump,q_.zy).rg-.5,b_=texture2D(uBump,q_.xz).rg-.5,c_=texture2D(uBump,q_.xy).rg-.5;
    vec3 bump_=vec3(0.,a_.y,a_.x)*m_.x+vec3(b_.x,0.,-b_.y)*m_.y+vec3(c_.x,c_.y,0.)*m_.z;normal=normalize(normal+(viewMatrix*vec4(bump_*2.4,0.)).xyz);}`:''));
 });
}

const STRATA=['#9da1a8','#b3aca1','#868b94','#a99c8b','#93928f'];
/** The tint of a layer of rock at this height. */
export function strata(y:number,x:number,z:number,out:number[],i:number){
 const band=Math.max(0,y*.3+lumps(x*.07,z*.07)*1.8+2),n=Math.floor(band),t=band-n,a=STRATA[n%STRATA.length],b=STRATA[(n+1)%STRATA.length];
 const ch=(s:string,k:number)=>(parseInt(s.slice(1+k*2,3+k*2),16)/255)**2.2;for(let k=0;k<3;k++)out[i*3+k]=(ch(a,k)*(1-t)+ch(b,k)*t)*1.15;
}
/** Smooth boulders: lumpy balls, all in one mesh, that take the rock's picture. */
export function boulders(spots:[number,number,number,number][],m:Material,detail:number){
 const pos:number[]=[],col:number[]=[],idx:number[]=[],r=chance(97);
 const ball=mergeVertices(new IcosahedronGeometry(1,detail).deleteAttribute('uv').deleteAttribute('normal')),p=ball.getAttribute('position'),base=ball.getIndex()!;
 for(const[x,y,z,s]of spots){const o=pos.length/3,turn=r()*6.28,sy=.6+r()*.45,sx=.8+r()*.5,c=Math.cos(turn),q=Math.sin(turn);
  for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),d=p.getZ(i),k=s*(1+.32*lumps(a*1.7+x,d*1.7+b*1.3+z)),X=a*k*sx,Z=d*k;pos.push(x+X*c+Z*q,y+b*k*sy,z-X*q+Z*c);strata(y+b*s,x,z,col,o+i)}
  for(let i=0;i<base.count;i++)idx.push(o+base.getX(i))}
 ball.dispose();const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));g.setAttribute('color',new BufferAttribute(new Float32Array(col),3));g.setIndex(idx);g.computeVertexNormals();return new Mesh(g,m);
}
