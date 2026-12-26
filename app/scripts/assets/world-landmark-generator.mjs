// copied from playground-app@53bf145996a7ff2b6dd6574c32231d8b2b1644ac (scripts/world-landmark-generator.mjs); output paths moved to assets/export
// Original Lemuria scenic landmark meshes. Coordinates are metres, Y up.
// Pure, deterministic generator, usable in Node or browser. No third-party assets.
import {detailedBox} from './physical-detail-geometry.mjs';
export const worldIds=['lemurian-sanctuary','living-gardens','water-sanctuary','house-of-wisdom','community-circle','black-mountain-ranch','future-earth'];
const mats={
 ivory:[[.78,.67,.49],0,.82],sand:[[.52,.35,.19],0,.91],gold:[[.65,.40,.13],.55,.38],
 cedar:[[.27,.12,.045],0,.78],sage:[[.16,.28,.09],0,.93],leaf:[[.075,.25,.10],0,.9],
 water:[[.045,.36,.32],.08,.19],soil:[[.18,.10,.04],0,.97],glass:[[.045,.16,.21],.28,.25],
 bloom:[[.75,.36,.30],0,.8]
};
export function buildLandmark(id){
 if(!worldIds.includes(id))throw Error('Unknown world');
 const parts={};let ox=0,oz=0;
 function tri(k,a,b,c){const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);if(l<1e-9)return;const q=parts[k]??(parts[k]={p:[],n:[],colors:[]});const shade=.91+.09*Math.sin((a[0]+b[1]+c[2])*23.7)**2;for(const p of [a,b,c]){q.p.push(p[0]+ox,p[1],p[2]+oz);q.n.push(...n.map(x=>x/l));q.colors.push(shade,shade,shade)}}
 function quad(k,a,b,c,d){tri(k,a,b,c);tri(k,a,c,d)}
 function box(k,x,y,z,w,h,d,angle=0){const cs=Math.cos(angle),sn=Math.sin(angle),p=(a,b,c)=>[x+a*cs-c*sn,y+b,z+a*sn+c*cs];if((k==='sand'||k==='ivory'||k==='cedar')&&Math.min(w,h,d)>=.1){const r=Math.min(k==='cedar'?.008:.018,w*.08,h*.08,d*.08);for(const t of detailedBox(w,h,d,r))tri(k,...t.map(v=>p(...v)));return;}const a=p(-w/2,-h/2,-d/2),b=p(w/2,-h/2,-d/2),c=p(w/2,h/2,-d/2),e=p(-w/2,h/2,-d/2),f=p(-w/2,-h/2,d/2),g=p(w/2,-h/2,d/2),i=p(w/2,h/2,d/2),j=p(-w/2,h/2,d/2);quad(k,b,a,e,c);quad(k,f,g,i,j);quad(k,a,f,j,e);quad(k,g,b,c,i);quad(k,e,j,i,c);quad(k,a,b,g,f)}
 function lathe(k,x,z,profile,n=20,sx=1,sz=1){for(let i=0;i<n;i++){const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;for(let j=0;j<profile.length-1;j++){const [r,y]=profile[j],[s,h]=profile[j+1],p=(R,Y,t)=>[x+R*Math.cos(t)*sx,Y,z+R*Math.sin(t)*sz];quad(k,p(r,y,a),p(s,h,a),p(s,h,b),p(r,y,b))}}}
 function disk(k,x,z,r,y,h=.08){lathe(k,x,z,[[0,y],[r,y],[r,y+h],[0,y+h]],32)}
 function ring(k,x,z,r,w,y,h=.12){lathe(k,x,z,[[r-w,y],[r,y],[r,y+h],[r-w,y+h],[r-w,y]],32)}
 function column(x,z,h){lathe('sand',x,z,[[.30,.20],[.30,.31],[.22,.40],[.22,.50]],16);lathe('ivory',x,z,[[.18,.50],[.16,h-.25],[.24,h-.12],[.25,h]],16);ring('gold',x,z,.245,.045,h-.18,.06)}
 function crown(x,z,y,s){lathe('leaf',x,z,[[0,y-.45*s],[.7*s,y-.3*s],[s,y+.2*s],[.72*s,y+.65*s],[0,y+.95*s]],10);lathe('sage',x+.35*s,z-.2*s,[[0,y],[.52*s,y+.1*s],[.38*s,y+.55*s],[0,y+.75*s]],9)}
 function tree(x,z,s=1){lathe('cedar',x,z,[[.19*s,.1],[.12*s,1.4*s],[.07*s,2.2*s]],9);crown(x,z,2.1*s,s)}
 function planter(x,z,w=1.2,d=1.2){box('sand',x,.24,z,w,.44,d);box('soil',x,.48,z,w*.88,.05,d*.88);for(let j=0;j<4;j++){const a=j*Math.PI/2,xx=x+Math.cos(a)*w*.21,zz=z+Math.sin(a)*d*.21;lathe('sage',xx,zz,[[0,.5],[.19,.65],[.1,.95],[0,1.1]],7);if(j%2===0)lathe('bloom',xx,zz,[[0,1.05],[.14,1.12],[.07,1.22],[0,1.24]],7)}}
 function basin(x,z,r,y){disk('sand',x,z,r,y,.19);disk('water',x,z,r-.18,y+.20,.025);ring('ivory',x,z,r,.18,y+.14,.18)}
 function lantern(x,z){lathe('gold',x,z,[[.17,.2],[.09,.3],[.07,1.12],[.14,1.2]],9);lathe('gold',x,z,[[.19,1.48],[.08,1.62],[0,1.68]],9);lathe('ivory',x,z,[[.13,1.2],[.15,1.32],[.13,1.48]],9)}
 function rotunda(){disk('sand',0,0,3.15,0,.18);disk('ivory',0,0,2.95,.18,.12);for(let i=0;i<8;i++){const a=i*Math.PI/4;column(2.35*Math.cos(a),2.35*Math.sin(a),3.1)}ring('ivory',0,0,2.72,.62,3.08,.30);ring('gold',0,0,2.76,.10,3.38,.10);lathe('ivory',0,0,[[2.65,3.48],[2.0,3.82],[1.12,4.28],[.2,4.58],[0,4.7]],32);basin(0,0,.93,.3);for(const x of [-3.05,3.05])planter(x,2.5,.75,.75)}
 function garden(){box('sand',0,.10,0,6.4,.2,5.4);for(const x of [-2.55,2.55])for(const z of [-2,0,2])box('cedar',x,1.68,z,.17,3.1,.17);for(const x of [-2.55,2.55])box('cedar',x,3.2,0,.23,.23,4.8);for(let i=0;i<9;i++)box('cedar',0,3.36,-2.2+i*.55,5.6,.14,.12);for(const x of [-1.8,0,1.8]){planter(x,-1.2,1.3,1.35);planter(x,1.1,1.3,1.35)}tree(-3,2.5,.65);tree(3,-2.5,.7)}
 function water(){basin(0,0,3.2,0);lathe('sand',0,0,[[.75,.2],[.45,.45],[.30,1.4],[.45,1.55]],20);basin(0,0,1.3,1.45);lathe('ivory',0,0,[[.22,1.7],[.13,2.2],[.26,2.35],[.15,2.48],[0,2.6]],20);for(let i=0;i<12;i++){const a=i*Math.PI/6;const x=2.65*Math.cos(a),z=2.65*Math.sin(a);lathe('sage',x,z,[[0,.25],[.17,.52],[.10,.82],[0,1.08]],7)}for(const x of [-2.8,2.8])tree(x,-2.8,.8)}
 function wisdom(){box('sand',0,.1,0,6.5,.2,4.5);for(const x of [-2.55,2.55])for(const z of [-1.7,1.7])column(x,z,2.8);box('ivory',0,2.9,0,6.05,.28,4.1);box('gold',0,3.08,0,6.1,.06,4.12);box('cedar',0,3.2,0,5.5,.19,3.7);for(const z of [-1.2,1.2]){box('cedar',0,.75,z,2.8,.13,.65);for(const x of [-1.1,1.1])box('sand',x,.45,z,.22,.58,.45)}for(const x of [-3,3])lantern(x,2.05)}
 function community(){disk('sand',0,0,3.3,0,.16);disk('ivory',0,0,2.85,.16,.1);for(let i=0;i<10;i++){const a=i*Math.PI/5,x=2.47*Math.cos(a),z=2.47*Math.sin(a);box('sand',x,.43,z,1.15,.33,.55,Math.PI/2-a);box('cedar',x,.65,z,1.19,.12,.60,Math.PI/2-a)}disk('ivory',0,0,.65,.26,.25);ring('gold',0,0,.6,.09,.51,.07);for(let i=0;i<4;i++){const a=(i+.5)*Math.PI/2;lantern(3.05*Math.cos(a),3.05*Math.sin(a))}}
 function ranch(){box('sand',0,.12,0,5.7,.24,4.4);box('ivory',0,1.42,0,4.5,2.35,3.4);box('cedar',0,1.2,1.72,.86,2,.08);for(const x of [-1.35,1.35])box('glass',x,1.6,1.74,.78,.8,.09);const a=[-2.65,2.6,-2.1],b=[2.65,2.6,-2.1],c=[0,3.62,-2.1],d=[-2.65,2.6,2.1],e=[2.65,2.6,2.1],f=[0,3.62,2.1];quad('cedar',a,d,f,c);quad('cedar',c,f,e,b);tri('ivory',a,c,b);tri('ivory',d,e,f);tree(-3.05,-2.5,.85);tree(3.05,-2.5,.75);planter(-2.7,1.6,.7,.8);planter(2.7,1.6,.7,.8)}
 function future(){disk('sand',0,0,3.1,0,.18);for(let i=0;i<6;i++){const a=i*Math.PI/3;column(2.35*Math.cos(a),2.35*Math.sin(a),2.75)}ring('gold',0,0,2.8,.23,2.7,.10);lathe('ivory',0,0,[[2.8,2.81],[2.3,3.24],[1.4,3.66],[.65,3.8],[0,3.84]],32);for(let i=0;i<8;i++){const a=i*Math.PI/4;box('glass',1.9*Math.cos(a),3.24,1.9*Math.sin(a),.9,.08,.65,-a)}basin(0,0,1,.18);for(const x of [-3.1,3.1])planter(x,1.65,.8,.85)}
 const builders=[rotunda,garden,water,wisdom,community,ranch,future];
 // All new geometry is exterior scenery: min |x| > 33, outside every navigation envelope.
 for(const side of [-1,1]){ox=side*39;oz=side===1?9:-13;builders[worldIds.indexOf(id)]()}
 return parts;
}
export function landmarkGlb(id){
 const parts=buildLandmark(id),j={asset:{version:'2.0',generator:'Lemuria original scenic landmark v1',extras:{world:id,provenance:'original procedural concept exterior scenery'}},scene:0,scenes:[{nodes:[0]}],nodes:[{name:id+'-landmarks',mesh:0}],meshes:[{primitives:[]}],materials:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}]},chunks=[];let length=0,triangles=0;
 function acc(a,bounds=false){const f=new Float32Array(a),b=new Uint8Array(f.buffer),view=j.bufferViews.push({buffer:0,byteOffset:length,byteLength:b.length,target:34962})-1;length+=b.length;chunks.push(b);const v={bufferView:view,componentType:5126,count:a.length/3,type:'VEC3'};if(bounds){v.min=[Infinity,Infinity,Infinity];v.max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<f.length;i++){v.min[i%3]=Math.min(v.min[i%3],f[i]);v.max[i%3]=Math.max(v.max[i%3],f[i])}}return j.accessors.push(v)-1}
 for(const [k,q] of Object.entries(parts)){if(q.p.length!==q.n.length||q.p.length!==q.colors.length)throw Error('attribute size');for(let i=0;i<q.p.length;i+=3)if(Math.abs(q.p[i])<=33||!q.p.slice(i,i+3).every(Number.isFinite))throw Error('outside envelope invariant');const [color,metallicFactor,roughnessFactor]=mats[k];const m=j.materials.push({name:k,pbrMetallicRoughness:{baseColorFactor:[...color,1],metallicFactor,roughnessFactor},doubleSided:true})-1;j.meshes[0].primitives.push({attributes:{POSITION:acc(q.p,true),NORMAL:acc(q.n),COLOR_0:acc(q.colors)},material:m});triangles+=q.p.length/9}
 j.buffers[0].byteLength=length;const json=JSON.stringify(j),n=(json.length+3)&~3,b=new Uint8Array(28+n+length),v=new DataView(b.buffer);v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,b.length,true);v.setUint32(12,n,true);v.setUint32(16,0x4e4f534a,true);b.fill(32,20,20+n);for(let i=0;i<json.length;i++)b[20+i]=json.charCodeAt(i);v.setUint32(20+n,length,true);v.setUint32(24+n,0x004e4942,true);let at=28+n;for(const chunk of chunks){b.set(chunk,at);at+=chunk.length}if(triangles>18000||b.length>2200000)throw Error('landmark budget');return {bytes:b,triangles,drawCalls:j.materials.length};
}
