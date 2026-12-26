// Playing together. Travellers in other tabs of this browser join over BroadcastChannel; nothing leaves the device.
// Lemuria's online rooms can be plugged in by giving `Company` another `Wire` (see docs/design/infinite-dream.md).
import type {RealmId} from './realms/types';
export type Msg = {t: 'pose'; id: string; realm: RealmId; x: number; y: number; z: number; ry: number; v: number; ride: boolean} | {t: 'act'; id: string; realm: RealmId; mission: string; n: number} | {t: 'done'; id: string; mission: string} | {t: 'bye'; id: string};
export interface Wire { send: (m: Msg) => void; on: (f: (m: Msg) => void) => void; close: () => void }
export function tabsWire(): Wire | null { try { const c = new BroadcastChannel('lemuria-infinite-dream-v1'); return {send: (m) => c.postMessage(m), on: (f) => { c.onmessage = (e) => { if (e.data && typeof e.data.t === 'string' && typeof e.data.id === 'string') f(e.data); }; }, close: () => c.close()}; } catch { return null; } }
export interface Friend { id: string; realm: RealmId; x: number; y: number; z: number; ry: number; v: number; ride: boolean; seen: number }
export class Company {
  id = Math.random().toString(36).slice(2, 10); friends = new Map<string, Friend>(); private last = 0; onAct: (m: Extract<Msg, {t: 'act'}>) => void = () => {}; onDone: (mission: string) => void = () => {};
  private bye = () => this.wire?.send({t: 'bye', id: this.id});
  constructor(public wire: Wire | null) { wire?.on((m) => { if (m.id === this.id) return; if (m.t === 'pose') { if (![m.x, m.y, m.z, m.ry, m.v].every(Number.isFinite) || (this.friends.size > 7 && !this.friends.has(m.id))) return; this.friends.set(m.id, {...m, seen: performance.now()}); } else if (m.t === 'bye') this.friends.delete(m.id); else if (m.t === 'act') this.onAct(m); else if (m.t === 'done') this.onDone(m.mission); }); addEventListener('pagehide', this.bye); }
  pose(now: number, p: Omit<Friend, 'id' | 'seen'>) { for (const [k, f] of this.friends) if (now - f.seen > 6000) this.friends.delete(k); if (now - this.last < 90) return; this.last = now; this.wire?.send({t: 'pose', id: this.id, ...p}); }
  act(realm: RealmId, mission: string, n: number) { this.wire?.send({t: 'act', id: this.id, realm, mission, n}); }
  done(mission: string) { this.wire?.send({t: 'done', id: this.id, mission}); }
  near(realm: RealmId) { return [...this.friends.values()].filter((f) => f.realm === realm); }
  dispose() { this.bye(); removeEventListener('pagehide', this.bye); this.wire?.close(); }
}
