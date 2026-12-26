// What a walking clip really does, read off its feet: where in its cycle each leg swings forward, and how fast a sole
// travels back while it carries weight. Two walks can only be blended when their legs swing together.
import {AnimationMixer,Vector3,type AnimationClip,type Object3D} from 'three';
export type Gait={/** Share of the cycle at which the left foot is furthest forward. */phase:number;/** Metres a second, for the body as it was built. */pace:number};
/** From even samples of one cycle: how far the left foot is ahead of the right, and each sole's height and forward place. */
export function gaitOf(steps:readonly{left:[ahead:number,high:number];right:[ahead:number,high:number]}[],seconds:number):Gait{
 const n=steps.length;let c=0,s=0;steps.forEach((q,i)=>{const d=q.left[0]-q.right[0],a=i/n*Math.PI*2;c+=d*Math.cos(a);s+=d*Math.sin(a)});
 const speeds:number[]=[];for(const side of['left','right'] as const){const low=Math.min(...steps.map(q=>q[side][1]));for(let i=0;i<n;i++){const a=steps[i][side],b=steps[(i+1)%n][side];if(Math.max(a[1],b[1])<low+.022)speeds.push((a[0]-b[0])*n/seconds)}}
 speeds.sort((a,b)=>a-b);return{phase:((Math.atan2(s,c)/(Math.PI*2))%1+1)%1,pace:speeds.length?speeds[speeds.length>>1]:0};
}
const known=new WeakMap<AnimationClip,Gait>();
/** `spare` is a copy of the body that nobody sees; its pose is left changed. */
export function readGait(clip:AnimationClip,spare:()=>Object3D,samples=60):Gait{
 const old=known.get(clip);if(old)return old;const rig=spare(),mixer=new AnimationMixer(rig),act=mixer.clipAction(clip).play(),v=new Vector3(),root=new Vector3(),foot=(s:string)=>rig.getObjectByName(s+'ToeBase')??rig.getObjectByName(s+'Foot');
 const L=foot('Left'),R=foot('Right');if(!L||!R)return{phase:0,pace:0};const read=(o:Object3D):[number,number]=>{o.getWorldPosition(v).sub(root);return[v.z,v.y]},steps=[];
 for(let i=0;i<samples;i++){act.time=clip.duration*i/samples;mixer.update(0);rig.updateMatrixWorld(true);rig.getWorldPosition(root);steps.push({left:read(L),right:read(R)})}
 mixer.stopAllAction();mixer.uncacheRoot(rig);const g=gaitOf(steps,clip.duration);known.set(clip,g);return g;
}
