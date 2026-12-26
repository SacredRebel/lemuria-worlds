import {describe,expect,it} from 'vitest';
import {besidePeople} from '../src/worlds/living-earth/sign-place';
import {talkView} from '../src/worlds/living-earth/kit/talk-camera';
const me={x:0,y:0,z:0},other={x:0,y:0,z:-2,tall:1.7},open=(_:unknown,__:unknown,want:number)=>want;
describe('the camera of a talk',()=>{
 it('stands behind the player\'s shoulder and looks past it at the other person',()=>{const v=talkView(me,other,false,open,[])!;
  expect(v.eye.z).toBeGreaterThan(.5);expect(Math.abs(v.eye.x)).toBeGreaterThan(.4);expect(v.aim.z).toBe(-2);expect(v.aim.y).toBeLessThan(1.5)});
 it('takes the other shoulder when a trunk or a wall is on the first',()=>{const a=talkView(me,other,false,open,[])!,trunk=talkView(me,other,false,open,[{x:a.eye.x,z:a.eye.z,r:.3}])!;expect(Math.sign(trunk.eye.x)).toBe(-Math.sign(a.eye.x));
  const wall=talkView(me,other,false,(_,d,w)=>Math.sign(d.x)===Math.sign(a.eye.x)?.5:w,[])!;expect(Math.sign(wall.eye.x)).toBe(-Math.sign(a.eye.x))});
 it('does not take the person themselves for an obstacle',()=>{expect(talkView(me,other,false,open,[{x:other.x,z:other.z,r:.35}])).not.toBeNull()});
 it('leaves the camera where it is when there is no room at all',()=>{expect(talkView(me,other,false,()=>.2,[])).toBeNull();expect(talkView(me,{...me,tall:1.7},true,open,[])).toBeNull()});
});
describe('signs over the land',()=>{const person={x:400,y:300};
 it('puts the name of a place above a person who stands in front of it, and leaves the others alone',()=>{expect(besidePeople(420,310,170,[person])).toBe(236);expect(besidePeople(800,310,170,[person])).toBe(310);expect(besidePeople(420,190,170,[{x:400,y:200}])).toBeNaN()})});
