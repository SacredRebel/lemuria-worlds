import {describe,expect,it} from 'vitest';
import {autoQuality} from '../src/worlds/living-earth/kit/quality';

const pc={width:1440,cores:12,touch:false};
describe('Living Earth automatic quality',()=>{
 it('picks Low on integrated, software and phone graphics',()=>{
  for(const gpu of['ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (Intel, Intel(R) Iris(R) Xe Graphics)','Google SwiftShader','llvmpipe (LLVM 15.0.7, 256 bits)','Microsoft Basic Render Driver','Mali-G78','Adreno (TM) 740'])expect(autoQuality({...pc,gpu})).toBe('low');
  expect(autoQuality({...pc,gpu:'Apple GPU',touch:true})).toBe('low');
 });
 it('picks High on a desktop graphics card, Low on narrow screens and few cores',()=>{
  const gpu='ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)';
  expect(autoQuality({...pc,gpu})).toBe('high');
  expect(autoQuality({...pc,gpu:'Apple GPU'})).toBe('high');
  expect(autoQuality({...pc,gpu,width:600})).toBe('low');
  expect(autoQuality({...pc,gpu,cores:4})).toBe('low');
 });
});
