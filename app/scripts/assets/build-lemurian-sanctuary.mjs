// copied from playground-app@53bf145996a7ff2b6dd6574c32231d8b2b1644ac (scripts/build-lemurian-sanctuary.mjs); output paths moved to assets/export
const precision = value => Number(value.toFixed(9));
const sin = angle => precision(Math.sin(angle));
const cos = angle => precision(Math.cos(angle));
const angleOf = (x,y) => precision(Math.atan2(x,y));
const lengthOf = (...axes) => precision(Math.hypot(...axes));
const power = (value,exponent) => precision(Math.pow(value,exponent));
function buildSanctuary(){
 const j={asset:{version:"2.0",generator:"Lemuria Sanctuary textured concept v4 (flagship village, arrival plaza)"},scene:0,scenes:[{name:"Lemurian Sanctuary | concept",nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}]};
 const parts=[];let bytes=0,triangles=0,seed=82;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 const mat=(name,c,r=0.9,metal=0)=>{const k=j.materials.length;j.materials.push({name,pbrMetallicRoughness:{baseColorFactor:[...c,1],roughnessFactor:r,metallicFactor:metal}});return k};
 const m={earth:mat("Ochre meadow",[.33,.27,.15]),grass:mat("Dry sage meadow",[.22,.30,.13]),path:mat("Compacted limestone",[.69,.57,.40]),stone:mat("Honed sandstone",[.64,.49,.32]),light:mat("Lime plaster",[.82,.73,.57]),wood:mat("Oiled cedar",[.30,.15,.065]),roof:mat("Weathered cedar",[.38,.23,.12]),templeRoof:mat("Temple roof cedar",[.38,.23,.12]),templeCeiling:mat("Temple ceiling cedar",[.30,.15,.065]),water:mat("Still turquoise water",[.035,.27,.24],.20),gold:mat("Brushed bronze",[.55,.35,.12],.48,.45),leaf:mat("Oak foliage",[.085,.19,.075]),leaf2:mat("Sunlit foliage",[.20,.32,.095]),shrub:mat("Sage foliage",[.27,.40,.25]),soil:mat("Mulched growing bed",[.23,.12,.055]),rock:mat("Weathered boulder",[.38,.34,.27]),linen:mat("Undyed linen",[.80,.73,.60],.95),clay:mat("Fired clay",[.56,.31,.18],.85),fruit:mat("Ripe apricot",[.86,.50,.17],.6),flower:mat("Wildflower petals",[.80,.66,.78],.8)};
 // Separate stream for the flagship village pass, so the established layout keeps its exact placement.
 let seed2=1337;const rand2=()=>((seed2=Math.imul(seed2,1664525)+1013904223|0)>>>0)/4294967296;
 // Per-vertex shading: `tint` for local colour variation, plus ground occlusion on vertical faces.
 let tint=[1,1,1];const seats=[];const seat=(id,label,action,x,z)=>seats.push({id,label,action,x:precision(x),z:precision(z)});
 const batches=new Map(); const treeColliders=[]; const cameraOccluders=[];
 function tri(zone,material,a,b,c,vn){let k=String(material),v=batches.get(k);if(!v){v={zone,material,p:[],n:[],c:[]};batches.set(k,v)}let u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...n);if(l<1e-8)return;n=n.map(x=>x/l);v.p.push(...a,...b,...c);if(vn)v.n.push(...vn[0],...vn[1],...vn[2]);else v.n.push(...n,...n,...n);for(const q of [a,b,c]){const g=Math.abs(n[1])<.6?.62+.38*Math.min(1,Math.max(0,q[1]/1.5)):1,f=(.86+.14*n[1])*g;v.c.push(...tint.map(t=>Math.round(Math.min(1,t*f)*255)),255)}triangles++}
 function quad(g,m,a,b,c,d){tri(g,m,a,b,c);tri(g,m,a,c,d)}
 function box(g,m,x,y,z,w,h,d,angle=0){let co=Math.cos(angle),si=Math.sin(angle),p=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(([a,b,c])=>[x+a*w/2*co+c*d/2*si,y+b*h/2,z-a*w/2*si+c*d/2*co]);for(const f of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]])quad(g,m,...f.map(i=>p[i]))}
 function lathe(g,m,x,z,profile,n=24){for(let i=0;i<n;i++){let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;for(let k=0;k<profile.length-1;k++){let [r,y]=profile[k],[s,h]=profile[k+1];quad(g,m,[x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+s*Math.cos(a),h,z+s*Math.sin(a)],[x+s*Math.cos(b),h,z+s*Math.sin(b)],[x+r*Math.cos(b),y,z+r*Math.sin(b)])}}}
 function disk(g,m,x,z,r,y,n=32){for(let i=0;i<n;i++){let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;tri(g,m,[x,y,z],[x+r*Math.cos(b),y,z+r*Math.sin(b)],[x+r*Math.cos(a),y,z+r*Math.sin(a)])}}
 function ring(g,m,x,z,r,s,y,n=48){for(let i=0;i<n;i++){let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;quad(g,m,[x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+r*Math.cos(b),y,z+r*Math.sin(b)],[x+s*Math.cos(b),y,z+s*Math.sin(b)],[x+s*Math.cos(a),y,z+s*Math.sin(a)])}}
 function ell(g,m,x,y,z,a,b,c,n=9,l=5){const ang=(i,k)=>[(i%n)*2*Math.PI/n,k*Math.PI/l];const p=(i,k)=>{const [t,f]=ang(i,k);return [x+a*Math.sin(f)*Math.cos(t),y+b*Math.cos(f),z+c*Math.sin(f)*Math.sin(t)]};const nm=(i,k)=>{const [t,f]=ang(i,k),v=[Math.sin(f)*Math.cos(t)/a,Math.cos(f)/b,Math.sin(f)*Math.sin(t)/c],L=Math.hypot(...v)||1;return v.map(q=>q/L)};for(let i=0;i<n;i++)for(let k=0;k<l;k++){const A=p(i,k),B=p(i+1,k),C=p(i+1,k+1),D=p(i,k+1),na=nm(i,k),nb=nm(i+1,k),nc=nm(i+1,k+1),nd=nm(i,k+1);tri(g,m,A,B,C,[na,nb,nc]);tri(g,m,A,C,D,[na,nc,nd])}}
 const pathSegs=[];
 function path(g,x,z,a,b,w){pathSegs.push([x,z,a,b,w]);let dx=a-x,dz=b-z,L=Math.hypot(dx,dz);box(g,m.path,(x+a)/2,.018,(z+b)/2,w,.036,L,Math.atan2(dx,dz))}
 const centers=[{id:"arrival",x:0,z:24},{id:"pavilion",x:0,z:-13},{id:"gardens",x:-20,z:0},{id:"water",x:20,z:0},{id:"circle",x:0,z:8},{id:"wisdom",x:-19,z:-19},{id:"future",x:20,z:-19}];
 // Walkable central clearing; surrounding land rises beyond the safe play boundary.
 const height=(x,z)=>{let d=Math.max(Math.abs(x),Math.abs(z));return d<32?0:Math.pow((d-32)/20,1.5)*(2.2+1.1*Math.sin(x*.14)*Math.cos(z*.16))};
 for(let x=-52;x<52;x+=2)for(let z=-52;z<52;z+=2){let p=(a,b)=>[a,height(a,b)-.025,b];const v=.9+rand2()*.14;tint=[v,v*1.02,v*.97];quad("Terrain",rand()<.23?m.earth:m.grass,p(x,z),p(x,z+2),p(x+2,z+2),p(x+2,z))}tint=[1,1,1];
 path("Paths",0,15.3,0,-13,3.6);path("Paths",-20,0,20,0,3.2);path("Paths",-20,0,-19,-19,2.8);path("Paths",20,0,20,-19,2.8);path("Paths",-19,-19,0,-13,2.8);path("Paths",20,-19,0,-13,2.8);
 // Arrival gateway (L-03). Same pier footprint (1.18 m square at x = ±2.6, the walking colliders) and the
 // same level opening (4.0 m between the plinths, 4.2 m between the pier shafts); 2.75 m headroom under the lintel. Plinth, two-stage pier with a
 // plaster band and cap, a doubled cedar lintel with rafter ends and one restrained bronze roundel.
 for(const x of [-2.6,2.6]){
  box("Arrival",m.stone,x,.16,24,1.18,.32,1.18);
  box("Arrival",m.stone,x,1.0,24,1.0,1.36,1.0);
  box("Arrival",m.light,x,1.74,24,1.06,.12,1.06);
  box("Arrival",m.stone,x,2.2,24,.92,.8,.92);
  box("Arrival",m.light,x,2.65,24,1.18,.22,1.18);
 }
 box("Arrival",m.wood,0,3,24,6.6,.5,.6);
 box("Arrival",m.roof,0,3.36,24,6.0,.22,.42);
 for(const x of [-3.05,-1.5,0,1.5,3.05])box("Arrival",m.wood,x,3.32,24,.16,.16,.9);
 ell("Arrival",m.gold,0,3.0,24.33,.34,.34,.05,16,6);ell("Arrival",m.light,0,3.0,24.36,.2,.2,.03,12,4);
 // Open circular sanctuary, 12 columns and ribbed low conical roof, open central oculus.
 disk("Sanctuary",m.path,0,-13,7.4,.055,64);ring("Sanctuary",m.gold,0,-13,5.7,5.77,.064);
 for(let i=0;i<12;i++){let a=i*Math.PI/6,x=6.2*Math.cos(a),z=-13+6.2*Math.sin(a);lathe("Sanctuary",m.stone,x,z,[[.42,.05],[.42,.30],[.25,.33],[.25,3.15],[.38,3.25]],12);let b=a+Math.PI/12;box("Sanctuary",m.wood,6.05*Math.cos(b),3.27,-13+6.05*Math.sin(b),.30,.30,3.25,-b)}
 lathe("Sanctuary",m.templeRoof,0,-13,[[7.6,3.38],[6.8,3.78],[4.7,4.65],[2.1,5.43],[1.95,5.46]],64);
 lathe("Sanctuary",m.templeCeiling,0,-13,[[1.95,5.34],[1.85,5.28],[4.7,4.46],[7.6,3.27]],64);
 for(let i=0;i<24;i++){let a=i*Math.PI/12;box("Sanctuary",m.templeCeiling,6.9*Math.cos(a),3.53,-13+6.9*Math.sin(a),.13,.12,1.6,Math.PI/2-a)}
 for(let i=0;i<6;i++){let a=i*Math.PI/3;ring("Sanctuary",m.gold,1.22*Math.cos(a),-13+1.22*Math.sin(a),1.22,1.27,.066,32)}
 // Community circle with four clear entrance gaps.
 disk("Community",m.path,0,8,5.7,.045);ring("Community",m.gold,0,8,4.35,4.42,.055);
 for(let i=0;i<12;i++){if(i%3===0)continue;let a=i*Math.PI/6;box("Community",m.stone,4.5*Math.cos(a),.25,8+4.5*Math.sin(a),2,.45,.70,Math.PI/2-a)}
 disk("Community",m.stone,0,8,1.25,.07);
 // Garden beds set back from walking cross.
 for(let i=0;i<4;i++)for(let s of [-1,1]){let x=-25+i*3.1,z=s*4.1;box("Gardens",m.wood,x,.22,z,2.5,.44,3.1);box("Gardens",m.soil,x,.45,z,2.32,.05,2.9);for(let a=0;a<3;a++)for(let b=0;b<3;b++)ell("Gardens",a%2?m.leaf2:m.shrub,x-.7+a*.7,.65+rand()*.18,z-.85+b*.85,.29,.30,.30,6,4)}
 // Pond with stone edge, on a side court so main path remains unobstructed.
 disk("Water",m.path,20,0,6.6,.045);lathe("Water",m.stone,20,0,[[5,.03],[5,.32],[4.5,.32],[4.5,.06]],48);disk("Water",m.water,20,0,4.49,.095,64);
 // Modest recirculating fountain within existing pond collision envelope.
 lathe("Water",m.stone,20,0,[[.72,.10],[.72,.28],[.35,.32],[.26,.85],[.50,.88],[.50,.99],[.36,1.01]],24);disk("Water",m.water,20,0,.35,1.02,24);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;for(let k=0;k<8;k++){const point=(t,side)=>[20+Math.cos(a)*(.33+1.05*t)+Math.sin(a)*side,1.02+.45*Math.sin(Math.PI*t)-.9*t,Math.sin(a)*(.33+1.05*t)-Math.cos(a)*side];quad("Water",m.water,point(k/8,-.025),point((k+1)/8,-.025),point((k+1)/8,.025),point(k/8,.025))}}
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
 function shelter(x,z,w,d,h,open=false,roof=m.roof){
  box(village,m.path,x,.05,z,w+.5,.10,d+.5);
  if(open){
   for(const dx of [-1,1])for(const dz of [-1,1])solid(m.wood,x+dx*(w/2-.2),h/2,z+dz*(d/2-.2),.28,h,.28);
  }else{
   solid(m.light,x,h/2,z,w,h,d);
   box(village,m.stone,x,.20,z,w+.10,.40,d+.10);
   // Human-scale entrance: 1.0 x 2.05 m cedar door in a stone frame, with a low front step.
   const f=z+d/2;
   box(village,m.wood,x,1.08,f+.03,1.0,2.05,.10);
   for(const dx of [-1,1])box(village,m.stone,x+dx*.6,1.12,f+.06,.2,2.24,.16);
   box(village,m.stone,x,2.28,f+.06,1.4,.2,.18);
   box(village,m.stone,x,.075,f+.32,1.5,.15,.5);
   // Windows with stone sills and cedar shutters, sill at 0.95 m.
   for(const dx of [-1,1]){const wx=x+dx*w*.31;box(village,m.wood,wx,1.33,f+.035,.62,.66,.08);box(village,m.stone,wx,.98,f+.09,.82,.08,.16);for(const sx of [-1,1])box(village,m.roof,wx+sx*.47,1.33,f+.07,.26,.7,.05)}
   // Stone chimney on the ridge line.
   box(village,m.stone,x-w*.28,h+w*.18,z-d*.15,.55,w*.36+.6,.55);
  }
  const a=w/2+.30,b=d/2+.30,y=h+.05,ridge=y+w*.23;
  const left=[x-a,y,z-b],right=[x+a,y,z-b],backLeft=[x-a,y,z+b],backRight=[x+a,y,z+b],top=[x,ridge,z-b],backTop=[x,ridge,z+b];
  quad(village,roof,left,backLeft,backTop,top);
  quad(village,roof,top,backTop,backRight,right);
  tri(village,m.wood,left,top,right);
  tri(village,m.wood,backRight,backTop,backLeft);
 }
 // Cedar Lane: an open-fronted commons hall under a timber pergola, and porched homes.
 function commons(x,z,w,d,h){
  box(village,m.path,x,.05,z,w+.5,.10,d+.5);
  solid(m.light,x,h/2,z-d/2+.1,w,h,.2);
  for(const dx of [-1,1])solid(m.light,x+dx*(w/2-.1),h/2,z,.2,h,d);
  box(village,m.stone,x,.2,z-d/2+.1,w+.1,.4,.3);for(const dx of [-1,1])box(village,m.stone,x+dx*(w/2-.1),.2,z,.3,.4,d+.1);
  for(let i=0;i<6;i++)box(village,m.wood,x,h+.12,z-d/2+.35+i*(d-.5)/5,w+.5,.14,.16);
  for(const dx of [-1,1])box(village,m.wood,x+dx*(w/2-.1),h+.28,z,.18,.18,d+.6);
  // Long table, benches and hearth at human scale (table 0.76 m, bench 0.45 m).
  box(village,m.wood,x,.74,z-.4,2.4,.06,.8);for(const dx of [-1,1])for(const dz of [-1,1])box(village,m.wood,x+dx*1.05,.36,z-.4+dz*.3,.08,.72,.08);
  villageColliders.push({kind:"box",x,z:z-.4,w:2.4,d:.8});
  for(const dz of [-1.25,.45]){box(village,m.wood,x,.43,z+dz,2.2,.05,.35);for(const dx of [-1,1])box(village,m.wood,x+dx*.95,.2,z+dz,.08,.4,.3);villageColliders.push({kind:"box",x,z:z+dz,w:2.2,d:.35})}
  for(let i=0;i<4;i++){tint=[.96+rand2()*.06,.96,.94];ell(village,m.linen,x-.82+i*.55,.5,z+.45,.2,.05,.15,7,3)}tint=[1,1,1];
  solid(m.stone,x-w/2+.6,.45,z-d/2+.6,.75,.9,.75);lathe(village,m.clay,x-w/2+.6,z-d/2+.6,[[.16,.9],[.22,1.05],[.18,1.24],[.12,1.28]],10);
  seat("cedar-commons","the long table in Cedar Lane commons","Sit",x,z+1.05);
 }
 function porch(x,f,w,n){
  for(const dx of [-.75,.75])solid(m.wood,x+dx,1.15,f+1.1,.14,2.3,.14);
  quad(village,m.roof,[x-1.05,2.42,f],[x+1.05,2.42,f],[x+1.05,2.12,f+1.35],[x-1.05,2.12,f+1.35]);
  box(village,m.wood,x,2.3,f+1.1,1.7,.1,.12);
  solid(m.wood,x-w*.31,.23,f+.26,1.1,.46,.4);
  solid(m.stone,x+w*.31,.3,f+.38,.7,.6,.7);tint=[.9+rand2()*.2,1,.9];ell(village,m.shrub,x+w*.31,.78,f+.38,.42,.34,.42,7,4);tint=[1,1,1];
  seat("cedar-porch-"+n,"the porch bench on Cedar Lane","Sit",x-w*.31,f+.84);
 }
 for(const [i,[x,z,w]] of [[-8,20,4.5],[-15,20,5],[-21,17,4.6],[-20,24,4.8]].entries()){
  if(i===0)commons(x,z,w,4,2.6);else{shelter(x,z,w,4,2.6);porch(x,z+2,w,i)}
  path("Paths",x,z+2.4,x,27,1.25);
 }
 path("Paths",0,14,-22,14,2.2);path("Paths",-22,14,-22,26,1.75);path("Paths",-22,26,-4.5,26,1.75);
 path("Paths",3.0,16,23,16,2.2);path("Paths",13,16,13,0,1.9);
 disk(village,m.path,13,16,5,.045);
 for(const [x,z] of [[9,20],[14,21],[19,19]]){
  shelter(x,z,3.6,2.5,2.25,true,m.linen);
  solid(m.wood,x,.46,z-.35,2.75,.92,.65);
  for(let i=0;i<3;i++){const bx=x+(i-1)*.82;lathe(village,m.clay,bx,z-.35,[[.16,.92],[.26,.98],[.27,1.12]],10);for(let k=0;k<6;k++){tint=[.9+rand2()*.15,.85+rand2()*.25,.9];ell(village,i===1?m.leaf2:m.fruit,bx+(rand2()-.5)*.3,1.13+rand2()*.06,z-.35+(rand2()-.5)*.26,.07,.07,.07,6,3)}tint=[1,1,1]}
 }
 for(const [x,z] of [[11,-17],[17,-12]]){
  shelter(x,z,5,4,2.7,true);
  solid(m.wood,x,.46,z-.9,3.45,.92,.75);
  for(let i=0;i<4;i++)box(village,m.stone,x+(i-1.5)*.7,1.01,z-.9,.42,.18,.42);
 }
 path("Paths",13,0,13,-23,1.9);path("Paths",8,-8,19,-8,1.65);
 path("Paths",-20,0,-11,-10,1.8);path("Paths",-11,-10,-13,-19,1.65);
 // Community Orchard: tapered trunks, layered crowns, ripe fruit, mulch rings, raised beds and a bench.
 for(const x of [-14,-9])for(const z of [-8,-13,-17]){
  villageColliders.push({kind:"box",x,z,w:.32,d:.32});
  lathe(village,m.wood,x,z,[[.2,0],[.15,1.4],[.1,2.45]],8);
  disk(village,m.soil,x,z,.75,.03,16);
  for(let k=0;k<3;k++){const a=rand2()*Math.PI*2,r=k?.35+rand2()*.2:0;tint=[.85+rand2()*.2,.9+rand2()*.15,.85];ell(village,k%2?m.leaf:m.leaf2,x+Math.cos(a)*r,2.75+rand2()*.35,z+Math.sin(a)*r,.8+rand2()*.3,.65+rand2()*.2,.8+rand2()*.3,7,4)}
  tint=[1,1,1];for(let k=0;k<5;k++){const a=rand2()*Math.PI*2;ell(village,m.fruit,x+Math.cos(a)*.75,2.35+rand2()*.5,z+Math.sin(a)*.75,.09,.1,.09,5,3)}
 }
 for(const bz of [-9.6,-12.8]){solid(m.wood,-16.6,.2,bz,1.3,.4,2.6);box(village,m.soil,-16.6,.41,bz,1.15,.04,2.45);for(let k=0;k<8;k++)ell(village,m.shrub,-16.9+(k%2)*.6,.5,bz-1+Math.floor(k/2)*.66,.16,.14,.16,5,3)}
 solid(m.wood,-6.6,.23,-12.2,.4,.46,1.6);seat("orchard-bench","the orchard bench","Sit",-7.18,-12.2);
 // Craft Quarter: log store, potter's wheel and stool, plank stack and a domed clay kiln.
 for(const [dx,dy] of [[-.2,.17],[.2,.17],[0,.46]]){const y=dy,zc=-12.2+dx*2;for(let i=0;i<10;i++){const a=i*Math.PI/5,b=(i+1)*Math.PI/5,r=.17;quad(village,m.wood,[7.7,y+r*Math.cos(a),zc+r*Math.sin(a)],[9.5,y+r*Math.cos(a),zc+r*Math.sin(a)],[9.5,y+r*Math.cos(b),zc+r*Math.sin(b)],[7.7,y+r*Math.cos(b),zc+r*Math.sin(b)])}disk(village,m.roof,7.7,zc,.17,y,8)}
 villageColliders.push({kind:"box",x:8.6,z:-12.2,w:2,d:1.1});
 lathe(village,m.clay,9.6,-16.1,[[.3,0],[.3,.55],[.36,.6],[.36,.66],[.14,.7],[.1,.86]],12);villageColliders.push({kind:"circle",x:9.6,z:-16.1,r:.4});
 lathe(village,m.wood,10.35,-15.35,[[.18,0],[.14,.42],[.2,.45]],8);seat("craft-wheel","the potter's wheel","Sit",10.35,-15.35);
 solid(m.wood,17,.25,-10.6,2.2,.5,.6);
 lathe(village,m.clay,24,-12.5,[[.95,0],[.95,.5],[.8,1.05],[.45,1.45],[.18,1.6]],16);lathe(village,m.stone,24,-12.5,[[.16,1.55],[.16,2.2]],8);villageColliders.push({kind:"circle",x:24,z:-12.5,r:1.0});
 // Market Square: a shade tree in a stone planter ringed by a bench.
 lathe(village,m.stone,17,13.2,[[1.3,0],[1.3,.5],[1.15,.52]],24);disk(village,m.soil,17,13.2,1.15,.5,24);
 ring(village,m.wood,17,13.2,1.55,1.95,.46,32);for(let i=0;i<8;i++){const a=i*Math.PI/4;box(village,m.wood,17+1.75*Math.cos(a),.22,13.2+1.75*Math.sin(a),.2,.44,.2)}
 villageColliders.push({kind:"circle",x:17,z:13.2,r:1.95});
 lathe(village,m.wood,17,13.2,[[.22,.5],[.16,2.4],[.1,3.2]],9);for(let k=0;k<4;k++){const a=k*1.7,r=k?.7:0;tint=[.88+rand2()*.15,1,.9];ell(village,k%2?m.leaf:m.leaf2,17+Math.cos(a)*r,3.4+rand2()*.5,13.2+Math.sin(a)*r,1.3,1.0,1.3,8,5)}tint=[1,1,1];
 cameraOccluders.push({kind:"circle",x:17,z:13.2,r:2.2});
 for(const [n,a] of [["west",Math.PI],["south",Math.PI/2],["east",0]]){seat("market-ring-"+n,"the market square bench","Sit",17+2.5*Math.cos(a),13.2+2.5*Math.sin(a))}
 // Sanctuary: a gentle accessible ramp onto the platform and six linen meditation cushions.
 lathe("Sanctuary",m.path,0,-13,[[7.95,.0],[7.4,.055]],64);
 for(let i=0;i<6;i++){const a=i*Math.PI/3+Math.PI/6,x=3.2*Math.cos(a),z=-13+3.2*Math.sin(a);tint=i%2?[.72,.84,.66]:[.92,.78,.58];ell("Sanctuary",m.linen,x,.13,z,.42,.1,.42,10,3);tint=[1,1,1];seat("sanctuary-cushion-"+(i+1),"a meditation cushion in the Sanctuary","Meditation",x,z)}
 // Rill from the pond, crossed by a cedar footbridge on the market lane.
 const rx=21.6,r0=5.2,r1=25.2,g0=14.85,g1=17.15;
 box("Water",m.water,rx,.03,(r0+r1)/2,.9,.04,r1-r0);
 for(const sx of [-1,1])for(const [a,b] of [[r0,g0],[g1,r1]])box("Water",m.stone,rx+sx*.56,.08,(a+b)/2,.22,.16,b-a);
 for(const [a,b] of [[r0,g0],[g1,r1]])villageColliders.push({kind:"box",x:rx,z:(a+b)/2,w:1.34,d:b-a});
 box(village,m.wood,rx,.2,16,2.1,.1,2.3);box(village,m.stone,rx,.08,16,1.0,.16,2.0);
 for(const sz of [-1,1]){box(village,m.wood,rx,.86,16+sz*1.12,2.1,.08,.08);for(const sx of [-1,0,1])box(village,m.wood,rx+sx*.95,.5,16+sz*1.12,.08,.7,.08);villageColliders.push({kind:"box",x:rx,z:16+sz*1.12,w:2.1,d:.12})}
 for(let i=0;i<46;i++){const a=rand2()*Math.PI*2,r=5.05+rand2()*.45;const bx=20+r*Math.cos(a),bz=r*Math.sin(a);tint=[.9,.95+rand2()*.1,.85];tri("Water",m.leaf2,[bx-.03,.05,bz],[bx+.03,.05,bz],[bx+(rand2()-.5)*.2,.6+rand2()*.5,bz+(rand2()-.5)*.2])}tint=[1,1,1];
 // Arrival plaza (L-03). The main path, Cedar Lane and the market lane now stop at the paving edge, so
 // nothing is drawn twice underneath it. A forecourt where travellers appear, the gateway, then an arrival court that
 // meets the main axis, Cedar Lane (west, z 14) and the market lane (east, z 16). Level, flush paving
 // throughout (no steps); existing materials only, so no draw calls or textures are added. Own random
 // stream, so every established placement elsewhere stays exactly where it was.
 let seed3=2603;const rand3=()=>((seed3=Math.imul(seed3,1664525)+1013904223|0)>>>0)/4294967296;
 const court={x:0,z:20,r:5.1};
 // Forecourt: 9.2 x 4.2 m of laid limestone with a sandstone kerb, flush with the meadow.
 box(village,m.path,0,.05,26.5,9.2,.04,4.2);
 for(const dz of [-2.1,2.1])box(village,m.stone,0,.06,26.5+dz,9.5,.04,.24);
 for(const dx of [-4.6,4.6])box(village,m.stone,dx,.06,26.5,.24,.04,4.44);
 // Arrival court: limestone disk, sandstone curb ring, inner bronze inlay and a radial stone compass.
 disk(village,m.path,court.x,court.z,court.r,.052,48);
 ring(village,m.stone,court.x,court.z,court.r,court.r+.26,.062,48);
 ring(village,m.gold,court.x,court.z,2.25,2.31,.058,48);
 for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?.55:.85;box(village,m.stone,court.x+Math.cos(a)*(1.42+r/2),.057,court.z+Math.sin(a)*(1.42+r/2),.1,.012,r,Math.PI/2-a)}
 // Twin basins flank the main axis, leaving a clear 2.5 m walk from the gateway to the Community Circle
 // (a single central basin stopped anyone walking straight ahead). Sandstone rims at seat height
 // (0.45 m), still turquoise water (the existing ripple animation drives every water surface and
 // respects reduced motion) and a low bronze bubbler in each.
 for(const side of [-1,1]){const bx=court.x+side*2.45,bz=court.z-1.6;
  lathe(village,m.stone,bx,bz,[[.82,.03],[.82,.40],[.88,.45],[.7,.47],[.68,.12]],28);
  disk(village,m.water,bx,bz,.69,.36,28);
  lathe(village,m.gold,bx,bz,[[.16,.36],[.14,.48],[.08,.55],[.03,.57]],10);
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ell(village,m.water,bx+Math.cos(a)*.11,.57,bz+Math.sin(a)*.11,.035,.06,.035,5,3)}
  villageColliders.push({kind:"circle",x:bx,z:bz,r:.88});
 }
 // Two curved sandstone benches facing the basin (seat 0.45 m, 0.45 m deep, with low backs).
 for(const side of [-1,1]){
  const cx=court.x+side*4.05;
  for(let k=0;k<5;k++){const a=(k-2)*.11,x=court.x+side*4.05*Math.cos(a),z=court.z+4.05*Math.sin(a);box(village,m.stone,x,.22,z,.45,.44,.46,a*side);box(village,m.stone,x,.46,z,.5,.05,.48,a*side);box(village,m.light,x-side*.24,.47,z,.04,.04,.48,a*side);box(village,m.stone,x+side*.22,.72,z,.1,.5,.46,a*side)}
  villageColliders.push({kind:"box",x:cx+side*.05,z:court.z,w:.55,d:2.3});
  seat("arrival-bench-"+(side<0?"west":"east"),"the arrival court bench","Sit",court.x+side*3.4,court.z);
 }
 // Planters: south pair flank the gateway (low flowering shrubs keep the arrival view open); the
 // north-west planter carries a small flowering tree.
 const planter=(x,z,tree)=>{
  lathe(village,m.stone,x,z,[[.62,0],[.62,.55],[.68,.6],[.55,.6],[.55,.5]],20);disk(village,m.soil,x,z,.56,.5,20);
  for(let k=0;k<5;k++){const a=k*1.26+rand3(),r=k?.3:0;tint=[.88+rand3()*.15,.95+rand3()*.1,.86];ell(village,k%2?m.shrub:m.leaf2,x+Math.cos(a)*r,.72+rand3()*.1,z+Math.sin(a)*r,.26,.22,.26,7,4)}
  for(let k=0;k<12;k++){const a=rand3()*Math.PI*2,r=.15+rand3()*.4;tint=[[1,.75,.85],[1,.95,.6],[.85,.8,1],[1,1,1]][k%4];ell(village,m.flower,x+Math.cos(a)*r,.85+rand3()*.12,z+Math.sin(a)*r,.045,.035,.045,5,3)}
  if(tree){lathe(village,m.wood,x,z,[[.11,.5],[.08,1.9],[.05,2.4]],8);for(let k=0;k<3;k++){const a=k*2.1,r=k?.35:0;tint=[.9+rand3()*.12,1,.9];ell(village,m.leaf2,x+Math.cos(a)*r,2.45+rand3()*.25,z+Math.sin(a)*r,.75,.55,.75,8,4)}for(let k=0;k<14;k++){const a=rand3()*Math.PI*2;tint=[1,.82,.9];ell(village,m.flower,x+Math.cos(a)*.75,2.2+rand3()*.6,z+Math.sin(a)*.75,.06,.05,.06,5,3)}cameraOccluders.push({kind:"circle",x,z,r:1.0})}
  tint=[1,1,1];villageColliders.push({kind:"circle",x,z,r:.68});
 };
 planter(-4.0,22.6,false);planter(4.0,22.6,false);planter(-3.5,16.7,true);
 // Lanterns: sandstone posts with plaster lamp housings and bronze caps, at the forecourt corners and
 // flanking the gateway (kept clear of both village lanes).
 for(const [x,z] of [[-4.2,28.2],[4.2,28.2],[-3.55,24.95],[3.55,24.95]]){box(village,m.stone,x,.1,z,.42,.2,.42);box(village,m.stone,x,.75,z,.2,1.3,.2);box(village,m.light,x,1.55,z,.3,.3,.3);box(village,m.gold,x,1.75,z,.4,.08,.4);villageColliders.push({kind:"box",x,z,w:.42,d:.42})}
 // Village map table beside the forecourt: a 0.85 m cedar table (reachable seated or standing) carrying
 // a 1:50 relief of the Sanctuary in stone, water, timber and bronze.
 {const tx=-3.3,tz=26.5,s=1/50;
  solid(m.wood,tx,.42,tz,1.25,.84,1.25);box(village,m.stone,tx,.86,tz,1.31,.04,1.31);
  for(const [x,z,a,b,w] of pathSegs.filter(([x,z,a,b])=>Math.max(Math.abs(x),Math.abs(z),Math.abs(a),Math.abs(b))<30))box(village,m.path,tx+(x+a)/2*s,.885,tz+(z+b)/2*s,Math.max(.012,w*s),.006,Math.hypot(a-x,b-z)*s,Math.atan2(a-x,b-z));
  disk(village,m.light,tx,tz-13*s,7.4*s,.89,16);ring(village,m.gold,tx,tz-13*s,7.4*s,8.2*s,.893,16);disk(village,m.water,tx+20*s,tz,4.5*s,.89,12);ring(village,m.stone,tx,tz+8*s,4.2*s,5*s,.89,12);disk(village,m.light,tx,tz+20*s,court.r*s,.889,12);
  for(const d of districts)ell(village,m.roof,tx+d.x*s,.9,tz+d.z*s,.06,.025,.06,6,3);
  ell(village,m.gold,tx,.9,tz+27*s,.035,.035,.035,6,3);}
 // Climbing jasmine on the gateway piers and draped over the lintel ends; woven linen hangings.
 for(const x of [-2.6,2.6]){const out=Math.sign(x);
  for(const sz of [-.3,.32]){let px=x+out*.53,pz=24+sz;for(let k=0;k<22;k++){const y=.25+k*.135;px=x+out*(.52+rand3()*.04);pz+=(rand3()-.5)*.09;tint=[.82+rand3()*.22,.92+rand3()*.12,.84];ell("Arrival",k%3?m.leaf:m.leaf2,px,y,pz,.09+rand3()*.05,.07,.1+rand3()*.05,5,3);if(k%3===1){tint=[1,1,.95];ell("Arrival",m.flower,px+out*.06,y+.04,pz+(rand3()-.5)*.12,.03,.03,.03,4,2)}}}
  for(let k=0;k<9;k++){tint=[.85+rand3()*.2,1,.85];ell("Arrival",m.leaf2,x+out*(.25+k*.09),3.18-k*.03,24+(rand3()-.5)*.55,.14,.08,.14,5,3)}
  tint=[1,1,1];box("Arrival",m.linen,x-out*.0,1.85,24.52,.46,1.1,.03);box("Arrival",m.wood,x,2.42,24.53,.56,.05,.06);
 }
 ell("Arrival",m.gold,0,3.0,23.67,.34,.34,.05,16,6);
 // Meadow life: grass tufts and wildflowers, kept off paths, plazas and buildings.
 const plazas=[[0,-13,8.2],[0,8,6],[20,0,6.8],[13,16,5.2],[-19,-19,4.3],[20,-19,4.3],[court.x,court.z,court.r+.45],[-2.4,26.5,2.6],[2.4,26.5,2.6]];
 const onPath=(x,z)=>pathSegs.some(([ax,az,bx,bz,w])=>{const dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz,t=L?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/L)):0;return Math.hypot(x-ax-dx*t,z-az-dz*t)<w/2+.25});
 const blocked=(x,z)=>onPath(x,z)||plazas.some(([px,pz,r])=>Math.hypot(x-px,z-pz)<r)||villageColliders.some(c=>c.kind==="circle"?Math.hypot(x-c.x,z-c.z)<c.r+.3:Math.abs(x-c.x)<c.w/2+.3&&Math.abs(z-c.z)<c.d/2+.3);
 for(let n=0,placed=0;n<5000&&placed<1100;n++){const x=(rand2()-.5)*58,z=(rand2()-.5)*58;if(blocked(x,z))continue;placed++;const h=.22+rand2()*.26;tint=[.85+rand2()*.25,.9+rand2()*.2,.8];for(let b=0;b<3;b++){const a=b*2.1+rand2(),ox=Math.cos(a)*.06,oz=Math.sin(a)*.06;tri("Meadow",m.leaf2,[x-oz,0,z+ox],[x+oz,0,z-ox],[x+ox*2.5+(rand2()-.5)*.08,h,z+oz*2.5+(rand2()-.5)*.08])}}
 for(let n=0,placed=0;n<3000&&placed<380;n++){const x=(rand2()-.5)*56,z=(rand2()-.5)*56;if(blocked(x,z))continue;placed++;const y=.18+rand2()*.14,s2=.05+rand2()*.03;tint=[[1,.75,.85],[1,.95,.6],[.85,.8,1],[1,1,1]][placed%4];quad("Meadow",m.flower,[x-s2,y,z],[x,y+.02,z-s2],[x+s2,y,z],[x,y+.02,z+s2])}
 tint=[1,1,1];
 // The Cedar Lane post stands beside the lane, not in it, so the lane stays walkable end to end.
 for(const [x,z] of [[-8,12.8],[8,16],[13,-7],[-11,-10]]){
  solid(m.stone,x+.75,.50,z,.23,1,.23);
  box(village,m.gold,x+.75,1.02,z,.45,.18,.45);
 }
 // Mature oaks around outer edges, no trunks on primary walkways.
 // Oaks whose canopy would pierce a village roof are not emitted; the random stream is unchanged (W-04).
 const nearVillage=(x,z,clear)=>villageColliders.some(c=>c.kind==="circle"?Math.hypot(x-c.x,z-c.z)<c.r+clear:Math.max(Math.abs(x-c.x)-c.w/2,0)**2+Math.max(Math.abs(z-c.z)-c.d/2,0)**2<clear*clear);
 for(let i=0;i<38;i++){let a=i*2*Math.PI/38+(rand()-.5)*.10,r=29+rand()*7,x=r*Math.cos(a),z=r*Math.sin(a),y=height(x,z),h=2.6+rand()*1.7;const crowns=[];let canopy=0;for(let k=0;k<5;k++){let q=k*2.4+rand(),rad=1.1+rand(),cy=y+h+.9+rand(),ra=1.6+rand(),rb=1.15+rand()*.6,rc=1.6+rand();crowns.push([x+Math.cos(q)*rad,cy,z+Math.sin(q)*rad,ra,rb,rc]);canopy=Math.max(canopy,rad+Math.max(ra,rc))}if(nearVillage(x,z,3.6))continue;treeColliders.push({kind:"circle",x,z,r:.38});lathe("Oak grove",m.wood,x,z,[[.38,y],[.24,y+h]],9);crowns.forEach((c,k)=>ell("Oak grove",k%2?m.leaf:m.leaf2,...c,8,5));cameraOccluders.push({kind:"circle",x,z,r:precision(canopy)})}
 const understoryColliders=[];
 for(let i=0;i<100;i++){let a=rand()*Math.PI*2,r=32+rand()*14,x=r*Math.cos(a),z=r*Math.sin(a),y=height(x,z);const ra=.35+rand()*.7,rb=.3+rand()*.4,rc=.35+rand()*.7;ell("Understory",i%4?m.shrub:m.rock,x,y+.28,z,ra,rb,rc,7,4);if(x>-28.5&&x<28.5&&z>-28.5&&z<29.5)understoryColliders.push({kind:"circle",x,z,r:precision(Math.max(ra,rc))})}
 // Export: one indexed primitive per material (fewer draw calls), shared vertices deduplicated by
 // position + normal + colour, per-vertex shading as COLOR_0, triplanar UVs. Textures are appended after.
 function append(data,target){const index=j.bufferViews.length,pad=(4-data.length%4)%4;j.bufferViews.push({buffer:0,byteOffset:bytes,byteLength:data.length,...(target?{target}:{})});parts.push(data,new Uint8Array(pad));bytes+=data.length+pad;return index}
 j.extensionsUsed=["KHR_mesh_quantization"];j.extensionsRequired=["KHR_mesh_quantization"];
 const root=j.nodes.length;j.nodes.push({name:"Lemurian Sanctuary",children:[]});j.scenes[0].nodes.push(root);
 for(const v of [...batches.values()].sort((a,b)=>a.material-b.material)){
  const map=new Map(),pos=[],nor=[],col=[],idx=[];
  for(let t=0;t<v.p.length/3;t++){
   const key=[0,1,2].map(a=>Math.round(v.p[t*3+a]*1e4)).join(",")+"|"+[0,1,2].map(a=>Math.round(v.n[t*3+a]*1e3)).join(",")+"|"+v.c.slice(t*4,t*4+3).join(",");
   let k=map.get(key);if(k===undefined){k=pos.length/3;map.set(key,k);pos.push(v.p[t*3],v.p[t*3+1],v.p[t*3+2]);nor.push(v.n[t*3],v.n[t*3+1],v.n[t*3+2]);col.push(...v.c.slice(t*4,t*4+4))}
   idx.push(k);
  }
  const count=pos.length/3,P=new Float32Array(pos),N=new Float32Array(nor),C=new Uint8Array(col),U=new Float32Array(count*2),NQ=new Int8Array(count*4);for(let k=0;k<count;k++)for(let a=0;a<3;a++)NQ[k*4+a]=Math.max(-127,Math.min(127,Math.round(N[k*3+a]*127)));
  for(let k=0;k<count;k++){const i3=k*3,ax=Math.abs(N[i3]),ay=Math.abs(N[i3+1]),az=Math.abs(N[i3+2]);U[k*2]=(ay>=ax&&ay>=az?P[i3]:ax>=az?P[i3+2]:P[i3])*.65;U[k*2+1]=(ay>=ax&&ay>=az?P[i3+2]:P[i3+1])*.65}
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let k=0;k<P.length;k++){min[k%3]=Math.min(min[k%3],P[k]);max[k%3]=Math.max(max[k%3],P[k])}
  const I=count>65535?new Uint32Array(idx):new Uint16Array(idx);
  const accessor=(data,target,o)=>j.accessors.push({bufferView:append(new Uint8Array(data.buffer,data.byteOffset,data.byteLength),target),...o})-1;
  const attributes={POSITION:accessor(P,34962,{componentType:5126,count,type:"VEC3",min,max}),NORMAL:(()=>{const view=append(new Uint8Array(NQ.buffer),34962);j.bufferViews[view].byteStride=4;return j.accessors.push({bufferView:view,componentType:5120,normalized:true,count,type:"VEC3"})-1})(),TEXCOORD_0:accessor(U,34962,{componentType:5126,count,type:"VEC2"}),COLOR_0:accessor(C,34962,{componentType:5121,normalized:true,count,type:"VEC4"})};
  const indices=accessor(I,34963,{componentType:I instanceof Uint32Array?5125:5123,count:I.length,type:"SCALAR"});
  const mesh=j.meshes.length;j.meshes.push({name:"Sanctuary / "+j.materials[v.material].name,primitives:[{attributes,indices,material:v.material}]});
  j.nodes[root].children.push(j.nodes.push({name:j.meshes[mesh].name,mesh})-1);
 }
 // Self-contained tiled material maps (128 px, deflate-compressed). Deterministic, original procedural
 // textures; no network or external imagery. Stone is laid ashlar, timber is planked, linen is woven.
 const catFor=name=>/water/i.test(name)?"water":/cedar/i.test(name)?"timber":/linen/i.test(name)?"linen":/foliage|meadow|petals|apricot/i.test(name)?"vegetation":/soil|growing/i.test(name)?"soil":/bronze/i.test(name)?"metal":/clay/i.test(name)?"clay":"stone";
 const concat=arrays=>{let b=new Uint8Array(arrays.reduce((n,a)=>n+a.length,0)),p=0;for(const a of arrays){b.set(a,p);p+=a.length}return b};
 const be=n=>new Uint8Array([n>>>24,n>>>16,n>>>8,n]);
 const hash=(a,b)=>{let h=Math.imul(a*374761393+b*668265263|0,1274126177);h^=h>>>13;return ((h>>>0)%1000)/1000};
 const png=(kind,cat)=>{const w=128,raw=new Uint8Array(w*(1+w*3));const tau=2*Math.PI;
  const height=(x,y)=>{x=((x%w)+w)%w;y=((y%w)+w)%w;const a=tau*x/w,b=tau*y/w;const grain=Math.sin(a*7+b*5)*Math.cos(a*11-b*8)*.07+Math.sin(a*19-b*23)*.03;
   if(cat==="stone"){const row=Math.floor(y/16),off=row%2?16:0,col=Math.floor((x+off)/32),bx=(x+off)%32,by=y%16,edge=Math.min(bx,31-bx,by*2,(15-by)*2);return (edge<1.5?.18:.48+.22*Math.min(1,edge/6))+hash(col,row)*.18+grain}
   if(cat==="timber"){const plank=Math.floor(x/16),px=x%16;return (px<1?.15:.52)+.14*Math.sin(b*3+plank*1.7+.9*Math.sin(a*6))+.06*Math.sin(b*19+plank)+hash(plank,0)*.12+grain*.6}
   if(cat==="linen"){const wx=Math.sin(a*32),wy=Math.sin(b*32);return .55+.16*((Math.floor(x/2)+Math.floor(y/2))%2?wx:wy)+grain*.5}
   if(cat==="clay")return .55+.1*Math.sin(b*9+Math.sin(a*3))+grain;
   if(cat==="water")return .5+.18*Math.sin(a*3+b*2)+.12*Math.cos(a*5-b*4);
   if(cat==="vegetation")return .5+.15*Math.sin(a*9+b*5)*Math.cos(b*8-a*3)+.08*Math.sin(a*21+b*17)+grain;
   if(cat==="soil")return .5+.18*Math.cos(a*13+b*9)*Math.sin(b*17-a*5)+grain*1.5;
   return .5+.12*Math.sin(a*4+b*2)+.08*Math.cos(a*9-b*3)+grain};
  const byte=v=>Math.max(0,Math.min(255,Math.round(v)));
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){const p=y*(1+w*3)+1+x*3,H=height(x,y);
   if(kind==="normal"){const dx=(height(x+1,y)-height(x-1,y))*1.6,dy=(height(x,y+1)-height(x,y-1))*1.6,l=Math.hypot(dx,dy,1);raw.set([byte(127.5-dx/l*127.5),byte(127.5-dy/l*127.5),byte(127.5+127.5/l)],p)}
   else if(kind==="roughness")raw.set([255,byte(cat==="water"?150+H*60:cat==="metal"?120+H*60:175+H*70),255],p);
   else {const v=byte(190+H*60);raw.set(cat==="timber"?[v,byte(v*.93),byte(v*.82)]:cat==="vegetation"?[byte(v*.9),v,byte(v*.84)]:cat==="linen"?[v,byte(v*.97),byte(v*.9)]:[v,byte(v*.98),byte(v*.95)],p)}
  }
  const z=deflateSync(raw,{level:9});
  const chunk=(type,data)=>{const c=concat([new Uint8Array([...type].map(x=>x.charCodeAt(0))),data]);let crc=0xffffffff;for(const v of c){crc^=v;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return concat([be(data.length),c,be((crc^0xffffffff)>>>0)])};
  return concat([new Uint8Array([137,80,78,71,13,10,26,10]),chunk("IHDR",concat([be(w),be(w),new Uint8Array([8,2,0,0,0])])),chunk("IDAT",new Uint8Array(z)),chunk("IEND",new Uint8Array())]);
 };
 j.images=[];j.textures=[];j.samplers=[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}];
 const maps=new Map();
 for(const material of j.materials){const cat=catFor(material.name);if(!maps.has(cat)){const indices={};for(const kind of ["color","roughness","normal"]){const index=j.images.length;j.images.push({name:cat+" "+kind,mimeType:"image/png",bufferView:append(png(kind,cat))});indices[kind]=j.textures.push({source:index,sampler:0})-1}maps.set(cat,indices)}
  const t=maps.get(cat);material.doubleSided=true;material.pbrMetallicRoughness.baseColorTexture={index:t.color};material.pbrMetallicRoughness.metallicRoughnessTexture={index:t.roughness};material.normalTexture={index:t.normal,scale:cat==="water"?.5:cat==="stone"||cat==="timber"?.45:.32};
 }
 j.buffers[0].byteLength=bytes;
 const bin=new Uint8Array(bytes);let at=0;for(const p of parts){bin.set(p,at);at+=p.length}
 const manifest={schema:"lemuria-world-asset/v1",id:"lemurian-sanctuary",version:"0.5.0",provenance:"fictional concept; not surveyed or entitled land",units:"meters",up:"Y",spawn:{x:0,z:27},bounds:{minX:-27,maxX:27,minZ:-27,maxZ:28},portals:[{id:"soil",title:"Living Gardens",x:-20,z:0,category:"soil"},{id:"water",title:"Water Sanctuary",x:14,z:0,category:"water"},{id:"community",title:"Community Circle",x:0,z:8,category:"community"},{id:"wisdom",title:"House of Wisdom",x:-19,z:-16,category:"education"},{id:"technology",title:"Future Earth",x:20,z:-16,category:"technology"}],gathering:[{id:"sanctuary",x:0,z:-13,radius:4,capacityTarget:12},{id:"circle",x:0,z:8,radius:3,capacityTarget:8}],districts,colliders:[...villageColliders,...treeColliders,...understoryColliders,{kind:"circle",x:20,z:0,r:5.35},...[-2.6,2.6].map(x=>({kind:"box",x,z:24,w:1.18,d:1.18})),...Array.from({length:12},(_,i)=>({kind:"circle",x:6.2*cos(i*Math.PI/6),z:-13+6.2*sin(i*Math.PI/6),r:.45})),...Array.from({length:4},(_,i)=>[-1,1].map(s=>({kind:"box",x:-25+i*3.1,z:s*4.1,w:2.5,d:3.1}))).flat(),...Array.from({length:12},(_,i)=>i).filter(i=>i%3!==0).map(i=>({kind:"circle",x:4.5*cos(i*Math.PI/6),z:8+4.5*sin(i*Math.PI/6),r:1.1})),...[-19,20].flatMap(x=>[-1,1].map(s=>({kind:"box",x:x+s*1.6,z:-20.1,w:.8,d:.9})))],cameraOccluders,seats,lighting:{hemisphere:{sky:"#fff0d9",ground:"#566647",intensity:1.5},sun:{position:[-22,35,14],intensity:2.1}},stats:{triangles,meshPrimitives:j.meshes.length,drawCalls:j.meshes.reduce((n,m)=>n+m.primitives.length,0),vertices:j.accessors.filter((a,i)=>j.meshes.some(m=>m.primitives[0].attributes.POSITION===i)).reduce((n,a)=>n+a.count,0),indexed:true,bufferBytes:bytes,embeddedTextures:j.images.length,textureResolution:128},license:"Original procedural project geometry; no third-party assets"};
 // Roofs the scene may stop drawing (but still let cast shadows) while the explorer stands beneath them, so a
 // follow camera never looks at a roof instead of the explorer. Footprint = eave radius; materials = used by that roof,
 // its ceiling and rafters only (matched by material name: glTF loaders rewrite node names, not material names).
 manifest.cutaways=[{id:"temple-roof",materials:["Temple roof cedar","Temple ceiling cedar"],x:0,z:-13,r:7.6}];
 const json=JSON.stringify(j),pad=(4-json.length%4)%4,total=12+8+json.length+pad+8+bin.length,glb=new Uint8Array(total),dv=new DataView(glb.buffer);dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);dv.setUint32(12,json.length+pad,true);dv.setUint32(16,0x4e4f534a,true);for(let i=0;i<json.length;i++)glb[20+i]=json.charCodeAt(i);glb.fill(32,20+json.length,20+json.length+pad);let o=20+json.length+pad;dv.setUint32(o,bin.length,true);dv.setUint32(o+4,0x004e4942,true);glb.set(bin,o+8);
 return {glb,manifest,j,bin};
}
import {mkdirSync,writeFileSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
const {glb,manifest}=buildSanctuary();
const root=new URL('../../../assets/export/worlds/lemurian-sanctuary/',import.meta.url);
mkdirSync(root,{recursive:true});
writeFileSync(new URL('sanctuary.glb',root),glb);
writeFileSync(new URL('manifest.json',root),JSON.stringify(manifest,null,2)+'\n');
console.log(manifest.stats,glb.length+' GLB bytes');
