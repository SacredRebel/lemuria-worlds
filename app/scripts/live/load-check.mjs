// Simulated players against the disposable local backend: how long one update takes and how fresh others look as a world,
// then several worlds, fill up. These are scripts, not people, and this machine is not Supabase: it finds the shape, not
// the capacity of production. Never point it at a hosted project (the harness only knows loopback).
//   node scripts/live/load-check.mjs [2 5 10 25 50]
import {writeFileSync} from 'node:fs';import {join} from 'node:path';import {execFileSync} from 'node:child_process';import {account,out} from './harness.mjs';
const sizes=process.argv.slice(2).map(Number).filter(Boolean),wait=ms=>new Promise(r=>setTimeout(r,ms)),pick=(a,q)=>a.length?+a.sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*q))].toFixed(0):null,SECONDS=8,rows=[];
const most=Math.max(...(sizes.length?sizes:[50])),all=[];for(let i=0;i<most;i+=10)all.push(...await Promise.all(Array.from({length:Math.min(10,most-i)},(_,k)=>account('load'+(i+k)))));
const cap=Number(execFileSync('docker',['exec','-i','-e','PGPASSWORD=postgres','lemlive-db','psql','-h','localhost','-U','postgres','-d','postgres','-qAt','-c',"select column_default from information_schema.columns where table_name='live_worlds' and column_name='cap'"],{encoding:'utf8'}).trim()||0);
for(const n of sizes.length?sizes:[2,5,10,25,50]){
 const team=all.slice(0,n),PER=cap&&cap<n?cap:12,codes=[];const heads=Math.ceil(n/PER);for(let h=0;h<heads;h++){const e=await team[h*PER].rpc('create',{title:'Load',kind:'invited',guided:false,takeover:true});codes.push(e.shared.code)}
 await Promise.all(team.map((a,i)=>i%PER?a.rpc('enter',{code:codes[Math.floor(i/PER)],takeover:true}):null));
 const trip=[],fresh=[],chat=[],errs={};let bytes=0,updates=0;const end=Date.now()+SECONDS*1000,sentAt=new Map();
 await Promise.all(team.map(async(a,i)=>{await wait(Math.random()*200);let since=0,first=true,k=0,talk=Date.now()+1000+Math.random()*3000;while(Date.now()<end){const t=performance.now(),w=Date.now();try{const s=await a.rpc('sync',{place:'earth',x:14+Math.sin(w/4000+i)*8,y:0,z:-21+Math.cos(w/4000+i)*8,yaw:0,speed:2,act:'walk',look:'default',away:false,travel:first,since,full:k++%9===0,rev:first?0:1e9});first=false;since=s.cursor;const d=performance.now()-t;trip.push(d);updates++;bytes+=JSON.stringify(s).length;for(const p of s.peers)fresh.push(s.now-p.at);for(const e of s.events)if(e.kind==='chat'&&!e.mine&&sentAt.has(e.body.text))chat.push(Date.now()-sentAt.get(e.body.text))}catch(e){errs[e.message]=(errs[e.message]??0)+1}
   if(Date.now()>talk){talk=Infinity;const m='m'+n+'-'+i;sentAt.set(m,Date.now());await a.rpc('say',{id:crypto.randomUUID(),text:m,scope:'world'}).catch(e=>{errs[e.message]=(errs[e.message]??0)+1})}
   await wait(Math.max(0,200-(performance.now()-t)))}}));
 rows.push({players:n,worlds:heads,updatesPerSecond:Math.round(updates/SECONDS),updateMs:{p50:pick(trip,.5),p95:pick(trip,.95)},otherPlayersAgeMs:{p50:pick(fresh,.5),p95:pick(fresh,.95)},chatMs:{p50:pick(chat,.5),p95:pick(chat,.95),n:chat.length},downKBPerPlayerSecond:+(bytes/1024/SECONDS/n).toFixed(2),errors:errs});console.log(JSON.stringify(rows.at(-1)));
 await Promise.all(team.map(a=>a.rpc('leave').catch(()=>{})));await wait(300)}
writeFileSync(join(out,'load.json'),JSON.stringify({at:new Date().toISOString(),simulated:true,where:'one 4-core container running the players, Postgres, PostgREST and GoTrue',worldLimit:cap,rows},null,1));process.exit(rows.some(r=>Object.keys(r.errors).length)?1:0);
