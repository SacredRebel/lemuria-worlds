// How the traveller leaves the ground and comes back: the numbers of Living Earth's own walker (living-earth/movement.ts), so a jump
// feels the same in both worlds. Pure, in fixed slices: the same press gives the same jump at 8 and at 60 pictures a second.
export const JUMP = 6.1, GRAVITY = 18;
/** Forgiveness: a jump still counts just after leaving an edge, or pressed just before landing. */
export const COYOTE = .12, BUFFER = .14, SOFT = .22;
/** Lower than this under the feet and the traveller falls; less is a step or a slope to walk down. */
export const DROP = .7;
export interface Leap { vy: number; air: boolean; off: number; want: number; landed: number }
export const standing = (): Leap => ({vy: 0, air: false, off: 0, want: 9, landed: 9});
/** Moves the feet from `y` for `dt` seconds over ground at `floor` and answers where they are. */
export function leap(l: Leap, y: number, floor: number, dt: number): number {
  for (let left = dt; left > 1e-6;) {
    const t = Math.min(left, 1 / 60); left -= t; l.want += t; l.landed += t; l.off = l.air ? l.off + t : 0;
    if (!l.air && y - floor > DROP) { l.air = true; l.vy = 0; l.off = t; }
    if (l.want <= BUFFER && l.off <= COYOTE && l.vy <= 0) { l.vy = JUMP; l.air = true; l.off = l.want = 9; }
    if (!l.air) { y += (floor - y) * (1 - Math.exp(-t * 14)); continue; }
    l.vy -= GRAVITY * t; y += l.vy * t;
    if (y <= floor) { y = floor; if (l.vy <= 0) { l.air = false; l.vy = 0; l.off = 0; l.landed = 0; } }
  }
  return y;
}
/** How far the knees are bent, -1 to 1: gathered on landing, stretched on the way up. */
export const bend = (l: Leap) => l.air ? -Math.max(0, Math.min(1, l.vy / JUMP)) * .4 : l.landed < SOFT ? Math.sin(Math.PI * l.landed / SOFT) : 0;
