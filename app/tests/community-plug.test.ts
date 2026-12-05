import {describe, it, expect} from 'vitest';
import {canonicalMissionUrl, loadCommunity, parseCharacterCard, parseCommunityMissions, parseLemuriaNode, parseProgress, setMembership, type CommunityClient} from '../src/plugs/community';
import {parseEvents, EVENTS_CONTRACT} from '../src/plugs/events';

const NOW = Date.parse('2026-12-04T00:00:00Z');
const mission = (over: Record<string, unknown> = {}) => ({id: 'soil-01', version: 2, title: 'Build a compost bay', category: 'soil', difficulty: 'easy', expectedMinutes: 60, xp: 40, status: 'published', rewardMode: 'xp_only', capacity: 20, endsAt: '2027-01-01T00:00:00Z', ...over});

describe('featured missions come only from published, linked, unexpired Playground missions', () => {
  it('keeps valid missions and drops drafts, expired, malformed or non-XP rewards', () => {
    const out = parseCommunityMissions([mission(), mission({id: 'water-02', status: 'draft'}), mission({id: 'soil-03', endsAt: '2026-01-01T00:00:00Z'}), mission({id: '../x'}), mission({id: 'soil-04', rewardMode: 'token'}), mission({id: 'soil-05', version: 0}), null], NOW);
    expect(out.map(m => m.id)).toEqual(['soil-01']);
    expect(out[0]).toMatchObject({version: 2, xp: 40, capacity: 20});
  });
  it('returns nothing for non-array responses', () => { expect(parseCommunityMissions({}, NOW)).toEqual([]); });
  it('builds canonical mission URLs only on an https origin', () => {
    expect(canonicalMissionUrl('soil-01', 2, 'https://playground.example')).toBe('https://playground.example/missions/soil-01?version=2');
    expect(canonicalMissionUrl('soil-01', 2, 'https://playground.example/evil')).toBeNull();
    expect(canonicalMissionUrl('soil-01', 2, 'http://playground.example')).toBeNull();
    expect(canonicalMissionUrl('soil-01', 1.5, 'https://playground.example')).toBeNull();
  });
});

describe('community node, progress and character card parsing', () => {
  it('treats Lemuria as verified only when Playground says so', () => {
    expect(parseLemuriaNode([{id: 'lemuria', name: 'Lemuria Life', status: 'concept', node_type: 'community'}])?.verified).toBe(false);
    expect(parseLemuriaNode([{id: 'lemuria', name: 'Lemuria Life', status: 'verified', node_type: 'community'}])?.verified).toBe(true);
    expect(parseLemuriaNode([{id: 'other', name: 'x', status: 'verified', node_type: 'community'}])).toBeNull();
  });
  it('accepts only the documented progress shape', () => {
    const ok = {verifiedXp: 120, rank: 'Sprout', badges: ['First'], skills: {soil: 2, 'Bad Key': 3}, streak: 1, distinctDays: 2, completedCount: 3, activeCount: 1};
    expect(parseProgress(ok)).toMatchObject({verifiedXp: 120, rank: 'Sprout', skills: {soil: 2}});
    expect(parseProgress({...ok, rank: 'Emperor'})).toBeNull();
    expect(parseProgress({...ok, verifiedXp: -5})).toBeNull();
    expect(parseProgress(null)).toBeNull();
  });
  it('passes only allowlisted Higher Self fields, never URLs or uploads', () => {
    const card = parseCharacterCard({name: ' Aria <b> ', skin: '#B97A57', outfit: '#176b5b', hair: '#33251d', path: 'earth', avatar_url: 'https://x/photo.jpg'});
    expect(card).toEqual({name: 'Aria b', skin: '#b97a57', outfit: '#176b5b', hair: '#33251d', path: 'earth'});
    expect(parseCharacterCard({name: 'A', skin: 'url(x)', outfit: '#176b5b', hair: '#33251d', path: 'earth'})).toBeNull();
    expect(parseCharacterCard({name: 'A', skin: '#b97a57', outfit: '#176b5b', hair: '#33251d', path: 'admin'})).toBeNull();
  });
});

