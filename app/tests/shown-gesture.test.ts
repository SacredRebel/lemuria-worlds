import {describe,expect,it} from 'vitest';
import {GESTURE_SHOWN_MS,ShownGesture} from '../src/worlds/sanctuary/shown-gesture';
/** Draws frames at the given times and records the pose each one shows. */
const play=(g:ShownGesture<'Wave'>,times:number[],pose:string|null=null)=>times.map(t=>{const shown=pose,next=g.frame(pose,t);if(next!==undefined)pose=next;return shown});
describe('A gesture in the Sanctuary',()=>{
 it('is seen even when nothing is drawn for a long time after the press',()=>{const g=new ShownGesture<'Wave'>();g.ask('Wave');expect(play(g,[9000,14000,14100])).toEqual([null,'Wave','Wave'])});
 it('stays for its full time from the first frame that shows it, then ends',()=>{const g=new ShownGesture<'Wave'>();g.ask('Wave');expect(play(g,[0,5000,5000+GESTURE_SHOWN_MS-1,5000+GESTURE_SHOWN_MS,9000])).toEqual([null,'Wave','Wave','Wave',null])});
 it('starts again when pressed again, with a frame of rest between',()=>{const g=new ShownGesture<'Wave'>();g.ask('Wave');play(g,[0,100,2000]);g.ask('Wave');expect(play(g,[2100,2200,2200+GESTURE_SHOWN_MS-1])).toEqual([null,'Wave','Wave'])});
 it('is not lost when a frame still shows the old pose after the press',()=>{const g=new ShownGesture<'Wave'>();g.ask('Wave');expect(g.frame('Wave',0)).toBeUndefined();expect(g.frame('Sit',10)).toBeUndefined();expect(g.frame(null,20)).toBe('Wave')});
 it('gives way to sitting down or walking, and does not come back',()=>{const g=new ShownGesture<'Wave'>();g.ask('Wave');g.cancel();expect(play(g,[0,100],'Sit')).toEqual(['Sit','Sit']);g.ask('Wave');play(g,[0,100]);expect(play(g,[200,300,9000])).toEqual([null,null,null])});
 it('does nothing until asked',()=>expect(new ShownGesture<'Wave'>().frame(null,0)).toBeUndefined());
});
