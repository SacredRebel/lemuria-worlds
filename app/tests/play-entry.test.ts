import {describe, expect, it} from 'vitest';
import {canEnterStarter, settleStarter} from '../src/game/play-entry';

describe('starter choice after a stock import settles (issue #8)', () => {
  it('falls back to the body still loaded when switching fails, so entry is not blocked', () => {
    const settled = settleStarter('ananya', 'aarav', false, true);
    expect(settled).toBe('aarav');
    expect(canEnterStarter(settled, 'aarav', false)).toBe(true);
  });
  it('asks again when no stock body was ever accepted', () => {
    expect(settleStarter('aarav', undefined, false, true)).toBeNull();
  });
  it('leaves pending, successful and lightweight choices alone', () => {
    expect(settleStarter('ananya', 'aarav', true, false)).toBe('ananya');
    expect(settleStarter('ananya', 'aarav', true, true)).toBe('ananya');
    expect(settleStarter('ananya', 'ananya', false, true)).toBe('ananya');
    expect(settleStarter('ananya', 'aarav', false, false)).toBe('ananya');
    expect(settleStarter('stylized', undefined, false, true)).toBe('stylized');
    expect(settleStarter(null, 'aarav', false, true)).toBeNull();
  });
});
