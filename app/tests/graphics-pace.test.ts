import {openTo} from '../src/worlds/living-earth/render/atmosphere';
import {describe,expect,it} from 'vitest';
import {PerspectiveCamera,Vector3} from 'three';
import {CALM,LINES_1440,LINES_2160,Pacer,PHONE,pixelRatio,steps} from '../src/shared/graphics/pace';
import {frameStats,percentile,textureBytes} from '../src/shared/graphics/meter';
import {mistAt} from '../src/worlds/living-earth/render/atmosphere';
import {glassAt,opening,throughGlass} from '../src/worlds/living-earth/film-hook';
import {drawnProfile,PROFILES,textureSize} from '../src/worlds/living-earth/render/profiles';
import {decodeEarth,freshEarth} from '../src/worlds/living-earth/save';

/** A machine: `pixels` ms at full size that shrink with the area, `rest` ms that do not, and a screen that shows a picture every `hz`. */
const machine=(pixels:number,rest:number,hz=60)=>(scale:number)=>{const ms=rest+pixels*scale*scale,beat=1000/hz;return Math.ceil(ms/beat-1e-6)*beat};
const play=(p:Pacer,ms:(scale:number)=>number,seconds:number)=>{const seen:number[]=[];for(let t=0;t<seconds;){const mid=ms(p.scale),spell=mid*45/1000;seen.push(p.scale);p.feed({mid,late:0,seconds:spell});t+=spell}return seen};