// Fake Playground: membership rows are visible only to their owner (owner-read policy), as on the server.
function fakeClient(opts: {verified: boolean; members: string[]; caller: string | null; denyProgress?: boolean}) {
  const calls: string[] = [];
  const client: CommunityClient = {
    rpc: async (fn, args) => {
      calls.push(fn + ':' + JSON.stringify(args ?? {}));
      if (fn === 'public_nodes') return {data: [{id: 'lemuria', name: 'Lemuria Life', status: opts.verified ? 'verified' : 'concept', node_type: 'community'}], error: null};
      if (fn === 'community_missions') return {data: opts.verified ? [mission()] : [], error: null};
      if (fn === 'get_progress') return opts.caller && !opts.denyProgress ? {data: {verifiedXp: 0, rank: 'Seed', badges: [], skills: {}, streak: 0, distinctDays: 0, completedCount: 0, activeCount: 0}, error: null} : {data: null, error: {message: 'Active session required'}};
      if (fn === 'join_community') return opts.caller && opts.verified ? {data: null, error: null} : {data: null, error: {message: 'Verified community unavailable'}};
      return {data: null, error: {message: 'unknown'}};
    },
    from: (table) => ({select: () => {
      const filters: Record<string, string> = {};
      const q = {
        eq(c: string, v: string) { filters[c] = v; return q; },
        maybeSingle: async () => {
          if (table === 'community_memberships') return {data: opts.caller && filters.user_id === opts.caller && opts.members.includes(opts.caller) ? {node_id: 'lemuria'} : null, error: null};
          if (table === 'higher_selves') return {data: null, error: null};
          return {data: null, error: {message: 'denied'}};
        },
        then: undefined as never,
      };
      return q as never;
    }}),
  };
  return {client, calls};
}

describe('membership is authorized by Playground and never inferred from sign-in', () => {
  it('account A (member) and account B (not a member) see their own state only', async () => {
    const a = await loadCommunity(fakeClient({verified: true, members: ['uid-a'], caller: 'uid-a'}).client, 'uid-a');
    const b = await loadCommunity(fakeClient({verified: true, members: ['uid-a'], caller: 'uid-b'}).client, 'uid-b');
    expect(a.membership).toBe('member');
    expect(b.membership).toBe('not-member');
  });
  it('a caller asking about another account gets nothing', async () => {
    const spoof = await loadCommunity(fakeClient({verified: true, members: ['uid-a'], caller: 'uid-x'}).client, 'uid-a');
    expect(spoof.membership).toBe('not-member');
  });
  it('signed-out visitors and unverified communities show honest states, no missions', async () => {
    const out = await loadCommunity(fakeClient({verified: false, members: [], caller: null}).client, null);
    expect(out).toMatchObject({membership: 'signed-out', missions: [], missionsAvailable: false, progress: null});
    const signedIn = await loadCommunity(fakeClient({verified: false, members: [], caller: 'uid-b'}).client, 'uid-b');
    expect(signedIn.membership).toBe('not-verified');
    expect(await loadCommunity(null, 'uid-a')).toMatchObject({membership: 'unconfigured'});
  });
  it('join is refused by Playground until the community is verified', async () => {
    expect(await setMembership(fakeClient({verified: false, members: [], caller: 'uid-b'}).client, true)).toBe(false);
    expect(await setMembership(fakeClient({verified: true, members: [], caller: 'uid-b'}).client, true)).toBe(true);
  });
});

describe('events stay empty without a Playground contract', () => {
  it('shows no invented events', () => {
    expect(EVENTS_CONTRACT).toBeNull();
    expect(parseEvents([{id: '11111111-2222-4333-8444-555555555555', title: 'Circle', startsAt: '2027-01-01T00:00:00Z', endsAt: '2027-01-01T01:00:00Z'}])).toEqual([]);
  });
});
