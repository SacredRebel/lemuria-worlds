// Real gameplay: the built game, its own controls and screen. node gameplay.mjs [--test] shot...
import {serve,open} from './game_lib.mjs';import {mkdirSync,writeFileSync,existsSync} from 'node:fs';
export const SHOTS={
 run:{s:6,at:[6,-14,.5],aim:[.5,-.16,4.2],moves:[[0,['forward']],[1.2,['forward','sprint']],[3.2,'jump']],yaw:[[0,.5],[3,.5],[6,.1]]},
 garden:{s:5,at:[26,-36,0],aim:[0,-.3,4.4],moves:[[0,['forward']],[1.6,['use']],[3,[]],[3.3,['use']],[4.4,[]]],yaw:[[0,0],[5,.35]]},
 estate:{s:6,at:[588,-14,.27],aim:[.27,-.1,4.2],moves:[[0,['forward']]],yaw:[[0,.27],[1.8,-.45],[6,-.2]]},
 lake:{s:5,at:[-797,1036,-1.7],aim:[-1.7,-.14,4.6],moves:[[0,['forward']],[2,['forward','sprint']]],yaw:[[0,-1.7],[5,-1.45]]},
 ridge:{s:5,at:[-1284,-62,0],aim:[0,-.2,4.6],moves:[[0,['forward']]],yaw:[[0,0],[5,-.35]]},
 octave:{s:5,at:[497,256,0],aim:[0,-.08,4.4],moves:[[0,['forward']]],yaw:[[0,.12],[5,-.25]]},
 healing:{s:5,at:[-130,-182,0],aim:[0,-.08,4.4],moves:[[0,['forward']]],yaw:[[0,-.15],[5,.1]]},
 village:{s:5,at:[-6,-30,3.3],aim:[3.3,-.1,4.2],moves:[[0,['forward']]],yaw:[[0,3.3],[5,2.8]]},
};
const lerp=(k,t)=>{for(let i=1;i<k.length;i++)if(t<=k[i][0]){let u=(t-k[i-1][0])/(k[i][0]-k[i-1][0]);u=u*u*(3-2*u);return k[i-1][1]+(k[i][1]-k[i-1][1])*u}return k.at(-1)[1]};
const a=process.argv.slice(2),test=a.includes('--test'),W=+(process.env.W||1280),H=W*9/16,FPS=24,OUT='/home/user/film/renders/game'+(test?'-test':''),dist=process.env.DIST||'/home/user/worlds-l7002/app/dist';
const site=await serve(dist);
for(const n of a.filter(x=>x[0]!='-')){const s=SHOTS[n],dir=OUT+'/'+n;mkdirSync(dir,{recursive:true});const g=await open(site,{w:W,h:H});await g.f('place',...s.at);await g.settle();await g.f('aim',...s.aim);await g.run(1/24,6);
 let i0=0;const N=s.s*FPS,t0=Date.now();let mv=0,drawn=0;
 for(let i=i0;i<N;i++){const t=i/FPS;for(;mv<s.moves.length&&s.moves[mv][0]<=t+1e-6;mv++){const m=s.moves[mv][1];if(m==='jump')await g.f('jump');else await g.f('hold',m)}await g.f('aim',lerp(s.yaw,t),s.aim[1],s.aim[2]);
  if(test&&i%Math.floor(N/4)!==Math.floor(N/8)){await g.run(1/FPS);continue}
  await g.shot(1/FPS,`${dir}/${String(i).padStart(5,'0')}.jpg`);drawn++}
 writeFileSync(dir+'/done.json',JSON.stringify({shot:n,class:'gameplay',frames:drawn,fps:FPS,size:[W,H],secondsPerFrame:(Date.now()-t0)/1000/drawn,errors:g.errors,build:'lemuria-worlds@0bca86292679 (branch worlds/L70-02-render-engine, not released)',def:s},null,1));await g.browser.close();console.log(n,drawn,'frames',((Date.now()-t0)/1000/drawn).toFixed(2),'s each',g.errors.slice(0,2))}
process.exit(0);
