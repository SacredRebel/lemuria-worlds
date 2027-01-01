// A Rocketbox body as Microsoft names its bones ("Bip01 L Thigh", or "Bip01_L_Thigh" once a loader has read it), in the kit's words.
import type {Object3D} from 'three';
const PART:Record<string,string>={Clavicle:'Shoulder',UpperArm:'Arm',Forearm:'ForeArm',Hand:'Hand',Thigh:'UpLeg',Calf:'Leg',Foot:'Foot',Toe0:'ToeBase'},FINGER=['Thumb','Index','Middle','Ring','Pinky'];
export function boneName(name:string):string|undefined{
 const n=name.replace(/^Bip01[ _]/,'').replace(/ /g,'_');if(n===name)return undefined;if(n==='Pelvis')return'Hips';if(/^(Spine[12]?|Neck|Head)$/.test(n))return n;
 const m=/^([LR])_(.+)$/.exec(n);if(!m)return undefined;const side=m[1]==='L'?'Left':'Right',f=/^Finger([0-4])([12])?$/.exec(m[2]);
 return f?`${side}Hand${FINGER[+f[1]]}${+(f[2]??0)+1}`:PART[m[2]]&&side+PART[m[2]];
}
/** Gives a body of its own those names. What is not one of them (eyes, lips) keeps its name. */
export const nameBones=(body:Object3D)=>{body.traverse(o=>{const n=boneName(o.name);if(n)o.name=n});return body};
