import {describe,expect,it} from 'vitest';
import {backStep} from '../src/game/new-menu/back-step';
/** A browser's history and a menu with a sheet, both as small as they can be. */
function phone(){
 const list:{key?:string;layer?:number}[]=[{key:'before'},{key:'land'}];let at=1,open=0;
 const history={get state(){return list[at]},pushState(s:unknown){list.splice(at+1);list.push(s as never);at++},back(){if(at){at--;step.popped()}}};
 const step=backStep({count:()=>open,close:()=>{open--}},{history});
 return{set:(n:number)=>{open=n;step.changed()},back:()=>history.back(),visit:(key:string)=>{open=0;history.pushState({key});step.changed()},get open(){return open},get page(){return list[at].key}};
}
describe('the back button',()=>{
 it('closes the sheet, then the menu, then leaves',()=>{const p=phone();p.set(1);p.set(2);p.back();expect([p.open,p.page]).toEqual([1,'land']);p.back();expect([p.open,p.page]).toEqual([0,'land']);p.back();expect(p.page).toBe('before')});
 it('leaves with one press when the menu was closed by hand',()=>{const p=phone();p.set(1);p.set(2);p.set(0);p.back();expect(p.page).toBe('before')});
 it('closes the menu with one press when only the sheet was closed by hand',()=>{const p=phone();p.set(1);p.set(2);p.set(1);p.back();expect([p.open,p.page]).toEqual([0,'land'])});
 it('comes back to the land with one press after going somewhere from the menu',()=>{const p=phone();p.set(1);p.set(2);p.visit('house');p.back();expect([p.open,p.page]).toEqual([0,'land']);p.back();expect(p.page).toBe('before')});
});
