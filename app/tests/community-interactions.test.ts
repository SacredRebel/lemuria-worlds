import {describe, it, expect} from 'vitest';
import {latestBubble, createPendingChats, unreadCount, rosterOrder, lastLineFrom, BUBBLE_MS} from '../src/multiplayer/social-world';

describe('Community Circle interactions', () => {
  const lines = [
    {from: 'a-00000001', name: 'Traveler a-00', text: 'first', at: 1000},
    {from: 'b-00000001', name: 'Traveler b-00', text: 'hi', at: 2000},
    {from: 'a-00000001', name: 'Traveler a-00', text: 'second', at: 3000},
    {from: 'me-0000001', name: 'You', text: 'mine', at: 3500},
  ];

  it('shows only the latest line of that traveler, and only while fresh', () => {
    expect(latestBubble(lines, 'a-00000001', 3100)).toBe('second');
    expect(latestBubble(lines, 'a-00000001', 3000 + BUBBLE_MS)).toBeNull();
    expect(latestBubble(lines, 'c-00000001', 3100)).toBeNull();
    expect(latestBubble(lines, 'a-00000001', 2000)).toBeNull(); // clock behind the line
    expect(lastLineFrom(lines, 'b-00000001')?.text).toBe('hi');
    expect(lastLineFrom(lines, 'z-00000001')).toBeNull();
  });

  it('holds early messages for a traveler not yet in the roster, bounded and briefly', () => {
    const pending = createPendingChats(2, 2, 3000);
    expect(pending.hold('a-00000001', 'm1', 0)).toBe(true);
    expect(pending.hold('a-00000001', 'm2', 10)).toBe(true);
    expect(pending.hold('a-00000001', 'm3', 20)).toBe(false); // per-sender cap
    expect(pending.release('a-00000001', 100)).toEqual(['m1', 'm2']);
    expect(pending.release('a-00000001', 100)).toEqual([]); // released once
    pending.hold('b-00000001', 'old', 0);
    expect(pending.release('b-00000001', 3000)).toEqual([]); // expired
    pending.hold('c-00000001', 'x', 0); pending.hold('d-00000001', 'y', 0); pending.hold('e-00000001', 'z', 0);
    expect(pending.release('c-00000001', 1)).toEqual([]); // sender cap evicts the oldest
    expect(pending.release('e-00000001', 1)).toEqual(['z']);
  });

  it('counts unread lines from others only', () => {
    expect(unreadCount(lines, 1500)).toBe(2);
    expect(unreadCount(lines, 0)).toBe(3);
    expect(unreadCount(lines, 4000)).toBe(0);
  });

  it('lists active travelers nearest first and background tabs last', () => {
    const order = rosterOrder([{id: 'far', x: 3, z: 0}, {id: 'away', x: 0.1, z: 0, away: true}, {id: 'near', x: 1, z: 0}], {x: 0, z: 0});
    expect(order.map(p => p.id)).toEqual(['near', 'far', 'away']);
  });
});
