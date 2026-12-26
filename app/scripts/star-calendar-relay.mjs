// A small room relay for The Lost Star Calendar, for playing between computers. It passes messages on and keeps nothing.
// Usage: PORT=8787 node scripts/star-calendar-relay.mjs   then open the game with ?relay=ws://<host>:8787/<room>
// It has no accounts and no encryption of its own: run it on a network you trust, or behind HTTPS.
import {WebSocketServer} from 'ws';
const LIMIT=16_384,ROOM=8,RATE=60,rooms=new Map();
export function startRelay(port=8787,host='127.0.0.1'){
 const s=new WebSocketServer({port,host,maxPayload:LIMIT});
 s.on('connection',(c,q)=>{const room=(q.url??'/').slice(1).split('?')[0];if(!/^[\w-]{1,40}$/.test(room)){c.close(1008,'room');return}
  const all=rooms.get(room)??new Set();if(all.size>=ROOM){c.close(1013,'full');return}all.add(c);rooms.set(room,all);let n=0,t=Date.now();
  c.on('message',(m,bin)=>{const now=Date.now();if(now-t>1000){t=now;n=0}if(bin||++n>RATE)return;const x=m.toString();for(const o of all)if(o!==c&&o.readyState===1&&o.bufferedAmount<262144)o.send(x)});
  c.on('close',()=>{all.delete(c);if(!all.size)rooms.delete(room)});c.on('error',()=>{})});
 return s;
}
if(process.argv[1]&&import.meta.url===new URL('file://'+process.argv[1]).href){const p=Number(process.env.PORT)||8787,h=process.env.HOST??'127.0.0.1';startRelay(p,h).on('listening',()=>console.log(`relay on ws://${h}:${p}`))}
