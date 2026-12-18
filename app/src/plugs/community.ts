// Plugs 2 and 3, read side: Lemuria's community on Playground.
// Every value shown as real comes from Playground's existing RPCs and owner-only tables
// (public_nodes, community_missions, community_memberships, join/leave_community, get_progress,
// higher_selves). Nothing here invents membership, missions, progress, travelers or events, and
// membership is never inferred from being signed in. Pure parsers are unit-tested.
import {paths, validateSelf, type HigherSelf} from '../avatar-pack/higher-self';

export const LEMURIA_NODE = 'lemuria';
const MISSION_ID = /^[a-z]+-\d{2}$/;

export function canonicalMissionUrl(id: string, version: number, origin: string | null): string | null {
  if (typeof id !== 'string' || !MISSION_ID.test(id) || !Number.isInteger(version) || version < 1 || version > 9999 || !origin) return null;
  let parsed: URL;
  try { parsed = new URL(origin); } catch { return null; }
  if (parsed.protocol !== 'https:' || parsed.origin !== origin.replace(/\/$/, '') || parsed.username || parsed.password) return null;
  return `${parsed.origin}/missions/${id}?version=${version}`;
}

export type CommunityNode = {id: string; name: string; status: string; nodeType: string; verified: boolean};
export function parseLemuriaNode(data: unknown): CommunityNode | null {
  if (!Array.isArray(data)) return null;
  const n = data.find(v => v && typeof v === 'object' && (v as Record<string, unknown>).id === LEMURIA_NODE) as Record<string, unknown> | undefined;
  if (!n || typeof n.name !== 'string' || typeof n.status !== 'string' || typeof n.node_type !== 'string') return null;
  return {id: LEMURIA_NODE, name: n.name.slice(0, 80), status: n.status, nodeType: n.node_type, verified: n.status === 'verified' && n.node_type === 'community'};
}

export type FeaturedMission = {id: string; version: number; title: string; category: string; difficulty: string; expectedMinutes: number | null; xp: number; endsAt: string; capacity: number | null};
export function parseCommunityMissions(data: unknown, now = Date.now()): FeaturedMission[] {
  if (!Array.isArray(data)) return [];
  const out: FeaturedMission[] = [];
  for (const raw of data.slice(0, 50)) {
    if (!raw || typeof raw !== 'object') continue;
    const m = raw as Record<string, unknown>;
    if (typeof m.id !== 'string' || !MISSION_ID.test(m.id) || !Number.isInteger(m.version) || (m.version as number) < 1) continue;
    if (m.status !== 'published' || typeof m.title !== 'string' || !m.title.trim() || typeof m.category !== 'string') continue;
    if (typeof m.endsAt !== 'string' || !(Date.parse(m.endsAt) > now)) continue;
    if (m.rewardMode !== undefined && m.rewardMode !== 'xp_only') continue;
    const xp = typeof m.xp === 'number' && Number.isFinite(m.xp) && m.xp >= 0 ? Math.floor(m.xp) : 0;
    out.push({id: m.id, version: m.version as number, title: m.title.trim().slice(0, 120), category: m.category.slice(0, 40), difficulty: typeof m.difficulty === 'string' ? m.difficulty.slice(0, 20) : '', expectedMinutes: Number.isInteger(m.expectedMinutes) ? m.expectedMinutes as number : null, xp, endsAt: m.endsAt, capacity: Number.isInteger(m.capacity) ? m.capacity as number : null});
  }
  return out.sort((a, b) => Date.parse(a.endsAt) - Date.parse(b.endsAt) || a.id.localeCompare(b.id));
}

export type VerifiedProgressData = {verifiedXp: number; rank: string; badges: string[]; completedCount: number; activeCount: number; skills: Record<string, number>; streak: number; distinctDays: number};
const RANKS = ['Seed', 'Sprout', 'Steward', 'Builder', 'Guardian', 'Regenerative Pioneer'];
export function parseProgress(data: unknown): VerifiedProgressData | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const p = data as Record<string, unknown>;
  const nat = (v: unknown) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 1e9;
  if (!nat(p.verifiedXp) || typeof p.rank !== 'string' || !RANKS.includes(p.rank) || !nat(p.completedCount) || !nat(p.activeCount) || !nat(p.streak) || !nat(p.distinctDays) || !Array.isArray(p.badges)) return null;
  const skills: Record<string, number> = {};
  if (p.skills && typeof p.skills === 'object' && !Array.isArray(p.skills)) for (const [k, v] of Object.entries(p.skills as Record<string, unknown>).slice(0, 20)) if (/^[a-z_-]{1,30}$/.test(k) && nat(v)) skills[k] = v as number;
  return {verifiedXp: p.verifiedXp as number, rank: p.rank, badges: p.badges.filter((b): b is string => typeof b === 'string').slice(0, 20).map(b => b.slice(0, 60)), completedCount: p.completedCount as number, activeCount: p.activeCount as number, skills, streak: p.streak as number, distinctDays: p.distinctDays as number};
}

