// What other people cost a picture: the time of each one alone, and with 1, 7 and 23 simulated walkers in the same place, on the light
// and the full level. `node scripts/live/picture-check.mjs [seconds] [place]`. It draws without a graphics card, as on Paul's computer.
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {cpus} from 'node:os';
import {join_,out,stage,walkers} from './stage.mjs';
const seconds=Number(process.argv[2]??7),levels=(process.argv[3]??'light,full').split(','),s=await stage({more:23}),rows=[];
const time=(p,ms)=>p.evaluate(ms=>new Promise(ok=>{const d=[];let was=performance.now();const end=was+ms,f=t=>{const n=performance.now();d.push(n-was);was=n;if(n<end)requestAnimationFrame(f);else{d.sort((a,b)=>a-b);ok({pictures:d.length,mean:d.reduce((a,b)=>a+b)/d.length,median:d[d.length>>1],worst:d[Math.floor(d.length*.95)]})}};requestAnimationFrame(f)}),ms);
try{
 for(const level of levels){
  const p=await s.open(1,{path:'/sanctuary',viewport:{width:640,height:360},shared:{quality:level}});
  await p.waitForFunction(()=>window.__city&&document.querySelector('.city[data-ready]'),null,{timeout:120000});
  await join_(p,s.code);await p.waitForFunction(()=>window.__live.snap.way==='room'&&window.__live.me().place==='sanctuary');await p.evaluate(()=>window.__city.go(0,74,Math.PI));// The game finds the sharpness this computer can draw; only then is a picture's time its own.
  const sharp=()=>p.evaluate(()=>document.querySelector('.city canvas').width);for(let was=0,same=0,n=0;same<4&&n<25;n++){const now=await sharp();same=now===was?same+1:0;was=now;await new Promise(r=>setTimeout(r,1000))}
  let base=null,bots=[];for(const n of[1,2,8,24]){while(bots.reduce((a,b)=>a+b.all.length,0)<n-1){const have=bots.reduce((a,b)=>a+b.all.length,0);bots.push(await walkers({play:s.play,people:s.people,code:s.code,n:n-1-have,offset:4+have,at:{x:0,z:66},spread:4}))}
   await new Promise(r=>setTimeout(r,n===1?1000:5000));const t=await time(p,seconds*1000);base??=t;const peers=await p.evaluate(()=>window.__livePeers().filter(q=>q.place==='sanctuary').length);
   rows.push({level,people:n,sharp:await sharp(),seen:peers,pictures:t.pictures,mean:+t.mean.toFixed(1),median:+t.median.toFixed(1),worst:+t.worst.toFixed(1),more:+((t.mean/base.mean-1)*100).toFixed(1)});console.log(JSON.stringify(rows.at(-1)));if(n===24)await p.screenshot({path:join(out,'crowd-'+level+'.png')})}
  for(const b of bots)await b.stop();await new Promise(r=>setTimeout(r,2000));const after=await time(p,seconds*1000);rows.push({level,people:'1 again',sharp:await sharp(),mean:+after.mean.toFixed(1),median:+after.median.toFixed(1),worst:+after.worst.toFixed(1)});console.log(JSON.stringify(rows.at(-1)));await p.context().browser().close();
 }
 writeFileSync(join(out,'pictures.json'),JSON.stringify({simulated:true,cores:cpus().length,rows},null,1));if(s.errors.length)console.log(s.errors.slice(0,5));
}finally{await s.close();process.exit()}
