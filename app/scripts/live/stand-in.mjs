// A small stand-in for Playground's lemuria_live_v1, in memory, for trying things out and for tests. It follows the real function
// (playground-app, supabase/migrations/20261222030000_lemuria_live.sql) line by line where the game or the room can notice it.
// With `safety` (the usual) it also follows the safety change that is proposed for it (branch arch/live-safety); without, the older one.
// It knows no passwords and no real people, keeps nothing, and is never part of the built site (tests/stand-in.test.ts).
import {randomUUID} from 'node:crypto';
const ID=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i,PLACE=/^[a-z0-9:-]{1,64}$/,LETTERS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ACTS=['idle','walk','run','air','crouch','sit','wave','heart','dance'],LOOKS=['default','feminine','masculine','aarav','ananya'];
const PIECES={path:[1,1,0,40],planter:[2,1,1,8],bench:[2,1,1,6],table:[2,2,1,3],lantern:[1,1,1,12],arch:[3,1,0,3],water:[2,2,1,2],tree:[2,2,1,6],flowers:[1,1,0,24],screen:[2,1,1,6],stones:[1,1,1,10],birdhouse:[1,1,1,4]};
const STEPS=[['habitat','clear-north','earth',-1120,-222,5],['habitat','clear-south','earth',-1120,-198,5],['habitat','sow-east','earth',-1108,-210,5],['habitat','sow-west','earth',-1132,-210,5],['habitat','shelter','earth',-1111,-201,5],['habitat','perch','earth',-1129,-219,5],['water','mulch','earth',-980,1202,5],['water','swale','earth',-968,1214,5],['water','gravel','earth',-980,1226,5],['water','leak','earth',-992,1214,5],['water','gauge','earth',-971,1205,5],['explore','village','earth',0,14,22,1],['explore','garden','earth',26,-46,18,1],['explore','healing-gardens','earth',-1460,160,30,1],['explore','hearth-house','house:l63-sg-01-octave-hearth-house',0,0,200,1]]
 .map(([activity,step,place,x,z,r,together])=>({activity,step,place,x,z,r,together:Boolean(together)}));
