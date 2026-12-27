// copied from playground-app@53bf145996a7ff2b6dd6574c32231d8b2b1644ac (scripts/build-world-detail.mjs); output paths moved to assets/export
// Original authored detail layers; no replacement of the six base models or sanctuary kit.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {detailedBox} from './physical-detail-geometry.mjs';
export function buildWorldDetail(id,c){
 const groups={terrain:[],accent:[],stone:[],gold:[],leaf:[],bark:[]};
 function tri(k,a,b,d){groups[k].push(...a,...b,...d)}
 function quad(k,a,b,d,e){tri(k,a,b,d);tri(k,a,d,e)}
 function box(k,x,y,z,w,h,d){if(k==='stone'&&h>=.15&&Math.min(w,d)>.2){for(const t of detailedBox(w,h,d,.035))tri(k,...t.map(p=>[p[0]+x,p[1]+y,p[2]+z]));return;}const a=[x-w/2,y-h/2,z-d/2],b=[x+w/2,y-h/2,z-d/2],c=[x+w/2,y+h/2,z-d/2],e=[x-w/2,y+h/2,z-d/2],f=[x-w/2,y-h/2,z+d/2],g=[x+w/2,y-h/2,z+d/2],i=[x+w/2,y+h/2,z+d/2],j=[x-w/2,y+h/2,z+d/2];quad(k,b,a,e,c);quad(k,f,g,i,j);quad(k,a,f,j,e);quad(k,g,b,c,i);quad(k,e,j,i,c);quad(k,a,b,g,f)}
 function ring(k,x,z,r,w,y){for(let i=0;i<48;i++){const a=i*Math.PI/24,b=(i+1)*Math.PI/24;quad(k,[x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x+Math.cos(b)*r,y,z+Math.sin(b)*r],[x+Math.cos(b)*(r-w),y,z+Math.sin(b)*(r-w)],[x+Math.cos(a)*(r-w),y,z+Math.sin(a)*(r-w)])}}
 function mound(k,x,z,w,d,h){const n=12;for(let i=0;i<n;i++){const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;const p=[x+Math.cos(a)*w/2,.055,z+Math.sin(a)*d/2],q=[x+Math.cos(b)*w/2,.055,z+Math.sin(b)*d/2],shoulder=t=>.28+.035*Math.cos(t*3+x*.37+z*.19),elevation=t=>h*(.78+.045*Math.cos(t*2+x*.17)),p2=[x+Math.cos(a)*w*shoulder(a),elevation(a),z+Math.sin(a)*d*shoulder(a)],q2=[x+Math.cos(b)*w*shoulder(b),elevation(b),z+Math.sin(b)*d*shoulder(b)];quad(k,q,p,p2,q2);tri(k,q2,p2,[x,h,z])}}
 // All raised detail stays outside the 32 m collision envelope. No new player-height geometry inside.
 for(const side of [-1,1])for(let i=0;i<9;i++){const z=-28+i*7;const h=c.height*(.65+.35*Math.cos(i*1.8+side));mound('terrain',side*36.5,z,7,8,h);
  if(c.style==='wetland'){box('accent',side*36.3,.075,z,4.8,.03,4.2);for(let j=0;j<4;j++)box('leaf',side*(34.6+j*.35),.38,z+1.5,.08,.72,.08)}
  else if(c.style==='stone'){box('stone',side*35.7,.27,z,3.3,.45,4.3);box('accent',side*35.7,.53,z,2.8,.1,3.8)}
  else {for(let j=0;j<3;j++){const x=side*(34.7+j*.7), zz=z+(j-1)*1.6;mound(j===1?'accent':'leaf',x,zz,1.15,1.45,h+.35+(j%2)*.2)}if(c.style==='orchard'||c.style==='windbreak'){box('bark',side*37.8,h+.43,z,.16,.8,.16);mound('leaf',side*37.8,z,1.9,2.1,h+1.8)}}
 }
 // Flush, walkable inlays at existing stations and gathering zones. No collider changes.
 ring('stone',c.point.x,c.point.z,.85,.24,.062);ring('gold',c.point.x,c.point.z,.52,.075,.064);
 for(const k of [-1,1]){box('gold',c.gathering.x+k*1.42,.045,c.gathering.z,.06,.015,2.9);box('gold',c.gathering.x,.045,c.gathering.z+k*1.42,2.9,.015,.06)}
 const colors={terrain:c.terrain,accent:c.accent,stone:[.65,.48,.29],gold:[.72,.49,.12],leaf:[.12,.30,.10],bark:[.29,.14,.055]};
 const j={asset:{version:"2.0",generator:"Lemuria original world detail v1",extras:{world:id,provenance:"original authored concept detail; no external assets or geographic claims"}},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}],materials:[]};
 const chunks=[];let length=0,triangles=0;
 function acc(a,minmax=false){const f=new Float32Array(a),bytes=new Uint8Array(f.buffer);const view=j.bufferViews.push({buffer:0,byteOffset:length,byteLength:bytes.length,target:34962})-1;length+=bytes.length;chunks.push(bytes);const v={bufferView:view,componentType:5126,count:a.length/3,type:"VEC3"};if(minmax){v.min=[Infinity,Infinity,Infinity];v.max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.length;i++){v.min[i%3]=Math.min(v.min[i%3],f[i]);v.max[i%3]=Math.max(v.max[i%3],f[i])}}return j.accessors.push(v)-1}
 const primitives=[];
 for(const [k,a] of Object.entries(groups)){if(!a.length)continue;const n=[];for(let i=0;i<a.length;i+=9){const u=[a[i+3]-a[i],a[i+4]-a[i+1],a[i+5]-a[i+2]],v=[a[i+6]-a[i],a[i+7]-a[i+1],a[i+8]-a[i+2]],w=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...w);if(!(l>0))throw Error("degenerate face");for(let t=0;t<3;t++)n.push(...w.map(x=>x/l))}const material=j.materials.push({name:k,pbrMetallicRoughness:{baseColorFactor:[...colors[k],1],metallicFactor:k==="gold"?.2:0,roughnessFactor:k==="accent"&&c.style==="wetland"?.22:.85},doubleSided:true})-1;primitives.push({attributes:{POSITION:acc(a,true),NORMAL:acc(n)},material});triangles+=a.length/9}
 j.meshes.push({name:id+"-landscape-detail",primitives});j.nodes.push({name:id+"-landscape-detail",mesh:0});j.scenes[0].nodes.push(0);j.buffers[0].byteLength=length;
 const js=JSON.stringify(j),n=(js.length+3)&~3,bytes=new Uint8Array(28+n+length),d=new DataView(bytes.buffer);d.setUint32(0,0x46546c67,true);d.setUint32(4,2,true);d.setUint32(8,bytes.length,true);d.setUint32(12,n,true);d.setUint32(16,0x4e4f534a,true);bytes.fill(32,20,20+n);for(let i=0;i<js.length;i++)bytes[20+i]=js.charCodeAt(i);d.setUint32(20+n,length,true);d.setUint32(24+n,0x004e4942,true);let at=28+n;for(const v of chunks){bytes.set(v,at);at+=v.length}if(triangles>5000||bytes.length>500000)throw Error("detail budget exceeded");return{bytes,triangles,drawCalls:primitives.length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const config=JSON.parse(readFileSync(new URL('../../src/worlds/seven-worlds/data/world-detail.v1.json',import.meta.url),'utf8'));const root=new URL('../../../assets/export/worlds/detail/',import.meta.url);mkdirSync(root,{recursive:true});for(const [id,c] of Object.entries(config)){const d=buildWorldDetail(id,c);const path=new URL(id+'.glb',root);if(process.argv.includes('--check')){if(!Buffer.from(d.bytes).equals(readFileSync(path)))throw Error('Non-reproducible detail: '+id)}else writeFileSync(path,d.bytes);console.log(id,d.triangles,d.drawCalls,d.bytes.length)}}
