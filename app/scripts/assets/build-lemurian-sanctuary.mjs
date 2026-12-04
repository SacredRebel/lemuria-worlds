// copied from playground-app@82c0dcdc72fc5caed218a84fd3e76dacb4b616f6 (scripts/build-lemurian-sanctuary.mjs, PR #70); output paths moved to assets/export
// Quantize runtime-dependent math before encoding coordinates, normals and texture bytes.
const precision = value => Number(value.toFixed(9));
const sin = angle => precision(Math.sin(angle));
const cos = angle => precision(Math.cos(angle));
const angleOf = (x,y) => precision(Math.atan2(x,y));
const lengthOf = (...axes) => precision(Math.hypot(...axes));
const power = (value,exponent) => precision(Math.pow(value,exponent));
function buildSanctuary(){
 const j={asset:{version:"2.0",generator:"Lemuria Sanctuary textured concept v2"},scene:0,scenes:[{name:"Lemurian Sanctuary | concept",nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}]};
 const parts=[];let bytes=0,triangles=0,seed=82;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 const mat=(name,c,r=0.9,metal=0)=>{const k=j.materials.length;j.materials.push({name,pbrMetallicRoughness:{baseColorFactor:[...c,1],roughnessFactor:r,metallicFactor:metal}});return k};
 const m={earth:mat("Ochre meadow",[.33,.27,.15]),grass:mat("Dry sage meadow",[.22,.30,.13]),path:mat("Compacted limestone",[.69,.57,.40]),stone:mat("Honed sandstone",[.64,.49,.32]),light:mat("Lime plaster",[.82,.73,.57]),wood:mat("Oiled cedar",[.30,.15,.065]),roof:mat("Weathered cedar",[.38,.23,.12]),water:mat("Still turquoise water",[.035,.27,.24],.20),gold:mat("Brushed bronze",[.55,.35,.12],.48,.45),leaf:mat("Oak foliage",[.085,.19,.075]),leaf2:mat("Sunlit foliage",[.20,.32,.095]),shrub:mat("Sage foliage",[.27,.40,.25]),soil:mat("Mulched growing bed",[.23,.12,.055]),rock:mat("Weathered boulder",[.38,.34,.27]),flower:mat("Blossom foliage",[.78,.50,.46])};
 const batches=new Map(); const treeColliders=[];
 function tri(zone,material,a,b,c){let k=zone+"|"+material,v=batches.get(k);if(!v){v={zone,material,p:[],n:[]};batches.set(k,v)}let u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=lengthOf(...n);if(l<1e-8)return;n=n.map(x=>x/l);v.p.push(...a,...b,...c);v.n.push(...n,...n,...n);triangles++}
 function quad(g,m,a,b,c,d){tri(g,m,a,b,c);tri(g,m,a,c,d)}
 function box(g,m,x,y,z,w,h,d,angle=0){let co=cos(angle),si=sin(angle),p=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(([a,b,c])=>[x+a*w/2*co+c*d/2*si,y+b*h/2,z-a*w/2*si+c*d/2*co]);for(const f of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]])quad(g,m,...f.map(i=>p[i]))}
 function lathe(g,m,x,z,profile,n=24){for(let i=0;i<n;i++){let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;for(let k=0;k<profile.length-1;k++){let [r,y]=profile[k],[s,h]=profile[k+1];quad(g,m,[x+r*cos(a),y,z+r*sin(a)],[x+s*cos(a),h,z+s*sin(a)],[x+s*cos(b),h,z+s*sin(b)],[x+r*cos(b),y,z+r*sin(b)])}}}
 function disk(g,m,x,z,r,y,n=32){for(let i=0;i<n;i++){let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;tri(g,m,[x,y,z],[x+r*cos(b),y,z+r*sin(b)],[x+r*cos(a),y,z+r*sin(a)])}}
 function ring(g,m,x,z,r,s,y,n=48){for(let i=0;i<n;i++){let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;quad(g,m,[x+r*cos(a),y,z+r*sin(a)],[x+r*cos(b),y,z+r*sin(b)],[x+s*cos(b),y,z+s*sin(b)],[x+s*cos(a),y,z+s*sin(a)])}}
 function ell(g,m,x,y,z,a,b,c,n=9,l=5){const p=(i,k)=>{let t=i*2*Math.PI/n,f=k*Math.PI/l;return [x+a*sin(f)*cos(t),y+b*cos(f),z+c*sin(f)*sin(t)]};for(let i=0;i<n;i++)for(let k=0;k<l;k++)quad(g,m,p(i,k),p(i+1,k),p(i+1,k+1),p(i,k+1))}
 function path(g,x,z,a,b,w){let dx=a-x,dz=b-z,L=lengthOf(dx,dz);box(g,m.path,(x+a)/2,.018,(z+b)/2,w,.036,L,angleOf(dx,dz))}

 // Walkable central clearing; surrounding land rises beyond the safe play boundary.
 const height=(x,z)=>{let d=Math.max(Math.abs(x),Math.abs(z));return d<32?0:power((d-32)/20,1.5)*(2.2+1.1*sin(x*.14)*cos(z*.16))};
 for(let x=-52;x<52;x+=2)for(let z=-52;z<52;z+=2){let p=(a,b)=>[a,height(a,b)-.025,b];quad("Terrain",rand()<.23?m.earth:m.grass,p(x,z),p(x,z+2),p(x+2,z+2),p(x+2,z))}
 path("Paths",0,25,0,-13,3.6);path("Paths",-20,0,20,0,3.2);path("Paths",-20,0,-19,-19,2.8);path("Paths",20,0,20,-19,2.8);path("Paths",-19,-19,0,-13,2.8);path("Paths",20,-19,0,-13,2.8);
 // Entrance: grounded stone piers, timber lintel.
 for(const x of [-2.6,2.6]){box("Arrival",m.stone,x,1.3,24,1,2.6,1);box("Arrival",m.light,x,2.65,24,1.18,.22,1.18)}
 box("Arrival",m.wood,0,3,24,6.6,.5,.6);
 // Open circular sanctuary, 12 columns and ribbed low conical roof, open central oculus.
 disk("Sanctuary",m.path,0,-13,7.4,.055,64);ring("Sanctuary",m.gold,0,-13,5.7,5.77,.064);
 for(let i=0;i<12;i++){let a=i*Math.PI/6,x=6.2*cos(a),z=-13+6.2*sin(a);lathe("Sanctuary",m.stone,x,z,[[.42,.05],[.42,.30],[.25,.33],[.25,3.15],[.38,3.25]],12);let b=a+Math.PI/12;box("Sanctuary",m.wood,6.05*cos(b),3.27,-13+6.05*sin(b),.30,.30,3.25,-b)}
 lathe("Sanctuary",m.roof,0,-13,[[7.6,3.38],[6.8,3.78],[4.7,4.65],[2.1,5.43],[1.95,5.46]],64);
 lathe("Sanctuary",m.wood,0,-13,[[1.95,5.34],[1.85,5.28],[4.7,4.46],[7.6,3.27]],64);
 for(let i=0;i<24;i++){let a=i*Math.PI/12;box("Sanctuary",m.wood,6.9*cos(a),3.53,-13+6.9*sin(a),.13,.12,1.6,Math.PI/2-a)}
 for(let i=0;i<6;i++){let a=i*Math.PI/3;ring("Sanctuary",m.gold,1.22*cos(a),-13+1.22*sin(a),1.22,1.27,.066,32)}
 // Community circle with four clear entrance gaps.
 disk("Community",m.path,0,8,5.7,.045);ring("Community",m.gold,0,8,4.35,4.42,.055);
 for(let i=0;i<12;i++){if(i%3===0)continue;let a=i*Math.PI/6;box("Community",m.stone,4.5*cos(a),.25,8+4.5*sin(a),2,.45,.70,Math.PI/2-a)}
 disk("Community",m.stone,0,8,1.25,.07);
 // Garden beds set back from walking cross.
 for(let i=0;i<4;i++)for(let s of [-1,1]){let x=-25+i*3.1,z=s*4.1;box("Gardens",m.wood,x,.22,z,2.5,.44,3.1);box("Gardens",m.soil,x,.45,z,2.32,.05,2.9);for(let a=0;a<3;a++)for(let b=0;b<3;b++)ell("Gardens",a%2?m.leaf2:m.shrub,x-.7+a*.7,.65+rand()*.18,z-.85+b*.85,.29,.30,.30,6,4)}
 // Pond with stone edge, on a side court so main path remains unobstructed.
 disk("Water",m.path,20,0,6.6,.045);lathe("Water",m.stone,20,0,[[5,.03],[5,.32],[4.5,.32],[4.5,.06]],48);disk("Water",m.water,20,0,4.49,.095,64);
 // Modest recirculating fountain within existing pond collision envelope.
 lathe("Water",m.stone,20,0,[[.72,.10],[.72,.28],[.35,.32],[.26,.85],[.50,.88],[.50,.99],[.36,1.01]],24);disk("Water",m.water,20,0,.35,1.02,24);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;for(let k=0;k<8;k++){const point=(t,side)=>[20+cos(a)*(.33+1.05*t)+sin(a)*side,1.02+.45*sin(Math.PI*t)-.9*t,sin(a)*(.33+1.05*t)-cos(a)*side];quad("Water",m.water,point(k/8,-.025),point((k+1)/8,-.025),point((k+1)/8,.025),point(k/8,.025))}}
 // Wisdom and Future portal courts.
 for(const [id,x,z] of [["Wisdom",-19,-19],["Future",20,-19]]){disk(id,m.path,x,z,4,.045);for(let a of [-1,1]){box(id,m.stone,x+a*1.6,1.2,z-1.1,.7,2.4,.8);box(id,m.gold,x+a*1.6,2.45,z-1.1,.8,.16,.9)}box(id,m.wood,x,2.7,z-1.1,4.1,.42,.7);ring(id,m.gold,x,z,2.0,2.08,.056)}
 // Village lanes branch off the existing cross so the temple and portals stay walkable.
 const districts=[
  {id:"homesteads",label:"Cedar Lane",description:"Stone homes with shaded porches and small courtyard gardens.",x:-12,z:14},
  {id:"market",label:"Market Square",description:"Covered stalls around a shared square for produce and craft exchange.",x:12,z:15},
  {id:"workshops",label:"Craft Quarter",description:"An open workshop yard with benches, sheltered worktables and timber stores.",x:13,z:-12},
  {id:"orchard",label:"Community Orchard",description:"A small grove of fruit trees and raised planting beds beside the learning path.",x:-11,z:-10},
 ];
 const villageColliders=[];
 const village="Village";
 function solid(material,x,y,z,w,h,d){
  box(village,material,x,y,z,w,h,d);
  villageColliders.push({kind:"box",x,z,w,d});
 }
 function shelter(x,z,w,d,h,open=false){
  box(village,m.path,x,.05,z,w+.5,.10,d+.5);
  if(open){
   for(const dx of [-1,1])for(const dz of [-1,1])solid(m.wood,x+dx*(w/2-.2),h/2,z+dz*(d/2-.2),.28,h,.28);
  }else{
   solid(m.light,x,h/2,z,w,h,d);
   box(village,m.stone,x,.20,z,w+.10,.40,d+.10);
   box(village,m.wood,x,1,z+d/2+.03,.92,1.94,.12);
   for(const dx of [-1,1])box(village,m.wood,x+dx*w*.31,h*.62,z+d/2+.035,.62,.66,.12);
  }
  const a=w/2+.30,b=d/2+.30,y=h+.05,ridge=y+w*.23;
  const left=[x-a,y,z-b],right=[x+a,y,z-b],backLeft=[x-a,y,z+b],backRight=[x+a,y,z+b],top=[x,ridge,z-b],backTop=[x,ridge,z+b];
  quad(village,m.roof,left,backLeft,backTop,top);
  quad(village,m.roof,top,backTop,backRight,right);
  tri(village,m.wood,left,top,right);
  tri(village,m.wood,backRight,backTop,backLeft);
 }
 for(const [x,z,w] of [[-8,20,4.5],[-15,20,5],[-21,17,4.6],[-20,24,4.8]]){
  shelter(x,z,w,4,2.6);
  path("Paths",x,z+2.4,x,27,1.25);
 }
 path("Paths",0,14,-22,14,2.2);path("Paths",-22,14,-22,26,1.75);path("Paths",-22,26,0,26,1.75);
 path("Paths",0,16,23,16,2.2);path("Paths",13,16,13,0,1.9);
 disk(village,m.path,13,16,5,.045);
 for(const [x,z] of [[9,20],[14,21],[19,19]]){
  shelter(x,z,3.6,2.5,2.25,true);
  solid(m.wood,x,.48,z-.35,2.75,.96,.65);
  for(let i=0;i<3;i++)box(village,i%2?m.soil:m.stone,x+(i-1)*.78,1.06,z-.35,.5,.23,.48);
 }
 for(const [x,z] of [[11,-17],[17,-12]]){
  shelter(x,z,5,4,2.7,true);
  solid(m.wood,x,.55,z-.9,3.45,1.10,.75);
  for(let i=0;i<4;i++)box(village,m.stone,x+(i-1.5)*.7,1.19,z-.9,.42,.18,.42);
 }
 path("Paths",13,0,13,-23,1.9);path("Paths",8,-8,19,-8,1.65);
 path("Paths",-20,0,-11,-10,1.8);path("Paths",-11,-10,-13,-19,1.65);
 for(const x of [-14,-9])for(const z of [-8,-13,-17]){
  solid(m.wood,x,.95,z,.32,1.9,.32);
  ell(village,m.leaf2,x,2.72,z,1.04,.78,1.04,6,4);
  for(const dx of [-.53,.5])ell(village,m.gold,x+dx,2.42,z+.55,.13,.15,.13,5,3);
  for(const q of [0,2.1,4.2])ell(village,m.flower,x+.62*cos(q),3.12,z+.62*sin(q),.26,.16,.26,5,3);
 }
 for(const [x,z] of [[-8,14],[8,16],[13,-7],[-11,-10]]){
  solid(m.stone,x+.75,.50,z,.23,1,.23);
  box(village,m.gold,x+.75,1.02,z,.45,.18,.45);
 }

 // W-04 arrival plaza: paved forecourt inside the gateway, twin reflecting pools, benches and lanterns.
 box("Arrival",m.stone,0,.03,20.6,10.4,.06,6.2);
 const seats=[];
 for(const s of [-1,1]){
  const x=s*3.75;
  box("Arrival",m.stone,x,.17,20.6,2.4,.34,4.4);box("Arrival",m.water,x,.345,20.6,2.04,.02,4.04);
  villageColliders.push({kind:"box",x,z:20.6,w:2.4,d:4.4});
  for(let k=0;k<3;k++)ell("Arrival",m.flower,x+s*.72,.36,19.1+k*1.5,.2,.03,.2,6,2);
  box("Arrival",m.stone,x,.22,17.75,1.8,.44,.46);box("Arrival",m.wood,x,.47,17.75,1.9,.07,.52);
  villageColliders.push({kind:"box",x,z:17.75,w:1.8,d:.46});
  seats.push({id:s<0?"plaza-west":"plaza-east",label:"Reflecting pool bench",x,z:17.1,facing:Math.PI,pose:"Sit"});
  for(const z of [18.1,23.1]){box("Arrival",m.stone,s*5.25,1.1,z,.16,2.2,.16);box("Arrival",m.gold,s*5.25,2.25,z,.34,.28,.34);villageColliders.push({kind:"box",x:s*5.25,z,w:.16,d:.16})}
 }
 // W-04 approach: paved path from the arrival point through the gateway; blossom planters outside the piers.
 path("Paths",0,30,0,25,3.6);
 for(const s of [-1,1]){box("Arrival",m.stone,s*4.1,.25,25.2,1.3,.5,1.3);villageColliders.push({kind:"box",x:s*4.1,z:25.2,w:1.3,d:1.3});for(let k=0;k<4;k++)ell("Arrival",k%2?m.flower:m.shrub,s*4.1+(k%2?.3:-.3),.62,25.2+(k<2?.3:-.3),.34,.2,.34,6,3)}
 // W-04 shaded pergola over the main path between the cross path and the temple.
 for(const s of [-1,1]){
  for(const z of [-2.2,-3.8,-5.4]){box("Sanctuary",m.wood,s*2.25,1.4,z,.2,2.8,.2);villageColliders.push({kind:"box",x:s*2.25,z,w:.2,d:.2})}
  box("Sanctuary",m.wood,s*2.25,2.9,-3.8,.18,.2,3.7);
  for(let k=0;k<6;k++)ell("Sanctuary",k%2?m.flower:m.shrub,s*2.25,3.12,-2.3-k*.6,.42,.2,.36,6,3);
 }
 for(let k=0;k<8;k++)box("Sanctuary",m.wood,0,3.03,-2.15-k*.47,5.0,.09,.09);
 // Meditation seats inside the temple ring face the open oculus.
 for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2,x=3.4*cos(a),z=-13+3.4*sin(a);box("Sanctuary",m.wood,x,.1,z,.9,.09,.9,-a);seats.push({id:"temple-"+i,label:"Temple meditation mat",x:+(2.8*cos(a)).toFixed(3),z:+(-13+2.8*sin(a)).toFixed(3),facing:+(Math.atan2(-cos(a),-sin(a))).toFixed(4),pose:"Meditation"})}
 // Blossom along the garden beds.
 for(let i=0;i<4;i++)for(const s of [-1,1])for(let k=0;k<2;k++)ell("Gardens",m.flower,-25+i*3.1+(k?.8:-.8),.78,s*4.1+s*1.2,.18,.12,.18,5,3);
 const nearVillage=(x,z,clear)=>villageColliders.some(c=>Math.max(Math.abs(x-c.x)-c.w/2,0)**2+Math.max(Math.abs(z-c.z)-c.d/2,0)**2<clear*clear);
 // Mature oaks around outer edges, no trunks on primary walkways; none whose canopy would pierce a village roof.
 for(let i=0;i<38;i++){let a=i*2*Math.PI/38+(rand()-.5)*.10,r=29+rand()*7,x=r*cos(a),z=r*sin(a),y=height(x,z),h=2.6+rand()*1.7;const crowns=[];for(let k=0;k<5;k++){let q=k*2.4+rand(),rad=1.1+rand();crowns.push([x+cos(q)*rad,y+h+.9+rand(),z+sin(q)*rad,1.6+rand(),1.15+rand()*.6,1.6+rand()])}if(nearVillage(x,z,3.6))continue;treeColliders.push({kind:"circle",x,z,r:.38});lathe("Oak grove",m.wood,x,z,[[.38,y],[.24,y+h]],9);crowns.forEach((c,k)=>ell("Oak grove",k%2?m.leaf:m.leaf2,...c,8,5))}
 const understoryColliders=[];
 for(let i=0;i<100;i++){let a=rand()*Math.PI*2,r=32+rand()*14,x=r*cos(a),z=r*sin(a),y=height(x,z);const ra=.35+rand()*.7,rb=.3+rand()*.4,rc=.35+rand()*.7;ell("Understory",i%4?m.shrub:m.rock,x,y+.28,z,ra,rb,rc,7,4);if(x>-28.5&&x<28.5&&z>-28.5&&z<29.5)understoryColliders.push({kind:"circle",x,z,r:+Math.max(ra,rc).toFixed(3)})}
 // Batched non-indexed float geometry, with matching normals and explicit bounds.
 function acc(values,position){let a=new Float32Array(values),b=new Uint8Array(a.buffer),view=j.bufferViews.length;j.bufferViews.push({buffer:0,byteOffset:bytes,byteLength:b.length,target:34962});parts.push(b);bytes+=b.length;let k=j.accessors.length,o={bufferView:view,componentType:5126,count:a.length/3,type:"VEC3"};if(position){o.min=[Infinity,Infinity,Infinity];o.max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.length;i++){let k=i%3;o.min[k]=Math.min(o.min[k],a[i]);o.max[k]=Math.max(o.max[k],a[i])}}j.accessors.push(o);return k}
 const zoneNodes=new Map();
 for(const v of batches.values()){let k=zoneNodes.get(v.zone);if(k===undefined){k=j.nodes.length;j.nodes.push({name:v.zone,children:[]});j.scenes[0].nodes.push(k);zoneNodes.set(v.zone,k)}let mesh=j.meshes.length;j.meshes.push({name:v.zone+" / "+j.materials[v.material].name,primitives:[{attributes:{POSITION:acc(v.p,true),NORMAL:acc(v.n,false)},material:v.material}]});let node=j.nodes.length;j.nodes.push({name:j.meshes[mesh].name,mesh});j.nodes[k].children.push(node)}
 // Self-contained tiled material maps. Deterministic, original procedural textures; no network or external imagery.
 const catFor=name=>/water/i.test(name)?"water":/cedar/i.test(name)?"timber":/foliage|meadow/i.test(name)?"vegetation":/soil|growing/i.test(name)?"soil":/bronze/i.test(name)?"metal":"stone";
 const concat=arrays=>{let b=new Uint8Array(arrays.reduce((n,a)=>n+a.length,0)),p=0;for(const a of arrays){b.set(a,p);p+=a.length}return b};
 const be=n=>new Uint8Array([n>>>24,n>>>16,n>>>8,n]);
 const png=(kind,cat)=>{const w=64,raw=new Uint8Array(w*(1+w*3));const tau=2*Math.PI;
  const height=(x,y)=>{const a=tau*x/w,b=tau*y/w;const grain=sin(a*7+b*5)*cos(a*11-b*8)*.09;
   if(cat==="timber")return .5+.17*sin(a*11+.8*sin(b*2))+.07*sin(a*23+b)+grain;
   if(cat==="water")return .5+.18*sin(a*3+b*2)+.12*cos(a*5-b*4);
   if(cat==="vegetation")return .5+.15*sin(a*9+b*5)*cos(b*8-a*3)+grain;
   if(cat==="soil")return .5+.18*cos(a*13+b*9)*sin(b*17-a*5)+grain;
   return .5+.12*sin(a*4+b*2)+.08*cos(a*9-b*3)+grain};
  const byte=v=>Math.max(0,Math.min(255,Math.round(precision(v))));
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){const p=y*(1+w*3)+1+x*3,H=height(x,y);
   if(kind==="normal"){const dx=(height(x+1,y)-height(x-1,y))*1.4,dy=(height(x,y+1)-height(x,y-1))*1.4,l=lengthOf(dx,dy,1);raw.set([byte(127.5-dx/l*127.5),byte(127.5-dy/l*127.5),byte(127.5+127.5/l)],p)}
   else if(kind==="roughness")raw.set([255,byte(cat==="water"?180+H*60:185+H*65),255],p);
   else {const v=byte(205+H*45);raw.set(cat==="timber"?[v,byte(v*.94),byte(v*.84)]:cat==="vegetation"?[byte(v*.92),v,byte(v*.86)]:[v,v,v],p)}
  }
  let a=1,b=0;for(const x of raw){a=(a+x)%65521;b=(b+a)%65521}
  const n=raw.length,z=concat([new Uint8Array([0x78,1,1,n&255,n>>>8,(~n)&255,((~n)>>>8)&255]),raw,be((b<<16)|a)]);
  const chunk=(type,data)=>{const c=concat([new Uint8Array([...type].map(x=>x.charCodeAt(0))),data]);let crc=0xffffffff;for(const v of c){crc^=v;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return concat([be(data.length),c,be((crc^0xffffffff)>>>0)])};
  return concat([new Uint8Array([137,80,78,71,13,10,26,10]),chunk("IHDR",concat([be(w),be(w),new Uint8Array([8,2,0,0,0])])),chunk("IDAT",z),chunk("IEND",new Uint8Array())]);
 };
 function append(data,target){const index=j.bufferViews.length,pad=(4-data.length%4)%4;j.bufferViews.push({buffer:0,byteOffset:bytes,byteLength:data.length,...(target?{target}:{})});parts.push(data,new Uint8Array(pad));bytes+=data.length+pad;return index}
 j.images=[];j.textures=[];j.samplers=[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}];
 const maps=new Map();
 for(const material of j.materials){const cat=catFor(material.name);if(!maps.has(cat)){const indices={};for(const kind of ["color","roughness","normal"]){const index=j.images.length;j.images.push({name:cat+" "+kind,mimeType:"image/png",bufferView:append(png(kind,cat))});indices[kind]=j.textures.push({source:index,sampler:0})-1}maps.set(cat,indices)}
  const t=maps.get(cat);material.doubleSided=true;material.pbrMetallicRoughness.baseColorTexture={index:t.color};material.pbrMetallicRoughness.metallicRoughnessTexture={index:t.roughness};material.normalTexture={index:t.normal,scale:cat==="water"?.5:.32};
 }
 for(const mesh of j.meshes)for(const p of mesh.primitives){const pa=j.accessors[p.attributes.POSITION],na=j.accessors[p.attributes.NORMAL],pv=j.bufferViews[pa.bufferView],nv=j.bufferViews[na.bufferView];
  // Position/normal views have one source part per view before texture append.
  const pos=new Float32Array(parts[pa.bufferView].buffer,parts[pa.bufferView].byteOffset,pa.count*3),nor=new Float32Array(parts[na.bufferView].buffer,parts[na.bufferView].byteOffset,na.count*3),uv=new Float32Array(pa.count*2);
  for(let k=0;k<pa.count;k++){const i=k*3,ax=Math.abs(nor[i]),ay=Math.abs(nor[i+1]),az=Math.abs(nor[i+2]);uv[k*2]=(ay>=ax&&ay>=az?pos[i]:ax>=az?pos[i+2]:pos[i])*.65;uv[k*2+1]=(ay>=ax&&ay>=az?pos[i+2]:pos[i+1])*.65}
  const view=append(new Uint8Array(uv.buffer),34962);p.attributes.TEXCOORD_0=j.accessors.push({bufferView:view,componentType:5126,count:pa.count,type:"VEC2"})-1;
 }
 j.buffers[0].byteLength=bytes;
 const bin=new Uint8Array(bytes);let at=0;for(const p of parts){bin.set(p,at);at+=p.length}
 const manifest={schema:"lemuria-world-asset/v1",id:"lemurian-sanctuary",version:"0.4.0",provenance:"fictional concept; not surveyed or entitled land",units:"meters",up:"Y",spawn:{x:0,z:27},bounds:{minX:-27,maxX:27,minZ:-27,maxZ:28},portals:[{id:"soil",title:"Living Gardens",x:-20,z:0,category:"soil"},{id:"water",title:"Water Sanctuary",x:14,z:0,category:"water"},{id:"community",title:"Community Circle",x:0,z:8,category:"community"},{id:"wisdom",title:"House of Wisdom",x:-19,z:-16,category:"education"},{id:"technology",title:"Future Earth",x:20,z:-16,category:"technology"}],gathering:[{id:"sanctuary",x:0,z:-13,radius:4,capacityTarget:12},{id:"circle",x:0,z:8,radius:3,capacityTarget:8}],districts,seats,colliders:[...villageColliders,...treeColliders,...understoryColliders,{kind:"circle",x:20,z:0,r:5.35},...[-2.6,2.6].map(x=>({kind:"box",x,z:24,w:1.18,d:1.18})),...Array.from({length:12},(_,i)=>({kind:"circle",x:6.2*cos(i*Math.PI/6),z:-13+6.2*sin(i*Math.PI/6),r:.45})),...Array.from({length:4},(_,i)=>[-1,1].map(s=>({kind:"box",x:-25+i*3.1,z:s*4.1,w:2.5,d:3.1}))).flat(),...Array.from({length:12},(_,i)=>i).filter(i=>i%3!==0).map(i=>({kind:"circle",x:4.5*cos(i*Math.PI/6),z:8+4.5*sin(i*Math.PI/6),r:1.1})),...[-19,20].flatMap(x=>[-1,1].map(s=>({kind:"box",x:x+s*1.6,z:-20.1,w:.8,d:.9})))],lighting:{hemisphere:{sky:"#fff0d9",ground:"#566647",intensity:1.5},sun:{position:[-22,35,14],intensity:2.1}},stats:{triangles,meshPrimitives:j.meshes.length,bufferBytes:bytes,embeddedTextures:j.images.length,textureResolution:64},license:"Original procedural project geometry; no third-party assets"};
 const json=JSON.stringify(j),pad=(4-json.length%4)%4,total=12+8+json.length+pad+8+bin.length,glb=new Uint8Array(total),dv=new DataView(glb.buffer);dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);dv.setUint32(12,json.length+pad,true);dv.setUint32(16,0x4e4f534a,true);for(let i=0;i<json.length;i++)glb[20+i]=json.charCodeAt(i);glb.fill(32,20+json.length,20+json.length+pad);let o=20+json.length+pad;dv.setUint32(o,bin.length,true);dv.setUint32(o+4,0x004e4942,true);glb.set(bin,o+8);
 return {glb,manifest,j,bin};
}
import {mkdirSync,writeFileSync} from 'node:fs';
const {glb,manifest}=buildSanctuary();
const root=new URL('../../../assets/export/worlds/lemurian-sanctuary/',import.meta.url);
mkdirSync(root,{recursive:true});
writeFileSync(new URL('sanctuary.glb',root),glb);
writeFileSync(new URL('manifest.json',root),JSON.stringify(manifest,null,2)+'\n');
console.log(manifest.stats,glb.length+' GLB bytes');
