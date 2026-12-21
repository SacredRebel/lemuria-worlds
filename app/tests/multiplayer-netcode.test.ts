import {describe, it, expect} from 'vitest';
import {approach, createLimiter, heading, publicAlias, shouldAnnounce} from '../src/multiplayer/netcode';
import {parseRoomEvent} from '../src/multiplayer/social-world';

describe('multiplayer netcode', () => {
  it('sends movement at most every 100 ms and a heartbeat every second', () => {
    expect(shouldAnnounce(1000, 950, {x: 0, z: 0}, {x: 1, z: 0})).toBe(false);
    expect(shouldAnnounce(1000, 890, {x: 0, z: 0}, {x: 1, z: 0})).toBe(true);
    expect(shouldAnnounce(1000, 500, {x: 0, z: 0}, {x: 0.001, z: 0})).toBe(false);
    expect(shouldAnnounce(2000, 900, {x: 0, z: 0}, {x: 0, z: 0})).toBe(true);
    expect(shouldAnnounce(1000, 0, null, {x: 0, z: 0})).toBe(true);
  });

  it('interpolates smoothly, independent of frame rate, and snaps on teleports', () => {
    const a = approach({x: 0, z: 0}, {x: 1, z: 0}, 1 / 60);
    expect(a.x).toBeGreaterThan(0);
    expect(a.x).toBeLessThan(1);
    let p = {x: 0, z: 0};
    for (let i = 0; i < 120; i++) p = approach(p, {x: 1, z: 0}, 1 / 60);
    expect(p.x).toBeCloseTo(1, 3);
    let q = {x: 0, z: 0};
    for (let i = 0; i < 60; i++) q = approach(q, {x: 1, z: 0}, 1 / 30);
    expect(Math.abs(q.x - p.x)).toBeLessThan(0.01);
    expect(approach({x: 0, z: 0}, {x: 7, z: 0}, 1 / 60)).toEqual({x: 7, z: 0});
    expect(approach({x: 0, z: 0}, {x: 1, z: 0}, NaN)).toEqual({x: 1, z: 0});
  });

  it('faces the direction of travel and keeps facing when still', () => {
    expect(heading({x: 0, z: 0}, {x: 0, z: 1})).toBeCloseTo(0);
    expect(heading({x: 0, z: 0}, {x: 1, z: 0})).toBeCloseTo(Math.PI / 2);
    expect(heading({x: 0, z: 0}, {x: 0, z: 0}, 1.2)).toBe(1.2);
  });

  it('never shows an email or control characters as a public name', () => {
    expect(publicAlias('Ana Lima', 'Traveler')).toBe('Ana Lima');
    expect(publicAlias('ana@example.com', 'Traveler')).toBe('Traveler');
    expect(publicAlias(' <b>\u0007x</b> ', 'Traveler')).toBe('bx/b');
    expect(publicAlias('x'.repeat(50), 'T')).toHaveLength(32);
    expect(publicAlias(null, 'Traveler 1a2b')).toBe('Traveler 1a2b');
  });

  it('rate-limits a flooding sender without affecting others', () => {
    const allow = createLimiter(5, 1);
    const results = Array.from({length: 8}, () => allow('a', 0));
    expect(results.filter(Boolean)).toHaveLength(5);
    expect(allow('b', 0)).toBe(true);
    expect(allow('a', 1000)).toBe(true);
  });

  it('rejects malformed or out-of-room events', () => {
    expect(parseRoomEvent({kind: 'position', id: 'abcdef12', name: 'A', x: 1, z: 1})).not.toBeNull();
    expect(parseRoomEvent({kind: 'position', id: 'abcdef12', name: 'A', x: 99, z: 1})).toBeNull();
    expect(parseRoomEvent({kind: 'chat', id: 'abcdef12', text: 'x'.repeat(281)})).toBeNull();
    expect(parseRoomEvent({kind: 'position', id: 'bad id', name: 'A', x: 1, z: 1})).toBeNull();
  });
});

import {movementDelay} from '../src/multiplayer/netcode';
it('queues the final local sample until the transmit window opens and suppresses a duplicate after heartbeat',()=>{
 const origin={x:0,z:0},end={x:.8,z:0};
 expect(movementDelay(1010,1000,origin,end)).toBe(90);
 expect(movementDelay(1090,1000,origin,end)).toBe(10);
 expect(movementDelay(1100,1000,origin,end)).toBe(0);
 expect(movementDelay(1100,1099,end,end)).toBeNull();
 expect(movementDelay(1100,1000,origin,origin)).toBeNull();
});
