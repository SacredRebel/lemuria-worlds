import {describe,it,expect} from 'vitest';
import {parseWorldInput,acceptWorldInput,inputSequence,WORLD_INPUT_PROTOCOL} from '../src/plugs/world-input';
const good={protocol:WORLD_INPUT_PROTOCOL,kind:'set',session:'visit-1',seq:1,paused:true} as const;
describe('Playground world input contract',()=>{
 it('accepts only bounded exact control data',()=>{
  expect(parseWorldInput(good)).toEqual(good);
  for(const bad of [null,[],{...good,kind:'ack'},{...good,protocol:'v2'},{...good,session:''},{...good,session:'a'.repeat(81)},{...good,session:'x/y'},{...good,seq:0},{...good,seq:1.5},{...good,seq:Infinity},{...good,seq:Number.MAX_SAFE_INTEGER+1},{...good,paused:1},{...good,credential:'not allowed'}])expect(parseWorldInput(bad)).toBeNull();
 });
 it('requires the exact configured parent window and origin',()=>{
  const parent={} as Window,origin='https://playground.example';const e={source:parent,origin,data:good};
  expect(acceptWorldInput(e,origin,parent)).toEqual(good);
  expect(acceptWorldInput({...e,origin:'https://other.example'},origin,parent)).toBeNull();
  expect(acceptWorldInput({...e,source:{} as Window},origin,parent)).toBeNull();
  expect(acceptWorldInput(e,null,parent)).toBeNull();
  expect(acceptWorldInput(e,origin,null)).toBeNull();
 });
 it('allows idempotent retry but rejects stale, conflicting and retired visits',()=>{
  const accept=inputSequence();expect(accept(good)).toBe(true);expect(accept(good)).toBe(true);
  expect(accept({...good,paused:false})).toBe(false);expect(accept({...good,seq:2,paused:false})).toBe(true);
  expect(accept(good)).toBe(false);expect(accept({...good,session:'visit-2',seq:2})).toBe(false);
  expect(accept({...good,session:'visit-2'})).toBe(true);expect(accept({...good,seq:3})).toBe(false);
 });
});
