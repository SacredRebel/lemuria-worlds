import {describe,expect,it} from 'vitest';
import {hear,soundOn,type Surface} from '../src/avatar-pack/footsteps';

describe('footsteps',()=>{
 it('one contact gives exactly one step sound',()=>{const played:Surface[]=[],body={feet:[{pin:null as object|null},{pin:null as object|null}]},m={speed:1.4,events:[] as string[]},tick=()=>hear(body,m,()=>'wood',s=>played.push(s));
  tick();body.feet[0].pin={};tick();tick();tick();expect(played).toEqual(['wood']);body.feet[0].pin=null;tick();body.feet[1].pin={};tick();tick();expect(played).toEqual(['wood','wood'])});
 it('stays quiet when the sound is off',()=>{expect(soundOn({getItem:()=>'{"sounds":false}'})).toBe(false);expect(soundOn({getItem:()=>null})).toBe(true)});
});
