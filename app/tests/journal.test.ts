import {describe,expect,it} from 'vitest';
import {readJournal} from '../src/game/dashboard/Journal';
import {sevenWorlds} from '../src/worlds/seven-worlds/seven-worlds';

const store=(o:Record<string,string>)=>({getItem:(k:string)=>o[k]??null});
describe('field journal',()=>{
 it('counts nothing for a new traveller',()=>{
  expect(readJournal('guest',store({}))).toMatchObject({worlds:0,areas:0,animals:[],missions:0});
 });
 it('counts only the worlds the records name, once each, and ignores invented ones',()=>{
  const g=JSON.stringify({visited:['not-a-world','not-a-world'],stations:[]});
  expect(readJournal('guest',store({'lemuria.gallery.discovery.v1':g})).worlds).toBe(0);
 });
 it('counts a world the gallery records',()=>{
  const id=sevenWorlds[0].id,g=JSON.stringify({visited:[id,id],stations:[]});
  expect(readJournal('guest',store({'lemuria.gallery.discovery.v1':g})).worlds).toBe(1);
 });
 it('survives a damaged record',()=>{
  expect(()=>readJournal('guest',store({'lemuria.gallery.discovery.v1':'{oops','lemuria:living-earth:v1:guest':'{oops'}))).not.toThrow();
 });
});
