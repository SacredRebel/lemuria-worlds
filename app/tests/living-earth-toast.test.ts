import {expect,it} from 'vitest';
import {nextToast} from '../src/worlds/living-earth/toast';
const bee='Noticed: Yellow-faced bumble bee. It is in your journal.',done=nextToast(null,'Compost worked in.',1000);
it('an animal noticed just after an action leaves the answer on screen',()=>{expect(nextToast(done,bee,1199,true).text).toBe('Compost worked in. '+bee)});
it('an old message gives way, and the next action answers at once',()=>{expect(nextToast(done,bee,5000,true).text).toBe(bee);expect(nextToast(done,'Mulched.',1300).text).toBe('Mulched.')});
