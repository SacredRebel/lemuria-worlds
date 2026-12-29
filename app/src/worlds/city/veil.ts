// What hangs in the arch of every door. Closed: a quiet curtain of light in the colour of its world, with the flower's lines in it.
// Open: the world itself shows through, deeper than the arch, and one walks through it.
import {AdditiveBlending,Color,DoubleSide,Group,Mesh,PlaneGeometry,ShaderMaterial,Shape,ShapeGeometry,Sprite,SpriteMaterial,SRGBColorSpace,Texture,TextureLoader,Vector2,Vector3} from 'three';
import {worldOf} from '../../menu/worlds.mjs';
import {DOOR,doors} from './plan';
import {puff,time} from './look';
const W=1.27,FOOT=1.35,PIC:Record<string,string>={'black-mountain':'sign-map'};
const shape=(()=>{let g:ShapeGeometry|null=null;return()=>{if(g)return g;const s=new Shape();s.moveTo(-W,.02);s.lineTo(W,.02);s.lineTo(W,FOOT);s.absarc(0,FOOT,W,0,Math.PI,false);s.lineTo(-W,.02);return g=new ShapeGeometry(s,20)}})();
const VERT=`varying vec2 q;varying vec3 eye;void main(){q=position.xy;vec4 w=modelMatrix*vec4(position,1.);eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FRAG=`uniform sampler2D pic;uniform float has,open,t,flash,still;uniform vec3 colour,second;uniform vec2 fit;varying vec2 q;varying vec3 eye;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float ring(vec2 p,float r){return smoothstep(.016,.0,abs(length(p)-r));}
void main(){
 vec2 p=q-vec2(0.,1.32);float d=q.y>${FOOT.toFixed(2)}?${W.toFixed(2)}-length(q-vec2(0.,${FOOT.toFixed(2)})):${W.toFixed(2)}-abs(q.x);d=min(d,q.y);
 float a=t*(1.-still*.85),w=n(q*1.7+vec2(a*.10,-a*.16))*.6+n(q*4.1-vec2(a*.13,a*.21))*.4;
 float lines=0.;for(int i=0;i<6;i++){float k=float(i)*1.0471976;lines+=ring(p-.46*vec2(sin(k),cos(k)),.46);}lines=min(1.,lines+ring(p,.46)+ring(p,.92));
 vec3 shut=mix(vec3(.93,.90,.82),colour,.28+.30*w)*(.62+.42*w)+colour*lines*.34;float shutA=.70+.18*w;
 vec3 v=normalize(eye);vec2 deep=q-v.xy/max(.35,abs(v.z))*.55;vec2 ripple=(vec2(n(q*3.+a*.5),n(q*3.-a*.4+7.))-.5)*(.10*smoothstep(.5,.0,d)+.012);
 vec2 u=vec2(deep.x/${(2*W).toFixed(2)}*fit.x+.5,(deep.y-1.31)/2.62*fit.y+.5)+ripple;u=clamp(u,.01,.99);
 vec3 seen=has>.5?texture2D(pic,u).rgb:mix(colour*1.15,second*1.1,smoothstep(.1,1.,length((deep-vec2(0.,1.5))*.75)+.45*n(deep*2.2+a*.12)))+.20*lines;
 float rim=smoothstep(.34,.0,d);seen=seen*1.06+colour*rim*.75+vec3(1.)*pow(rim,4.)*.5;
 float k=smoothstep(0.,1.,open*1.5-length(p)*.32);vec3 c=mix(shut,seen,k);float al=mix(shutA,1.,k);
 c+=(vec3(1.)*.8+colour)*flash*(.55+.5*w);al=mix(al,1.,min(1.,flash));
 gl_FragColor=vec4(c,al);
 #include <colorspace_fragment>
}`;
const loader=new TextureLoader();
export class Veils{
 readonly group=new Group();private all=new Map<string,{m:ShaderMaterial;glow:Sprite;open:number;want:number;flash:number;asked:boolean;at:Vector3;pic:Texture|null}>();private burst:Sprite;private beam:Mesh;private ring=0;private from=new Vector3();
 constructor(open:(id:string)=>boolean){
  for(const d of doors){const w=worldOf(d.id)!,seeds=w.seeds as string[]|undefined,m=new ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,transparent:true,side:DoubleSide,depthWrite:false,uniforms:{pic:{value:null},has:{value:0},open:{value:open(d.id)?1:0},t:time,flash:{value:0},still:{value:0},colour:{value:new Color(seeds?.[1]??w.colour)},second:{value:new Color(seeds?.[2]??'#fff3d8')},fit:{value:new Vector2(1,1)}}}),o=new Mesh(shape(),m);
   o.position.set(d.x,d.y,d.z);o.rotation.y=d.yaw;o.renderOrder=4;o.updateMatrix();o.matrixAutoUpdate=false;this.group.add(o);
   const glow=new Sprite(new SpriteMaterial({map:puff(),color:w.colour,transparent:true,depthWrite:false,blending:AdditiveBlending,opacity:0,fog:false}));glow.position.set(d.x+Math.sin(d.yaw)*.5,d.y+1.4,d.z+Math.cos(d.yaw)*.5);glow.scale.set(7,7,1);glow.renderOrder=5;this.group.add(glow);
   const k=open(d.id)?1:0;this.all.set(d.id,{m,glow,open:k,want:k,flash:0,asked:false,at:new Vector3(d.x,d.y+1.3,d.z),pic:null})}
  this.burst=new Sprite(new SpriteMaterial({map:puff(),color:'#fff4d2',transparent:true,depthWrite:false,blending:AdditiveBlending,opacity:0,fog:false}));this.burst.visible=false;this.burst.renderOrder=7;this.group.add(this.burst);
  this.beam=new Mesh(new PlaneGeometry(.001,.001));this.beam.visible=false;
 }
 /** The light goes from somebody's hands to the arch, and the world shows. */
 reveal(id:string,from?:Vector3){const v=this.all.get(id);if(!v)return;v.want=1;if(from){this.from.copy(from);this.ring=1.15;this.burst.userData.to=id}else v.flash=1}
 set(id:string,on:boolean){const v=this.all.get(id);if(v)v.want=v.open=on?1:0}
 still(on:boolean){for(const v of this.all.values())v.m.uniforms.still.value=on?1:0}
 tick(dt:number,eye:Vector3){
  let to:string|undefined;if(this.ring>0){this.ring=Math.max(0,this.ring-dt);to=this.burst.userData.to as string;const v=this.all.get(to)!,k=1-this.ring/1.15,s=this.burst;s.visible=true;s.position.lerpVectors(this.from,v.at,k*k*(3-2*k));s.position.y+=Math.sin(k*Math.PI)*.9;s.scale.setScalar(1.1+1.6*Math.sin(k*Math.PI));(s.material as SpriteMaterial).opacity=Math.min(1,k*5);if(!this.ring){s.visible=false;v.flash=1}}
  for(const[id,v]of this.all){const d=v.at.distanceTo(eye);if(!v.asked&&(d<60||v.want&&d<90)){v.asked=true;if(!(worldOf(id)!.seeds))loader.load(`/menu/${PIC[id]??id}.webp`,t=>{t.colorSpace=SRGBColorSpace;v.pic=t;v.m.uniforms.pic.value=t;v.m.uniforms.has.value=1;const i=t.image as{width:number;height:number};(v.m.uniforms.fit.value as Vector2).set(.94,.94*i.width/i.height)})}
   if(to===id)continue;v.open+=(v.want-v.open)*(1-Math.exp(-2.4*dt));v.flash=Math.max(0,v.flash-dt*.8);v.m.uniforms.open.value=v.open;v.m.uniforms.flash.value=v.flash**1.6;const g=v.glow.material as SpriteMaterial;g.opacity=.16*v.open+.75*v.flash;v.glow.scale.setScalar(6+9*v.flash);v.glow.visible=g.opacity>.01}
 }
 dispose(){for(const v of this.all.values()){v.m.dispose();v.glow.material.dispose();v.pic?.dispose()}this.burst.material.dispose();this.group.removeFromParent()}
}
/** How far in front of (above 0) or behind the arch somebody stands, and how far beside its middle. */
export const inArch=(d:{x:number;z:number;yaw:number},x:number,z:number)=>{const dx=x-d.x,dz=z-d.z;return{ahead:dx*Math.sin(d.yaw)+dz*Math.cos(d.yaw),beside:dx*Math.cos(d.yaw)-dz*Math.sin(d.yaw)}};
export const WIDE=DOOR.arch-.3;
