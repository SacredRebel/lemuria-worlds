import {describe, it, expect} from 'vitest';
import {latestBubble, createPendingChats, guardDeparted, routeVoice, unreadCount, rosterOrder, lastLineFrom, BUBBLE_MS, type RoomEvent} from '../src/multiplayer/social-world';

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

describe('voice signals that overtake the sender announcement', () => {
  type Voice = Extract<RoomEvent, {kind: 'voice'}>;
  const me = 'me-0000001', a = 'a-00000001', other = 'o-00000001';
  const v = (type: Voice['signal']['type'], to = me, from = a): Voice => ({kind: 'voice', id: from, to, signal: {type}});
  // The receiver: route each signal (sender not yet in the roster unless `known`), dispatch what routes through,
  // and on the sender's first position dispatch whatever is still held, as useSocialWorld does.
  function run(steps: Array<{e?: unknown; at: number; known?: boolean; announce?: string; leave?: string}>, pending = createPendingChats()) {
    const dispatched: string[] = [];
    for (const s of steps) {
      if (s.announce) { for (const h of pending.release(s.announce, s.at)) dispatched.push(describeHeld(h)); continue; }
      if (s.leave) { pending.release(s.leave, 0); continue; }
      const e = s.e as RoomEvent;
      if (e.kind === 'chat') { pending.hold(e.id, e, s.at); continue; }
      if (e.kind === 'voice' && routeVoice(pending, e, me, Boolean(s.known), s.at) === 'dispatch') dispatched.push(describeHeld(e));
    }
    return dispatched;
  }
  function describeHeld(h: unknown) { const e = h as RoomEvent; return e.kind === 'voice' ? `voice:${e.signal.type}:${e.id}` : e.kind === 'chat' ? `chat:${e.mid}` : e.kind; }

  it('delivers an ordinary early invite once its sender is announced', () => {
    expect(run([{e: v('invite'), at: 0}, {announce: a, at: 100}])).toEqual([`voice:invite:${a}`]);
  });
  it('never shows an invite that was cancelled before its sender was announced', () => {
    expect(run([{e: v('invite'), at: 0}, {e: v('end'), at: 50}, {announce: a, at: 100}])).toEqual([`voice:end:${a}`]);
  });
  it('never shows an invite that was declined before its sender was announced', () => {
    expect(run([{e: v('invite'), at: 0}, {e: v('decline'), at: 50}, {announce: a, at: 100}])).toEqual([`voice:decline:${a}`]);
  });
  it('a cancel followed by a fresh invite delivers only the fresh invite', () => {
    expect(run([{e: v('invite'), at: 0}, {e: v('end'), at: 50}, {e: v('invite'), at: 60}, {announce: a, at: 100}]))
      .toEqual([`voice:end:${a}`, `voice:invite:${a}`]);
  });
  it('invites addressed to other travelers cannot fill the queue and push out the one for this tab', () => {
    const steps = [0, 1, 2, 3].map(i => ({e: v('invite', `x-0000000${i}`), at: i}));
    expect(run([...steps, {e: v('invite'), at: 10}, {announce: a, at: 100}])).toEqual([`voice:invite:${a}`]);
  });
  it('a cancel keeps the sender\'s held chat lines', () => {
    const chat = {kind: 'chat', id: a, mid: 'm1', text: 'hello'};
    expect(run([{e: chat, at: 0}, {e: v('invite'), at: 5}, {e: v('end'), at: 50}, {announce: a, at: 100}]))
      .toEqual([`voice:end:${a}`, 'chat:m1']);
  });
  it('a cancel does not restart the expiry of held chat lines', () => {
    const chat = {kind: 'chat', id: a, mid: 'm1', text: 'hello'};
    expect(run([{e: chat, at: 0}, {e: v('invite'), at: 2900}, {e: v('end'), at: 2950}, {announce: a, at: 3000}]))
      .toEqual([`voice:end:${a}`]);
  });
  it('an invite held past its expiry is not delivered', () => {
    expect(run([{e: v('invite'), at: 0}, {announce: a, at: 3000}])).toEqual([]);
  });
  it('a cancel sent to another traveler leaves this tab\'s held invite in place', () => {
    expect(run([{e: v('invite'), at: 0}, {e: v('end', other), at: 50}, {announce: a, at: 100}])).toEqual([`voice:invite:${a}`]);
  });
  it('a sender who leaves before being announced delivers nothing later', () => {
    expect(run([{e: v('invite'), at: 0}, {leave: a, at: 50}, {announce: a, at: 100}])).toEqual([]);
  });
  it('handles a known sender\'s invite at once', () => {
    expect(run([{e: v('invite'), at: 0, known: true}])).toEqual([`voice:invite:${a}`]);
  });
});

describe('Community Circle departure (issue #22 review of L-06)', () => {
  it('sends nothing once the tab has said goodbye, reports the drop, and resumes when restored', () => {
    let gone = false;
    const sent: string[] = [];
    const post = (e: {kind: string}) => sent.push(e.kind);
    const send = guardDeparted<{kind: string}>(() => gone, post);
    expect(send({kind: 'position'})).toBe(true);
    gone = true; post({kind: 'leave'});              // goodbye: the one leave goes out directly
    for (const kind of ['position', 'chat', 'gesture', 'voice', 'leave']) expect(send({kind})).toBe(false);
    expect(sent).toEqual(['position', 'leave']);    // React cleanup's leave is not repeated
    gone = false;
    expect(send({kind: 'position'})).toBe(true);
    expect(sent).toEqual(['position', 'leave', 'position']);
  });
});
