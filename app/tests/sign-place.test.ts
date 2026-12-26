import {expect,test} from 'vitest';
import {Object3D,PerspectiveCamera} from 'three';
import {signPlace,signTop} from '../src/worlds/living-earth/sign-place';
const at=(y:number,size:{width:number;height:number})=>{const c=new PerspectiveCamera(60,size.width/size.height,.1,100),o=new Object3D();c.updateMatrixWorld();o.position.set(0,y,-5);o.updateMatrixWorld();return signPlace(o,c,size)};
test('a sign stands over its thing, and under the message when that would be higher',()=>{
 const desk={width:1366,height:768},phone={width:390,height:844};
 expect(at(0,desk)).toEqual([683,384]);
 expect(at(2.8,desk)[1]).toBe(signTop(1366));expect(at(2.8,phone)[1]).toBe(signTop(390));
});
