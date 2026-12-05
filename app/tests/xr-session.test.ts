import {describe,it,expect} from 'vitest';
import {describeXRError,FORBIDDEN_FEATURES,overlayStatus,permissionNotice,sessionInit,stillCurrent} from '../src/shared/spatial/xr-session';
describe('L-07 WebXR session policy',()=>{
 it('requests only the features each mode needs, never camera, depth, anchors or room geometry',()=>{
  expect(sessionInit('immersive-vr',{placement:true,overlay:true})).toEqual({requiredFeatures:['local-floor'],optionalFeatures:['hand-tracking']});
  expect(sessionInit('immersive-ar',{placement:true,overlay:true})).toEqual({requiredFeatures:['local','hit-test'],optionalFeatures:['dom-overlay']});
  expect(sessionInit('immersive-ar',{placement:false,overlay:false})).toEqual({requiredFeatures:['local'],optionalFeatures:[]});
  for(const mode of ['immersive-vr','immersive-ar'] as const)for(const placement of [true,false])for(const overlay of [true,false]){const i=sessionInit(mode,{placement,overlay});for(const f of FORBIDDEN_FEATURES){expect(i.requiredFeatures).not.toContain(f);expect(i.optionalFeatures).not.toContain(f)}}
 });
 it('explains what the browser will ask for before any prompt',()=>{expect(permissionNotice('immersive-ar',true)).toMatch(/never receives, records or uploads/);expect(permissionNotice('immersive-ar',true)).toMatch(/No microphone or location/);expect(permissionNotice('immersive-vr',false)).toMatch(/No microphone, camera image or location/)});
 it('classifies denial, insecure context, unsupported, busy and interruption',()=>{
  const k=(name:string)=>describeXRError(Object.assign(new Error('x'),{name})).kind;
  expect(k('NotAllowedError')).toBe('denied');expect(k('SecurityError')).toBe('insecure');expect(k('NotSupportedError')).toBe('unsupported');expect(k('InvalidStateError')).toBe('busy');expect(k('AbortError')).toBe('interrupted');expect(describeXRError('boom').kind).toBe('unknown');expect(describeXRError(null).kind).toBe('unknown');
  expect(describeXRError({name:'NotAllowedError'}).message).toMatch(/nothing was enabled/);
 });
 it('reports the overlay that was actually granted',()=>{expect(overlayStatus('immersive-ar',true,'screen')).toMatch(/available/);expect(overlayStatus('immersive-ar',true,undefined)).toMatch(/not available/);expect(overlayStatus('immersive-vr',true,'screen')).toBe('');expect(overlayStatus('immersive-ar',false,null)).toBe('')});
 it('applies a session only to the attempt and renderer that started it',()=>{
  const r={},other={};const s={mounted:true,generation:3,owner:r,renderer:r,ended:false};
  expect(stillCurrent(s,3)).toBe(true);expect(stillCurrent({...s,generation:4},3)).toBe(false);expect(stillCurrent({...s,renderer:other},3)).toBe(false);expect(stillCurrent({...s,renderer:null},3)).toBe(false);expect(stillCurrent({...s,mounted:false},3)).toBe(false);expect(stillCurrent({...s,ended:true},3)).toBe(false);expect(stillCurrent({...s,owner:null,renderer:null},3)).toBe(false);
 });
});
