// A player for the Skysea checks, put into the page with addInitScript. Shared by skysea-calls-check and live/skysea-live-check.
/** Runs in the page. A player who can only press keys and turn: never moved to a place. */
export function BOT(){window.bot=async(name,opts={})=>{
 const g=window.sky,{S,me,stag,world}=g,DT=1/30,key=(t,code)=>document.body.dispatchEvent(new KeyboardEvent(t,{code,bubbles:true})),tap=c=>{key('keydown',c);key('keyup',c)};let n=0;
 const real=opts.real,tick=async(k=1)=>{for(let i=0;i<k;i++){if(real)await new Promise(r=>setTimeout(r,33));else{g.step(DT);if(++n%200===0)await new Promise(r=>setTimeout(r,0))}}};
 const label=()=>g.desk.offer();
 const go=async(x,z,near,{run=true,most=120,stop=()=>false}={})=>{key('keydown','KeyW');if(run)key('keydown','ShiftLeft');else key('keyup','ShiftLeft');let t=0,lx=me.x,lz=me.z,side=0,way=1,k=0;const ok=()=>Math.hypot(me.x-x,me.z-z)<=near||stop();
  while(!ok()&&t<most){S.yaw=Math.atan2(x-me.x,z-me.z);S.look=2;if(side>0){S.yaw+=way*1.3;side-=DT}await tick();t+=DT;if(++k%20===0){if(side<=0&&Math.hypot(me.x-lx,me.z-lz)<.4){side=.9;way=-way}lx=me.x;lz=me.z}}
  key('keyup','KeyW');key('keyup','ShiftLeft');await tick(6);if(!ok())throw Error(`${name}: could not reach ${x.toFixed(1)},${z.toFixed(1)}: at ${me.x.toFixed(1)},${me.y.toFixed(1)},${me.z.toFixed(1)} ${S.mode}`)};
 const use=async re=>{if(!re.test(label()))throw Error(`${name}: wanted ${re}, offered "${label()}" at ${me.x.toFixed(1)},${me.z.toFixed(1)} ${S.mode}`);tap('KeyE');await tick(3)};
 const ride=async()=>{if(S.mode==='ride')return;tap('KeyQ');let t=0;while(Math.hypot(stag.pos.x-me.x,stag.pos.z-me.z)>3&&t++<700)await tick();if(Math.hypot(stag.pos.x-me.x,stag.pos.z-me.z)>3)await go(stag.pos.x,stag.pos.z,2.6,{run:false});S.yaw=Math.atan2(stag.pos.x-me.x,stag.pos.z-me.z);S.look=2;await tick(3);/* Something here may ask first, such as the bell. */for(let i=0;i<3&&!/Ride/.test(label());i++){tap('KeyE');await tick(4)}await use(/Ride/);if(S.mode!=='ride')throw Error(name+': not riding')};
 const off=async()=>{for(let i=0;i<120&&stag.speed>.3;i++)await tick();for(let i=0;i<6&&S.mode==='ride';i++){tap('KeyE');await tick(5)}if(S.mode!=='foot')throw Error(name+': still riding')};
 const call=()=>g.run&&!g.run.done?g.run:null,step=()=>call()?.step??null;
 /** Rides most of a long way, then gets off if the last part is on foot. */
 const near=async(p,r,o={})=>{if(Math.hypot(p.x-me.x,p.z-me.z)>45&&!o.walk){await ride();await go(p.x,p.z,o.stop??9);if(!o.stay)await off()}if(!o.stay||S.mode==='foot')await go(p.x,p.z,r,{run:o.run??false})};
 const spire=async()=>{const sx=0,sz=-150;await near({x:sx,z:sz+17},2);await go(sx,sz+13,1,{run:false});await go(sx,sz+8.6,1,{run:false});const at=a=>[sx+Math.sin(a)*8.7,sz+Math.cos(a)*8.7];for(let a=.3;a<6*Math.PI-.05;a+=.3)await go(...at(a),1,{run:true,most:14})};
 return{g,go,use,ride,off,tick,near,spire,step,call,tap,label,key,S,me,stag,world}};
 window.answerCall=async(id,opts={})=>{const b=await window.bot(id,opts),{g,S,me,stag,world}=b,note=[];let guard=0;const t0=S.time;
  if(!b.call())throw Error(id+': no call begun');
  while(b.call()&&guard++<40){const s=b.step(),was=s.id,to=()=>b.call()?.targets()??[];note.push(s.id);
   const by=l=>[...l].sort((p,q)=>Math.hypot(p.x-me.x,p.z-me.z)-Math.hypot(q.x-me.x,q.z-me.z))[0];
   if(s.kind==='light'){while(b.step()?.id===was){if(!b.call().flame){await b.near(s.source,s.r-1);if(!b.call().flame)await b.use(/flame/)}const p=by(to());if(id==='shell'){const c=world.shellPath,k=q=>c.reduce((a,v,i)=>Math.hypot(v[0]-q.x,v[1]-q.z)<Math.hypot(c[a][0]-q.x,c[a][1]-q.z)?i:a,0);for(let i=k(me);i<=k(p);i++)await b.go(c[i][0],c[i][1],1.8,{run:false,most:20})}await b.go(p.x,p.z,s.r-1,{run:id==='dawn',most:200});await b.use(/Light/)}}
   else if(s.kind==='tend'){while(b.step()?.id===was){const p=by(to()),had=b.call().mask;
     if(id==='bell'){await b.near(p,3.6)}
     else if(id==='gate'&&s.id==='set'){await b.go(p.x,p.z,s.r-1,{run:false})}
     else if(id==='gate'&&p.x<-100&&p.z<-150){const c=world.shellPath;await b.near({x:c[0][0],z:c[0][1]},3);for(const[x,z]of c.slice(1)){if(b.g.run.offer&&/piece/.test(b.label()))break;await b.go(x,z,1.8,{run:false,most:20})}if(!/piece/.test(b.label()))await b.go(p.x,p.z,s.r-.6,{run:false});await b.use(/piece/);for(const[x,z]of[...c].reverse())if(Math.hypot(x-me.x,z-me.z)<40)await b.go(x,z,2.4,{run:false,most:20});continue}
     else await b.near(p,s.r-.8);
     /* Pressing E from the saddle does the task before it gets anyone off, so it may be done by now. */if(b.call()?.mask===had)await b.use(new RegExp(s.verb))}}
   else if(s.kind==='reach'){const p=s.at;if(p.top)await b.spire();else if(id==='gate'){await b.near({x:p.x,z:p.z+17},2);if(world.gate.open<.9){/* not the key: in the app R belongs to the menu */g.act('rest');for(let i=0;i<9000&&world.gate.open<.95;i++){if(!S.rest&&i%30===0)g.act('rest');await b.tick()}if(S.rest)g.act('rest');await b.tick(4)}await b.go(p.x,p.z+9,1.4,{run:false});await b.go(p.x,p.z+2,s.r-2.5,{run:false})}else await b.near(p,s.r-1);await b.tick(5)}
   else if(s.kind==='still'){if(id==='shell')for(const[x,z]of world.shellPath)if(Math.hypot(x-s.at.x,z-s.at.z)<Math.hypot(me.x-s.at.x,me.z-s.at.z)-1)await b.go(x,z,1.8,{run:false,most:20});if(s.at.top){for(let i=0;i<900&&b.step()?.id===was;i++)await b.tick();continue}if(id==='lamps'){await b.go(0,-137,1.2,{run:false});await b.go(0,-141.4,1,{run:false})}if(s.riding&&S.mode==='ride')await b.go(s.at.x,s.at.z,s.r-4,{run:false});else if(Math.hypot(s.at.x-me.x,s.at.z-me.z)>s.r-1)await b.near(s.at,Math.max(.8,s.r-1.4));for(let i=0;i<900&&b.step()?.id===was;i++)await b.tick()}
   else if(s.kind==='pair'){const[p,q]=s.spots;if(opts.pairWith!==undefined){const w=s.spots[opts.pairWith];await b.near(w,1.2);for(let i=0;i<3000&&b.step()?.id===was;i++)await b.tick()}else{await b.ride();await b.go(p.x,p.z,1.2,{run:false});await b.off();await b.go(q.x,q.z,1.2,{run:false});for(let i=0;i<200&&b.step()?.id===was;i++)await b.tick()}}
   else if(s.kind==='ride'){await b.ride();while(b.step()?.id===was){const i=b.call().ring,p=s.rings[i];await b.go(p.x,p.z,3.4,{run:true,stop:()=>!b.call()||b.step()?.id!==was||b.call().ring!==i})}}
   else if(s.kind==='lead'){while(b.step()?.id===was){const r=b.call(),i=r.strays.findIndex((_,k)=>!r.has(k)),q=r.strays[i];await b.ride();await b.go(q.x,q.z,14,{run:true});await b.go(q.x,q.z,4,{run:false});await b.use(/./);if(!q.by)throw Error('herd: the stray did not follow');await b.go(s.home.x,s.home.z,5,{run:false,most:200});for(let k=0;k<300&&!q.home;k++)await b.tick();if(!q.home)throw Error('herd: did not arrive '+JSON.stringify([i,r.strays,me.x,me.z,S.mode]))}}
   if(b.step()?.id===was)throw Error(`${id}: ${was} did not finish at ${me.x.toFixed(1)},${me.y.toFixed(1)},${me.z.toFixed(1)}`)}
  if(!g.run?.done&&g.run)throw Error(id+' not done');if(!g.save.calls.includes(id))throw Error(id+' not kept');return`${id}: ${note.join(' → ')}, ${Math.round(S.time-t0)} s`}}
