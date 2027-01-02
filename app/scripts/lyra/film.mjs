// Frames of "LYRA: THE CELESTIAL ORIGINS", drawn by the game itself at the size asked for (nothing is enlarged), and its score,
// composed by the game's own sound code. Paths: src/worlds/lyra/film.ts. Needs the dev server (see bench.mjs).
//   node scripts/lyra/film.mjs <out> <w> <h> <fps> <mobile|desktop|ultra|cinematic> <from s> <to s> [t,t,…]
//   node scripts/lyra/film.mjs <out> score
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {bench} from './bench.mjs';
const [out,W,H,fps,q,a,b,only]=process.argv.slice(2),w=+W,h=+H;mkdirSync(out,{recursive:true});
if(W==='score'){
 const {browser,page:p}=await bench({width:320,height:180}),wav=await p.evaluate(async()=>{
  const{createSound}=await import('/src/worlds/lyra/sound.ts'),{FILM}=await import('/src/worlds/lyra/film.ts'),rate=44100,secs=93,c=new OfflineAudioContext(2,rate*secs,rate),s=createSound(c,.9,1),IN={hall:1,'star-room':1,council:.9},cues=[[16.2,()=>s.gate()],[45,()=>s.touch()],[79,()=>s.won()],[84.6,()=>s.key()]];let last='';
  for(let i=1;i<secs*10-1;i++){const t=i/10;c.suspend(t).then(()=>{let k=t,shot=FILM[FILM.length-1];for(const f of FILM){if(k<f.secs){shot=f;break}k-=f.secs}if(shot.realm!==last){s.realm(shot.realm);last=shot.realm}
   s.tick({speed:t<17?0:t<28?3:Math.min(7,3+t/20),indoor:IN[shot.id]??0,water:shot.realm==='sirius'?1:shot.id==='over'?.3:0,under:shot.id==='library',height:shot.realm==='aerie'?30:shot.id==='over'?40:2,mates:t>79?3:0,time:t,quiet:false});while(cues.length&&t>=cues[0][0])cues.shift()[1]();c.resume()})}
  const r=await c.startRendering(),n=r.length,v=new DataView(new ArrayBuffer(44+n*4)),str=(o,x)=>[...x].forEach((q,i)=>v.setUint8(o+i,q.charCodeAt(0)));str(0,'RIFF');v.setUint32(4,36+n*4,true);str(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,rate,true);v.setUint32(28,rate*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,n*4,true);
  const A=r.getChannelData(0),B=r.getChannelData(1);let peak=0;for(let i=0;i<n;i++){peak=Math.max(peak,Math.abs(A[i]),Math.abs(B[i]))}const g=.89/peak;for(let i=0;i<n;i++){v.setInt16(44+i*4,A[i]*g*32767,true);v.setInt16(46+i*4,B[i]*g*32767,true)}
  let x='';const u=new Uint8Array(v.buffer);for(let i=0;i<u.length;i+=32768)x+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(x)});
 writeFileSync(out+'/score.wav',Buffer.from(wav,'base64'));await browser.close();process.exit(0);
}
const {browser,page:p,start,errors}=await bench({width:w,height:h});await start({v:1,done:35,settings:{quality:q}});await p.evaluate(async t=>{await g.film(t);g.draw()},only?+only.split(',')[0]:+a);await p.waitForLoadState('networkidle');
await p.evaluate(()=>{
 // The last shot: four travellers before the gate, in the game's own forms, shown the way companions are shown.
 const cast=[['lyran',-2.6,229.6],['arcturian',-.9,230.6],['avian',.9,230.6],['sirian-tide',2.5,229.7],['pleiadian-man',0,232]].map(([form,x,z],i)=>({id:'cast'+i,name:'',x,y:.35,z,yaw:0,speed:0,act:'idle',tag:{realm:'aurelia',form,dye:0,chamber:null}}));
 g.setCompany({kind:'tabs',pace:20,mates:()=>window.castOn?cast:[],move(){},gesture(){},leapt(){},close(){}});
 const st=document.createElement('style');st.textContent='#r *:not(canvas){visibility:hidden!important}';document.head.append(st)});
const ts=only?only.split(',').map(Number):Array.from({length:Math.round((b-a)*fps)},(_,i)=>+a+i/fps);let last='';
for(const t of ts){const n=String(Math.round(t*fps)).padStart(5,'0'),f=out+'/f'+n+'.jpg';if(existsSync(f))continue;const s=Date.now();
 const r=await p.evaluate(async({t,w,h,dt,last})=>{window.castOn=t>=85;const id=await g.film(t,w,h);if(id!==last){for(let i=0;i<24;i++)g.step(.05);await new Promise(r=>setTimeout(r,300));for(let i=0;i<4;i++)g.step(.05)}else g.step(dt);await g.film(t,w,h);g.draw();const c=document.querySelector('#r canvas');return{id,w:c.width,h:c.height,u:c.toDataURL('image/jpeg',.94)}},{t,w,h,dt:1/fps,last});last=r.id;
 writeFileSync(f,Buffer.from(r.u.split(',')[1],'base64'));if(only||ts.indexOf(t)%48===0)console.log(r.id,r.w+'x'+r.h,Date.now()-s+'ms')}
if(errors.length)console.log([...new Set(errors)].join('\n'));await browser.close();
