import {describe, it, expect} from 'vitest';
import {readPlugConfig, readPlaygroundOrigin, safeReturnPath} from '../src/plugs/playground-auth';
import {missionUrl} from '../src/plugs/missions';
import {cardLinks, lemuriaCard} from '../src/plugs/community-card';

const URL_OK = 'https://prxxjicrzhfosqggqtup.supabase.co';
describe('Sign in with Playground plug', () => {
  it('allows navigation without enabling account data and rejects non-origin inputs', () => {
    expect(readPlaygroundOrigin({VITE_PLAYGROUND_ORIGIN:'https://playground.example'})).toBe('https://playground.example');
    expect(readPlugConfig({VITE_PLAYGROUND_ORIGIN:'https://playground.example'})).toBeNull();
    for(const value of ['http://playground.example','https://playground.example/path','https://playground.example?x=1','https://user@playground.example','javascript:alert(1)'])expect(()=>readPlaygroundOrigin({VITE_PLAYGROUND_ORIGIN:value})).toThrow();
  });
  it('needs only the public URL and publishable key, and refuses secrets', () => {
    expect(readPlugConfig({})).toBeNull();
    expect(readPlugConfig({VITE_PLAYGROUND_SUPABASE_URL: URL_OK, VITE_PLAYGROUND_SUPABASE_ANON_KEY: 'sb_publishable_fixture1'})).toEqual({url: URL_OK, publicKey: 'sb_publishable_fixture1', playgroundOrigin: null});
    expect(() => readPlugConfig({VITE_PLAYGROUND_SUPABASE_URL: 'http://prxxjicrzhfosqggqtup.supabase.co', VITE_PLAYGROUND_SUPABASE_ANON_KEY: 'sb_publishable_fixture1'})).toThrow();
    expect(() => readPlugConfig({VITE_PLAYGROUND_SUPABASE_URL: URL_OK, VITE_PLAYGROUND_SUPABASE_ANON_KEY: ['sb', 'secret', 'fixture1'].join('_')})).toThrow();
    expect(() => readPlugConfig({VITE_PLAYGROUND_SUPABASE_URL: URL_OK, VITE_PLAYGROUND_SUPABASE_ANON_KEY: 'sb_publishable_fixture1', VITE_PLAYGROUND_ORIGIN: 'javascript:alert(1)'})).toThrow();
  });

  it('rejects encoded privileged and malformed keys before creating a client', () => {
    const config = (key: string) => readPlugConfig({
      VITE_PLAYGROUND_SUPABASE_URL: URL_OK,
      VITE_PLAYGROUND_SUPABASE_ANON_KEY: key,
    });
    const jwt = (role: string, ref = 'prxxjicrzhfosqggqtup') => 'eyJhbGciOiJIUzI1NiJ9.' +
      btoa(JSON.stringify({role, ref})).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_') + '.fixture';
    expect(config(jwt('anon'))?.publicKey).toBe(jwt('anon'));
    expect(() => config(jwt('service_role'))).toThrow(/publishable key/);
    expect(() => config(jwt('authenticated'))).toThrow(/publishable key/);
    expect(() => config('not-a-key')).toThrow(/publishable key/);
    expect(() => config('sb_publishable_')).toThrow(/publishable key/);
    expect(() => config('a.invalid.c')).toThrow(/publishable key/);
    expect(() => config(jwt('anon', 'otherprojectref00000'))).toThrow(/publishable key/);
    expect(() => config('sb_publishable_fixture1\t')).not.toThrow(); // trimmed
    expect(() => config('sb_publishable_fix ture1')).toThrow(/publishable key/);
  });

  it('only returns to same-origin paths after sign-in', () => {
    expect(safeReturnPath('/sanctuary')).toBe('/sanctuary');
    expect(safeReturnPath('//evil.example')).toBe('/');
    expect(safeReturnPath('https://evil.example')).toBe('/');
    expect(safeReturnPath('/\\evil')).toBe('/');
    expect(safeReturnPath(null)).toBe('/');
  });
});

describe('missions and community card plugs', () => {
  it('links to Playground mission pages only for valid ids and a configured origin', () => {
    expect(missionUrl('soil-01', 1, 'https://playground.example')).toBe('https://playground.example/missions/soil-01?version=1');
    expect(missionUrl('soil-01', 1, null)).toBeNull();
    expect(missionUrl('../admin', 1, 'https://playground.example')).toBeNull();
    expect(missionUrl('soil-01', 0, 'https://playground.example')).toBeNull();
  });

  it('keeps Lemuria a concept community with its website on lemuria.life', () => {
    expect(lemuriaCard.status).toBe('concept');
    expect(cardLinks().website).toBe('https://lemuria.life');
    expect(lemuriaCard.description).toMatch(/proposal/);
  });
});
