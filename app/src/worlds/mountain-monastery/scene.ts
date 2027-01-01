// The mountain as one sees it: rock, steps, terraces, houses, pines, mist, and the sky of first light. Everything still is a few merged meshes.
import {BackSide,CanvasTexture,Color,BufferAttribute,BufferGeometry,CircleGeometry,DynamicDrawUsage,InstancedMesh,Matrix4,Mesh,MeshBasicMaterial,MeshLambertMaterial,Object3D,PlaneGeometry,ShaderMaterial,SphereGeometry,Sprite,SpriteMaterial,Group,IcosahedronGeometry,ExtrudeGeometry,Path,Shape,CylinderGeometry,TorusGeometry,type Material} from 'three';
import {strata} from './look';
import {chance,DARK,GOLD,PALE,PAVE,pebble,Pile,SAND,STONE,WOOD} from './draw';
import {BAND,BREATH,DIR,DOOR,GATE,H,legY,LEGS,lumps,QUIET,rock,SUMMIT,TERRACES,THINGS,WALLS,way,Z,type House} from './land';

const sorted=(a:number[])=>[...new Set(a.map(v=>+v.toFixed(2)))].sort((p,q)=>p-q);
/** The island's rock: rows and columns exactly at every edge, finer near the way than out at the rim. */
export function terrain(m:Material,light:boolean){
 const xs:number[]=[],zs:number[]=[],e=.02,fine=light?1.8:.82,far=light?2.4:1.6;
 for(let x=-66;x<=66;x+=Math.abs(x)<42?fine:far)xs.push(x);for(let z=-70;z<=68;z+=z>-56&&z<54?fine:far)zs.push(z);
 for(const r of TERRACES){xs.push(r.x0-.35,r.x1+.35);zs.push(r.z0-.35,r.z1+.35);if(!light){xs.push(r.x0-.35-e,r.x1+.35+e);zs.push(r.z0-.35-e,r.z1+.35+e)}}
 for(let k=0;k<LEGS;k++)zs.push(Z(k)+BAND,Z(k)-BAND);xs.push(-1.45,1.45,-1.47,1.47);
 const X=sorted(xs),Zs=sorted(zs),pos=new Float32Array(X.length*Zs.length*3),col:number[]=[],idx:number[]=[];
 // In the middle of a cliff the face goes in and out; at every edge it stands exactly.
 const cliff=(x:number,z:number)=>{if(z>=Z(0)+BAND||z<=Z(6)-BAND)return 0;const t=(Z(Math.floor((Z(0)+BAND-z)/13))-BAND-z)/(13-2*BAND);return t>.08&&t<.92?Math.sin(Math.PI*t)*(lumps(x*.31,z*.9)*1.5+lumps(x*.9,z*1.7)*.6):0};
 Zs.forEach((z,j)=>X.forEach((x,i)=>{const k=j*X.length+i,y=rock(x,z);pos.set([x,y,z+(Math.abs(x)<19?cliff(x,z):0)],k*3);strata(y,x,z,col,k)}));
 for(let j=0;j<Zs.length-1;j++)for(let i=0;i<X.length-1;i++){const a=j*X.length+i,b=a+1,c=a+X.length,d=c+1;if(Math.max(pos[a*3+1],pos[b*3+1],pos[c*3+1],pos[d*3+1])<-5.5)continue;idx.push(a,c,b,b,c,d)}
 const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(pos,3));g.setAttribute('color',new BufferAttribute(new Float32Array(col),3));g.setIndex(idx);g.computeVertexNormals();return new Mesh(g,m);
}
/** Where the loose rocks lie: never on the way. */
export function rockSpots(many:number){
 const r=chance(43),out:[number,number,number,number][]=[];
 for(let i=0;i<2500&&out.length<many;i++){const x=r()*100-50,z=r()*104-46,y=rock(x,z),s=.4+r()*r()*1.9;if(y<-1||[[0,0],[2.4,0],[-2.4,0],[0,2.4],[0,-2.4]].some(([a,b])=>way(x+a,z+b)>-Infinity))continue;out.push([x,y-s*.3,z,s])}
 return out;
}
/** The bends as broad stone steps, the terraces as flagstones, and a low wall of posts wherever the ground falls away. */
export function paths(p:Pile,light:boolean){
 const r=chance(21),gap=GATE.gap.wide/2;
 for(let k=0;k<LEGS;k++){let a=-24;for(let x=-24;x<=24.001;x+=.04){const y=legY(k,a),next=x+.04>24||legY(k,x+.04)!==y||x+.04-a>1.3;if(!next)continue;const b=Math.min(24,x+.04);
   const put=(u:number,v:number)=>{if(v-u>.01){p.box(STONE,(u+v)/2,y-1.5,y-.16,Z(k)+BAND+.14,v-u,.2,.14,r);p.box(STONE,(u+v)/2,y-.7,y-.05,Z(k),v-u-.02,BAND*2+.14,.22,r);p.box(PAVE,(u+v)/2,y-.05,y,Z(k),v-u,BAND*2+.2,.14,r);
     // the nose of the step, rounded by many feet
     if(!light){const g=new CylinderGeometry(.045,.045,BAND*2+.2,5);p.add(g,PAVE,{x:DIR(k)>0?u:v,y:y-.035,z:Z(k),rx:Math.PI/2},.2,r)}}};
   if(k===GATE.gap.leg&&b>-gap&&a<gap){put(a,Math.min(b,-gap));put(Math.max(a,gap),b)}else put(a,b);a=b}}
 for(const t of TERRACES){if(t.id==='jetty')continue;const w=t.x1-t.x0,d=t.z1-t.z0;
  p.box(STONE,(t.x0+t.x1)/2,t.y-1.5,t.y-.14,t.z1+.16,w+.4,.22);p.box(STONE,(t.x0+t.x1)/2,t.y-1.4,t.y-.04,(t.z0+t.z1)/2,w+.44,d+.44);p.box(t.id==='garden'?SAND:PAVE,(t.x0+t.x1)/2,t.y-.08,t.y+.012,(t.z0+t.z1)/2,w+.1,d+.1)}
 // The parapet: along an edge with nothing to walk on beyond it and a drop beneath.
 const edge=(x0:number,z0:number,x1:number,z1:number,ox:number,oz:number,yAt:(x:number)=>number)=>{const len=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(len/1.5));let was:[number,number,number]|null=null;
  for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n,y=yAt(x),free=way(x+ox*.5,z+oz*.5)===-Infinity&&rock(x+ox*2.2,z+oz*2.2)<y-1.4,at:[number,number,number]|null=free?[x+ox*.22,y,z+oz*.22]:null;
   if(at){p.box(STONE,at[0],y-.5,y+.5,at[2],.24,.24,.15,r);p.box(STONE,at[0],y+.5,y+.62,at[2],.34,.34);if(was){const dx=at[0]-was[0],dy=at[1]-was[1],dz=at[2]-was[2],l=Math.hypot(dx,dz);const rail=new PlaneGeometry(1,.1);p.add(rail,WOOD,{x:(at[0]+was[0])/2,y:(at[1]+was[1])/2+.4,z:(at[2]+was[2])/2,sx:Math.hypot(l,dy),ry:-Math.atan2(dz,dx),rz:0})}}was=at}};
 for(let k=0;k<LEGS;k++)for(const s of[-1,1])edge(-20,Z(k)+s*BAND,20,Z(k)+s*BAND,0,s,x=>legY(k,x));
 for(const t of TERRACES){if(t.id==='jetty')continue;const y=()=>t.y;edge(t.x0,t.z0,t.x1,t.z0,0,-1,y);edge(t.x0,t.z1,t.x1,t.z1,0,1,y);edge(t.x0,t.z0,t.x0,t.z1,-1,0,y);edge(t.x1,t.z0,t.x1,t.z1,1,0,y)}
 // The jetty: old planks on posts that stand in the mist.
 for(let z=60;z<96;z+=.7)p.box(WOOD,-26,H(0)-.16,H(0)+.012,z+.35,4,.64,.25,r);
 for(const x of[-27.8,-24.2])for(const z of[62,68,74,80,86,91,95.7]){p.post(DARK,x,-5,H(0)+.55,z,.14,.18);p.ball(GOLD,x,H(0)+.62,z,.09)}
}
/** A house: stone plinth, uneven plaster between dark posts and beams, paper windows that glow, a roof of tiles. */
function house(p:Pile,lit:Pile,h:House,walls:typeof WALLS,round?:number){
 const cx=(h.x0+h.x1)/2,cz=(h.z0+h.z1)/2,w=h.x1-h.x0,d=h.z1-h.z0,top=h.y+h.h;
 walls.forEach((a,i)=>{const wx=a.x1-a.x0,wz=a.z1-a.z0,x=(a.x0+a.x1)/2,z=(a.z0+a.z1)/2;
  // the back wall with a round opening, so that one looks out
  if(i===0&&round!==undefined){const shape=new Shape().moveTo(-wx/2,0).lineTo(wx/2,0).lineTo(wx/2,h.h).lineTo(-wx/2,h.h).closePath();shape.holes.push(new Path().absarc(round-x,2.2,.95,0,Math.PI*2,true));
   p.add(new ExtrudeGeometry(shape,{depth:wz,bevelEnabled:false,curveSegments:24}),PALE,{x,y:h.y,z:a.z0});p.add(new TorusGeometry(.98,.11,6,32),DARK,{x:round,y:h.y+2.2,z:a.z1});p.add(new TorusGeometry(.98,.11,6,32),DARK,{x:round,y:h.y+2.2,z:a.z0});
   for(const s of[-.34,.34]){p.box(DARK,round+s,h.y+1.3,h.y+3.1,z,.045,.045);p.box(DARK,round,h.y+2.18+s,h.y+2.22+s,z,1.8,.045)}}
  else p.box(PALE,x,h.y,top,z,wx,wz);
  p.box(STONE,x,h.y,h.y+.7,z,wx+.14,wz+.14);for(const y of[h.y+.72,top-1,top-.25])p.box(DARK,x,y,y+(y>top-.5?.25:.12),z,wx+.1,wz+.1)});
 const posts:[number,number][]=[];for(let x=h.x0;x<=h.x1+.1;x+=w/4)posts.push([x,h.z0],[x,h.z1]);for(let z=h.z0+d/4;z<h.z1-.1;z+=d/4)posts.push([h.x0,z],[h.x1,z]);
 const inDoor=(x:number,z:number)=>h.door==='east'?Math.abs(x-h.x1)<.1&&Math.abs(z-h.at)<DOOR/2:Math.abs(z-h.z1)<.1&&Math.abs(x-h.at)<DOOR/2;
 for(const[x,z]of posts)if(!inDoor(x,z)){p.box(WOOD,x,h.y,top,z,.34,.34);p.box(STONE,x,h.y,h.y+.18,z,.5,.5);p.box(DARK,x,top-.12,top+.06,z,.56,.56)}
 // the door frame and the beam over it
 if(h.door==='east'){for(const s of[-1,1])p.box(DARK,h.x1-.2,h.y,top,h.at+s*DOOR/2,.5,.3);p.box(DARK,h.x1-.2,h.y+3,top,h.at,.46,DOOR)}
 else{for(const s of[-1,1])p.box(DARK,h.at+s*DOOR/2,h.y,top,h.z1-.2,.3,.5);p.box(DARK,h.at,h.y+3,top,h.z1-.2,DOOR,.46)}
 // paper windows, glowing outside and in
 for(let i=0;i<4;i++){const x=h.x0+(i+.5)*w/4;for(const z of[h.z0,h.z1])if(!(h.door==='south'&&z===h.z1&&Math.abs(x-h.at)<DOOR/2+.7)&&!(round!==undefined&&z===h.z0))
  for(const side of[-1,1]){const face=(z===h.z0?h.z0+.2:h.z1-.2)+side*.212;lit.box('#ffdc9c',x,h.y+1.25,h.y+2.65,face,1.3,.02);
   for(const[y0,y1]of[[1.15,1.25],[2.65,2.75]])p.box(DARK,x,h.y+y0,h.y+y1,face+side*.03,1.5,.07);for(const s of[-.7,.7])p.box(DARK,x+s,h.y+1.2,h.y+2.7,face+side*.03,.09,.07)}}
 // floor boards and a little roof-beam ring inside
 for(let x=h.x0+.4;x<h.x1-.4;x+=.8)p.box(WOOD,x+.4,h.y-.05,h.y+.03,cz,.76,d-.8,.3,chance(Math.round(x*9)+400));
 p.box(DARK,cx,top,top+.18,cz,w+.3,d+.3);p.roof(cx,top+.1,cz,w,d,2.5);
}
export function houses(p:Pile,lit:Pile){
 house(p,lit,BREATH,WALLS.slice(0,5));house(p,lit,QUIET,WALLS.slice(5),QUIET.at);
 // The top roof: a small upper storey over the quiet hall, its window is what one sees from the water.
 const cx=(QUIET.x0+QUIET.x1)/2,cz=(QUIET.z0+QUIET.z1)/2,y=QUIET.y+QUIET.h+1.5;
 p.box(PALE,cx,y,y+3,cz,5.4,4.4);for(const x of[-2.7,2.7])for(const z of[-2.2,2.2])p.box(WOOD,cx+x,y,y+3,cz+z,.3,.3);lit.box('#ffcf7a',cx,y+1,y+2.3,cz+2.22,1.7,.04);p.box(DARK,cx,y+1,y+2.3,cz+2.26,.08,.04);p.roof(cx,y+3,cz,5.4,4.4,2.1);
}
/** Lanterns: a stone foot, a warm light, a little cap. */
export function lantern(p:Pile,lit:Pile,x:number,y:number,z:number){p.post(STONE,x,y-.1,y+.15,z,.24,.28).post(STONE,x,y+.15,y+.85,z,.08).box(DARK,x,y+.85,y+.95,z,.42,.42);lit.box('#ffc873',x,y+.95,y+1.25,z,.28,.28);p.cone(DARK,x,y+1.25,z,.36,.26,4)}
export const LANTERNS:[number,number,number][]=[[-31,H(0),59],[-21,H(0),58],[29,H(1),48],[-40,H(2),35.5],[-22,H(2),36],[38,H(3),22.5],[-31.5,H(4),9],[30,H(5),-17],[-22,H(6),-29.5],[-6,SUMMIT,-36.5],[10,SUMMIT,-37],[32,SUMMIT,-36.5]];

