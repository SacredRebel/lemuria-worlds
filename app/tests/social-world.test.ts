import {describe,it,expect} from 'vitest';
import {parseRoomEvent,nearby,roomTopic,canDisplayChat} from '../src/multiplayer/social-world';
const id='traveler-a';
describe('social world boundary',()=>{
 it('accepts bounded virtual positions but drops extra fields',()=>{expect(parseRoomEvent({kind:'position',id,name:'Traveler',x:1,z:-2,photo:'private'})).toEqual({kind:'position',id,name:'Traveler',x:1,z:-2})});
 it('rejects invalid position, oversize names and malformed events',()=>{for(const e of [null,{kind:'position',id,name:'Traveler',x:NaN,z:0},{kind:'position',id,name:'Traveler',x:9,z:0},{kind:'position',id,name:'x'.repeat(33),x:0,z:0},{kind:'leave',id:'?'},{kind:'unknown',id}])expect(parseRoomEvent(e)).toBeNull()});
 it('bounds messages',()=>{expect(parseRoomEvent({kind:'chat',id,text:' hello '})).toEqual({kind:'chat',id,text:'hello'});expect(parseRoomEvent({kind:'chat',id,text:'x'.repeat(281)})).toBeNull()});
 it('validates conversation scope and filters nearby display',()=>{expect(parseRoomEvent({kind:'chat',id,text:'hello',scope:'room'})).toEqual({kind:'chat',id,text:'hello',scope:'room'});expect(parseRoomEvent({kind:'chat',id,text:'hello',scope:'private'})).toBeNull();expect(canDisplayChat('nearby',{x:0,z:0},{x:8,z:0})).toBe(false);expect(canDisplayChat('room',{x:0,z:0},{x:8,z:0})).toBe(true);expect(canDisplayChat(undefined,{x:0,z:0},{x:1,z:0})).toBe(true)});
 it('bounds voice signaling and requires a target',()=>{expect(parseRoomEvent({kind:'voice',id,to:'traveler-b',signal:{type:'invite'}})).not.toBeNull();expect(parseRoomEvent({kind:'voice',id,to:'?',signal:{type:'invite'}})).toBeNull();expect(parseRoomEvent({kind:'voice',id,to:'traveler-b',signal:{type:'offer',sdp:'x'.repeat(16001)}})).toBeNull()});
 it('isolates room names and limits conversation distance',()=>{expect(roomTopic('north-america:world')).not.toBe(roomTopic('north-america:flagship-1'));expect(nearby({x:0,z:0},{x:4,z:0})).toBe(true);expect(nearby({x:0,z:0},{x:4,z:4})).toBe(false)});
});
