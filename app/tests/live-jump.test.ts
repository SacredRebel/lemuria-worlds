import {describe,expect,it} from 'vitest';
import type {Live} from '../src/multiplayer/live/live';
import type {Pose} from '../src/multiplayer/live/protocol';
import {liveCompany as lyra} from '../src/worlds/lyra/company';
import {liveCompany as skysea} from '../src/worlds/skysea/live-company';

/** A connection that notes where the traveller says they are at the moment a jump is announced. */
function wire(){
 let pose:()=>Pose=()=>{throw Error('no scene')};const jumps:{x:number;z:number}[]=[];
 const live={enterScene:(s:{pose:()=>Pose})=>{pose=s.pose;return()=>{}},leapt:()=>{const p=pose();jumps.push({x:p.x,z:p.z})},gesture(){},snap:{peers:[]},client:{nudge(){},tracks:new Map()}} as unknown as Live;
 return{live,jumps,pose:()=>pose()};
}
const view={yaw:()=>0,pull(){}};
// The server believes a jump once. Told with the old place, it takes the new one for running too fast and pulls the player back.
describe('a jump inside a world is announced from the place it leads to',()=>{
 it('in Lyra',()=>{const w=wire(),c=lyra(w.live,view),at=(x:number,z:number)=>c.move({x,y:0,z,yaw:0,speed:0,act:'idle',tag:{realm:'aurelia',form:'lyran',dye:0,chamber:null} as never});
  at(0,226);w.jumps.length=0;c.leapt();expect(w.jumps).toEqual([]);at(-27,-160);at(-27,-159);expect(w.jumps).toEqual([{x:-27,z:-160}])});
 it('in Skysea',()=>{const w=wire(),c=skysea(w.live,view),at=(x:number,z:number)=>c.move({x,y:0,z,yaw:0,speed:0,act:'idle',run:'',tag:null} as never);
  at(0,46);w.jumps.length=0;c.leapt();expect(w.jumps).toEqual([]);at(300,-200);at(300,-199);expect(w.jumps).toEqual([{x:300,z:-200}])});
});
