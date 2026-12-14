import {describe,it,expect} from 'vitest';
import {isCharacterSaved,panelUrl} from '../src/game/PlaygroundPanel';
import {isWorldInputPaused,setLocalWorldInputPaused} from '../src/plugs/world-input';
import {playgroundHome} from '../src/plugs/missions';
const origin='https://playground.example';
describe('Playground panel',()=>{
 it('opens the bare Playground pages',()=>{
  expect(panelUrl('character',origin)).toBe(origin+'/avatar?panel=1');
  expect(panelUrl('wallet',origin)).toBe(origin+'/wallet?panel=1');
 });
 it('falls back to the live Playground address, not the old one',()=>{
  expect(playgroundHome).not.toContain('kappa-orpin');
 });
 it('accepts only the character-saved message from the exact Playground origin',()=>{
  const data={source:'playground',type:'character-saved'};
  expect(isCharacterSaved({origin,data},origin)).toBe(true);
  expect(isCharacterSaved({origin:origin+'.evil.example',data},origin)).toBe(false);
  expect(isCharacterSaved({origin:'http://playground.example',data},origin)).toBe(false);
  for(const bad of [null,'character-saved',[data],{source:'playground'},{...data,type:'wallet-saved'},{...data,source:'other'}])expect(isCharacterSaved({origin,data:bad},origin)).toBe(false);
 });
 it('pauses walking while a panel is open and resumes on close',()=>{
  expect(isWorldInputPaused()).toBe(false);
  setLocalWorldInputPaused(true);expect(isWorldInputPaused()).toBe(true);
  setLocalWorldInputPaused(false);expect(isWorldInputPaused()).toBe(false);
 });
});
