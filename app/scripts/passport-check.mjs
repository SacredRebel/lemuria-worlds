// The passport between worlds with real accounts in the built app: what one account finishes in the Dream, the Celestial Kingdom
// and Lyra is there on its second device, and another account on the same computer sees none of it. The account server is a small
// stand-in like the one in account-save-check.mjs. Build first as that file says (dist-account). What is finished is set by the script.
import {createServer} from 'node:http';
import {createReadStream,existsSync,statSync} from 'node:fs';
import {extname,join,normalize,sep} from 'node:path';
import {chromium} from 'playwright';
const dist=join(import.meta.dirname,'../dist-account'),types={'.html':'text/html','.js':'text/javascript','.wasm':'application/wasm','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});createReadStream(f).pipe(r)});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port,A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',rows={};let bad=0;
const ok=(v,m,more='')=>{console.log((v?'ok    ':'FAIL  ')+m+(more?': '+more:''));if(!v)bad++},cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'},b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const account=uid=>async route=>{const q=route.request(),path=new URL(q.url()).pathname,say=(body,status=200)=>route.fulfill({status,headers:cors,contentType:'application/json',body:JSON.stringify(body)});
 if(q.method()==='OPTIONS'||path.endsWith('/logout'))return route.fulfill({status:204,headers:cors});
 if(path.includes('/rpc/lemuria_')){const a=q.postDataJSON()??{},row=rows[uid]??null;if(path.endsWith('/lemuria_resume_v1'))return say({v:1,accountId:uid,displayName:'',member:true,character:null,saves:row?[row]:[],missions:{accepted:0,verified:0},rooms:[]});
  if(a.p_owner!==uid)return say({code:'42501',message:'Save belongs to another account'},403);if((row?.revision??-1)!==a.p_expected)return say({status:'conflict',replayed:false,current:row});rows[uid]={slot:'auto',revision:(row?.revision??-1)+1,save:a.p_save,deviceId:a.p_device,savedAt:new Date().toISOString()};return say({status:'saved',replayed:false,current:rows[uid]})}
 return say(q.headers().accept?.includes('vnd.pgrst.object')?{id:uid,display_name:'Test traveler',avatar_url:null,region:'',public_opt_in:false}:path.includes('/rpc/')?null:[])};
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),errors=[];
/** One computer; `as` signs an account in on it. */
const computer=async()=>{const c=await browser.newContext({viewport:{width:640,height:400}});await c.route(/^https:/,r=>r.abort());return{c,as:async uid=>{await c.unroute('http://localhost:54321/**').catch(()=>{});await c.route('http://localhost:54321/**',account(uid));const p=await c.newPage();p.setDefaultTimeout(100000);p.on('pageerror',e=>errors.push(e.message.slice(0,200)));
 const exp=Math.floor(Date.now()/1000)+86400,user={id:uid,aud:'authenticated',role:'authenticated',email:'traveler@example.test',app_metadata:{},user_metadata:{},created_at:'2026-01-01T00:00:00Z'};await p.goto(base+'/quanta/none.svg');await p.evaluate(s=>localStorage.setItem('sb-localhost-auth-token',s),JSON.stringify({access_token:b64({alg:'HS256'})+'.'+b64({sub:uid,exp,role:'authenticated'})+'.x',refresh_token:'r',token_type:'bearer',expires_in:86400,expires_at:exp,user}));return p}}};
const WORLDS={
 'the Infinite Dream':{path:'/worlds/infinite-dream',there:()=>{const d=document.querySelector('[data-page=infinite-dream]')?.dream;return d?.started!==undefined&&!!d.place&&!d.ui.startB.disabled&&(window.w=d,true)},do:()=>{const d=window.w;d.ui.start();d.save.done.add('H1');d.save.done.add('H2');d.keep()},has:()=>[...window.w.save.done].join(),want:'H1,H2',none:''},
 'the Celestial Kingdom':{path:'/worlds/celestial-kingdom',there:()=>{const g=[...document.querySelectorAll('div')].find(d=>d.celestial)?.celestial;return!!g?.world()&&!document.querySelector('.cel-go')?.disabled&&(window.w=g,true)},do:()=>{document.querySelector('.cel-go').click();window.w.S.open=3;window.w.ui.menu(window.w.save.settings,{earned:false,tabs:null,gate:3});document.querySelector('[data-leave]').click()},has:()=>String(window.w.S.open),want:'3',none:'0'},
 Lyra:{path:'/worlds/lyra',there:()=>{const g=[...document.querySelectorAll('div')].find(d=>d.lyra)?.lyra;return!!g&&g.S.mode!=='title'&&(window.w=g,true)},do:()=>{const g=window.w;g.act('use');g.save.done=5;g.save.step=0;g.save.marks=[];g.leave()},has:()=>String(window.w.save.done),want:'5',none:'0'},
};
const go=async(p,W)=>{await p.goto(base+W.path);await p.waitForFunction(W.there,null,{polling:200})},reads=(p,W,want)=>p.waitForFunction(([f,want,there])=>{try{return(0,eval)('('+there+')')()&&(0,eval)('('+f+')')()===want}catch{return false}},[W.has.toString(),want,W.there.toString()],{polling:300,timeout:40000}).then(()=>true,()=>false);
const one=await computer(),two=await computer();
await Promise.all(Object.entries(WORLDS).slice(...(process.argv[2]?[+process.argv[2],+process.argv[2]+1]:[0])).map(async([name,W])=>{try{
 const p=await one.as(A);await go(p,W);ok(await reads(p,W,W.none),name+': a new account begins at the beginning');await p.evaluate(W.do);
 for(let i=0;i<160&&!JSON.stringify(rows[A]?.save??'').includes('world-'+({Lyra:'lyra'}[name]??(/Dream/.test(name)?'infinite-dream':'celestial')));i++)await p.waitForTimeout(250);await p.waitForTimeout(1500);
 ok(JSON.stringify(rows[A]?.save??'').includes('world-'),name+': what is finished reaches the account');
 const q=await two.as(A);await go(q,W);ok(await reads(q,W,W.want),name+': it is there on the second device',await q.evaluate(W.has));await q.close();
}catch(e){ok(false,name,e.message.slice(0,200))}}));
await Promise.all(one.c.pages().map(p=>p.close()));
await Promise.all(Object.entries(WORLDS).slice(...(process.argv[2]?[+process.argv[2],+process.argv[2]+1]:[0])).map(async([name,W])=>{try{const p=await one.as(B);await go(p,W);await p.waitForTimeout(2500);ok(await reads(p,W,W.none),name+': another account on the same computer sees none of it',await p.evaluate(W.has))}catch(e){ok(false,name,e.message.slice(0,200))}}));
ok(!JSON.stringify(rows[B]?.save??'').includes('Mission H1')&&!/world-(lyra|celestial|infinite)/.test(JSON.stringify(rows[B]?.save??'')),'and nothing of it is written to that account');
ok(!errors.length,'no page errors',[...new Set(errors)].join(' | '));await browser.close();server.close();process.exit(bad?1:0);