/** The still things of the terraces. */
export function things(p:Pile,lit:Pile){
 const r=chance(41);
 for(const[x,y,z]of LANTERNS)lantern(p,lit,x,y,z);
 const{basin,bench,gardenBench,spring,belfry,tree,tower,summitBench}=THINGS;
 p.post(STONE,basin.x,H(0)-.05,H(0)+.3,basin.z,.3,.42).lathe(STONE,basin.x,H(0)+.3,basin.z,[[0,0],[.5,.02],[.72,.3],[.62,.34],[.46,.14],[0,.1]],14);
 for(const[b,y]of[[bench,H(0)],[gardenBench,H(3)],[summitBench,SUMMIT]] as const){p.box(WOOD,b.x,y+.36,y+.48,b.z,1.9,.55,0,r);for(const s of[-.75,.75])p.box(DARK,b.x+s,y-.03,y+.36,b.z,.14,.45)}
 // the spring: a stone bowl against the rock, water running into it
 p.lathe(STONE,spring.x,H(5),spring.z,[[0,0],[1,.05],[1.1,.5],[.92,.55],[.8,.25],[0,.2]],16);
 for(let i=0;i<9;i++)p.add(pebble(.4+r()*.5,i),STONE,{x:spring.x+1.1+r(),y:H(5)+r()*1.6,z:spring.z-.9+r()*1.8,ry:r()*6},.3,r);p.box(WOOD,spring.x+.75,H(5)+1.1,H(5)+1.2,spring.z,.9,.18);
 // the belfry: the bell itself moves, so it is not here
 for(const s of[-1.4,1.4]){p.box(DARK,belfry.x,H(6)-.05,H(6)+3.1,belfry.z+s,.34,.34);p.box(STONE,belfry.x,H(6)-.05,H(6)+.25,belfry.z+s,.6,.6)}p.box(WOOD,belfry.x,H(6)+2.9,H(6)+3.2,belfry.z,.36,3.5);p.roof(belfry.x,H(6)+3.15,belfry.z,1,3,1);
 for(let i=0;i<5;i++){const a=i*1.3;p.add(pebble(.45,i+9),STONE,{x:tree.x+Math.cos(a)*1.3,y:SUMMIT+.1,z:tree.z+Math.sin(a)*1.3,sy:.5},.25,r)}
 // the tower people have built for years
 let y=SUMMIT;for(let i=0;i<11;i++){const s=1.1-i*.075,hh=.16+s*.18;p.add(pebble(.6,i+20),STONE,{x:tower.x+(r()-.5)*.14,y:y+hh/2,z:tower.z+(r()-.5)*.14,sx:s,sy:hh/1.1,sz:s*.9,ry:r()*6},.2,r);y+=hh*.86}
 // the quiet hall: mats with cloth edges, a low table with a bowl and a sprig, two hanging lanterns
 for(const x of[-9.4,-7,-4.6]){p.box('#5f6f86',x,SUMMIT+.02,SUMMIT+.09,-47.6,1.15,1.15,.08,r);for(const s of[-.6,.6]){p.box('#c9a465',x+s,SUMMIT+.02,SUMMIT+.105,-47.6,.09,1.28);p.box('#c9a465',x,SUMMIT+.02,SUMMIT+.105,-47.6+s,1.28,.09)}}
 p.box(WOOD,-7,SUMMIT+.34,SUMMIT+.43,-49.4,1.7,.75);for(const x of[-.72,.72])for(const z of[-.26,.26])p.box(DARK,-7+x,SUMMIT,SUMMIT+.34,-49.4+z,.09,.09);
 p.lathe('#6d8a80',-7.4,SUMMIT+.43,-49.4,[[0,0],[.09,0],[.17,.11],[.14,.12],[0,.04]],14);p.lathe('#3d4f57',-6.5,SUMMIT+.43,-49.4,[[0,0],[.1,0],[.13,.14],[.05,.24],[.07,.28]],12);p.post('#5b7a4a',-6.5,SUMMIT+.68,SUMMIT+1.05,-49.4,.008);for(let i=0;i<5;i++)p.ball('#fbe3ea',-6.5+Math.sin(i*2.4)*.09,SUMMIT+.84+i*.05,-49.4+Math.cos(i*2.4)*.09,.035,1,6);
 for(const x of[-10,-4]){p.post(DARK,x,SUMMIT+2.75,SUMMIT+QUIET.h,-46,.012);p.cone(DARK,x,SUMMIT+2.7,-46,.3,.18,6);lit.post('#ffc873',x,SUMMIT+2.3,SUMMIT+2.7,-46,.17,.14,6);p.post(DARK,x,SUMMIT+2.24,SUMMIT+2.3,-46,.18,.18,6)}
 // the hall of breath: seven cushions in a ring
 for(let i=0;i<7;i++){const a=i/7*6.283,x=(BREATH.x0+BREATH.x1)/2+Math.cos(a)*3.1,z=BREATH.at+Math.sin(a)*3.1;p.post(i%2?'#8a5a4c':'#5d6f7d',x,BREATH.y+.02,BREATH.y+.14,z,.46,.52,18);p.add(new TorusGeometry(.47,.025,5,20),'#c9a465',{x,y:BREATH.y+.14,z,rx:Math.PI/2})}
 // a far range, so that the island stands in a country
 for(let i=0;i<26;i++){const a=i/26*6.283+r()*.2,d=340+r()*120,h=35+r()*60;p.add(new IcosahedronGeometry(1,0),i%2?'#8b97a8':'#97a1ae',{x:Math.cos(a)*d,y:-8,z:Math.sin(a)*d,sx:45+r()*45,sy:h,sz:45+r()*45,ry:r()*6})}
}
/** Soft patches for the mist, painted once. */
function patches(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d')!,r=chance(71);
 for(let i=0;i<90;i++){const x=r()*256,y=r()*256,s=18+r()*34;for(const dx of[-256,0,256])for(const dy of[-256,0,256]){const q=g.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,s);q.addColorStop(0,'rgba(255,255,255,.34)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(x+dx-s,y+dy-s,s*2,s*2)}}
 return new CanvasTexture(c)}
/** Three flat sheets of mist that breathe. */
export function mist(){const map=patches();map.wrapS=map.wrapT=1000;map.repeat.set(5,5);
 const sheet=(y:number,o:number,colour:string,m=map)=>{const s=new Mesh(new PlaneGeometry(900,900).rotateX(-Math.PI/2),new MeshBasicMaterial({color:colour,map:m,transparent:true,opacity:o,depthWrite:false}));s.position.y=y;return s};
 const low=new Mesh(new CircleGeometry(600,40).rotateX(-Math.PI/2),new MeshBasicMaterial({color:'#aebbcd'}));low.position.y=-5;
 return{sheets:[low,sheet(-2.6,.75,'#d3dbe8'),sheet(-.6,.7,'#efe3dd'),sheet(.9,.4,'#fff1e2')],map}}
/** Banks of mist that lie round the island's foot. */
export function banks(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d')!,q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,255,255,.85)');q.addColorStop(.55,'rgba(255,255,255,.35)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128);
 const map=new CanvasTexture(c),m=new SpriteMaterial({map,color:'#f6ece6',transparent:true,opacity:.75,depthWrite:false}),r=chance(83),all=new Group();
 for(let i=0;i<22;i++){const a=i/22*6.283+r()*.25,d=62+r()*60,s=new Sprite(m);s.position.set(Math.cos(a)*d,-.5+r()*2,Math.sin(a)*d*1.05+5);s.scale.set(30+r()*34,7+r()*7,1);if(Math.hypot(s.position.x+26,s.position.z-82)<24)s.position.x-=46;all.add(s)}
 return{all,map}}
/** The sky of first light: warm along the edge of the world, blue above, the sun low in the south-east. */
export const SUN:[number,number,number]=[62,34,30];
export function sky(){return new Mesh(new SphereGeometry(700,24,14),new ShaderMaterial({side:BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;void main(){vec3 d=normalize(v),s=normalize(vec3(${SUN[0]}.,26.,-46.));float h=max(d.y,0.),a=max(dot(d,s),0.);
 vec3 c=mix(vec3(.93,.82,.72),vec3(.66,.74,.86),smoothstep(0.,.22,h));c=mix(c,vec3(.38,.52,.75),smoothstep(.2,.8,h));c+=vec3(1.,.72,.38)*pow(a,8.)*.35+vec3(1.,.93,.75)*smoothstep(.9988,.9993,a);
 gl_FragColor=vec4(c,1.);}`}))}
/** Flowers where water touched the ground. */
export function flowers(){const p=new Pile();for(let i=0;i<5;i++){const a=i*1.256;p.ball(i%2?'#f4d5e4':'#fff4cf',Math.cos(a)*.08,.06,Math.sin(a)*.08,.055,.5,6)}p.ball('#e8b64a',0,.07,0,.035,1,6);p.ball('#5f8a4a',0,.02,0,.12,.2,6);
 const m=new MeshLambertMaterial({vertexColors:true,emissive:'#3a2a24'}),mesh=new InstancedMesh(p.mesh(m).geometry,m,240*3);mesh.instanceMatrix.setUsage(DynamicDrawUsage);mesh.count=0;mesh.frustumCulled=false;return mesh}
const at=new Matrix4(),put=new Object3D();
/** Three small flowers for one drop, side by side. */
export function bloomAt(mesh:InstancedMesh,i:number,[x,y,z]:[number,number,number]){const r=chance(i*37+5);for(let k=0;k<3;k++){put.position.set(x+(r()-.5)*1.1,y+.012,z+(r()-.5)*1.1);put.rotation.y=r()*6;put.scale.setScalar(.7+r()*.6);put.updateMatrix();mesh.setMatrixAt(i*3+k,at.copy(put.matrix))}mesh.count=Math.max(mesh.count,(i+1)*3);mesh.instanceMatrix.needsUpdate=true}
