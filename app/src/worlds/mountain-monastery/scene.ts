// The mountain as one sees it: rock, steps, terraces, houses, pines, mist, and the sky of first light. Everything still is a few merged meshes.
import {BackSide,CanvasTexture,Color,BufferAttribute,BufferGeometry,CircleGeometry,DynamicDrawUsage,InstancedMesh,Matrix4,Mesh,MeshBasicMaterial,MeshLambertMaterial,Object3D,PlaneGeometry,ShaderMaterial,SphereGeometry,Sprite,SpriteMaterial,Group,IcosahedronGeometry,DodecahedronGeometry,CylinderGeometry,TorusGeometry,type Material} from 'three';
import {chance,DARK,GOLD,LEAF,PALE,Pile,SAND,STONE,WOOD} from './draw';
import {BAND,BREATH,DOOR,GATE,H,legY,LEGS,lumps,QUIET,rock,SUMMIT,TERRACES,THINGS,WALLS,way,Z,type House} from './land';

const sorted=(a:number[])=>[...new Set(a.map(v=>+v.toFixed(2)))].sort((p,q)=>p-q);
/** The island's rock, with rows and columns exactly at every edge so that cliffs stand sharp. */
export function terrain(m:Material,step=1.15){
 const xs:number[]=[],zs:number[]=[],e=.02;for(let x=-66;x<=66;x+=step)xs.push(x);for(let z=-70;z<=68;z+=step)zs.push(z);
 for(const r of TERRACES){xs.push(r.x0-.35,r.x0-.35-e,r.x1+.35,r.x1+.35+e);zs.push(r.z0-.35,r.z0-.35-e,r.z1+.35,r.z1+.35+e)}
 for(let k=0;k<LEGS;k++)zs.push(Z(k)+BAND,Z(k)-BAND);xs.push(-1.45,1.45,-1.47,1.47);
 const X=sorted(xs),Zs=sorted(zs),pos=new Float32Array(X.length*Zs.length*3),idx:number[]=[];
 // In the middle of a cliff the face goes in and out; at every edge it stands exactly.
 const cliff=(x:number,z:number)=>{if(z>=Z(0)+BAND||z<=Z(6)-BAND)return 0;const t=(Z(Math.floor((Z(0)+BAND-z)/13))-BAND-z)/(13-2*BAND);return t>.08&&t<.92?Math.sin(Math.PI*t)*(lumps(x*.31,z*.9)*1.5+lumps(x*.9,z*1.7)*.6):0};
 Zs.forEach((z,j)=>X.forEach((x,i)=>pos.set([x,rock(x,z),z+(Math.abs(x)<19?cliff(x,z):0)],(j*X.length+i)*3)));
 for(let j=0;j<Zs.length-1;j++)for(let i=0;i<X.length-1;i++){const a=j*X.length+i,b=a+1,c=a+X.length,d=c+1;if(Math.max(pos[a*3+1],pos[b*3+1],pos[c*3+1],pos[d*3+1])<-5.5)continue;idx.push(a,c,b,b,c,d)}
 let g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(pos,3));g.setIndex(idx);g=g.toNonIndexed();g.computeVertexNormals();
 const p=g.getAttribute('position'),n=g.getAttribute('normal'),col=new Float32Array(p.count*3),r=chance(11),k=new Color(),rocks=['#8c8884','#9a9188','#85848a','#a2968a','#7f7a78'].map(c=>new Color(c)),moss=new Color('#71834f'),earth=new Color('#b3a184'),foot=new Color('#55606b');
 for(let i=0;i<p.count;i+=3){const y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,x=p.getX(i),z=p.getZ(i),flat=n.getY(i);
  const band=Math.max(0,y*.32+lumps(x*.07,z*.07)*1.8+2),n0=Math.floor(band);k.copy(rocks[n0%rocks.length]).lerp(rocks[(n0+1)%rocks.length],band-n0);
  k.lerp(moss,Math.max(0,Math.min(1,(flat-.35)*1.6+lumps(x*.23,z*.23)*.5)));if(flat>.82)k.lerp(earth,.25+r()*.2);k.multiplyScalar(.94+r()*.12);
  if(y<4)k.lerp(foot,Math.min(1,(4-y)/6));for(let j=0;j<3;j++)k.toArray(col,(i+j)*3)}
 g.setAttribute('color',new BufferAttribute(col,3));return new Mesh(g,m);
}
/** The bends as broad stone steps, the terraces as flagstones, and a low wall of posts wherever the ground falls away. */
export function paths(p:Pile){
 const r=chance(21),gap=GATE.gap.wide/2;
 for(let k=0;k<LEGS;k++){let a=-24;for(let x=-24;x<=24.001;x+=.04){const y=legY(k,a),next=x+.04>24||legY(k,x+.04)!==y||x+.04-a>1.3;if(!next)continue;const b=Math.min(24,x+.04);
   const put=(u:number,v:number)=>{if(v-u>.01){p.box('#e3d5b8',(u+v)/2,y-1.5,y-.04,Z(k)+BAND+.18,v-u,.24,.14,r);p.box(STONE,(u+v)/2,y-.7,y,Z(k),v-u,BAND*2+.2,.16,r);p.box(PALE,u+.07,y-.02,y+.006,Z(k),.12,BAND*2+.22,.1,r)}};
   if(k===GATE.gap.leg&&b>-gap&&a<gap){put(a,Math.min(b,-gap));put(Math.max(a,gap),b)}else put(a,b);a=b}}
 for(const t of TERRACES){if(t.id==='jetty')continue;const w=t.x1-t.x0,d=t.z1-t.z0,nx=Math.ceil(w/1.7),nz=Math.ceil(d/1.7);
  p.box('#e3d5b8',(t.x0+t.x1)/2,t.y-1.5,t.y-.06,t.z1+.2,w+.4,.24);p.box('#8f8271',(t.x0+t.x1)/2,t.y-1.4,t.y-.05,(t.z0+t.z1)/2,w+.5,d+.5);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)p.box(t.id==='garden'?SAND:STONE,t.x0+(i+.5)*w/nx,t.y-.2,t.y+.012,t.z0+(j+.5)*d/nz,w/nx-.035,d/nz-.035,.22,r)}
 // The parapet: along an edge with nothing to walk on beyond it and a drop beneath.
 const edge=(x0:number,z0:number,x1:number,z1:number,ox:number,oz:number,yAt:(x:number)=>number)=>{const len=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(len/1.5));let was:[number,number,number]|null=null;
  for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n,y=yAt(x),free=way(x+ox*.5,z+oz*.5)===-Infinity&&rock(x+ox*2.2,z+oz*2.2)<y-1.4,at:[number,number,number]|null=free?[x+ox*.22,y,z+oz*.22]:null;
   if(at){p.box(STONE,at[0],y-.5,y+.5,at[2],.24,.24,.15,r);p.box(PALE,at[0],y+.5,y+.6,at[2],.32,.32);if(was){const dx=at[0]-was[0],dy=at[1]-was[1],dz=at[2]-was[2],l=Math.hypot(dx,dz);const rail=new PlaneGeometry(1,.1);p.add(rail,WOOD,{x:(at[0]+was[0])/2,y:(at[1]+was[1])/2+.4,z:(at[2]+was[2])/2,sx:Math.hypot(l,dy),ry:-Math.atan2(dz,dx),rz:0})}}was=at}};
 for(let k=0;k<LEGS;k++)for(const s of[-1,1])edge(-20,Z(k)+s*BAND,20,Z(k)+s*BAND,0,s,x=>legY(k,x));
 for(const t of TERRACES){if(t.id==='jetty')continue;const y=()=>t.y;edge(t.x0,t.z0,t.x1,t.z0,0,-1,y);edge(t.x0,t.z1,t.x1,t.z1,0,1,y);edge(t.x0,t.z0,t.x0,t.z1,-1,0,y);edge(t.x1,t.z0,t.x1,t.z1,1,0,y)}
 // The jetty: old planks on posts that stand in the mist.
 for(let z=60;z<96;z+=.7)p.box(WOOD,-26,H(0)-.16,H(0)+.012,z+.35,4,.64,.25,r);
 for(const x of[-27.8,-24.2])for(const z of[62,68,74,80,86,91,95.7]){p.post(DARK,x,-5,H(0)+.55,z,.14,.18);p.ball(GOLD,x,H(0)+.62,z,.09)}
}
/** A house: plinth, pale walls with dark posts, lit windows, a tiled roof with turned-up corners. */
function house(p:Pile,lit:Pile,h:House,walls:typeof WALLS){
 const cx=(h.x0+h.x1)/2,cz=(h.z0+h.z1)/2,w=h.x1-h.x0,d=h.z1-h.z0,top=h.y+h.h;
 for(const a of walls){const wx=a.x1-a.x0,wz=a.z1-a.z0;p.box(PALE,(a.x0+a.x1)/2,h.y,top,(a.z0+a.z1)/2,wx,wz);p.box(STONE,(a.x0+a.x1)/2,h.y,h.y+.7,(a.z0+a.z1)/2,wx+.12,wz+.12);p.box(DARK,(a.x0+a.x1)/2,top-.25,top,(a.z0+a.z1)/2,wx+.14,wz+.14)}
 const posts:[number,number][]=[];for(let x=h.x0;x<=h.x1+.1;x+=w/4)posts.push([x,h.z0],[x,h.z1]);for(let z=h.z0+d/4;z<h.z1-.1;z+=d/4)posts.push([h.x0,z],[h.x1,z]);
 const inDoor=(x:number,z:number)=>h.door==='east'?Math.abs(x-h.x1)<.1&&Math.abs(z-h.at)<DOOR/2:Math.abs(z-h.z1)<.1&&Math.abs(x-h.at)<DOOR/2;
 for(const[x,z]of posts)if(!inDoor(x,z))p.box(WOOD,x,h.y,top,z,.34,.34);
 // the door frame and the beam over it
 if(h.door==='east'){for(const s of[-1,1])p.box(DARK,h.x1-.2,h.y,top,h.at+s*DOOR/2,.5,.3);p.box(DARK,h.x1-.2,h.y+3,top,h.at,.46,DOOR)}
 else{for(const s of[-1,1])p.box(DARK,h.at+s*DOOR/2,h.y,top,h.z1-.2,.3,.5);p.box(DARK,h.at,h.y+3,top,h.z1-.2,DOOR,.46)}
 // windows, glowing on the outside and inside alike
 for(let i=0;i<4;i++){const x=h.x0+(i+.5)*w/4;for(const z of[h.z0,h.z1])if(!(h.door==='south'&&z===h.z1&&Math.abs(x-h.at)<DOOR/2+.7)){lit.box('#ffd28a',x,h.y+1.5,h.y+2.6,z+(z===h.z0?-.012:.012),.9,.02);p.box(DARK,x,h.y+1.5,h.y+2.6,z+(z===h.z0?-.04:.04),.07,.02);p.box(DARK,x,h.y+2.02,h.y+2.08,z+(z===h.z0?-.04:.04),.9,.02)}}
 // floor boards and a little roof-beam ring inside
 for(let x=h.x0+.4;x<h.x1-.4;x+=.8)p.box(WOOD,x+.4,h.y-.05,h.y+.03,cz,.76,d-.8,.22,chance(Math.round(x*9)+400));
 p.box(DARK,cx,top,top+.18,cz,w+.3,d+.3);p.roof(cx,top+.1,cz,w,d,2.4);
}
export function houses(p:Pile,lit:Pile){
 house(p,lit,BREATH,WALLS.slice(0,5));house(p,lit,QUIET,WALLS.slice(5));
 // The top roof: a small upper storey over the quiet hall, its window is what one sees from the water.
 const cx=(QUIET.x0+QUIET.x1)/2,cz=(QUIET.z0+QUIET.z1)/2,y=QUIET.y+QUIET.h+1.5;
 p.box(PALE,cx,y,y+3,cz,5.4,4.4);for(const x of[-2.7,2.7])for(const z of[-2.2,2.2])p.box(WOOD,cx+x,y,y+3,cz+z,.3,.3);lit.box('#ffcf7a',cx,y+1,y+2.3,cz+2.22,1.7,.04);p.box(DARK,cx,y+1,y+2.3,cz+2.26,.08,.04);p.roof(cx,y+3,cz,5.4,4.4,2.1);
}
/** Lanterns: a stone foot, a warm light, a little cap. */
export function lantern(p:Pile,lit:Pile,x:number,y:number,z:number){p.post(STONE,x,y-.1,y+.15,z,.24,.28).post(STONE,x,y+.15,y+.85,z,.08).box(DARK,x,y+.85,y+.95,z,.42,.42);lit.box('#ffc873',x,y+.95,y+1.25,z,.28,.28);p.cone(DARK,x,y+1.25,z,.36,.26,4)}
export const LANTERNS:[number,number,number][]=[[-31,H(0),59],[-21,H(0),58],[29,H(1),48],[-40,H(2),35.5],[-22,H(2),36],[38,H(3),22.5],[-31.5,H(4),9],[30,H(5),-17],[-22,H(6),-29.5],[-6,SUMMIT,-36.5],[10,SUMMIT,-37],[32,SUMMIT,-36.5]];

