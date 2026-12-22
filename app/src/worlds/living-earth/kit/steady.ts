// Which legs carry the body outdoors. The physics walker (ecctrl) floats on a spring that pushes once a frame, so
// the fewer the frames, the deeper the body sags. Measured (scripts/walker-check.mjs on the build before this): right at
// 20 frames a second and up, a slow jog at 15, creeping when it should stop at 12, no sprint or jump at 8. The land walker (movement.ts) steps in sixtieths of a second whatever the frame rate, so it
// carries the body until the device has shown it draws fast enough, and again whenever it stops doing so.
/** Frames longer than SLOW count against the physics walker, frames shorter than FAST count for it (seconds). */
export const SLOW=1/18,FAST=1/22;
/** How long the frames must have been fast, or slow, before the legs change (seconds). */
const PROVE=1.5,GIVE_UP=.5;
export class Steady{
 /** True while the device draws fast enough for the physics walker. */
 fast=false;
 private run=0;
 /** Call once per drawn frame with its real length. `ready`: a good moment to go over to physics (feet on the ground). */
 frame(raw:number,ready=true):boolean{
  const dt=Math.min(Math.max(raw,0),.25),slow=raw>SLOW,quick=raw<FAST;
  if(this.fast){this.run=slow?this.run+dt:quick?Math.max(0,this.run-dt):this.run;if(this.run>GIVE_UP){this.fast=false;this.run=0}}
  else{this.run=quick?this.run+dt:slow?Math.max(0,this.run-dt*4):this.run;if(this.run>PROVE&&ready){this.fast=true;this.run=0}}
  return this.fast;
 }
}
