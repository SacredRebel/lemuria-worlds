/** Whether the eye is inside a body standing at `m`. Going out again takes a little more room, so nobody flickers on the edge. */
export const inEye=(eye:{x:number;y:number;z:number},m:{x:number;y:number;z:number},was=false)=>Math.hypot(eye.x-m.x,eye.z-m.z)<(was?.7:.55)&&eye.y>m.y-.2&&eye.y<m.y+2.2;
