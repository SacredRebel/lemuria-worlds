// ecctrl 1.0.92 ships a type file that re-exports its raw source, which then type-checks against its own nested
// @types/three. tsconfig maps 'ecctrl' here so the app sees only the parts it uses; Vite still loads the real package.
import type {ForwardRefExoticComponent,ReactNode,RefAttributes} from 'react';
import type {RapierRigidBody,RigidBodyProps} from '@react-three/rapier';

export interface CustomEcctrlRigidBody extends RapierRigidBody{rotateCamera?:(x:number,y:number)=>void;rotateCharacterOnY?:(rad:number)=>void}
export interface EcctrlProps extends RigidBodyProps{
 children?:ReactNode;debug?:boolean;capsuleHalfHeight?:number;capsuleRadius?:number;floatHeight?:number;characterInitDir?:number;
 followLight?:boolean;disableControl?:boolean;disableFollowCam?:boolean;camInitDis?:number;camMaxDis?:number;camMinDis?:number;
 camMoveSpeed?:number;camZoomSpeed?:number;camCollision?:boolean;maxVelLimit?:number;turnVelMultiplier?:number;turnSpeed?:number;
 sprintMult?:number;jumpVel?:number;jumpForceToGroundMult?:number;slopJumpMult?:number;sprintJumpMult?:number;airDragMultiplier?:number;
 dragDampingC?:number;accDeltaTime?:number;rejectVelMult?:number;moveImpulsePointY?:number;camFollowMult?:number;camLerpMult?:number;
 fallingGravityScale?:number;fallingMaxVel?:number;wakeUpDelay?:number;autoBalance?:boolean;animated?:boolean;mode?:string;
 [key:string]:unknown;
}
declare const Ecctrl:ForwardRefExoticComponent<EcctrlProps&RefAttributes<CustomEcctrlRigidBody>>;
export default Ecctrl;
type JoystickState={setJoystick:(dis:number,ang:number,run:boolean)=>void;resetJoystick:()=>void;pressButton1:()=>void;releaseAllButtons:()=>void};
export declare const useJoystickControls:{getState:()=>JoystickState}&(<T>(select:(s:JoystickState)=>T)=>T);
