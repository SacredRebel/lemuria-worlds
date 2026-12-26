// Plays the whole story through the same buttons a person uses, walking the navigation mesh. env SHOTS=1 takes pictures.
import{createRequire}from'node:module';const{chromium}=createRequire(import.meta.url)('playwright');import{serve}from'./serve.mjs';import{readFileSync,writeFileSync}from'node:fs';
const S=process.env.WORK,PLAY=process.env.PLAY,APP=new URL('../../../../app',import.meta.url).pathname;const{init,importNavMesh,NavMeshQuery}=await import('recast-navigation');
await init();const{navMesh}=importNavMesh(new Uint8Array(readFileSync(PLAY+'/assets/navmesh.bin'))),Q=new NavMeshQuery(navMesh,{maxNodes:65535}),A=JSON.parse(readFileSync(PLAY+'/assets/anchors.json')).anchors;
const s=await serve(PLAY),b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:960,height:540}});const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,300))});p.on('pageerror',e=>errs.push(e.stack.slice(0,500)));
await p.goto(`http://127.0.0.1:${s.address().port}/?manual&fresh&quality=${process.env.Q??'low'}`);await p.waitForFunction(()=>document.getElementById('star-calendar').game,null,{timeout:120000,polling:300});
await p.evaluate(()=>{window.G=document.getElementById('star-calendar').game;G.act('start');
 window.walk=(pts,max)=>{const B=G.body,t0=G.S.time;let i=0,best=1e9,stuck=0;while(i<pts.length&&G.S.time-t0<max){const w=pts[i],dx=w[0]-B.at.x,dz=w[2]-B.at.z,d=Math.hypot(dx,dz),last=i===pts.length-1;if(d<(last?.55:.45)&&Math.abs(w[1]-B.at.y)<2.4){i++;best=1e9;stuck=0;continue}if(d<best-.05&&!(stuck>14&&stuck%60>14&&stuck%60<44)){best=d;stuck=0}else if(++stuck>300)return{ok:false,i,n:pts.length,at:B.at.toArray(),want:w,t:G.S.time-t0};G.steer.on=true;let sx=dx/d,sz=dz/d;if(stuck>14&&stuck%60>14){const g=stuck%120<60?1:-1,a=stuck%60<44?1.75*g:.5*g,c=Math.cos(a),q=Math.sin(a);[sx,sz]=[sx*c-sz*q,sx*q+sz*c]}G.steer.x=sx;G.steer.z=sz;G.steer.run=d>1||!last;G.S.look=Math.atan2(dx,dz);G.tick(1/30,false)}G.steer.on=false;G.steer.x=G.steer.z=0;for(let k=0;k<6;k++)G.tick(1/30,false);return{ok:i>=pts.length,at:B.at.toArray(),t:G.S.time-t0}}});
let shot=0;const snap=async n=>{if(!process.env.SHOTS)return;await p.evaluate(()=>{G.tick(.05);G.tick(.05)});await p.screenshot({path:`${S}/play-${String(++shot).padStart(2,'0')}-${n}.jpg`,type:'jpeg',quality:90})};
let walked=0,secs=0;const bad=[];
async function to(id,off){const at=await p.evaluate(()=>G.body.at.toArray()),v={x:A[id].x,y:A[id].h,z:-A[id].n};const r=Q.computePath({x:at[0],y:at[1],z:at[2]},v,{halfExtents:{x:2,y:2.5,z:2},maxPathPolys:4096,maxStraightPathPoints:4096});let pts=r.path.map(q=>[q.x,q.y,q.z]).slice(1);
 // stop just short of what you use, as a person would
 const e=pts.at(-1),f=pts.at(-2)??at,d=Math.hypot(e[0]-f[0],e[2]-f[2]);if(d>1.1){const k=(d-(off??.95))/d;pts[pts.length-1]=[f[0]+(e[0]-f[0])*k,f[1]+(e[1]-f[1])*k,f[2]+(e[2]-f[2])*k]}
 let len=0,c=at;for(const q of pts){len+=Math.hypot(q[0]-c[0],q[2]-c[2]);c=q}walked+=len;const w=await p.evaluate(([p,m])=>walk(p,m),[pts,30+len/2]);secs+=w.t;if(!w.ok){bad.push([id,w]);console.log('  STUCK',id,JSON.stringify(w))}return w}
const use=async(id,k='use')=>p.evaluate(([id,k])=>{const a=G.S.near;if(a?.id!==id)return{no:a?.id??null};G.act(k);G.tick(1/30,false);return{ok:1}},[id,k]);
const state=()=>p.evaluate(()=>({f:G.shared.facts.length,done:G.shared.facts}));
const{build}=await import('esbuild');await build({entryPoints:[APP+'/src/worlds/star-calendar/missions.ts'],bundle:true,format:'esm',outfile:S+'/m.mjs'});const M=await import(S+'/m.mjs');
await snap('start');
for(const m of M.MISSIONS){const w0=walked;for(const st of m.steps){
 const go=async(id,n=1,k)=>{if(n<1)return;let w=await to(id);for(let i=0;i<n;i++){let r=await use(id,k);if(r.no!==undefined){await to(id,.35);r=await use(id,k)}if(r.no!==undefined){bad.push([id,'not in reach, near '+r.no]);console.log('  NOREACH',id,r.no,w.at);await p.evaluate(id=>G.press(id),id)}}};
 if(st.kind==='touch')for(const id of st.at)await go(id);
 if(st.kind==='pair')for(const id of st.at)await go(id);
 if(st.kind==='dial')for(let i=0;i<st.at.length;i++){const up=(st.goal[i]-st.start[i]+st.size)%st.size,dn=st.size-up;if(i===st.at.length-1)await snap(m.id);if(up)await go(st.at[i],Math.min(up,dn),up<=dn?'use':'back')}
 if(st.kind==='days'){for(const[i,n]of[[2,4],[1,0],[0,6]])await go(st.at[i],n)}
 if(st.kind==='order')for(const i of st.goal)await go(st.at[i]);
 const ok=(await state()).done.includes(`${m.id}.${st.id}`);if(!ok){bad.push([m.id,st.id,'not finished']);console.log('  NOT DONE',m.id,st.id)}}
 await snap(m.id+'-done');console.log(m.id.padEnd(9),'walked',Math.round(walked-w0),'m');if(bad.length>14)break}
await p.evaluate(()=>{let n=0;while(G.S.mode==='film'&&n++<1200)G.tick(1/30,false)});await snap('open');await to('portal.gate');const end=await p.evaluate(()=>{for(let i=0;i<30;i++)G.tick(1/30,false);const n=G.S.near;G.act('use');return{near:n,left:document.getElementById('star-calendar').dataset.left}});
console.log('end',JSON.stringify(end),'walked',Math.round(walked),'m in',Math.round(secs),'s of play · errors',errs.length,errs[0]??'','· problems',bad.length);
await b.close();s.close();
