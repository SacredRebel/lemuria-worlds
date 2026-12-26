import {describe, it, expect} from 'vitest';
import {parseRoomEvent, localAlias, prunePeers, createSequenceGuard, STALE_MS, AWAY_MS, type Peer} from '../src/multiplayer/social-world';

const id = 'abcd1234-traveler';
const peer = (over: Partial<Peer>): Peer => ({id, name: localAlias(id), x: 0, z: 0, seen: 0, ...over});

describe('local preview presence', () => {
  it('derives the shown name from the sender id, never from the claimed name', () => {
    expect(localAlias(id)).toBe('Traveler abcd');
  });

  it('carries a bounded sequence number and an away flag only when valid', () => {
    expect(parseRoomEvent({kind: 'position', id, name: 'x', x: 0, z: 0, seq: 7, away: true})).toEqual({kind: 'position', id, name: 'x', x: 0, z: 0, seq: 7, away: true});
    expect(parseRoomEvent({kind: 'position', id, name: 'x', x: 0, z: 0, seq: -1, away: 'yes'})).toEqual({kind: 'position', id, name: 'x', x: 0, z: 0});
    expect(parseRoomEvent({kind: 'position', id, name: 'x', x: 0, z: 0, seq: 1.5})).toEqual({kind: 'position', id, name: 'x', x: 0, z: 0});
    expect(parseRoomEvent({kind: 'leave', id, seq: 3})).toEqual({kind: 'leave', id, seq: 3});
    // away is a presence hint, not part of other events
    expect(parseRoomEvent({kind: 'leave', id, away: true})).toEqual({kind: 'leave', id});
    expect(parseRoomEvent({kind: 'position', id, name: 'x', x: 99, z: 0, seq: 1})).toBeNull();
  });

  it('removes silent travelers after STALE_MS but keeps a hidden tab as away for AWAY_MS', () => {
    const now = 100_000;
    const peers = [peer({id: 'fresh-0001', seen: now - 1000}), peer({id: 'stale-0001', seen: now - STALE_MS}), peer({id: 'away-00001', seen: now - 30_000, away: true}), peer({id: 'gone-00001', seen: now - AWAY_MS, away: true})];
    expect(prunePeers(peers, now).map(p => p.id)).toEqual(['fresh-0001', 'away-00001']);
    // Somebody in a call, or invited to one, is not dropped because their device stood still for eight seconds.
    const still = [peer({id: 'caller-001', seen: now - 8000}), peer({id: 'other-0001', seen: now - 8000})];
    expect(prunePeers(still, now, 'caller-001').map(p => p.id)).toEqual(['caller-001']);
    expect(prunePeers([peer({id: 'caller-001', seen: now - AWAY_MS})], now, 'caller-001')).toEqual([]);
  });

  it('keeps a traveler whose clock reading is slightly ahead instead of dropping them', () => {
    expect(prunePeers([peer({seen: 2000})], 1000)).toHaveLength(1);
  });

  it('drops replayed, duplicated and reordered deliveries per sender', () => {
    const guard = createSequenceGuard();
    expect(guard.accept('a-00000001', 1)).toBe(true);
    expect(guard.accept('a-00000001', 1)).toBe(false); // duplicate delivery
    expect(guard.accept('a-00000001', 3)).toBe(true);
    expect(guard.accept('a-00000001', 2)).toBe(false); // older event arriving late
    expect(guard.accept('b-00000001', 1)).toBe(true); // senders are independent
    expect(guard.accept('a-00000001', undefined)).toBe(true); // unsequenced events stay compatible
    guard.clear();
    expect(guard.accept('a-00000001', 1)).toBe(true);
  });

  it('bounds the sequence table', () => {
    const guard = createSequenceGuard(2);
    guard.accept('a-00000001', 5); guard.accept('b-00000001', 5); guard.accept('c-00000001', 5);
    // the oldest sender was forgotten and starts afresh; the newest are still guarded
    expect(guard.accept('a-00000001', 1)).toBe(true);
    expect(guard.accept('c-00000001', 5)).toBe(false);
  });
});