const no=m=>{throw Error(m)},num=v=>typeof v==='number'&&Number.isFinite(v),int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b,clean=s=>String(s??'').replace(/[<>\p{Cc}]/gu,'').replace(/\s+/g,' ').trim(),r2=n=>Math.round(n*100)/100;
const both=(a,b)=>a<b?a+'|'+b:b+'|'+a;
export class StandIn{
 /** People, each with a name; `friends`: pairs who know each other already. */
 constructor({people=[],friends=[],now=()=>Date.now(),open=true,safety=true}={}){
  this.now=now;this.safety=safety;this.held=[];this.open=open;this.people=new Map();this.worlds=new Map();this.here=new Map();this.contacts=new Map();this.blocks=new Set();this.calls=[];this.invites=[];this.keep=new Set();this.reports=[];this.sessions=new Map();this.n=0;this.asked=0;
  for(const p of people)this.person(p.uid,p.name);for(const[a,b]of friends)this.contacts.set(both(a,b),{id:randomUUID(),state:'accepted',by:a});
 }
 person(uid,name){let p=this.people.get(uid);if(!p)this.people.set(uid,p={uid,name:name??'Traveller '+randomUUID().slice(0,4).toUpperCase(),showOnline:true,allowJoin:true,allowInvites:true,reach:'friends',last:-1e9});return p}
 /** A sign-in: the token is only a made-up name for this session. */
 signIn(uid){const sid=randomUUID(),token='stand-in.'+randomUUID();this.person(uid);this.sessions.set(token,{uid,sid});return{token,sid}}
 signOut(token){this.sessions.delete(token)}
 blocked(a,b){return this.blocks.has(a+'>'+b)||this.blocks.has(b+'>'+a)}
 friends(a,b){return this.contacts.get(both(a,b))?.state==='accepted'&&!this.blocked(a,b)}
 present(p,t){return p.seen>t-(p.away?75000:12000)&&[...this.sessions.values()].some(s=>s.sid===p.sid)}
 reaches(a,b){return!this.safety||this.friends(a,b)||this.people.get(b)?.reach==='everyone'}
 near(a,b,r){const scene=p=>this.safety?p.replace(/^skysea:(lamps|bell|meadow|gallop|herd|gate|shell|dawn):[0-9a-f]{1,4}$/,'skysea').replace(/^((?:lyra|infinite-dream):[a-z0-9-]+)(:.*|)$/,'$1'):p;return a.world===b.world&&scene(a.place)===scene(b.place)&&(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2<=r*r}
 inside(w,t,but){return[...this.here.values()].filter(p=>p.world===w.id&&p.uid!==but&&this.present(p,t))}
 shared(w,u){const host=w.owner===u;return{rev:w.rev,title:w.title,kind:w.kind,guided:w.guided,host,code:w.kind==='invited'&&(host||!w.guided)?w.code:null,waypoint:w.waypoint,note:w.note,beds:[...w.beds.entries()].map(([bed,b])=>({bed,crop:b.crop,care:b.care})),pieces:w.pieces.filter(p=>!p.gone).map(p=>({id:p.id,piece:p.piece,x:p.x,z:p.z,turn:p.turn,mine:p.by===u})),steps:[...new Set(w.did.map(d=>d.activity+'/'+d.step).filter(s=>STEPS.some(k=>s===k.activity+'/'+k.step)))],done:[...w.done],keepsakes:[...this.keep].filter(k=>k.startsWith(u+'/')).map(k=>k.slice(u.length+1))}}
 settle(w,a){if(w.done.has(a))return;const out=w.pieces.filter(p=>!p.gone),by=new Set(w.did.filter(d=>d.activity===a).map(d=>d.uid));
  const ok=a==='garden'?[...w.beds.values()].filter(b=>b.care>=2).length>=4:a==='gathering'?out.length>=6&&out.some(p=>p.piece==='table')&&out.filter(p=>p.piece==='bench'||p.piece==='stones').length>=2&&new Set(out.map(p=>p.by)).size>=2:STEPS.filter(s=>s.activity===a).every(s=>w.did.some(d=>d.activity===a&&d.step===s.step));
  if(ok&&by.size>=2){w.done.add(a);for(const u of by)this.keep.add(u+'/'+a)}}
 did(w,activity,step,uid){if(!w.did.some(d=>d.activity===activity&&d.step===step&&d.uid===uid))w.did.push({activity,step,uid})}
 home(u,t){const me=this.people.get(u),worlds=[...this.worlds.values()].filter(w=>!w.closed);return{me:{name:me.name,showOnline:me.showOnline,allowJoin:me.allowJoin,allowInvites:me.allowInvites,...(this.safety?{reach:me.reach}:{})},...(this.safety?{blocked:this.held.filter(b=>b.by===u&&this.blocks.has(u+'>'+b.of)).map(b=>({person:b.person,name:b.name})).sort((a,b)=>a.name.localeCompare(b.name))}:{}),
  friends:[...this.contacts].flatMap(([k,c])=>{const ab=k.split('|');if(!ab.includes(u)||this.blocked(ab[0],ab[1]))return[];const o=ab[0]===u?ab[1]:ab[0],q=this.people.get(o),p=this.here.get(o),on=c.state==='accepted'&&q.showOnline&&p&&this.present(p,t),w=on?this.worlds.get(p.world):null,join=Boolean(w&&q.allowJoin&&!w.closed&&(w.kind==='public'||(w.kind==='friends'&&this.friends(u,w.owner))||(w.members.get(u)&&!w.members.get(u).removed)));return[{contact:c.id,name:q.name,state:c.state,outgoing:c.by===u,online:Boolean(on),place:on?p.place:null,title:w?.title??null,joinable:join,world:join?w.id:null}]}).sort((a,b)=>Number(b.online)-Number(a.online)||a.name.localeCompare(b.name)),
  invites:this.invites.filter(i=>i.target===u&&i.state==='open'&&i.at>t-900000&&!this.worlds.get(i.world).closed&&this.friends(u,i.from)).map(i=>({id:i.id,from:this.people.get(i.from).name,title:this.worlds.get(i.world).title,at:i.at})).reverse(),
  worlds:worlds.filter(w=>{const m=w.members.get(u);return m?!m.removed:w.kind==='public'}).map(w=>({id:w.id,title:w.title,kind:w.kind,guided:w.guided,host:w.owner===u,used:w.members.get(u)?.used??w.used,here:this.inside(w,t).length})).sort((a,b)=>b.used-a.used).slice(0,12)}}
 end(c,reason,t){c.state='ended';c.reason=reason;c.changed=t}
 callsOf(u){return this.calls.filter(c=>c.state!=='ended'&&(c.a===u||c.b===u))}
 act(token,action,d={}){
  this.asked++;const t=this.now(),s=this.sessions.get(token);if(!s)no('Sign in required');if(!this.open)no('Playing together is not open yet');const u=s.uid,me=this.person(u);
  if(!d||typeof d!=='object'||Array.isArray(d)||JSON.stringify(d).length>(action==='signal'?20000:2048))no('Invalid request');
  if(['prefs','create','invite','befriend'].includes(action)){if(me.last>=t-500)no('Slow down');me.last=t}
  if(action==='prefs'){if('name'in d){const n=[...clean(d.name)].slice(0,24).join('').trim();if(!n||/@/.test(n)||/(^|[^a-z])(admin|moderator|official|system)([^a-z]|$)/i.test(n))no('Choose another name');me.name=n}for(const k of['showOnline','allowJoin','allowInvites'])if(typeof d[k]==='boolean')me[k]=d[k];if(this.safety&&'reach'in d){if(!['friends','everyone','quiet'].includes(d.reach))no('Invalid request');me.reach=d.reach}return this.home(u,t)}
  if(action==='unblock'&&this.safety){const b=this.held.find(b=>b.by===u&&b.person===d.person);if(b){this.blocks.delete(u+'>'+b.of);this.held=this.held.filter(x=>x!==b)}return this.home(u,t)}
  if(action==='decline'){for(const i of this.invites)if(i.id===d.invite&&i.target===u&&i.state==='open')i.state='declined';return this.home(u,t)}
  if(action==='home')return this.home(u,t);
  if(action==='create'){if(d.kind!=='invited'&&d.kind!=='friends')no('Invalid request');const code=Array.from({length:10},()=>LETTERS[Math.floor(Math.random()*32)]).join(''),w={id:randomUUID(),kind:d.kind,guided:d.guided===true,title:clean(d.title).slice(0,40)||'Our sanctuary',owner:u,code,cap:24,rev:1,waypoint:null,note:null,used:t,closed:false,members:new Map(),beds:new Map(),pieces:[],did:[],done:new Set(),events:[]};this.worlds.set(w.id,w);d={takeover:d.takeover,world:w.id};action='enter'}
  if(action==='enter')return this.enter(u,s.sid,me,d,t);
  let other=null;if(action==='invite'&&d.contact){const k=[...this.contacts].find(([k,c])=>c.id===d.contact&&c.state==='accepted'&&k.split('|').includes(u));other=k?k[0].split('|').find(x=>x!==u):null}
  const p=this.here.get(u);if(!p)no('Join a world first');if(p.sid!==s.sid||p.conn!==d.conn)no('Moved to another device');
  if(action==='leave'){for(const c of this.callsOf(u))this.end(c,'left',t);this.here.delete(u);return{}}
  const w=this.worlds.get(p.world),m=w.members.get(u);if(!m||m.removed||w.closed||(w.owner!==u&&this.blocked(u,w.owner)))no('That world is not available');if(action!=='sync'&&!this.present(p,t))no('Join a world first');
  const byAlias=a=>{const q=[...w.members].find(([x,q])=>q.alias===a&&x!==u);return q?q[0]:null};
  if(action==='sync')this.move(p,d,t);
  else if(action==='say')return this.say(w,p,u,d,t);
  else if(action==='voice'){if(!['off','near','party','call'].includes(d.mode))no('Invalid request');if(d.mode==='party'&&p.voice!=='party'&&this.inside(w,t,u).filter(q=>q.voice==='party').length>=6)no('Party voice is full');p.voice=d.mode;p.muted=d.muted===true;return{voice:d.mode}}
  else if(action==='guide'){if(w.guided&&w.owner!==u)no('Only the host can do that');if('waypoint'in d){const q=d.waypoint;if(q===null)w.waypoint=null;else{if(!clean(q?.label)||!PLACE.test(q.place)||!num(q.x)||!num(q.z))no('Invalid request');w.waypoint={label:clean(q.label).slice(0,24),place:q.place,x:q.x,z:q.z,by:m.name}}w.rev++}if('note'in d){if(w.owner!==u)no('Only the host can do that');w.note=clean(d.note)||null;w.rev++}return this.shared(w,u)}
  else if(action==='close'||action==='remove'){if(w.owner!==u)no('Only the host can do that');if(action==='close'){w.closed=true;for(const c of this.calls)if(c.world===w.id&&c.state!=='ended')this.end(c,'closed',t);for(const q of[...this.here.values()])if(q.world===w.id)this.here.delete(q.uid);return{}}
   other=byAlias(d.to);if(!other)no('Traveller unavailable');w.members.get(other).removed=true;for(const c of this.callsOf(other))this.end(c,'removed',t);this.here.delete(other);return{}}
  else if(action==='invite'){if(!other||!this.friends(u,other))no('Traveller unavailable');if(w.guided&&w.owner!==u)no('Only the host can do that');if(w.members.get(other)?.removed)no('Traveller unavailable');if(this.people.get(other).allowInvites&&!this.invites.some(i=>i.from===u&&i.target===other&&((i.state==='open'&&i.at>t-60000)||(i.state==='declined'&&i.at>t-600000)))){for(const i of this.invites)if(i.from===u&&i.target===other&&i.state==='open')i.state='declined';this.invites.push({id:randomUUID(),world:w.id,from:u,target:other,state:'open',at:t})}return{sent:true}}
  else if(['tend','step','place','take'].includes(action))return this.share(w,p,u,action,d,t);
  else if(action==='answer'||action==='hangup'){const c=this.callsOf(u).find(c=>c.id===d.call);if(c){if(action==='hangup'||d.accept!==true)this.end(c,c.state==='active'?'ended':c.a===u?'cancelled':'declined',t);else if(c.b===u&&c.state==='ringing'&&c.at>t-30000){c.state='active';c.changed=t}}}
  else{
   other=byAlias(d.to);if(action==='block'&&other){this.blocks.add(u+'>'+other);const was=this.held.find(b=>b.by===u&&b.of===other);if(was)was.name=w.members.get(other).name;else this.held.push({by:u,of:other,person:randomUUID(),name:w.members.get(other).name});for(const c of this.callsOf(u))if(c.a===other||c.b===other)this.end(c,'ended',t);return{blocked:true}}
   if(action==='report'&&other){if(!clean(d.reason)||d.reason.length>280||this.reports.some(r=>r.by===u&&r.at>t-60000))no('Invalid or rate-limited report');this.reports.push({by:u,of:other,at:t,...(this.safety?{messages:w.events.filter(e=>e.kind==='chat'&&e.from===other&&e.to.includes(u)&&e.at>t-600000).slice(-10).map(e=>e.body.text)}:{})});return{reported:true}}
   const q=other?this.here.get(other):null;if(!q||q.world!==w.id||!this.present(q,t)||this.blocked(u,other))no('Traveller unavailable');
   if(action==='befriend'){const k=both(u,other),c=this.contacts.get(k);if(!c)this.contacts.set(k,{id:randomUUID(),state:'pending',by:u});else if(c.by!==u)c.state='accepted';return{sent:true}}
   if(action==='call'){for(const c of this.calls)if(c.state==='ringing'&&c.at<=t-30000)this.end(c,'missed',t);const back=this.calls.find(c=>c.state==='ringing'&&c.a===other&&c.b===u);if(back){back.state='active';back.changed=t}else if(!this.reaches(u,other))no('They take calls and private messages from friends only');else if(this.callsOf(u).length)no('End your current call first');else if(this.callsOf(other).length)no('That traveller is busy');else if(this.calls.filter(c=>c.a===u&&c.b===other&&c.at>t-120000&&c.reason!=='ended').length>=3)no('Give them a little time before calling again');else this.calls.push({id:randomUUID(),world:w.id,a:u,b:other,state:'ringing',reason:null,at:t,changed:t})}
   else if(action==='signal'){const between=c=>c.state==='active'&&[c.a,c.b].includes(u)&&[c.a,c.b].includes(other),busy=c=>c.state==='active'&&([c.a,c.b].includes(u)||[c.a,c.b].includes(other))&&!between(c);
    if(!(this.calls.some(between)||(p.voice==='party'&&q.voice==='party')||(p.voice==='near'&&q.voice==='near'&&this.near(p,q,45)&&this.reaches(u,other)&&this.reaches(other,u)))||(['near','party'].includes(p.voice)&&this.calls.some(busy)))no('Voice is not open between you');
    if(!['offer','answer','ice','again'].includes(d.type)||!d.data||typeof d.data!=='object')no('Invalid request');w.events.push({n:++this.n,kind:'signal',from:u,to:[other],id:null,at:t,body:{type:d.type,data:d.data}});return{sent:true}}
   else no('Invalid request');
  }
  return this.view(w,p,u,d,t);
 }
 /** Which square to enter, as docs/design/proposed/lemuria-squares.v1.sql says: friends together, else the fullest with space, else a new one. */
 square(token){
  const t=this.now(),s=this.sessions.get(token);if(!s)no('Sign in required');const u=s.uid,best=[...this.worlds.values()].filter(w=>w.square&&!w.closed&&!w.members.get(u)?.removed).map(w=>{const here=this.inside(w,t,u);return{w,here:here.length,friends:here.filter(p=>{const q=this.people.get(p.uid);return this.friends(u,p.uid)&&q.showOnline&&q.allowJoin}).length}}).filter(c=>c.here<c.w.cap).sort((a,b)=>b.friends-a.friends||b.here-a.here||a.w.square-b.w.square)[0];
  if(best)return{world:best.w.id,square:best.w.square};const used=new Set([...this.worlds.values()].map(w=>w.square));let n=1;while(used.has(n))n++;if(n>40)no('Every square is full. Try again in a moment');
  const w={id:randomUUID(),kind:'public',square:n,guided:false,title:'Sanctuary square '+n,owner:null,code:'',cap:this.squareCap??50,rev:1,waypoint:null,note:null,used:t,closed:false,members:new Map(),beds:new Map(),pieces:[],did:[],done:new Set(),events:[]};this.worlds.set(w.id,w);return{world:w.id,square:n};
 }
 enter(u,sid,me,d,t){
  let w=null,inv=null;if('invite'in d){inv=this.invites.find(i=>i.id===d.invite&&i.target===u&&i.state!=='declined'&&i.at>t-900000);if(!inv||!this.friends(u,inv.from))no('That invitation has ended');w=this.worlds.get(inv.world)}else if('code'in d){const c=String(d.code).toUpperCase().replace(/[^A-Z0-9]/g,'');w=[...this.worlds.values()].find(x=>x.code===c)}else w=this.worlds.get(d.world);
  const m=w?.members.get(u);if(!w||w.closed||m?.removed||(w.owner!==u&&this.blocked(u,w.owner)))no('That world is not available');const friend=this.friends(u,w.owner);
  if(!m&&!(w.owner===u||w.kind==='public'||inv||('code'in d&&w.kind==='invited')||(w.kind==='friends'&&friend)))no('That world is not available');if(m&&w.kind==='friends'&&w.owner!==u&&!inv&&!m.invited&&!friend)no('That world is not available');
  const p=this.here.get(u);if(p&&(p.sid!==sid||p.conn!==d.conn)&&this.present(p,t)&&d.takeover!==true)no('Already playing in another tab or on another device');if(this.inside(w,t,u).length>=w.cap)no('This world is full');
  let name=me.name,n=1;while([...w.members].some(([x,o])=>x!==u&&o.name.toLowerCase()===name.toLowerCase()))name=me.name.slice(0,20)+' '+(++n);if(m)Object.assign(m,{name,used:t,invited:m.invited||Boolean(inv)});else w.members.set(u,{alias:randomUUID(),name,removed:false,invited:Boolean(inv),used:t});if(inv)inv.state='accepted';
  const same=d.rejoin===true&&p&&p.sid===sid&&p.conn===d.conn;for(const c of this.callsOf(u))if(c.world!==w.id||!same)this.end(c,'left',t);
  const q={uid:u,world:w.id,sid,conn:same?p.conn:randomUUID(),seen:t,away:false,moved:null,travelled:null,place:'menu',x:0,y:0,z:0,yaw:0,speed:0,act:'idle',look:'default',voice:'off',muted:false};this.here.set(u,q);w.used=t;
  return{world:w.id,id:w.members.get(u).alias,conn:q.conn,name,ice:{stun:[],turn:[]},shared:this.shared(w,u)};
 }
 move(p,d,t){
  if(p.moved!==null&&t-p.moved<80)no('Slow down');if(!['x','y','z','yaw','speed'].every(k=>num(d[k]))||!PLACE.test(d.place??'')||!ACTS.includes(d.act??'idle')||!LOOKS.includes(d.look??'default')||Math.abs(d.x)>8000||Math.abs(d.z)>8000||Math.abs(d.y)>1500||Math.abs(d.yaw)>1e5||d.speed<0||d.speed>20)no('Invalid position');
  const went=p.moved===null||p.place!==d.place||d.travel===true;if(went&&p.moved!==null&&p.travelled>t-700)no('Slow down');let{x,z}=d;
  if(!went){const lim=10*Math.min((t-p.moved)/1000,75)+4,far=Math.hypot(x-p.x,z-p.z);if(far>lim){x=p.x+(x-p.x)*lim/far;z=p.z+(z-p.z)*lim/far}}
  Object.assign(p,{x,y:d.y,z,yaw:d.yaw,speed:d.speed,place:d.place,look:d.look??'default',act:d.act??'idle',away:d.away===true,seen:t,moved:t,travelled:went?t:p.travelled});
 }
 say(w,p,u,d,t){
  const text=typeof d.text==='string'?d.text.trim():'';if(!text||[...text].length>280||!['near','world','direct'].includes(d.scope)||!ID.test(d.id??''))no('Invalid message');const was=w.events.find(e=>e.from===u&&e.id===d.id);if(was)return this.safety?{sent:was.body.text===text&&was.body.scope===d.scope&&(d.scope!=='direct'||was.body.to===d.to),repeat:true}:{sent:true};if(w.events.filter(e=>e.from===u&&e.kind==='chat'&&e.at>t-10000).length>=8)no('Slow down');
  const to=this.inside(w,t,u).filter(q=>!this.blocked(u,q.uid)&&(d.scope==='world'||(d.scope==='near'&&this.near(p,q,30))||(d.scope==='direct'&&w.members.get(q.uid).alias===d.to&&this.reaches(u,q.uid)))).map(q=>q.uid);if(!to.length)return{sent:false};
  w.events.push({n:++this.n,kind:'chat',from:u,to:[...to,u],id:d.id,at:t,body:{text,scope:d.scope,...(d.scope==='direct'?{to:d.to}:{})}});if(w.events.length>600)w.events.splice(0,200);return{sent:true};
 }
 share(w,p,u,action,d,t){
  if(action==='tend'){if(p.place!=='earth'||!int(d.bed,0,7)||(p.x-(19+2*d.bed))**2+(p.z+54.5)**2>9)no('Walk to the bed first');if([...w.beds.values()].some(b=>b.by===u&&b.at>t-700))no('Slow down');const b=w.beds.get(d.bed);if(!b&&!['clover','beans','squash','tomato','yarrow','sage'].includes(d.crop))no('Invalid request');w.beds.set(d.bed,b?{...b,care:Math.min(9,b.care+1),by:u,at:t}:{crop:d.crop,care:0,by:u,at:t});this.did(w,'garden','bed-'+d.bed,u);this.settle(w,'garden')}
  else if(action==='step'){const k=STEPS.find(s=>s.activity===d.activity&&s.step===d.step);if(!k)no('Invalid request');const there=q=>q.place===k.place&&(q.x-k.x)**2+(q.z-k.z)**2<=k.r**2;if(!there(p))no('Walk there first');const more=k.together?this.inside(w,t,u).filter(q=>there(q)&&!this.blocked(u,q.uid)).map(q=>q.uid):[];if(k.together&&!more.length)no('You need another traveller here with you');if(!w.did.some(x=>x.activity===k.activity&&x.step===k.step))for(const x of[u,...more])this.did(w,k.activity,k.step,x);this.settle(w,k.activity)}
  else if(action==='place'){const pc=PIECES[d.piece];if(!pc||!int(d.x,0,13)||!int(d.z,0,13)||!int(d.turn,0,3))no('Invalid request');if(p.place!=='earth'||Math.abs(p.x)>9.5||Math.abs(p.z+85)>9.5)no('Walk to the shared ground first');const[pw,pd]=d.turn%2?[pc[1],pc[0]]:pc,out=w.pieces.filter(o=>!o.gone);
   if(d.x+pw>14||d.z+pd>14||(pc[2]&&d.x<=7&&d.x+pw>6&&d.z+pd>12)||out.some(o=>o.x<d.x+pw&&o.x+o.w>d.x&&o.z<d.z+pd&&o.z+o.d>d.z))no('Something is already there');if(out.length>=80||out.filter(o=>o.piece===d.piece).length>=pc[3])no('No more of these fit here');w.pieces.push({id:randomUUID(),piece:d.piece,x:d.x,z:d.z,turn:d.turn,w:pw,d:pd,by:u,gone:false});this.did(w,'gathering','build',u);this.settle(w,'gathering')}
  else{const o=w.pieces.find(o=>o.id===d.id&&!o.gone&&(o.by===u||w.owner===u));if(!o)no('Only the traveller who placed it, or the host, can take that back');o.gone=true}
  w.rev++;return this.shared(w,u);
 }
 view(w,p,u,d,t){
  const since=Math.max(0,d.since??0),full=d.full??true,alias=x=>w.members.get(x).alias,name=x=>w.members.get(x).name;
  const peers=this.inside(w,t,u).filter(q=>!w.members.get(q.uid).removed&&!this.blocked(u,q.uid)&&(full||this.near(p,q,250))).map(q=>({id:alias(q.uid),name:name(q.uid),host:q.uid===w.owner,place:q.place,x:r2(q.x),y:r2(q.y),z:r2(q.z),yaw:Math.round(q.yaw*1000)/1000,speed:Math.round(q.speed*10)/10,act:q.act,look:q.look,voice:this.calls.some(c=>c.state==='active'&&[c.a,c.b].includes(q.uid))?'call':q.voice,muted:q.muted,state:q.away?'away':q.seen<t-4000?'reconnecting':'online',at:q.moved??q.seen,friend:this.friends(u,q.uid)})).sort((a,b)=>a.id<b.id?-1:1);
  const events=w.events.filter(e=>e.n>since&&e.to.includes(u)&&e.at>t-(e.kind==='signal'?20000:600000)&&!this.blocked(u,e.from)).slice(0,100).map(e=>({n:e.n,kind:e.kind,from:alias(e.from),name:name(e.from),mine:e.from===u,id:e.id,at:e.at,body:e.body}));
  for(const c of this.callsOf(u)){const o=this.here.get(c.a===u?c.b:c.a);if(c.state==='ringing'&&c.at<=t-30000)this.end(c,'missed',t);else if(c.state==='active'&&c.changed<t-20000&&!(o&&o.world===c.world&&o.seen>t-75000))this.end(c,'lost',t)}
  const c=this.calls.filter(c=>(c.a===u||c.b===u)&&c.world===w.id&&(c.state!=='ended'||c.changed>t-5000)).sort((a,b)=>Number(a.state==='ended')-Number(b.state==='ended')||b.at-a.at)[0],o=c&&(c.a===u?c.b:c.a);
  return{now:t,id:alias(u),at:{place:p.place,x:p.x,z:p.z},full,peers,events,cursor:events.length?events[events.length-1].n:since,call:c?{id:c.id,state:c.state,reason:c.reason,outgoing:c.a===u,with:alias(o),name:name(o)}:null,...((d.rev??0)!==w.rev?{shared:this.shared(w,u)}:{})};
 }
}
