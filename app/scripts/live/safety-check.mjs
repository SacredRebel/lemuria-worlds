// The safety list against the real function in the throwaway database (stack.mjs runs with LIVE_SAFETY_DIR): what the game and the
// room rely on. With the older database it only checks that nothing the game sends is an error there.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {account} from './harness.mjs';
let failed=false;const sleep=ms=>new Promise(r=>setTimeout(r,ms)),step=async(n,f)=>{try{await f();console.log('ok   '+n)}catch(e){failed=true;console.log('FAIL '+n+'\n     '+e.message)}};
const[a,b]=await Promise.all([account('safe-a'),account('safe-b')]),fresh=(await a.rpc('home')).me.reach!==undefined;console.log(fresh?'the new database':'the older database');
const made=await a.rpc('create',{title:'Safety',kind:'invited'}),came=await b.rpc('enter',{code:made.shared.code});
const stand=(who,place,x=0)=>who.rpc('sync',{place,x,y:0,z:0,yaw:0,speed:0,act:'idle',look:'default',away:false,travel:true,since:0,full:true,rev:0}),reach=(who,r)=>who.rpc('prefs',{reach:r}),offer=(who,to)=>who.rpc('signal',{to,type:'offer',data:{sdp:'x'}}),A=made.id,B=came.id;
await step('reach can be told to either database',async()=>{await sleep(600);const h=await reach(a,'friends');assert.equal(h.me.reach,fresh?'friends':undefined);await reach(b,'friends')});
await Promise.all([a,b].map(w=>w.rpc('voice',{mode:'near',muted:false})));
if(fresh){
 await step('B1, B2: a stranger beside you gets no line, no call and no private word until you let everyone reach you',async()=>{await stand(a,'earth');await stand(b,'earth',2);await assert.rejects(offer(b,A),/not open between/);await assert.rejects(b.rpc('call',{to:A}),/friends only/);assert.equal((await b.rpc('say',{id:randomUUID(),text:'psst',scope:'direct',to:A})).sent,false);await sleep(600);await reach(a,'everyone');await assert.rejects(offer(b,A),/not open between/);await reach(b,'everyone');assert.equal((await offer(b,A)).sent,true)});
 await step('A3: two people of different look stand side by side in Lyra and can talk nearby; in another of its worlds they cannot',async()=>{await sleep(800);await stand(a,'lyra:aurelia:avian:3:sun');await stand(b,'lyra:aurelia:feline:1',2);assert.equal((await offer(a,B)).sent,true);assert.equal((await offer(b,A)).sent,true);assert.equal((await b.rpc('say',{id:randomUUID(),text:'beside you',scope:'near'})).sent,true);await sleep(800);await stand(b,'lyra:vega:feline:1',2);await assert.rejects(offer(a,B),/not open between/)});
 await step('A3: the same in Skysea and the Infinite Dream',async()=>{for(const[p,q]of[['skysea:bell:3','skysea:lamps:1f'],['infinite-dream:home:1','infinite-dream:home:2']]){await sleep(800);await stand(a,p);await stand(b,q,2);assert.equal((await offer(a,B)).sent,true,p)}});
 await step('B4: an id used again says so',async()=>{const id=randomUUID(),say=text=>a.rpc('say',{id,text,scope:'world'});assert.deepEqual(await say('good evening'),{sent:true});assert.deepEqual(await say('good evening'),{sent:true,repeat:true});assert.deepEqual(await say('something else'),{sent:false,repeat:true})});
 await step('B8: a block stands at home under an id of its own, and can be taken back',async()=>{await b.rpc('block',{to:A});const h=await b.rpc('home');assert.equal(h.blocked.length,1);assert.notEqual(h.blocked[0].person,A);assert.equal((await b.rpc('unblock',{person:h.blocked[0].person})).blocked.length,0)});
}
process.exit(failed?1:0);