/** Where the old tree's leaves are, for its blossoms to sit on. */
export const CROWN:[number,number,number,number][]=[];
/** The still things of the terraces. */
export function things(p:Pile,lit:Pile){
 const r=chance(41);
 for(let i=0,n=0;i<1500&&n<170;i++){const x=r()*100-50,z=r()*92-42,y=rock(x,z),s=.5+r()*1.4;if(y<.5||[[0,0],[2.2,0],[-2.2,0],[0,2.2],[0,-2.2]].some(([a,b])=>way(x+a,z+b)>-Infinity))continue;n++;
  p.add(new DodecahedronGeometry(s),['#918a84','#a1968a','#827c7b'][n%3],{x,y:y-s*.35,z,rx:r()*3,ry:r()*6,sy:.6+r()*.5},.18,r)}
 for(const[x,y,z]of LANTERNS)lantern(p,lit,x,y,z);
 const{basin,bench,gardenBench,spring,belfry,tree,tower,summitBench}=THINGS;
 p.post(STONE,basin.x,H(0)-.05,H(0)+.3,basin.z,.3,.42).lathe(STONE,basin.x,H(0)+.3,basin.z,[[0,0],[.5,.02],[.72,.3],[.62,.34],[.46,.14],[0,.1]],14);
 for(const[b,y]of[[bench,H(0)],[gardenBench,H(3)],[summitBench,SUMMIT]] as const){p.box(WOOD,b.x,y+.36,y+.48,b.z,1.9,.55,0,r);for(const s of[-.75,.75])p.box(DARK,b.x+s,y-.03,y+.36,b.z,.14,.45)}
 // the spring: a stone bowl against the rock, water running into it
 p.lathe(STONE,spring.x,H(5),spring.z,[[0,0],[1,.05],[1.1,.5],[.92,.55],[.8,.25],[0,.2]],16);
 for(let i=0;i<9;i++)p.add(new DodecahedronGeometry(.4+r()*.5),STONE,{x:spring.x+1.1+r(),y:H(5)+r()*1.6,z:spring.z-.9+r()*1.8,ry:r()*6},.3,r);p.box(WOOD,spring.x+.75,H(5)+1.1,H(5)+1.2,spring.z,.9,.18);
 // the belfry: the bell itself moves, so it is not here
 for(const s of[-1.4,1.4]){p.box(DARK,belfry.x,H(6)-.05,H(6)+3.1,belfry.z+s,.34,.34);p.box(STONE,belfry.x,H(6)-.05,H(6)+.25,belfry.z+s,.6,.6)}p.box(WOOD,belfry.x,H(6)+2.9,H(6)+3.2,belfry.z,.36,3.5);p.roof(belfry.x,H(6)+3.15,belfry.z,1,3,1);
 // the old tree
 p.post('#6b5546',tree.x,SUMMIT-.1,SUMMIT+1.9,tree.z,.5,.85,9);
 // Branches all round, each ending in its own cloud of leaves, and a crown that joins them.
 CROWN.length=0;
 const clump=(x:number,y:number,z:number,k:number,i:number)=>(CROWN.push([x,y,z,k]),p.add(new DodecahedronGeometry(k),['#63804a','#556f41','#738f52'][i%3],{x,y,z,sy:.68,ry:r()*6},.14,r));
 for(let i=0;i<7;i++){const a=i*.9+r()*.3,tilt=.55+r()*.4,len=2.2+r()*1.1,from=1.5+r()*.5,out=Math.sin(tilt)*len,ex=tree.x-out*Math.cos(a),ey=SUMMIT+from+Math.cos(tilt)*len,ez=tree.z+out*Math.sin(a);
  p.add(new CylinderShape(len).rotateZ(tilt).rotateY(a),'#6b5546',{x:tree.x,y:SUMMIT+from,z:tree.z});
  clump(ex,ey+.1,ez,.72,i);for(let k=0;k<4;k++)clump(ex+(r()-.5)*1.3,ey+(r()-.3)*.8,ez+(r()-.5)*1.3,.34+r()*.28,i+k)}
 for(let i=0;i<12;i++){const a=r()*6.28,d=r()*1.3;clump(tree.x+Math.cos(a)*d,SUMMIT+3.6+r()*1.1,tree.z+Math.sin(a)*d,.5+r()*.35,i)}
 for(let i=0;i<5;i++){const a=i*1.3;p.add(new DodecahedronGeometry(.45),STONE,{x:tree.x+Math.cos(a)*1.3,y:SUMMIT+.1,z:tree.z+Math.sin(a)*1.3,sy:.5},.25,r)}
 // the tower people have built for years
 let y=SUMMIT;for(let i=0;i<11;i++){const s=1.1-i*.075,hh=.16+s*.18;p.add(new DodecahedronGeometry(.6),i%2?STONE:'#a89c88',{x:tower.x+(r()-.5)*.14,y:y+hh/2,z:tower.z+(r()-.5)*.14,sx:s,sy:hh/1.1,sz:s*.9,ry:r()*6},.2,r);y+=hh*.86}
 // the quiet hall: a round window of first light, and mats for whoever comes
 lit.add(new CircleGeometry(.75,20),'#ffe2b4',{x:-7,y:SUMMIT+2.2,z:-50.58});p.add(new TorusGeometry(.78,.09,6,24),DARK,{x:-7,y:SUMMIT+2.2,z:-50.55});
 for(const x of[-9.2,-7,-4.8])p.box('#5f6f86',x,SUMMIT,SUMMIT+.1,-48.6,1,1,.05,r);
 // the hall of breath: seven cushions in a ring
 for(let i=0;i<7;i++){const a=i/7*6.283,x=(BREATH.x0+BREATH.x1)/2+Math.cos(a)*3.1,z=BREATH.at+Math.sin(a)*3.1;p.post(i%2?'#8a5a4c':'#5d6f7d',x,BREATH.y+.02,BREATH.y+.14,z,.46,.52,10)}
 // a far range, so that the island stands in a country
 for(let i=0;i<26;i++){const a=i/26*6.283+r()*.2,d=340+r()*120,h=35+r()*60;p.add(new IcosahedronGeometry(1,0),i%2?'#8b97a8':'#97a1ae',{x:Math.cos(a)*d,y:-8,z:Math.sin(a)*d,sx:45+r()*45,sy:h,sz:45+r()*45,ry:r()*6})}
}
class CylinderShape extends CylinderGeometry{constructor(len:number){super(.07,.24,len,6);this.translate(0,len/2,0)}}

