// Plays the whole campaign in the real game: goes to each goal, uses what is offered there, and solves each puzzle through the
// buttons of its own card. It appears at places instead of walking (tests/lyra.test.ts proves that each can be walked to).
//   node scripts/lyra/play-check.mjs [from quest] [to quest]      needs the dev server (see bench.mjs)
import {bench} from './bench.mjs';
const from=Number(process.argv[2]??0),to=Number(process.argv[3]??35),{browser:b,page:p,errors:errs,start}=await bench({width:320,height:180});
await start({v:1,done:from,settings:{quality:'mobile'}},'1');
const log=await p.evaluate(async({from,to})=>{const g=window.g,log=[],step=(n=1)=>{for(let i=0;i<n;i++)g.step(.05)},btn=t=>[...document.querySelectorAll('.ly-card button')].find(b=>b.textContent===t||b.getAttribute('aria-label')===t),sleep=ms=>new Promise(r=>setTimeout(r,ms));
 let guard=0;while(g.save.done<to&&guard++<900){step(2);const q=g.journey.main,s=g.journey.step;if(!s)break;const go=g.goal();const key=q.id+'/'+s.id+'/'+g.save.marks.length;
  if(s.realm!==g.save.realm||s.kind==='gate'){const w=s.kind==='gate'?s.to:s.realm;if(g.save.realm===w&&s.kind==='gate'){/* back home first */const home=w==='aurelia'?'arcturus':'aurelia';await g.travel(home,undefined,false);continue}if(g.place.gate){g.put({x:g.place.gate.x,y:g.place.gate.y,z:g.place.gate.z+(g.save.realm==='aurelia'?2.2:-2)});step(2);const o=g.offer();if(!o||!/star gate/.test(o.label)){log.push('NO GATE at '+key+' '+o?.label);break}o.run();const name=S.REALM[w].name;const c=[...document.querySelectorAll('.ly-stars button')].find(b=>b.textContent.includes(name));if(!c||c.disabled){log.push('ROAD SHUT '+key);break}c.click();for(let i=0;i<200&&(g.save.realm!==w||g.locals.length<S.NPCS.filter(n=>n.realm===w).length);i++)await sleep(20);step(3)}continue}
  if(s.kind==='go'){g.put(s.at);step(3)}
  else if(s.kind==='rings'){const h=S.ringsOf(s);if(!g.me.fly){g.act('jump');step(4);g.act('jump');step(1);if(!g.me.fly){log.push('NO WINGS '+key);break}}const r=h[g.save.marks.length];Object.assign(g.me,{x:r.x,y:r.y-1,z:r.z});step(1)}
  else{const l=s.kind==='talk'?g.locals.find(l=>l.npc?.id===s.who):null,at=l?{x:l.at.x+Math.sin(l.yaw)*1.4,y:l.at.y,z:l.at.z+Math.cos(l.yaw)*1.4}:go.at;g.put(s.kind==='song'?{x:at.x,y:at.y,z:at.z+1}:at);step(3);const o=g.offer();if(!o){log.push('NOTHING OFFERED '+key);break}o.run();
   if(s.kind==='talk'){let n=0;while(!btn('I will')&&btn('Go on')&&n++<9)btn('Go on').click();if(!btn('I will')){log.push('NO TALK '+key+' '+o.label);break}btn('I will').click()}
   else if(s.kind==='song'){if(!btn('Listen')){log.push('NO SONG '+key+' '+o.label);break}for(const n of s.tune){btn('Bell '+(n+1))?.click()}g.close()}
   else if(s.kind==='dials'){const names=['Outer ring','Middle ring','Inner ring'];for(let i=0;i<3&&g.card;i++)for(let k=0;k<s.want[i];k++)btn(names[i]+', on')?.click();if(g.card){log.push('RINGS DID NOT OPEN '+key);break}}
  }step(1);const now=g.journey.main?.id+'/'+g.journey.step?.id+'/'+g.save.marks.length;if(now===key){log.push('STUCK '+key+' offer='+g.offer()?.label);break}}
 log.push('done '+g.save.done+' keys '+g.journey.keys+' form '+g.save.form+' realm '+g.save.realm+' steps '+guard);return log},{from,to});
console.log(log.join('\n'));
const kept=await p.evaluate(()=>JSON.parse(localStorage.getItem('lemuria:lyra:v1')).done);console.log('kept in the save: '+kept);if(errs.length)console.log([...new Set(errs)].slice(0,6).join('\n'));
await b.close();process.exit(kept===to&&!errs.length?0:1);
