// The world alone on one page, for the checks and for trying it: `npm run build:star-calendar`.
import {startStarCalendar} from './game';
import {QUALITIES,type Quality} from './quality';
import './star-calendar.css';
const root=document.getElementById('star-calendar')!,p=new URLSearchParams(location.search),q=p.get('quality') as Quality|null,relay=p.get('relay');
startStarCalendar(root,{base:p.get('base')??'./assets/',manual:p.has('manual'),quality:q&&QUALITIES.includes(q)?q:undefined,room:(p.get('room')??'open').replace(/[^\w-]/g,'').slice(0,40)||'open',relay:relay&&/^wss?:\/\//.test(relay)?relay:undefined,name:p.get('name')??undefined,body:p.get('body')==='playerB'?'playerB':p.has('body')?'playerA':undefined,store:p.has('fresh')?null:undefined,
 onLeave:to=>{root.dataset.left=to;const d=document.createElement('p');d.className='lsc-left';d.textContent=to==='lemuria'?'The ring opens toward Lemuria. Inside the Lemuria app this is where Living Earth begins.':'You left the city. Reload the page to come back.';d.style.cssText='position:fixed;inset:0;margin:0;display:grid;place-items:center;background:#0b0a07;color:#f6efdd;font:22px system-ui;padding:8vw;text-align:center;z-index:9';document.body.append(d)}})
 .then(g=>{(root as HTMLElement&{game?:unknown}).game=g;if(p.has('go'))g.act('start')}).catch(e=>{console.error(e);root.textContent='This world could not start: '+(e?.message??e)});