describe('pixels for speed',()=>{
 it('falls until the picture keeps up with the screen, and no further than it must',()=>{const p=new Pacer({fps:60,floor:.5}),m=machine(26,2);play(p,m,20);expect(m(p.scale)).toBeCloseTo(1000/60,3);expect(p.scale).toBeGreaterThan(.6)});
 it('gives pixels back on a 60 Hz screen, where no picture is ever shorter than 16.7 ms',()=>{const p=new Pacer({fps:60,floor:.5});play(p,machine(60,2),4);const low=p.scale;expect(low).toBeLessThan(.7);play(p,machine(6,2),300);expect(p.scale).toBe(1)});
 it('takes back a try that costs smoothness, and then waits longer each time',()=>{const p=new Pacer({fps:60,floor:.5}),m=machine(26,2);play(p,m,15);const seen=play(p,m,400),tries=seen.filter((v,i)=>i&&v>seen[i-1]).length,slow=seen.filter(v=>m(v)>17).length;expect(tries).toBeGreaterThan(0);expect(tries).toBeLessThan(9);expect(slow/seen.length).toBeLessThan(.03)});
 it('leaves a phone that holds 30 alone and never trades 60 away for sharpness',()=>{
  const slow=new Pacer({fps:30,floor:.6}),m=machine(29,3);play(slow,m,60);expect(slow.scale).toBe(1);
  const quick=new Pacer({fps:30,floor:.4},.66),q=machine(20,2);const seen=play(quick,q,300);expect(seen.filter(v=>q(v)>17).length/seen.length).toBeLessThan(.06);expect(quick.scale).toBeGreaterThan(.66)});
 it('holds 30 on a phone that is too slow for full size',()=>{const p=new Pacer({fps:30,floor:.5}),m=machine(60,4);play(p,m,30);expect(m(p.scale)).toBeLessThan(34)});
 it('keeps the picture sharp when the processor is what is slow',()=>{const p=new Pacer({fps:60,floor:.6}),m=machine(1,48);play(p,m,30);expect(p.processor).toBe(true);expect(p.scale).toBe(1)});
 it('says so when nothing helps',()=>{const p=new Pacer({fps:60,floor:.7});play(p,machine(200,20),60);expect(p.scale).toBe(.7);expect(p.beaten).toBe(true)});
 it('never leaves its bounds, whatever it is told',()=>{const p=new Pacer({fps:60,floor:.6});for(let i=0;i<2000;i++){const v=p.feed({mid:1+Math.abs(Math.sin(i*12.9))*90,late:Math.abs(Math.sin(i)),seconds:1+i%5});expect(v).toBeGreaterThanOrEqual(.6);expect(v).toBeLessThanOrEqual(1)}});
});
describe('sizes',()=>{
 it('caps the picture at 1440 lines on High and 2160 on Ultra, on any screen',()=>{
  const at=(w:number,h:number,ratio:number,id:'mobile'|'desktop'|'ultra')=>{const r=pixelRatio({ratio,width:w,height:h},PROFILES[id]);return w*h*r*r};
  expect(at(2560,1440,2,'desktop')).toBeCloseTo(LINES_1440,-2);expect(at(1920,1080,2,'ultra')).toBeCloseTo(LINES_2160,-2);expect(at(2560,1440,2,'ultra')).toBeCloseTo(LINES_2160,-2);expect(at(390,844,3,'mobile')).toBeLessThanOrEqual(PHONE);expect(at(1280,720,1,'desktop')).toBe(1280*720)});
 it('keeps the size of textures apart from the size of the picture',()=>{expect(textureSize('ultra','small',16)).toBe(512);expect(textureSize('desktop','large',16)).toBe(1024);expect(textureSize('ultra','auto',4)).toBe(512);expect(textureSize('ultra','auto',16)).toBe(1024);expect(textureSize('mobile','large',16)).toBe(0);
  const a=drawnProfile('desktop','large');expect(a.maps).toBe(1024);expect(a.pixels).toBe(PROFILES.desktop.pixels);expect(drawnProfile('desktop','large')).toBe(a)});
 it('reads the setting from a save, and an older save without it',()=>{const e=freshEarth(),c=e.comfort as unknown as Record<string,unknown>,back=(v:unknown)=>{c.textures=v;return decodeEarth(JSON.stringify(e))?.comfort.textures};expect(back('large')).toBe('large');expect(back(undefined)).toBe('auto');expect(back('huge')).toBe('auto')});
});
describe('a slow picture',()=>{
 it('is taken in short steps that add up to its real length',()=>{for(const ms of[4,16.7,50,80,199,250]){const s=steps(ms);expect(s.reduce((a,b)=>a+b,0)).toBeCloseTo(ms/1000,9);expect(Math.max(...s)).toBeLessThanOrEqual(.05+1e-9)}expect(steps(9000).reduce((a,b)=>a+b,0)).toBeCloseTo(.25,9);expect(steps(-5)).toEqual([0])});
 it('carries a walker equally far at 5 and at 60 pictures a second',()=>{const walk=(ms:number)=>{let x=0;for(let t=0;t<10000-1e-6;t+=ms)for(const dt of steps(ms))x+=dt*4;return x};expect(walk(200)).toBeCloseTo(walk(1000/60),1)});
});
describe('the lens',()=>{
 it('keeps the plane in focus where it was and moves what is nearer and farther opposite ways',()=>{
  const cam=new PerspectiveCamera(40,16/9,.1,1000);cam.position.set(3,2,8);cam.rotation.set(-.1,.4,0);cam.updateMatrixWorld();cam.updateProjectionMatrix();
  const see=(c:PerspectiveCamera,x:number,y:number,z:number)=>cam.localToWorld(new Vector3(x,y,z)).applyMatrix4(c.matrixWorldInverse.copy(c.matrixWorld).invert()).applyMatrix4(c.projectionMatrix),moved=cam.clone();moved.updateProjectionMatrix();throughGlass(moved,.05,-.03,6);
  for(const[x,y]of[[0,0],[1.5,-1],[-2,.7]]){const a=see(cam,x,y,-6),b=see(moved,x,y,-6);expect(b.x).toBeCloseTo(a.x,6);expect(b.y).toBeCloseTo(a.y,6)}
  const near=see(moved,0,0,-2).x-see(cam,0,0,-2).x,far=see(moved,0,0,-40).x-see(cam,0,0,-40).x;expect(near*far).toBeLessThan(0)});
 it('opens as a photographer expects, and spreads its samples evenly over glass and pixel',()=>{expect(opening({stop:2.8},27)*2*1000).toBeCloseTo(17.9,0);expect(opening({stop:5.6},27)).toBeCloseTo(opening({stop:2.8},27)/2,9);
  const s=Array.from({length:64},(_,i)=>glassAt(i,64)),mean=(k:'x'|'y'|'u'|'v')=>s.reduce((t,v)=>t+v[k],0)/64;for(const k of['x','y','u','v'] as const)expect(Math.abs(mean(k))).toBeLessThan(.04);expect(Math.max(...s.map(v=>Math.hypot(v.x,v.y)))).toBeLessThan(1)});
});
describe('morning mist',()=>{it('lies at sunrise after a still night and is gone by mid-morning, at night and in wind',()=>{expect(mistAt(6.5,.02,0,0)).toBeGreaterThan(.008);expect(mistAt(9.5,.45,0,0)).toBe(0);expect(mistAt(18.5,.02,0,0)).toBe(0);expect(mistAt(6.5,.02,.9,0)).toBe(0)})});
describe('the meter',()=>{
 it('reads percentiles from the slow end',()=>{const a=Array.from({length:100},(_,i)=>i+1);expect(percentile(a,.5)).toBe(50);expect(percentile(a,.99)).toBe(99);expect(percentile([],.5)).toBe(0);const s=frameStats([...Array(99).fill(16),200]);expect(s.frameMs.p50).toBe(16);expect(s.frameMs.worst).toBe(200);expect(s.lowFps).toBe(5);expect(s.stalls).toBe(1)});
 it('adds up textures with their smaller copies, compressed or not',()=>{expect(textureBytes(0x8058,1024,1024)).toBe(4194304);expect(textureBytes(0x8e8c,1024,1024)).toBe(1048576);expect(textureBytes(0x8058,4,4,1,3)).toBe((16+4+1)*4)});
});

describe('the eye indoors',()=>{
 it('opens wide by day, little at night, and never jumps at sunset',()=>{
  expect(openTo(.5)).toBeCloseTo(7.5,5);expect(openTo(-.3)).toBeCloseTo(1.9,5);
  for(let y=-.05;y<.15;y+=.002)expect(Math.abs(openTo(y+.002)-openTo(y))).toBeLessThan(.2);
 });
});
