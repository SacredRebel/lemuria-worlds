// small changes to a move of ours, on the world turns of its bones
import * as T from 'three';import {AT,COUNT,BONES} from '../../../src/movement/bones.mjs';
const X=new T.Vector3(1,0,0),Z=new T.Vector3(0,0,1),R=Math.PI/180;
export function turn(m,bones,ax,deg){const q=new T.Quaternion(),k=new T.Quaternion().setFromAxisAngle(ax,deg*R),t=m.move?m.move.turns:m.turns,n=t.length/4/COUNT;for(let f=0;f<n;f++)for(const b of bones){const i=(f*COUNT+b)*4;q.fromArray(t,i).premultiply(k).toArray(t,i)}}
const arm=s=>BONES.map((n,i)=>new RegExp('^'+s+'(Arm|ForeArm|Hand)').test(n)?i:-1).filter(i=>i>=0),trunk=[['Hips',.4],['Spine',.7],['Spine1',.9],['Spine2',1]];
/** lean: degrees forward; head: how much of it the head goes along with; arms: how far they hang out more */
export function shape(m,{lean=0,head=.35,out=0,elbow=0,armPitch=0}={}){for(const[b,w]of trunk)turn(m,[AT[b]],X,lean*w);turn(m,[AT.Neck],X,lean*(.5+head/2));turn(m,[AT.Head],X,lean*head);for(const s of['Left','Right']){const A=arm(s),k=s==='Left'?1:-1;turn(m,[...A,AT[s+'Shoulder']].filter(b=>b!==AT[s+'Shoulder']),X,lean*.6+armPitch);turn(m,A,Z,k*out);if(elbow)turn(m,A.filter(b=>b!==AT[s+'Arm']),X,-elbow)}return m}
