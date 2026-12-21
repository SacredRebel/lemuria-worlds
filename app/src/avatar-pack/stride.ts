import {Vector3,type AnimationAction,type AnimationMixer,type Bone,type Object3D} from 'three';

/** Ground speed (m/s at the shown size) at which a walk or run clip's feet do not slide: how far a foot sweeps, twice per cycle. */
export function strideSpeed(object: Object3D, mixer: AnimationMixer, action: AnimationAction | null, feet: Bone[]): number {
  if (!action || !feet.length) return 0;
  const { duration } = action.getClip(), at = new Vector3();
  let near = Infinity, far = -Infinity;
  mixer.stopAllAction(); action.reset().play();
  for (let i = 0; i < 16; i++) {
    mixer.setTime(duration * i / 16); object.updateMatrixWorld(true);
    const z = feet[0].getWorldPosition(at).z; near = Math.min(near, z); far = Math.max(far, z);
  }
  mixer.stopAllAction(); mixer.setTime(0);
  return 2 * (far - near) / duration;
}
