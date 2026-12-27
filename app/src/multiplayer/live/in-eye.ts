/** Whether the eye (where it is in the world, not in its rig) is inside a body standing at `m`, or so close that its face would fill the picture. Going out again takes a little more room, so nobody flickers on the edge. */
export const inEye=(eye:{x:number;y:number;z:number},m:{x:number;y:number;z:number},was=false)=>Math.hypot(eye.x-m.x,eye.z-m.z)<(was?.95:.8)&&eye.y>m.y-.2&&eye.y<m.y+2.2;