/**
 * The portable character card is the member's own Playground Higher Self row (higher_selves).
 * Only allowlisted fields pass: name, three hex colours and a known path. Never avatar_url,
 * uploaded models, photos or likeness. A versioned portable 3D body reference is still platform-owned (HANDOFF).
 */
export type CharacterCard = Pick<HigherSelf, 'name' | 'skin' | 'outfit' | 'hair' | 'path'>;
export function parseCharacterCard(data: unknown): CharacterCard | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const r = data as Record<string, unknown>;
  // eslint-disable-next-line no-control-regex -- deliberately strips/refuses control characters (security sanitizer)
  const card = {name: typeof r.name === 'string' ? r.name.replace(/[\u0000-\u001f\u007f<>]/g, '').trim() : '', skin: r.skin, outfit: r.outfit, hair: r.hair, path: r.path} as CharacterCard;
  return validateSelf(card as HigherSelf) ? {name: card.name.slice(0, 60), skin: card.skin.toLowerCase(), outfit: card.outfit.toLowerCase(), hair: card.hair.toLowerCase(), path: card.path} : null;
}
export const pathLabel = (id: string) => paths.find(p => p.id === id)?.label ?? 'Traveler';

export type Membership = 'unconfigured' | 'signed-out' | 'not-verified' | 'member' | 'not-member' | 'unavailable';
export type CommunityState = {membership: Membership; node: CommunityNode | null; missions: FeaturedMission[]; missionsAvailable: boolean; progress: VerifiedProgressData | null; card: CharacterCard | null; errors: string[]};
export const emptyCommunity = (membership: Membership): CommunityState => ({membership, node: null, missions: [], missionsAvailable: false, progress: null, card: null, errors: []});

type Result = {data: unknown; error: unknown};
type Query = PromiseLike<Result> & {eq: (c: string, v: string) => Query; maybeSingle: () => PromiseLike<Result>};
/** The subset of the Supabase client this plug uses, so tests can supply a fake. */
export type CommunityClient = {rpc: (fn: string, args?: Record<string, unknown>) => PromiseLike<Result>; from: (t: string) => {select: (cols: string) => Query}};

export async function loadCommunity(client: CommunityClient | null, uid: string | null): Promise<CommunityState> {
  if (!client) return emptyCommunity('unconfigured');
  const state = emptyCommunity(uid ? 'unavailable' : 'signed-out');
  const nodes = await client.rpc('public_nodes');
  state.node = nodes.error ? null : parseLemuriaNode(nodes.data);
  if (nodes.error) state.errors.push('Playground community directory unavailable');
  if (state.node?.verified) {
    const missions = await client.rpc('community_missions', {p_node: LEMURIA_NODE});
    if (missions.error) state.errors.push('Linked missions unavailable'); else { state.missions = parseCommunityMissions(missions.data); state.missionsAvailable = true; }
  }
  if (!uid) return state;
  const [membership, progress, card] = await Promise.all([
    client.from('community_memberships').select('node_id').eq('user_id', uid).eq('node_id', LEMURIA_NODE).maybeSingle(),
    client.rpc('get_progress'),
    client.from('higher_selves').select('name,skin,outfit,hair,path').eq('user_id', uid).maybeSingle(),
  ]);
  if (membership.error) state.errors.push('Membership could not be confirmed');
  else if ((membership.data as {node_id?: string} | null)?.node_id === LEMURIA_NODE) state.membership = 'member';
  else state.membership = state.node?.verified ? 'not-member' : 'not-verified';
  if (progress.error) state.errors.push('Verified progress unavailable'); else state.progress = parseProgress(progress.data);
  if (!card.error) state.card = parseCharacterCard(card.data);
  return state;
}

/** Joining or leaving goes through Playground's own RPCs, which check the active session and node verification. */
export async function setMembership(client: CommunityClient | null, join: boolean): Promise<boolean> {
  if (!client) return false;
  const {error} = await client.rpc(join ? 'join_community' : 'leave_community', {p_node: LEMURIA_NODE});
  return !error;
}
