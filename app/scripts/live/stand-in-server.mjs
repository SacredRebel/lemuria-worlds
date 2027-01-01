// The stand-in for sign-in and for Playground's database, on this computer only. Four made-up players, no passwords, nothing kept.
import {createServer} from 'node:http';
import {StandIn} from './stand-in.mjs';
const HOST=/^(localhost|127\.0\.0\.1)(:\d+)?$/,b64=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
export const PLAYERS=['Amara','Bodhi','Cleo','Davi'].map((name,i)=>({uid:'00000000-0000-4000-8000-00000000000'+(i+1),name,/* so that nobody looks like anybody else; changed as usual in the game */figure:['coral','sol','iris','jasper'][i]}));
/** Looks like a public key and a sign-in, and is neither: nothing but this file would ever accept them. */
export const PUBLIC_KEY=[b64({alg:'none',typ:'JWT'}),b64({iss:'stand-in',role:'anon'}),'stand-in'].join('.');
export function standInServer({people=PLAYERS,more=0}={}){
 const all=[...people,...Array.from({length:more},(_,i)=>({uid:'00000000-0000-4000-8000-'+String(i+100).padStart(12,'0'),name:'Visitor '+(i+1)}))];
 const play=new StandIn({people:all,friends:all.slice(0,4).flatMap((a,i)=>all.slice(i+1,4).map(b=>[a.uid,b.uid]))}),fresh=new Map(),user=p=>({id:p.uid,aud:'authenticated',role:'authenticated',email:null,app_metadata:{},user_metadata:{name:p.name},identities:[],created_at:'2026-01-01T00:00:00Z'});
 const session=(p,sid)=>{const at=Math.floor(Date.now()/1000),{token:made,sid:s}=play.signIn(p.uid),access_token=[b64({alg:'none',typ:'JWT'}),b64({sub:p.uid,session_id:sid??s,role:'authenticated',aud:'authenticated',iat:at,exp:at+3600}),'stand-in-'+made.slice(-12)].join('.');play.sessions.delete(made);play.sessions.set(access_token,{uid:p.uid,sid:sid??s});const refresh_token='again-'+made.slice(-12);fresh.set(refresh_token,{p,sid:sid??s});return{access_token,refresh_token,token_type:'bearer',expires_in:3600,expires_at:at+3600,user:user(p)}};
 const server=createServer((q,r)=>{
  const origin=q.headers.origin,near=!origin||HOST.test(origin.replace(/^https?:\/\//,'')),cors=near&&origin?{'access-control-allow-origin':origin,'access-control-allow-headers':'authorization,apikey,content-type,x-client-info,x-supabase-api-version,prefer,content-profile,accept-profile,accept','access-control-allow-methods':'GET,POST,OPTIONS,PATCH,PUT','access-control-max-age':'600'}:{};
  const say=(code,v)=>{r.writeHead(code,{...cors,'content-type':'application/json'});r.end(JSON.stringify(v))};if(!near||!HOST.test(q.headers.host??'')){say(403,{message:'Only on this computer'});return}if(q.method==='OPTIONS'){r.writeHead(204,cors);r.end();return}
  let raw='';q.on('data',c=>{raw+=c;if(raw.length>50_000)q.destroy()});q.on('end',()=>{const url=new URL(q.url,'http://x'),path=url.pathname;let body={};try{body=raw?JSON.parse(raw):{}}catch{say(400,{message:'Invalid request'});return}const token=(q.headers.authorization??'').slice(7),me=play.sessions.get(token);
   if(path==='/rest/v1/rpc/lemuria_live_v1'){if(!me){say(401,{message:'JWT expired'});return}try{say(200,play.act(token,body.p_action,body.p_data??{}))}catch(e){say(400,{message:e.message})}return}
   if(path==='/rest/v1/rpc/lemuria_square_v1'){if(!me){say(401,{message:'JWT expired'});return}try{say(200,play.square(token))}catch(e){say(400,{message:e.message})}return}
   if(path==='/auth/v1/token'){const f=fresh.get(body.refresh_token);if(!f){say(400,{error_code:'refresh_token_not_found',msg:'Sign in again'});return}fresh.delete(body.refresh_token);say(200,session(f.p,f.sid));return}
   if(path==='/auth/v1/user'){if(me)say(200,user(all.find(p=>p.uid===me.uid)));else say(401,{msg:'Sign in again'});return}
   if(path==='/auth/v1/logout'){play.signOut(token);say(200,{});return}if(path==='/auth/v1/health'){say(200,{ok:true});return}
   if(path==='/rest/v1/profiles'&&me){const p=all.find(x=>x.uid===me.uid),row={id:p.uid,display_name:p.name,avatar_url:null,region:'',public_opt_in:false};say(200,/vnd\.pgrst\.object/.test(q.headers.accept??'')?row:[row]);return}
   // Saving to an account is not part of trying this out: the game keeps to this browser.
   say(404,{code:'PGRST202',message:'Not part of the stand-in'})})});
 return{play,people:all,session,server,listen:port=>new Promise((ok,no)=>{server.once('error',no);server.listen(port,'127.0.0.1',()=>ok(server.address().port))}),close:()=>{server.closeAllConnections?.();server.close()}};
}
