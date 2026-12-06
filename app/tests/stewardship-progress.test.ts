import {describe, expect, it} from 'vitest';
import {legacyStewardshipKey, readStewardship, stewardshipKey, writeStewardship} from '../src/worlds/sanctuary/stewardship-progress';

const store = (init: Record<string, string> = {}) => {
  const m = new Map(Object.entries(init));
  return {getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m};
};

describe('orchard progress is saved per account (issue #9)', () => {
  it('keeps accounts apart on one device', () => {
    const s = store();
    writeStewardship(s, 'user-a', 6);
    expect(readStewardship(s, 'user-a', 6)).toBe(6);
    expect(readStewardship(s, 'user-b', 6)).toBe(0);
    expect(readStewardship(s, 'guest', 6)).toBe(0);
  });
  it('lets the guest keep progress saved before the change, but never gives it to an account', () => {
    const s = store({[legacyStewardshipKey]: '4'});
    expect(readStewardship(s, 'guest', 6)).toBe(4);
    expect(readStewardship(s, 'user-a', 6)).toBe(0);
    writeStewardship(s, 'guest', 5);
    expect(s.m.get(stewardshipKey('guest'))).toBe('5');
    expect(readStewardship(s, 'guest', 6)).toBe(5);
  });
  it('treats malformed or out-of-range saves as a fresh start', () => {
    for (const raw of ['', '-1', '7', '2.5', 'abc', ' 3']) expect(readStewardship(store({[stewardshipKey('guest')]: raw}), 'guest', 6)).toBe(0);
    expect(readStewardship(store({[legacyStewardshipKey]: 'NaN'}), 'guest', 6)).toBe(0);
  });
  it('survives blocked storage', () => {
    const blocked = {getItem: () => { throw Error('denied'); }, setItem: () => { throw Error('denied'); }};
    expect(readStewardship(blocked, 'guest', 6)).toBe(0);
    expect(writeStewardship(blocked, 'guest', 2)).toBe(false);
  });
});
