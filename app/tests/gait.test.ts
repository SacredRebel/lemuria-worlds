import {expect,it} from 'vitest';
import {gaitOf} from '../src/avatar-pack/gait';
import {cadence} from '../src/avatar-pack/motion-kit';
import {Ways} from '../src/worlds/living-earth/ways';
import {surfaceAt} from '../src/worlds/living-earth/kit/surface';
/** One cycle of a walk: each sole goes back `stride` metres in the half it stands, then swings forward in the air. */
const cycle=(stride:number,shift:number,n=60)=>Array.from({length:n},(_,i)=>{const leg=(o:number):[number,number]=>{const p=(i/n+o+10)%1;return p<.5?[stride*(.5-p*2),.02]:[stride*(p*2-1.5),.02+Math.sin((p-.5)*2*Math.PI)*.12]};return{left:leg(-shift),right:leg(.5-shift)}});
it('reads the pace and the beat of a walk off its feet',()=>{const a=gaitOf(cycle(.7,0),1),b=gaitOf(cycle(.7,.3),1);expect(a.pace).toBeCloseTo(1.4,1);expect(((b.phase-a.phase)+1)%1).toBeCloseTo(.3,1);expect(gaitOf(cycle(.7,0),1.25).pace).toBeCloseTo(1.12,1)});
it('a blend of walks steps at the rate its own stride needs',()=>{
 const stroll={weight:.5,pace:.8,seconds:1.2},walk={weight:.5,pace:1.4,seconds:1};
 expect(cadence([{...walk,weight:1}],1.4)).toBeCloseTo(1,6);
 const f=cadence([stroll,walk],1.1);expect(f*(.5*.96+.5*1.4)).toBeCloseTo(1.1,6);
 // Half standing still: the stride is half as long, so the feet keep the walk's own beat at half its speed.
 expect(cadence([{weight:.5,pace:0,seconds:4},{...walk}],.7)).toBeCloseTo(1,6);
 expect(cadence([{...walk,weight:1}],1.4,.5)).toBeCloseTo(1.7,6);expect(cadence([],1)).toBe(0);
});
it('footsteps know what is underfoot',()=>{
 const land=(h=0,s=0)=>({height:()=>h,slope:()=>({x:s,z:0}),pads:[{x:30,z:0,w:10,d:10,yaw:0,y:0,blend:2}],world:{waters:[]},ways:new Ways(undefined)}) as never;
 expect(surfaceAt(land(),null,3,0,3)).toMatch(/grass|earth/);expect(surfaceAt(land(),null,3,.4,3)).toBe('wood');expect(surfaceAt(land(0,1.2),null,3,0,3)).toBe('rock');
});
