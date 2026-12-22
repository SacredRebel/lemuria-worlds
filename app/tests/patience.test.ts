import {describe,expect,it,vi} from 'vitest';
import {afterTicks} from '../src/worlds/living-earth/patience';

const freeze=(ms:number)=>{const end=performance.now()+ms;while(performance.now()<end);};
/** An answer that is a few awaits deep, like getSession followed by the save call. */
const answer=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms)).then(()=>new Promise<void>(r=>setTimeout(r,0)));

describe('waiting for the account before a new game is offered',()=>{
 it('gives up after the full wait when nothing answers, once',()=>{
  vi.useFakeTimers();const done=vi.fn();afterTicks(10,1000,done);
  vi.advanceTimersByTime(9999);expect(done).not.toHaveBeenCalled();vi.advanceTimersByTime(60000);expect(done).toHaveBeenCalledTimes(1);vi.useRealTimers();
 });
 it('never gives up after it was cancelled',()=>{
  vi.useFakeTimers();const done=vi.fn(),stop=afterTicks(3,100,done);vi.advanceTimersByTime(250);stop();vi.advanceTimersByTime(5000);expect(done).not.toHaveBeenCalled();vi.useRealTimers();
 });
 it('a device that froze past the whole wait still reads the answer first',async()=>{
  let late=false;const stop=afterTicks(10,30,()=>{late=true}),reply=answer(40).then(stop);freeze(450);await reply;expect(late).toBe(false);
 });
});
