// Taps on the walking pad in the courtyard: steps in a row are walked to their end by every body, also one that leans into its turns.
import {expect,it} from 'vitest';
import {addStep,advanceKit,type KitMotion} from '../src/game/kit-walk';
import {createMover} from '../src/movement/index.mjs';
import {restingMotion} from '../src/worlds/sanctuary/courtyard-motion';

const STEPS=[[1,0],[0,-1],[1,0],[1,0],[1,0],[1,0],[0,-1],[0,-1],[0,-1]];
for(const real of [false,true])for(const dt of [1/60,1/10,1/4])it(`${real?'a recorded':'a plain'} walk arrives at ${Math.round(1/dt)} pictures a second`,()=>{
 const m:KitMotion=restingMotion({x:0,z:0});m.mover=createMover(m.x,m.y,m.z,m.yaw);if(real)m.mover.real={};
 for(const[x,z]of STEPS)addStep(m,x,z);
 let t=0;for(;t<14&&m.path.length;t+=dt)advanceKit(m,{x:0,z:0},dt);
 expect(m.path).toHaveLength(0);expect(Math.hypot(m.x-5,m.z+4)).toBeLessThan(.15);expect(t).toBeLessThan(9);
});
