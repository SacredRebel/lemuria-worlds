// The dream on the movement kit (src/movement): its floors, and how its robed travellers answer to the way they move. Pure numbers.
import type {Place as Floor} from '../../movement/index.mjs';

/** A step this high was always walked up here (stones, bridge ends): it is taken in a few small ones. Under a bridge the bridge is no floor. */
const HIGH = 1.3, LIFT = .4;
export function floorOf(place: () => {height: (x: number, z: number, y?: number) => number}, out: (x: number, z: number) => {x: number; z: number}): Floor {
  return {
    ground: (x, z, y) => { const h = place().height(x, z, y); if (h - y <= LIFT) return h; return h - y <= HIGH ? y + LIFT : place().height(x, z, -1e3) <= y + LIFT ? place().height(x, z, -1e3) : h; },
    move: (from, by) => { const q = out(from.x + by.x, from.z + by.z); return {x: q.x - from.x, z: q.z - from.z}; },
  };
}

/** How far from the traveller's head the camera may stand on the line to where it wants to be: 0 to 1. Big roots end the line. */
export function clearTo(from: {x: number; y: number; z: number}, to: {x: number; y: number; z: number}, over: readonly {x: number; y: number; z: number; r: number}[], room = .3): number {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, l2 = dx * dx + dy * dy + dz * dz; if (!over.length || l2 < 1e-6) return 1; let best = 1;
  for (const s of over) {
    const ox = s.x - from.x, oy = s.y - from.y, oz = s.z - from.z, r = s.r + room, b = ox * dx + oy * dy + oz * dz, c = ox * ox + oy * oy + oz * oz - r * r; if (c < 0 || b <= 0) continue; // the head itself is inside: it decides nothing
    const q = b * b - l2 * c; if (q <= 0) continue; const t = (b - Math.sqrt(q)) / l2; if (t < best) best = t;
  }
  return Math.max(.12, best);
}

/** A weight on a spring, for cloth: it lags, swings over a little and comes to rest. */
class Swing { x = 0; v = 0; constructor(private hz: number, private calm: number, private most: number) {} to(goal: number, dt: number) { const w = this.hz * 2 * Math.PI; for (let left = Math.min(dt, .25); left > 1e-6;) { const t = Math.min(left, 1 / 90); left -= t; this.v += ((goal - this.x) * w * w - 2 * this.calm * w * this.v) * t; this.x += this.v * t; } if (Math.abs(this.x) > this.most) { this.x = Math.sign(this.x) * this.most; if (this.v * this.x > 0) this.v = 0; } return this.x; } }

/** What the robe does now. Everything is 0 while the traveller stands, so a still picture is the picture it always was. */
export class Robe {
  /** The hem behind (−z) or beside the body, metres; how far it still has to turn, radians; how wide it stands, a share. */
  back = 0; side = 0; twist = 0; wide = 0; lean = 0; roll = 0; phase = 0; stride = 0; bob = 0;
  private a = new Swing(1.5, .34, .34); private b = new Swing(1.5, .34, .26); private c = new Swing(1.7, .3, .8); private d = new Swing(2.1, .32, .3); private e = new Swing(1.6, .7, .3); private f = new Swing(1.4, .75, .22); private was: {x: number; y: number; z: number; ry: number} | null = null; private vx = 0; private vz = 0; private vy = 0;
  step(at: {x: number; y: number; z: number; ry: number}, dt: number) {
    const w = this.was; this.was = {...at}; if (!w || !(dt > 0)) return; const dx = at.x - w.x, dz = at.z - w.z, dy = at.y - w.y, far = Math.hypot(dx, dz); if (far > 1.5 + dt * 14) { this.vx = this.vz = this.vy = 0; return; }
    const k = 1 - Math.exp(-dt * 26), ax = dx / dt, az = dz / dt, ox = this.vx, oz = this.vz; this.vx += (ax - this.vx) * k; this.vz += (az - this.vz) * k; this.vy += (dy / dt - this.vy) * k;
    const s = Math.sin(at.ry), c = Math.cos(at.ry), ahead = this.vx * s + this.vz * c, aside = this.vx * c - this.vz * s, push = ((this.vx - ox) * s + (this.vz - oz) * c) / dt, speed = Math.hypot(this.vx, this.vz), spin = Math.atan2(Math.sin(at.ry - w.ry), Math.cos(at.ry - w.ry)) / dt, air = Math.max(-1, Math.min(1, -this.vy / 5));
    this.back = this.a.to(Math.max(-.12, Math.min(.3, ahead * .034)), dt); this.side = this.b.to(Math.max(-.2, Math.min(.2, aside * .034)), dt); this.twist = this.c.to(Math.max(-.7, Math.min(.7, -spin * .11)), dt); this.wide = this.d.to(air * .16 + Math.min(.1, Math.abs(spin) * .012) + Math.min(.05, speed * .007), dt);
    this.lean = this.e.to(Math.max(-.16, Math.min(.24, speed * .022 + push * .012)), dt); this.roll = this.f.to(Math.max(-.16, Math.min(.16, -spin * Math.min(speed, 7) * .008)), dt);
    // one step for every stride of ground, longer the faster it goes
    const go = Math.min(1, speed / 1.2); this.stride += ((Math.abs(this.vy) > 2.5 ? 0 : go) - this.stride) * (1 - Math.exp(-dt * 9)); this.phase = (this.phase + far / (.62 + .14 * speed) * Math.PI) % (Math.PI * 2); this.bob = (1 - Math.cos(this.phase * 2)) / 2 * (.028 + Math.min(.03, speed * .004)) * this.stride;
  }
  get still() { return Math.abs(this.back) + Math.abs(this.side) + Math.abs(this.twist) + Math.abs(this.wide) + this.stride < .004; }
}
