// Stock-only GLB animation authoring. No network, images, or personal data.
import {higherSelfClips} from './higher-self-motion.mjs';
const ID=[0,0,0,1];
const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const norm=q=>{const l=Math.hypot(...q);return q.map(x=>x/l)};
const inv=q=>[-q[0],-q[1],-q[2],q[3]];
const rot=(axis,a)=>[...axis.map(x=>x*Math.sin(a/2)),Math.cos(a/2)];
const vec=(q,v)=>mul(mul(q,[...v,0]),inv(q)).slice(0,3);
const align=n=>(n+3)&~3;
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
function decodeAscii(b){let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));if(/[^\x00-\x7f]/.test(s))throw Error('Expected ASCII stock metadata');return s}
export function readPilotGlb(bytes){
 const b=new Uint8Array(bytes),v=new DataView(b.buffer,b.byteOffset,b.byteLength);
 if(b.length<28||v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==b.length)throw Error('Invalid GLB');
 const j=v.getUint32(12,true),p=20+j;
 if(j%4||p+8>b.length||v.getUint32(16,true)!==0x4e4f534a||v.getUint32(p+4,true)!==0x004e4942||p+8+v.getUint32(p,true)!==b.length)throw Error('Invalid GLB chunks');
 const doc=JSON.parse(decodeAscii(b.subarray(20,p)).trim());
 if(doc.buffers?.length!==1||doc.buffers[0].uri||doc.buffers[0].byteLength> b.length-p-8)throw Error('Expected embedded buffer');
 return {doc,bin:b.slice(p+8,p+8+doc.buffers[0].byteLength)};
}

