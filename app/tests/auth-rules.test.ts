import {describe, it, expect} from 'vitest';
import {planCallback, readPendingFlow, readPlugConfig, safeReturnPath, validCode, FLOW_TTL_MS} from '../src/plugs/auth-rules';

const URL_OK = 'https://prxxjicrzhfosqggqtup.supabase.co';
const nonce = '11111111-2222-4333-8444-555555555555';

describe('plug configuration fails closed', () => {
  it('rejects partial configuration and unapproved projects', () => {
    expect(() => readPlugConfig({VITE_PLAYGROUND_SUPABASE_URL: URL_OK})).toThrow(/both/);
    expect(() => readPlugConfig({VITE_PLAYGROUND_SUPABASE_ANON_KEY: 'sb_publishable_fixture1'})).toThrow(/both/);
    expect(() => readPlugConfig({VITE_PLAYGROUND_SUPABASE_URL: 'https://abcdefghijklmnopqrst.supabase.co', VITE_PLAYGROUND_SUPABASE_ANON_KEY: 'sb_publishable_fixture1'})).toThrow(/approved/);
    expect(() => readPlugConfig({VITE_PLAYGROUND_SUPABASE_URL: URL_OK + '/', VITE_PLAYGROUND_SUPABASE_ANON_KEY: 'sb_publishable_fixture1'})).toThrow(/approved/);
  });
  it('allows a disposable local stack only in development mode', () => {
    const env = {VITE_PLAYGROUND_SUPABASE_URL: 'http://127.0.0.1:54321', VITE_PLAYGROUND_SUPABASE_ANON_KEY: 'sb_publishable_localfixture'};
    expect(readPlugConfig(env, 'development')?.url).toBe('http://127.0.0.1:54321');
    expect(() => readPlugConfig(env, 'production')).toThrow(/approved/);
  });
  it('normalizes the Playground origin and rejects paths or credentials', () => {
    const base = {VITE_PLAYGROUND_SUPABASE_URL: URL_OK, VITE_PLAYGROUND_SUPABASE_ANON_KEY: 'sb_publishable_fixture1'};
    expect(readPlugConfig({...base, VITE_PLAYGROUND_ORIGIN: 'https://playground.example'})?.playgroundOrigin).toBe('https://playground.example');
    expect(() => readPlugConfig({...base, VITE_PLAYGROUND_ORIGIN: 'https://playground.example/missions'})).toThrow();
    expect(() => readPlugConfig({...base, VITE_PLAYGROUND_ORIGIN: 'https://user:pw@playground.example'})).toThrow();
    expect(() => readPlugConfig({...base, VITE_PLAYGROUND_ORIGIN: 'http://playground.example'})).toThrow();
  });
});

describe('return path after sign-in', () => {
  it('accepts allowlisted routes with harmless queries', () => {
    expect(safeReturnPath('/community')).toBe('/community');
    expect(safeReturnPath('/worlds?world=living-gardens')).toBe('/worlds?world=living-gardens');
    expect(safeReturnPath('/sanctuary/')).toBe('/sanctuary');
    expect(safeReturnPath('/world-builder?quest=1')).toBe('/world-builder?quest=1');
    expect(safeReturnPath('/worlds/village?building=farm-stand')).toBe('/worlds/village?building=farm-stand');
    expect(safeReturnPath('/worlds/residences?residence=oak-court')).toBe('/worlds/residences?residence=oak-court');
    for (const path of ['/world-builder', '/worlds/village', '/worlds/residences']) {
      for (const suffix of ['?access_token=x', '?%63ode=x', '#character=x', '?x=%0a', '/unexpected'])
        expect(safeReturnPath(path + suffix)).toBe('/');
    }
  });
  it('rejects control characters, encoded separators, external origins and auth loops', () => {
    for (const bad of ['/\t/evil.example', '/%2f%2fevil.example', '/%5cevil', '/sanctuary\u0000', '/sign-in', '/auth/callback?code=abc', '/sanctuary?code=abc', '/sanctuary?access_token=x', '/sanctuary#access_token=x', '/unknown-route', '/x'.repeat(120), '/ sanctuary', '/sanctuary\u007f'])
      expect(safeReturnPath(bad), bad).toBe('/');
  });
});

describe('PKCE callback has exactly one owner and fails explicitly', () => {
  const now = 1_800_000_000_000;
  const flow = readPendingFlow(JSON.stringify({nonce, next: '/sanctuary', at: now - 1000}), now);
  it('honours only a recent flow started in this browser', () => {
    expect(flow).toEqual({nonce, next: '/sanctuary', at: now - 1000});
    expect(readPendingFlow(JSON.stringify({nonce, next: '/sanctuary', at: now - FLOW_TTL_MS - 1}), now)).toBeNull();
    expect(readPendingFlow(JSON.stringify({nonce: 'x', next: '/', at: now}), now)).toBeNull();
    expect(readPendingFlow(JSON.stringify({nonce, next: '//evil', at: now}), now)?.next).toBe('/');
    expect(readPendingFlow('not json', now)).toBeNull();
  });
  it('exchanges a fresh code for the matching flow only', () => {
    expect(planCallback({code: 'abcdefgh12', error: null, flow: nonce}, flow, new Set())).toEqual({kind: 'exchange', code: 'abcdefgh12'});
  });
  it('fails on replay, missing verifier flow, mismatched flow, provider error or malformed code', () => {
    expect(planCallback({code: 'abcdefgh12', error: null, flow: nonce}, flow, new Set(['abcdefgh12'])).kind).toBe('fail');
    expect(planCallback({code: 'abcdefgh12', error: null, flow: nonce}, null, new Set()).kind).toBe('fail');
    expect(planCallback({code: 'abcdefgh12', error: null, flow: '99999999-2222-4333-8444-555555555555'}, flow, new Set()).kind).toBe('fail');
    expect(planCallback({code: 'abcdefgh12', error: 'otp_expired', flow: nonce}, flow, new Set()).kind).toBe('fail');
    expect(planCallback({code: 'a b', error: null, flow: nonce}, flow, new Set()).kind).toBe('fail');
    expect(planCallback({code: null, error: null, flow: nonce}, flow, new Set()).kind).toBe('fail');
  });
  it('validates email codes', () => {
    expect(validCode(' 123 456 ')).toBe('123456');
    expect(validCode('12ab56')).toBeNull();
  });
});
