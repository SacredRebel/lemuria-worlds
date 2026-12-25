import {useProgress} from '@react-three/drei';
/** For a world that keeps no count of its own: nothing is on its way any more. */
export const nothingComing=()=>!useProgress.getState().active;