/** Pines: one shape, drawn many times. */
export function pines(m:Material,light:boolean){
 const p=new Pile();p.post('#5b4636',0,0,1.1,0,.1,.18,6).cone(LEAF,0,.7,0,1.25,1.7).cone('#4a6c4c',0,1.6,0,.95,1.5).cone('#55775a',0,2.45,0,.62,1.3);
 const one=p.mesh(m),r=chance(61),many=light?100:280,mesh=new InstancedMesh(one.geometry,m,many),o=new Object3D();let n=0;
 for(let i=0;i<6000&&n<many;i++){const x=r()*120-60,z=r()*135-66,y=rock(x,z);if(y<1)continue;
  if([[0,0],[2.6,0],[-2.6,0],[0,2.6],[0,-2.6]].some(([a,b])=>way(x+a,z+b)>-Infinity))continue;
  const flank=Math.abs(x)>28||z<-53,s=flank?.9+r()*1.4:.45+r()*.35,next=Math.floor((Z(0)-z)/13)+1;
  // On the cliffs a pine stays below the way above it, so that nobody loses sight of where they go.
  if(!flank&&next>=0&&next<LEGS&&y+3.8*s>legY(next,Math.max(-24,Math.min(24,x)))+.8)continue;
  if(Math.abs(rock(x+1,z)-y)>2.4)continue;
  o.position.set(x,y-.35*s,z);o.scale.setScalar(s);o.rotation.y=r()*6.28;o.updateMatrix();mesh.setMatrixAt(n++,o.matrix)}
 mesh.count=n;return mesh;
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
