// The whole city as things to draw. It comes in three waves: first what the arrival sees, then the rest of the middle, then the far
// ends; every wave gives the picture a breath in between, so nothing stops while one already walks.
import {BufferAttribute,BufferGeometry,DirectionalLight,Group,HemisphereLight,Mesh,PointLight,OrthographicCamera,PCFShadowMap,ACESFilmicToneMapping,SphereGeometry,Sprite,SpriteMaterial,Vector2,Vector3,type Material,type Scene,type WebGLRenderer} from 'three';
import {plain,type Clay} from './clay';
import {CRYSTAL,doors,FIRE,land,TERRACE,type Door} from './plan';
import {picture,airOf,crystalMaterial,dress,dusk,fallMaterial,glowMaterial,groundMaterial,gust,LIGHT,maskOf,materials,mistMaterial,pictures,skyMaterial,SUN,time,waterMaterial,warm,type Level} from './look';
import {bookshop,bridgeStones,brokenArch,arrivalStones,craftHouse,crystalShape,crystalTemple,doorTemple,fireCircle,gardenBeds,skyArch,taskStones,homes,lookout,rocket,market,waterHouse,wisdomHouse,type Lumps} from './stones';
import {Cards,Leaf,groundMask,groundShapes,hanging,lilies,MASK,oldTree,plants,waterShape} from './nature';
import {Feet} from './feet';
import {dugMaterial,dugShape} from './dug';
import {cliffs,onCliffs,falls,fallShapes,mountains,woods} from './far';
import {Color,FogExp2,MeshLambertMaterial} from 'three';
export type City={group:Group;/** One step of everything that moves by itself. */tick:(dt:number,eye:Vector3)=>void;/** The first wave stands and may be shown. */ready:Promise<void>;/** Everything stands. */whole:Promise<void>;/** The light city: where everybody stands, for the soft shapes under their feet; null where a real shadow falls. */feet:((who:readonly{x:number;y:number;z:number}[])=>void)|null;/** Whoever moves throws a shadow here. */follow:(x:number,y:number,z:number)=>void;crystal:Group;still:(on:boolean)=>void;/** Evening comes: 0 is the light of the picture, 1 the light of the fire. */evening:(k:number)=>void;dispose:()=>void;setLevel:(l:Level)=>void};
const breath=()=>new Promise<void>(r=>setTimeout(r,0));
export function buildCity(scene:Scene,gl:WebGLRenderer,level:Level,{phone=false}={}):City{
 plain.on=level==='low';const group=new Group(),fine=level!=='low',mats=materials(level),made:(BufferGeometry|Material)[]=[...Object.values(mats)];let gone=false;group.name='city';scene.add(group);scene.fog=airOf();
 gl.toneMapping=ACESFilmicToneMapping;gl.toneMappingExposure=1.02;gl.shadowMap.enabled=true;gl.shadowMap.type=PCFShadowMap;
 const casts:Mesh[]=[];
 const add=(g:BufferGeometry,m:Material,{cast=false,receive=true,at=group,order=0}:{cast?:boolean;receive?:boolean;at?:Group;order?:number}={})=>{made.push(g);const o=new Mesh(g,m);o.castShadow=cast;o.receiveShadow=receive;o.matrixAutoUpdate=false;o.renderOrder=order;at.add(o);if(cast)casts.push(o);return o};
 const put=(k:Clay,m:Material,cast=true)=>k.size?add(k.geometry(),m,{cast}):null;
 const lay=(l:Lumps)=>{put(l.stone,mats.stone);put(l.paved,mats.paved,false);put(l.plain,mats.plain);put(l.gold,mats.gold);put(l.wood,mats.wood);if(l.cloth.size){const g=l.cloth.geometry(),n=l.cloth.size,s=new Float32Array(n),u=g.attributes.uv;for(let i=0;i<n;i++){const a=u.getX(i),b=u.getY(i);s[i]=.09*Math.sin(Math.PI*a)*Math.sin(Math.PI*b)}g.setAttribute('sway',new BufferAttribute(s,1));add(g,mats.cloth,{cast:true})}};
 // ---- light: the sun's shadow of all that stands is drawn when something new stands, not for every picture
 const sun=new DirectionalLight(LIGHT.sun,LIGHT.power),near=new DirectionalLight('#ffffff',0),fill=new HemisphereLight(LIGHT.sky,LIGHT.earth,LIGHT.fill),size=phone?2048:level==='high'?4096:level==='middle'?4096:2048;
 sun.castShadow=true;sun.position.copy(SUN).multiplyScalar(140);sun.shadow.mapSize.set(size,size);const c=sun.shadow.camera as OrthographicCamera;c.left=-88;c.right=88;c.top=62;c.bottom=-62;c.near=20;c.far=290;sun.shadow.autoUpdate=false;sun.shadow.bias=-.0006;sun.shadow.normalBias=.06;sun.shadow.radius=1.6;
 near.castShadow=true;near.shadow.mapSize.set(phone||level==='low'?512:1024,phone||level==='low'?512:1024);const q=near.shadow.camera as OrthographicCamera;q.left=q.bottom=-7;q.right=q.top=7;q.near=1;q.far=50;near.shadow.bias=-.0008;near.shadow.normalBias=.03;near.shadow.radius=1.4;scene.add(sun,sun.target,fill);
 // the light city has one shadow light; whoever moves has a soft shape under the feet instead
 const feet=level==='low'?new Feet():null;if(feet)group.add(feet.mesh);else scene.add(near,near.target);
 // the evening's fire lights those who stand round it; a phone and the low level go without
 const hearth=phone||level==='low'?null:new PointLight('#ff9a4a',0,17,1.6);if(hearth){hearth.position.set(FIRE.x,TERRACE+2.1,FIRE.z);group.add(hearth)}
 /** Draws the great shadow once with everything that stands, and then never asks these things again. */
 const shadow=()=>{for(const o of casts)o.castShadow=true;near.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;stale=2};let stale=0;
 const follow=(x:number,y:number,z:number)=>{near.target.position.set(x,y+.8,z);near.position.set(x+SUN.x*24,y+.8+SUN.y*24,z+SUN.z*24);near.target.updateMatrixWorld()};
 // ---- sky and distance
 const sky=new Mesh(new SphereGeometry(900,48,24),skyMaterial());sky.frustumCulled=false;sky.renderOrder=1;group.add(sky);made.push(sky.geometry,sky.material as Material);
 const far=dress(new MeshLambertMaterial({vertexColors:true,map:picture('stone'),...(level==='low'?{}:{normalMap:picture('stone-relief',false),normalScale:new Vector2(1.6,1.6)})}),'far'+level);made.push(far);
 // ---- the crystal
 const crystal=new Group();{const s=crystalShape(),g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(s.p),3));g.setAttribute('normal',new BufferAttribute(new Float32Array(s.n),3));g.setAttribute('face',new BufferAttribute(new Float32Array(s.f),3));const m=crystalMaterial();made.push(m);const o=new Mesh(g,m);made.push(g);crystal.add(o);crystal.position.y=CRYSTAL.y;group.add(crystal)}
 const ring=new Group(),halo:Sprite[]=[];void import('three').then(({TorusGeometry})=>{if(gone)return;const a=new TorusGeometry(5.6,.13,10,96),b=new TorusGeometry(6.15,.045,8,96);made.push(a,b);for(const[g,t]of[[a,0],[b,.13]]as const){const o=new Mesh(g,mats.gold);o.rotation.x=Math.PI/2+t;ring.add(o)}});ring.position.y=CRYSTAL.y-.6;ring.rotation.set(.13,0,.10);group.add(ring);
 for(const[s,o,col]of[[25,.22,'#3fb4ff'],[10,.16,'#a5ecff']]as const){const m=new SpriteMaterial({map:glowMaterial('#fff').map,color:col,opacity:o,transparent:true,depthWrite:false,blending:2,toneMapped:false,fog:false}),p=new Sprite(m);p.scale.set(s*.72,s,1);p.position.y=CRYSTAL.y;p.renderOrder=6;halo.push(p);group.add(p);made.push(m)}
 // ---- mist at the foot of the falls
 const mist=mistMaterial(),mists:Mesh[]=[];made.push(mist);
 const waterM=waterMaterial(),fallM=fallMaterial();made.push(waterM,fallM);
 // What hides much is drawn first: stone, then the ground, then leaves and what is far away. What lies behind is then never painted.
 const grass:Mesh[]=[],leaf=(k:{geometry:()=>BufferGeometry;size:number},cast:boolean)=>k.size?add(k.geometry(),mats.leaves,{cast,order:.6}):null;
 const dense=level==='low'?.45:phone?.6:level==='middle'?.8:1;let first!:()=>void,all!:()=>void;const ready=new Promise<void>(r=>{first=r}),whole=new Promise<void>(r=>{all=r});
 void(async()=>{
  // what the arrival sees
  const mask=maskOf(groundMask(),MASK),land0=groundMaterial(level,mask);made.push(land0);for(const g of groundShapes())add(g,land0,{order:.4});{const soil=dugMaterial(level,mask);made.push(soil);add(dugShape(mats),soil,{order:.4})}await breath();if(gone)return;
  const old=oldTree(phone||level==='low'?2:3);put(old.wood,mats.wood);leaf(old.leaves,true);put(brokenArch(),mats.stone);lay(arrivalStones(fine));await breath();if(gone)return;
  lay(crystalTemple(fine));lay(market(fine));lay(skyArch());await breath();if(gone)return;for(const p of plants(dense)){leaf(p.green,true);const g=leaf(p.grass,false);if(g)grass.push(g);put(p.wood,mats.wood)}await breath();if(gone)return;
  leaf(hanging(dense),true);leaf(lilies(dense),false);add(waterShape(),waterM,{receive:false,order:2});for(const g of mountains())add(g,far,{receive:false,order:.8});{const g=cliffs();add(g,mats.stone,{order:.7});const k=new Cards();for(const t of onCliffs(g))for(let i=0;i<2;i++)k.card(t.x,t.y,t.z,Leaf.Bush,t.s*1.3,t.s,i*1.4+t.s,0,[.8,.8,.62],.05,[-.4,.8,.4]);leaf(k,false)}add(fallShapes(),fallM,{receive:false,order:3});await breath();if(gone)return;
  {const k=new Cards();for(const t of woods(phone?700:1300,land)){const w=t.slim?t.s*.42:t.s,h=t.slim?t.s*1.5:t.s*1.05,c:[number,number,number]=t.slim?[t.k*.72,t.k*.8,t.k*.72]:[t.k*1.08,t.k,t.k*.72];for(let i=0;i<2;i++)k.card(t.x,t.y,t.z,t.slim?Leaf.Needle:Leaf.Bush,w,h,t.k*9+i*1.57,0,c,.1,[Math.sin(t.k*9+i*1.57)*.3-.35,.8,.3])}leaf(k,false)}for(const f of falls){const g=new SphereGeometry(1,2,2);g.dispose();for(let i=0;i<3;i++){const s=new Sprite(new SpriteMaterial({map:mist.map,color:'#eef6f8',opacity:.34,transparent:true,depthWrite:false,fog:false}));s.position.set(f.x+(i-1)*f.wide*.5,f.foot+1.6,f.z+6);s.scale.set(f.wide*1.7,5.5,1);group.add(s);made.push(s.material)}}
  shadow();await pictures();if(gone)return;await warm.up(group);if(gone)return;first();await breath();
  // the ring of doors, and everything between
  for(const d of doors as Door[]){lay(doorTemple(d,fine&&!phone));await breath();if(gone)return}for(const f of[()=>bridgeStones(),()=>wisdomHouse(fine),()=>waterHouse(fine),()=>craftHouse(fine),()=>fireCircle(),()=>rocket(),()=>bookshop(fine),()=>gardenBeds(),()=>taskStones(),()=>homes(),()=>lookout()]){lay(f());await breath();if(gone)return}
  shadow();all();
 })();
 const day={sun:LIGHT.sun.clone(),fog:LIGHT.fog.clone(),sky:LIGHT.sky.clone(),earth:LIGHT.earth.clone()},late={sun:new Color('#ff8f52'),fog:new Color('#6d6288'),sky:new Color('#7f8fd0'),earth:new Color('#6b5670')};let was=0;
 let calm=false,t=0;
 return{group,ready,whole,crystal,follow,feet:feet?who=>feet.lay(who,was):null,still(on){calm=on;gust.value=on?.15:1},
  tick(dt,eye){t+=dt;time.value=t;if(stale&&!--stale){for(const o of casts)o.castShadow=false;near.shadow.autoUpdate=true}
   if(!calm){crystal.rotation.y+=dt*.10;crystal.position.y=CRYSTAL.y+Math.sin(t*.5)*.28;ring.rotation.y-=dt*.05}if(hearth)hearth.intensity=was*30*(1+(calm?.02:.1)*(Math.sin(t*11)+Math.sin(t*7.3+1)));halo[0].material.opacity=.19+.05*Math.sin(t*.9);
   for(const g of grass){const s=g.geometry.boundingSphere!;g.visible=Math.hypot(s.center.x-eye.x,s.center.z-eye.z)<s.radius+(phone?22:38)}void mists},
  evening(k){if(Math.abs(k-was)<.004&&(k||!was))return;was=k;dusk.value=k;sun.color.lerpColors(day.sun,late.sun,Math.min(1,k*1.25));sun.intensity=LIGHT.power*(1-.74*k);fill.color.lerpColors(day.sky,late.sky,k);fill.groundColor.lerpColors(day.earth,late.earth,k);fill.intensity=LIGHT.fill*(1-(phone?.3:.42)*k);LIGHT.fog.lerpColors(day.fog,late.fog,k);if(scene.fog)(scene.fog as FogExp2).color.copy(LIGHT.fog)},
  setLevel(){},
  dispose(){gone=true;dusk.value=0;LIGHT.fog.copy(day.fog);scene.remove(group,sun,sun.target,near,near.target,fill);for(const m of made)m.dispose();sun.shadow.dispose();near.shadow.dispose();feet?.dispose()}};
}
