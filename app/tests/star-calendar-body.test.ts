// The traveller of the Lost Star Calendar walks on the movement kit: same speeds, jump and stop as in every world.
import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {expect,it} from 'vitest';
import {TABLE} from '../src/movement/index.mjs';
import {Body} from '../src/worlds/star-calendar/body';

const ground=()=>{const g=new T.BoxGeometry(400,1,400).translate(900,199.5,900);g.clearGroups();return new MeshBVH(g)};
const at=()=>{const b=new Body(ground() as never,[]);b.place(new T.Vector3(900,200,900),0);for(let i=0;i<30;i++)b.step(1/60,new T.Vector3(),false,false);return b},go=new T.Vector3(0,0,1),none=new T.Vector3();
it.each([[false,false,TABLE.walk],[true,false,TABLE.run],[false,true,TABLE.sprint]])('walks, runs and sprints at the pace of the table (%s, %s)',(full,run,pace)=>{for(const fps of [10,30,60]){const b=at();for(let i=0;i<fps*4;i++)b.step(1/fps,go,run,false,full);expect(b.speed).toBeCloseTo(pace,1);expect(b.ground).toBe(true);expect(b.at.y).toBeCloseTo(200,2)}});
it('jumps as high as everywhere and lands',()=>{const b=at();let top=0,air=0;b.step(1/60,none,false,true);for(let i=0;i<120;i++){b.step(1/60,none,false,false);top=Math.max(top,b.at.y-200);if(!b.ground)air++}expect(top).toBeGreaterThan(TABLE.jump*.85);expect(top).toBeLessThan(TABLE.jump*1.15);expect(b.ground).toBe(true);expect(air).toBeGreaterThan(20)});
it('stops within the way of the table',()=>{const b=at();for(let i=0;i<240;i++)b.step(1/60,go,true,false);const z=b.at.z;for(let i=0;i<240;i++)b.step(1/60,none,false,false);expect(b.speed).toBeLessThan(.02);expect(b.at.z-z).toBeLessThan(TABLE.stopSprint+.3)});
it('turns about without leaving the ground',()=>{const b=at();for(let i=0;i<120;i++)b.step(1/60,go,false,false);for(let i=0;i<180;i++)b.step(1/60,new T.Vector3(0,0,-1),false,false);expect(b.vel.z).toBeLessThan(-1);expect(Math.cos(b.yaw)).toBeLessThan(-.95)});
