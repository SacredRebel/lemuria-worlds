// Pure helpers for Lemuria world rooms (unit-tested; no network).
export type Point = {x: number; z: number};

/** Send a position at most `minMs` apart while moving, and a heartbeat every `heartbeatMs` while still. */
export function shouldAnnounce(now: number, lastSent: number, last: Point | null, next: Point, minMs = 100, heartbeatMs = 1000): boolean {
  if (now - lastSent >= heartbeatMs) return true;
  if (now - lastSent < minMs) return false;
  return !last || Math.hypot(next.x - last.x, next.z - last.z) >= 0.02;
}

/** Frame-rate independent exponential approach; snaps when the gap is tiny or implausibly large (teleport). */
export function approach(current: Point, target: Point, dtSeconds: number, rate = 12, snapBeyond = 6): Point {
  const gap = Math.hypot(target.x - current.x, target.z - current.z);
  if (gap < 0.001 || gap > snapBeyond || !Number.isFinite(dtSeconds) || dtSeconds <= 0) return {...target};
  const k = 1 - Math.exp(-rate * Math.min(dtSeconds, 0.25));
  return {x: current.x + (target.x - current.x) * k, z: current.z + (target.z - current.z) * k};
}

export function heading(from: Point, to: Point, fallback = 0): number {
  const dx = to.x - from.x, dz = to.z - from.z;
  return Math.hypot(dx, dz) < 0.005 ? fallback : Math.atan2(dx, dz);
}

/** Display name shown to others: trimmed, printable, 1–32 characters, never an email address. */
export function publicAlias(raw: string | null | undefined, fallback: string): string {
  // eslint-disable-next-line no-control-regex -- deliberately strips/refuses control characters (security sanitizer)
  const clean = (raw ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim();
  if (!clean || clean.includes('@')) return fallback;
  return clean.slice(0, 32);
}

/** Simple token bucket so one client cannot flood a room (applied to incoming events per sender). */
export function createLimiter(capacity = 30, refillPerSecond = 20) {
  const buckets = new Map<string, {tokens: number; at: number}>();
  return (sender: string, now: number): boolean => {
    const b = buckets.get(sender) ?? {tokens: capacity, at: now};
    b.tokens = Math.min(capacity, b.tokens + ((now - b.at) / 1000) * refillPerSecond);
    b.at = now;
    if (b.tokens < 1) { buckets.set(sender, b); return false; }
    b.tokens -= 1;
    buckets.set(sender, b);
    if (buckets.size > 256) buckets.delete(buckets.keys().next().value!);
    return true;
  };
}

/**
 * Online chat requests carry an id the server uses for deduplication. An explicit retry of the same
 * logical message (same text and scope, not yet confirmed) reuses its id, so a lost response cannot
 * produce a duplicate; any different message gets a new id. Reset on room or account change.
 */
export function createChatOutbox(newId: () => string) {
  let pending: {id: string; text: string; scope: string} | null = null;
  return {
    idFor(text: string, scope: string): string {
      const clean = text.trim();
      if (pending && pending.text === clean && pending.scope === scope) return pending.id;
      pending = {id: newId(), text: clean, scope};
      return pending.id;
    },
    settle(id: string, delivered: boolean) { if (delivered && pending?.id === id) pending = null; },
    reset() { pending = null; },
    get pendingId() { return pending?.id ?? null; },
  };
}

/** A deferred room leave may only run for the account that joined; never for whoever is signed in later. */
export function mayLeaveAs(joinedUid: string | null | undefined, currentUid: string | null | undefined): boolean {
  return typeof joinedUid === 'string' && joinedUid.length > 0 && joinedUid === currentUid;
}

/** Reconnect delay: quick first retry, then exponential up to a cap, with deterministic jitter input. */
export function reconnectDelay(failures: number, jitter = 0.5, baseMs = 1200, capMs = 15000): number {
  const n = Math.max(0, Math.min(10, Math.floor(failures)));
  const raw = Math.min(capMs, baseMs * 2 ** n);
  return Math.round(raw * (0.75 + 0.5 * Math.max(0, Math.min(1, jitter))));
}

/** Delay a final movement sample until the rate limit opens. A null result
 * leaves sub-centimetre motion to the existing heartbeat. */
export function movementDelay(now:number,lastSent:number,last:Point|null,next:Point){
  if(shouldAnnounce(now,lastSent,last,next))return 0;
  if(!last||Math.hypot(next.x-last.x,next.z-last.z)>=.02)
    return Math.max(0,100-Math.max(0,now-lastSent));
  return null;
}
