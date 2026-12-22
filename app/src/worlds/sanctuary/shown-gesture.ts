// A wave or a heart greeting lasts for a time that is seen, not a time on the clock. A timer started by the button can
// run out while a slow device is still busy drawing the frame before, and then the gesture is never shown at all.
/** How long a gesture stays, counted from the first frame that draws it. */
export const GESTURE_SHOWN_MS=2600;
type State<G>={gesture:G;since:number|null;asked:boolean};
export class ShownGesture<G extends string>{
 private state:State<G>|null=null;
 /** The button was pressed. The caller clears the pose first, so the same gesture can start again from the beginning. */
 ask(gesture:G){this.state={gesture,since:null,asked:true}}
 /** Something else, such as sitting down, has taken the body. */
 cancel(){this.state=null}
 /** Call on every drawn frame with the pose that frame shows. Returns the pose to change to, or undefined to leave it. */
 frame(pose:string|null,now:number):G|null|undefined{
  const s=this.state;if(!s)return undefined;
  if(s.asked){if(pose!==null)return undefined;s.asked=false;return s.gesture}// the old pose can still be on screen for a frame or two
  if(pose!==s.gesture){if(s.since!==null)this.state=null;return undefined}// cut short by walking, or not yet handed to the body
  s.since??=now;if(now-s.since<GESTURE_SHOWN_MS)return undefined;
  this.state=null;return null;
 }
}
