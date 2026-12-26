// Frames a second in both worlds, standing and running, for one build. SET=<folder> node lab/speed-one.mjs <label>
import {open,wait,base,done,info,ok} from './kit.mjs';
const label=process.argv[2],size=process.argv[3]??'pc';
const frames=(p,s)=>p.evaluate(s=>new Promise(r=>{let n=0,t0=performance.now();const f=t=>{n++;if(t-t0>s*1000)r(+(n/((t-t0)/1000)).toFixed(2));else requestAnimationFrame(f)};requestAnimationFrame(f)}),s);
try{
 const p=await open(size,()=>{localStorage.setItem('lemuria:lyra:v1',JSON.stringify({v:1,done:0,step:0,marks:[],side:{},read:[],realm:'aurelia',at:null,form:'lyran',dye:0,rooms:Array(9).fill(0),settings:{quality:'mobile',volume:0,music:0,look:1,invert:false,calm:true,fps:false}}));localStorage.setItem('lemuria-infinite-dream-v1',JSON.stringify({settings:{quality:'low'}}))});
 await p.setViewportSize({width:640,height:360});
 await p.goto(base+'/worlds/infinite-dream');await p.waitForFunction(()=>{const h=document.querySelector('[data-page=infinite-dream]'),r=h?.shadowRoot??document,b=[...r.querySelectorAll('.d-title button')][0];return b&&!b.disabled&&(b.click(),true)},null,{timeout:240000,polling:500});await wait(6000);const d=await frames(p,20);
 await p.goto(base+'/worlds/lyra');await p.waitForFunction(()=>[...document.querySelectorAll('.lyra')].some(e=>e.lyra&&e.lyra.S.mode==='foot'),null,{timeout:240000,polling:500});await wait(9000);const l=await frames(p,20);
 info('speed '+label,{dream:d,lyra:l});
}catch(e){ok(false,e.message.split('\n')[0])}
await done();
