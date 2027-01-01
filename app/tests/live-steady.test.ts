import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {alarm,every,silence} from '../src/multiplayer/live/steady';
import {spot} from '../src/multiplayer/live/live';
let frames:(()=>void)[]=[];const draw=()=>{const f=frames;frames=[];for(const g of f)g()};
beforeEach(()=>{vi.useFakeTimers({toFake:['setTimeout','clearTimeout','performance']});frames=[];vi.stubGlobal('requestAnimationFrame',(f:()=>void)=>frames.push(f))});afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals()});
it('what is due is done while drawing, when the browser holds its timers back, and only once',()=>{let n=0;const hold=vi.spyOn(globalThis,'setTimeout').mockImplementation((()=>0) as never);alarm(()=>n++,100);draw();expect(n).toBe(0);vi.advanceTimersByTime(120);draw();draw();expect(n).toBe(1);hold.mockRestore()});
it('a plain timer does it where nothing is drawn, and it can be called off',()=>{let n=0;const stop=every(()=>n++,100);vi.advanceTimersByTime(1000);expect(n).toBe(10);stop();silence(alarm(()=>n++,10));vi.advanceTimersByTime(1000);draw();expect(n).toBe(10)});
it('the spot somebody goes back to after a reload is read strictly',()=>{expect(spot(['earth',1,2,3])).toEqual({place:'earth',x:1,y:2,z:3,label:'where you stood',exact:true});for(const bad of[null,'earth',['earth',1,2],['earth',1,2,NaN],['earth',1,2,1e9],[1,1,2,3],['earth','1',2,3]])expect(spot(bad)).toBeNull()});
