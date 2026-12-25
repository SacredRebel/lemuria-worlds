// The named moves every page can ask of a body (Idle, Walk, Sit, Wave ...), made for Lemuria's people from the captured moves.
import type {AnimationClip,Object3D} from 'three';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {loadKitClips,type KitMove} from './motion-kit';
import type {Sex} from './people';
/** page name -> captured move. A heart greeting has no capture: a warm nod stands in for it. */
export const PILOT_MOVES={Idle:'idle',Walk:'walk',Run:'jog',Sit:'sit',Dance:'dance1',Wave:'wave',Speak:'talkWarm',Gesture:'talkLively',Listen:'listen',HeartGreeting:'nod'} as const satisfies Record<string,KitMove>;
export async function pilotClipsFor(scene:Object3D,sex:Sex):Promise<AnimationClip[]>{
 try{const made=await loadKitClips(clone(scene),sex,Object.values(PILOT_MOVES),scene);return Object.entries(PILOT_MOVES).flatMap(([name,m])=>{const c=made[m]?.clone();if(!c)return[];c.name=name;return[c]})}
 catch(e){console.warn('The captured moves did not load; the body stands still.',e);return[]}
}
