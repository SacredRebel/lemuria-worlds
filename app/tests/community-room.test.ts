import {describe, it, expect} from 'vitest';
import {acceptancePassed, onlineAllowed, onlineAcceptance, REQUIRED_CHECKS, localVoiceAllowed} from '../src/multiplayer/online-gate';
import {activeGesture, lookPalette, micFailure, parseRoomEvent, voiceMessage, GESTURE_MS} from '../src/multiplayer/social-world';
import {createChatOutbox, createLimiter, mayLeaveAs, reconnectDelay} from '../src/multiplayer/netcode';

const id = 'traveler-a';
const complete = {accepted: true, required: REQUIRED_CHECKS, evidence: 'https://github.com/SacredRebel/lemuria-worlds/actions/runs/1', approvedBy: 'Paul', approvedAt: '2026-12-10T00:00:00Z', migration: 'a'.repeat(40)};

describe('online rooms stay off until shared security acceptance passes', () => {
  it('the committed acceptance record keeps online off', () => {
    expect(acceptancePassed(onlineAcceptance)).toBe(false);
    expect(onlineAllowed('true', true, true)).toBe(false);
  });
  it('the deployment flag alone cannot enable online rooms', () => {
    expect(onlineAllowed('true', true, true, {accepted: true, required: REQUIRED_CHECKS})).toBe(false);
    expect(onlineAllowed('true', true, true, {...complete, required: REQUIRED_CHECKS.slice(1)})).toBe(false);
    expect(onlineAllowed('true', true, true, {...complete, evidence: 'https://example.com/run'})).toBe(false);
  });
  it('a complete record still needs the flag, configuration and sign-in', () => {
    expect(onlineAllowed('true', true, true, complete)).toBe(true);
    expect(onlineAllowed(undefined, true, true, complete)).toBe(false);
    expect(onlineAllowed('true', false, true, complete)).toBe(false);
    expect(onlineAllowed('true', true, false, complete)).toBe(false);
  });
});

describe('appearance and gestures cross the room boundary only as allowlisted values', () => {
  it('keeps approved looks and drops anything else', () => {
    expect(parseRoomEvent({kind: 'position', id, name: 'T', x: 0, z: 0, look: 'feminine'})).toEqual({kind: 'position', id, name: 'T', x: 0, z: 0, look: 'feminine'});
    expect(parseRoomEvent({kind: 'position', id, name: 'T', x: 0, z: 0, look: 'https://evil/model.glb'})).toEqual({kind: 'position', id, name: 'T', x: 0, z: 0});
  });
  it('accepts supported gestures only', () => {
    expect(parseRoomEvent({kind: 'gesture', id, gesture: 'Wave'})).toEqual({kind: 'gesture', id, gesture: 'Wave'});
    for (const g of ['Run', 'Speak', '<script>', 1, undefined]) expect(parseRoomEvent({kind: 'gesture', id, gesture: g})).toBeNull();
  });
  it('shows a gesture for a bounded time', () => {
    expect(activeGesture({gesture: 'Wave', gestureAt: 1000}, 1000 + GESTURE_MS - 1)).toBe('Wave');
    expect(activeGesture({gesture: 'Wave', gestureAt: 1000}, 1000 + GESTURE_MS)).toBeNull();
    expect(activeGesture({}, 1000)).toBeNull();
  });
  it('maps looks to fixed palettes', () => {
    expect(lookPalette('feminine').label).toMatch(/feminine/);
    expect(lookPalette(undefined).label).toBe('Default traveler');
  });
});

describe('chat retry, leave ownership, reconnect and flood limits', () => {
  it('reuses the id only for an unconfirmed retry of the same message', () => {
    let n = 0; const box = createChatOutbox(() => 'id-' + (++n));
    const first = box.idFor('hello ', 'nearby');
    expect(box.idFor('hello', 'nearby')).toBe(first); // retry after a lost response
    expect(box.idFor('hello', 'room')).not.toBe(first); // different scope is a different message
    const second = box.pendingId!;
    box.settle(second, true);
    expect(box.idFor('hello', 'room')).not.toBe(second); // confirmed: a new send gets a new id
    box.reset(); expect(box.pendingId).toBeNull();
  });
  it('never sends a deferred leave for a different or signed-out account', () => {
    expect(mayLeaveAs('uid-a', 'uid-a')).toBe(true);
    expect(mayLeaveAs('uid-a', 'uid-b')).toBe(false);
    expect(mayLeaveAs('uid-a', null)).toBe(false);
    expect(mayLeaveAs(undefined, undefined)).toBe(false);
  });
  it('backs off reconnects up to a cap', () => {
    expect(reconnectDelay(0, 0.5)).toBe(1200);
    expect(reconnectDelay(3, 0.5)).toBe(9600);
    expect(reconnectDelay(20, 1)).toBe(18750);
  });
  it('limits one sender without affecting another', () => {
    const allow = createLimiter(3, 0);
    expect([1, 2, 3, 4].map(() => allow('a', 0))).toEqual([true, true, true, false]);
    expect(allow('b', 0)).toBe(true);
  });
});

describe('voice failures are reported specifically', () => {
  it('names denied, missing and busy microphones', () => {
    expect(micFailure({name: 'NotAllowedError'})).toMatch(/permission denied/);
    expect(micFailure({name: 'NotFoundError'})).toMatch(/No microphone/);
    expect(micFailure({name: 'NotReadableError'})).toMatch(/in use/);
    expect(micFailure(new Error('x'))).toBe('Voice unavailable on this device.');
  });
  it('keeps cancellation distinct and hides internal errors', () => {
    expect(voiceMessage(new Error('Call cancelled'))).toBe('Call cancelled');
    expect(voiceMessage(new Error(micFailure({name: 'NotAllowedError'})))).toMatch(/permission denied/);
    expect(voiceMessage(new Error('InvalidStateError: sdp'))).toBe('Voice could not connect — voice is off.');
  });
});

describe('loopback microphone gate',()=>{
  it('requires an explicit test build and loopback host',()=>{
    expect(localVoiceAllowed('localhost','true')).toBe(true);
    expect(localVoiceAllowed('127.0.0.1','true')).toBe(true);
    expect(localVoiceAllowed('[::1]','true')).toBe(true);
    expect(localVoiceAllowed('localhost',undefined)).toBe(false);
    expect(localVoiceAllowed('lemuria-worlds.vercel.app','true')).toBe(false);
    expect(localVoiceAllowed('localhost.example.com','true')).toBe(false);
  });
});
