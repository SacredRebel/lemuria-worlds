// copied from playground-app@9a7327357931809df0ffb69cf6d7a99b49fd842f tests/xr-performance-fallback.test.ts (import paths; Scene Viewer case adapted below)
import {describe,it,expect} from 'vitest';
import {initialQuality,newFrameMonitor,readDeviceHints,sampleFrame,xrRenderSettings} from '../src/shared/spatial/xr-performance';
import {detectPlatform,planSpatialAccess,recommended,sceneViewerUrl,type Capabilities} from '../src/shared/spatial/xr-fallback';

const UA={
 iphone:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
 ipadDesktop:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
 pixel:'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
 quest:'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/36.0 SamsungBrowser/4.0 Chrome/130.0 VR Safari/537.36',
 desktop:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
};
const caps=(ua:string,over:Partial<Capabilities>={},touch=0):Capabilities=>({secure:true,vr:false,ar:false,quickLook:false,webgl:true,platform:detectPlatform(ua,touch),...over});

describe('performance policy',()=>{
 it('starts conservative on constrained devices only',()=>{expect(initialQuality({saveData:true})).toBe('battery');expect(initialQuality({memoryGB:2})).toBe('battery');expect(initialQuality({mobile:true,cores:4})).toBe('battery');expect(initialQuality({mobile:true,cores:8,memoryGB:8})).toBe('balanced');expect(initialQuality({})).toBe('balanced')});
 it('reads browser hints safely',()=>{expect(readDeviceHints(undefined)).toEqual({});const h=readDeviceHints({userAgent:UA.pixel,hardwareConcurrency:8,deviceMemory:4,connection:{saveData:false}});expect(h.mobile).toBe(true);expect(h.memoryGB).toBe(4)});
 it('downgrades once after sustained slow frames, ignoring warm-up and spikes',()=>{
  let m=newFrameMonitor();let fired=0;for(let i=0;i<30;i++){const r=sampleFrame(m,200);m=r.monitor;if(r.downgrade)fired++}expect(fired).toBe(0);
  for(let i=0;i<60;i++){const r=sampleFrame(m,i%20===0?60:16);m=r.monitor;if(r.downgrade)fired++}expect(fired).toBe(0);
  for(let i=0;i<200;i++){const r=sampleFrame(m,33);m=r.monitor;if(r.downgrade)fired++}expect(fired).toBe(1);expect(m.downgraded).toBe(true);
  expect(sampleFrame(m,100).downgrade).toBe(false);
 });
 it('headset battery mode lowers the framebuffer and drops landmark layers',()=>{expect(xrRenderSettings('battery')).toEqual({framebufferScale:.8,foveation:1,landmarks:false});expect(xrRenderSettings('balanced').landmarks).toBe(true)});
});

describe('browser fallback plan',()=>{
 it('detects platforms including iPadOS desktop user agents',()=>{expect(detectPlatform(UA.iphone).ios).toBe(true);expect(detectPlatform(UA.ipadDesktop,5).ios).toBe(true);expect(detectPlatform(UA.ipadDesktop,0).ios).toBe(false);expect(detectPlatform(UA.pixel).android).toBe(true);const q=detectPlatform(UA.quest);expect(q.quest).toBe(true);expect(q.android).toBe(false)});
 it('recommends the native path per device and always keeps an accessible route',()=>{
  expect(recommended(planSpatialAccess(caps(UA.quest,{vr:true,ar:true}))).id).toBe('webxr-vr');
  expect(recommended(planSpatialAccess(caps(UA.iphone,{quickLook:true}))).id).toBe('quick-look');
  expect(recommended(planSpatialAccess(caps(UA.pixel,{ar:true}))).id).toBe('webxr-ar');
  expect(recommended(planSpatialAccess(caps(UA.pixel,{sceneViewer:true}))).id).toBe('scene-viewer');
  // Without a published miniature Scene Viewer is not offered; the browser walkthrough is next.
  expect(recommended(planSpatialAccess(caps(UA.pixel))).id).toBe('browser-3d');
  expect(planSpatialAccess(caps(UA.pixel)).find(o=>o.id==='scene-viewer')!.detail).toMatch(/No static Android miniature/);
  expect(recommended(planSpatialAccess(caps(UA.desktop))).id).toBe('browser-3d');
  expect(recommended(planSpatialAccess(caps(UA.desktop,{webgl:false}))).id).toBe('layout');
  const insecure=planSpatialAccess(caps(UA.pixel,{secure:false,ar:true}));expect(insecure.find(o=>o.id==='webxr-ar')!.available).toBe(false);expect(insecure.find(o=>o.id==='webxr-ar')!.detail).toMatch(/https/);
  for(const o of planSpatialAccess(caps(UA.desktop)))expect(o.detail.length).toBeGreaterThan(5);
 });
 it('builds Scene Viewer intents only for same-origin miniature GLBs over https',()=>{
  const u=sceneViewerUrl('https://playground.lemuria.life','/worlds/ar-miniatures/future-earth.glb','Future Earth','/worlds')!;
  expect(u.startsWith('intent://arvr.google.com/scene-viewer/1.2?file=https%3A%2F%2Fplayground.lemuria.life%2Fworlds%2Far-miniatures%2Ffuture-earth.glb')).toBe(true);
  expect(u).toContain('package=com.google.ar.core');expect(u).toContain('S.browser_fallback_url=https%3A%2F%2Fplayground.lemuria.life%2Fworlds');
  expect(sceneViewerUrl('http://playground.lemuria.life','/worlds/ar-miniatures/future-earth.glb','x','/')).toBeNull();
  expect(sceneViewerUrl('https://a.example','/worlds/seven-worlds/future-earth.glb','x','/')).toBeNull();
  expect(sceneViewerUrl('https://a.example','/worlds/ar-miniatures/../x.glb','x','/')).toBeNull();
  expect(sceneViewerUrl('https://a.example','/worlds/ar-miniatures/x.glb','x','https://evil.example/')).toBeNull();
 });
});