export const pilotClipNames=['Idle','Walk','Sit','Dance','Wave','Smile','Blink','Run','Meditation','Speak'];
export const conversationClipNames=['Gesture','Listen','HeartGreeting'];
export const higherSelfClipNames=[...pilotClipNames,...conversationClipNames];
export const loopingClipNames=higherSelfClips.filter(c=>c.loop).map(c=>c.name);
const add3=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const scale3=(a,s)=>a.map(x=>x*s);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const l=Math.hypot(...a);if(!(l>1e-9))throw Error('Degenerate stock rig axis');return a.map(x=>x/l)};
function fromTo(a,b){const c=cross(a,b),d=dot(a,b);if(d>1-1e-9)return ID;return norm([...c,1+d])}
const sideOf=n=>n.startsWith('Left')?1:n.startsWith('Right')?-1:0;
const core=['Spine','Spine1','Spine2','Neck','Head','LeftShoulder','RightShoulder','LeftArm','RightArm','LeftForeArm','RightForeArm','LeftHand','RightHand','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot','LeftToeBase','RightToeBase'];
const fingerBones=['Left','Right'].flatMap(s=>['Thumb','Index','Middle','Ring','Pinky'].flatMap(f=>[1,2,3].map(j=>s+'Hand'+f+j)));
export const animatedBoneNames=[...core,...fingerBones];
export function buildHumanPilot(bytes){
 const {doc:d,bin}=readPilotGlb(bytes);
 if(d.animations?.length||d.skins?.length!==1||d.skins[0].joints.length!==80||d.meshes?.length!==1||d.nodes?.length!==82)throw Error('Unsupported stock rig');
 const index=Object.fromEntries(d.nodes.map((n,i)=>[n.name,i])),meshNode=d.nodes.findIndex(n=>n.mesh===0&&n.skin===0),names=d.meshes[0].extras?.targetNames;
 if(meshNode<0||names?.length!==67||!['eyeBlinkLeft','eyeBlinkRight','mouthSmileLeft','mouthSmileRight','jawOpen'].every(n=>names.includes(n)))throw Error('Missing stock face targets');
 if(['Hips',...animatedBoneNames].some(n=>index[n]===undefined||!d.skins[0].joints.includes(index[n])))throw Error('Missing stock joints');
 const parents=new Map();d.nodes.forEach((n,i)=>(n.children??[]).forEach(c=>parents.set(c,i)));
 const restRot=i=>d.nodes[i].rotation??ID;
 const world=i=>i===undefined?ID:norm(mul(world(parents.get(i)),restRot(i)));
 const scaleOf=i=>i===undefined?1:scaleOf(parents.get(i))*(d.nodes[i].scale?.[0]??1);
 const pos=i=>i===undefined?[0,0,0]:add3(pos(parents.get(i)),vec(world(parents.get(i)),scale3(d.nodes[i].translation??[0,0,0],scaleOf(parents.get(i)))));
 const restDir=n=>{const i=index[n],c=d.nodes[i].children?.[0];return unit(c===undefined?vec(world(parents.get(i)),d.nodes[i].translation??[0,1,0]):vec(world(i),d.nodes[c].translation??[0,1,0]))};
 // Rig-derived axes so motion transfers to both stock bodies without hand-tuned per-character constants.
 const axes={};
 for(const [s,side] of [['Left',1],['Right',-1]]){
  const arm=restDir(s+'Arm'),fore=restDir(s+'ForeArm'),hand=restDir(s+'Hand');
  const knuckle=unit(add3(pos(index[s+'HandPinky1']),scale3(pos(index[s+'HandIndex1']),-1)));
  const palm=scale3(unit(cross(hand,knuckle)),side);
  const target=unit([side*Math.sin(.02),-Math.cos(.02),0.015]);
  axes[s]={side,armBase:fromTo(arm,target),elbow:unit(cross(fore,[0,0,1])),wrist:unit(cross(hand,palm)),curl:knuckle,palm,thumb:unit(cross(restDir(s+'HandThumb1'),palm))};
 }
 const resolve=(bone,spec,current)=>{
  if(Array.isArray(spec))return spec;
  const s=sideOf(bone),a=axes[s>0?'Left':'Right'];
  switch(spec){
   case 'X':return [1,0,0];case 'Y':return [0,1,0];case 'Z':return [0,0,1];
   case 'fwd':return [-1,0,0];
   case 'out':if(!s)throw Error('out needs a side');return [0,0,s];
   case 'twist':if(!s)throw Error('twist needs a side');return scale3(current,-s);
   case 'elbow':return a.elbow;
   case 'wrist':return scale3(a.wrist,-1);
   case 'curl':return scale3(a.curl,s);
   case 'thumb':return a.thumb;
   default:throw Error('Unknown motion axis '+spec);
  }
 };
 function localPose(bone,deltas){
  const i=index[bone],p=world(parents.get(i));
  let q=bone.endsWith('Arm')&&!bone.endsWith('ForeArm')?axes[sideOf(bone)>0?'Left':'Right'].armBase:ID;
  const dir0=bone.endsWith('ToeBase')?[0,0,1]:restDir(bone);
  for(const [spec,angle] of deltas??[]){if(!Number.isFinite(angle))throw Error('Non-finite motion angle');if(!angle)continue;const axis=resolve(bone,spec,vec(q,dir0));q=norm(mul(rot(unit(axis),angle),q))}
  const local=norm(mul(mul(mul(inv(p),q),p),restRot(i)));
  return local[3]<0?local.map(x=>-x):local;
 }
 const chunks=[bin];let offset=align(bin.length);if(offset>bin.length)chunks.push(new Uint8Array(offset-bin.length));
 const shared=new Map();
 function accessor(values,type,count,min,max){
  const f=new Float32Array(values.length);values.forEach((x,i)=>{if(!Number.isFinite(x))throw Error('Non-finite animation');f[i]=x});
  const key=type+':'+count+':'+Array.from(new Uint32Array(f.buffer)).join(',');
  if(shared.has(key))return shared.get(key);
  const b=new Uint8Array(f.buffer);const bv=d.bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length})-1;chunks.push(b);offset+=b.length;
  const id=d.accessors.push({bufferView:bv,componentType:5126,count,type,...(min?{min,max}:{})})-1;shared.set(key,id);return id;
 }
 const constInput=()=>accessor([0,1/30],'SCALAR',2,[0],[1/30]);
 const rest=d.nodes[index.Hips].translation??[0,0,0];
 const clips=[];
 for(const c of higherSelfClips){
  const n=Math.max(2,Math.round(c.duration*c.fps)+1),times=Array.from({length:n},(_,i)=>+(c.duration*i/(n-1)).toFixed(6));
  const input=accessor(times,'SCALAR',n,[times[0]],[times[n-1]]),samplers=[],channels=[];
  const poses=times.map(t=>c.pose(t));
  function channel(node,path,rows,type){
   const flat=rows.flat(),width=rows[0].length,constant=rows.every(r=>r.every((x,j)=>Math.abs(x-rows[0][j])<1e-7));
   const out=constant?accessor([...rows[0],...rows[0]],type,2*(type==='SCALAR'?width:1)):accessor(flat,type,type==='SCALAR'?flat.length:rows.length);
   const sampler=samplers.push({input:constant?constInput():input,output:out,interpolation:'LINEAR'})-1;channels.push({sampler,target:{node,path}});
  }
  for(const bone of animatedBoneNames)channel(index[bone],'rotation',poses.map(p=>localPose(bone,p[bone])),'VEC4');
  if(c.hip)channel(index.Hips,'translation',times.map(t=>{const h=c.hip(t);return [rest[0]+100*h.fwd,rest[1]+100*h.up,rest[2]-100*h.left]}),'VEC3');
  else channel(index.Hips,'translation',[[...rest]],'VEC3');
  const faces=times.map(t=>c.face?.(t)??{});
  for(const f of faces)for(const [k,w] of Object.entries(f))if(!names.includes(k)||!(w>=0&&w<=1))throw Error('Invalid face weight '+k);
  channel(meshNode,'weights',faces.map(f=>names.map(k=>Math.round((f[k]??0)*1e4)/1e4)),'SCALAR');
  clips.push({name:c.name,samplers,channels,extras:{loop:c.loop}});
 }
 if(clips.map(c=>c.name).join()!==higherSelfClipNames.join())throw Error('Clip order changed');
 d.animations=clips;for(const m of d.materials??[]){if(m.pbrMetallicRoughness)m.pbrMetallicRoughness.metallicFactor=0}d.buffers[0].byteLength=offset;d.asset.copyright='Copyright (c) 2020 Microsoft; MIT';d.asset.extras={...d.asset.extras,rocketboxLicense:"MIT License\n\nCopyright (c) 2020 Microsoft\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the \"Software\"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.\n",lemuriaPilot:'Stock human; original keyframed in-place Higher Self motion v5; no likeness or motion capture claim'};
 if(d.accessors.length>512)throw Error('Avatar accessor budget exceeded: '+d.accessors.length);
 const json=JSON.stringify(d);if(/[^\x00-\x7f]/.test(json))throw Error('Non-ASCII metadata');
 const jl=align(json.length),total=28+jl+offset,out=new Uint8Array(total),v=new DataView(out.buffer);
 v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,total,true);v.setUint32(12,jl,true);v.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+jl);for(let i=0;i<json.length;i++)out[20+i]=json.charCodeAt(i);v.setUint32(20+jl,offset,true);v.setUint32(24+jl,0x004e4942,true);let at=28+jl;for(const b of chunks){out.set(b,at);at+=b.length}return out;
}

