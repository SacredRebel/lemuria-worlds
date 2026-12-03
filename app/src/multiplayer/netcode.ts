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
