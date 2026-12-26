import {describe,it,expect} from 'vitest';
import {skyseaStore,skyseaKey,clearSkysea} from '../src/worlds/skysea/account';
import {SAVE_KEY,readSave} from '../src/worlds/skysea/plan';
import {placeProgressKey} from '../src/game/place-interactions';
const memory=()=>{const m=new Map<string,string>();return{getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)},removeItem:(k:string)=>{m.delete(k)}}};
const progress=(s:ReturnType<typeof skyseaStore>)=>readSave(s?.getItem(SAVE_KEY)??null);
describe('Skysea account practice saves',()=>{
 it('keeps legacy guest data separate from independent accounts',()=>{const m=memory();m.setItem(SAVE_KEY,JSON.stringify({calls:['lamps']}));const a=skyseaStore(m,'a')!,b=skyseaStore(m,'b')!;a.setItem(SAVE_KEY,JSON.stringify({calls:['bell']}));expect(progress(a).calls).toEqual(['bell']);expect(progress(b).calls).toEqual([]);expect(progress(skyseaStore(m,'guest')).calls).toEqual(['lamps']);});
 it('restores cloud finds and completed calls without changing another account',()=>{const a=memory(),b=memory();skyseaStore(a,'mark')!.setItem(SAVE_KEY,JSON.stringify({calls:['bell'],found:['stone']}));b.setItem(placeProgressKey('mark'),a.getItem(placeProgressKey('mark'))!);expect(progress(skyseaStore(b,'mark')).calls).toEqual(['bell']);expect(progress(skyseaStore(b,'mark')).found).toEqual(['stone']);expect(progress(skyseaStore(b,'paul')).calls).toEqual([]);});
 it('unions overlapping writes without discarding either player discovery',()=>{const m=memory(),a=skyseaStore(m,'a')!,b=skyseaStore(m,'a')!;a.setItem(SAVE_KEY,JSON.stringify({calls:['bell']}));b.setItem(SAVE_KEY,JSON.stringify({calls:['lamps']}));expect(progress(a).calls).toEqual(['lamps','bell']);});
 it('prevents a stale scene from writing after account reset',()=>{const m=memory(),a=skyseaStore(m,'a')!;a.setItem(SAVE_KEY,JSON.stringify({calls:['bell']}));clearSkysea(m,'a');m.removeItem(placeProgressKey('a'));a.setItem(SAVE_KEY,JSON.stringify({calls:['bell']}));expect(m.getItem(skyseaKey('a'))).toBeNull();expect(progress(skyseaStore(m,'a')).calls).toEqual([]);});
 it('retains local calls when the account place limit is full',()=>{const m=memory();m.setItem(placeProgressKey('a'),JSON.stringify(Object.fromEntries(Array.from({length:64},(_,i)=>['place-'+i,{entered:true,rooms:[]}]))));const a=skyseaStore(m,'a')!;a.setItem(SAVE_KEY,JSON.stringify({calls:['bell']}));expect(progress(a).calls).toEqual(['bell']);expect(Object.keys(JSON.parse(m.getItem(placeProgressKey('a'))!))).toHaveLength(64);});
});
