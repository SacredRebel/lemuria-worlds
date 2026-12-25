// The game-feel numbers, kept pure so they can be tested: footstep cadence, landing shake (the trauma model from the
// game-feel skill in Paul's library: hits add trauma, it decays, the shake is trauma squared over smooth sines),
// and Ctrl as a crouch key that never steals a Ctrl+key shortcut.

/** Time constant (s) of coming to rest with no key held: a jog ends within a quarter of a metre, still over a few frames. */
const STOP = .035;
/** The part of the speed the physics walker loses in one frame while it stops. */
export const stopDrag = (hz: number) => 1 - Math.exp(-1 / (STOP * hz));

/** Steps per second at a ground speed: a walk (2.2 m/s) ≈ 1.8, a jog (4.4) ≈ 2.4, a sprint (7.4) ≈ 3.2. */
export const stepRate = (speed: number) => (speed < .3 ? 0 : Math.min(3.2, 1.2 + .27 * speed));

/** Trauma a touch-down adds. A flat jump lands near 7 m/s (a nudge you barely see); a drop of a few metres shakes. */
export const landTrauma = (impact: number) => Math.max(0, Math.min(1, (impact - 6) / 12));
export const TRAUMA_DECAY = 1.6; // per second
/** Smooth pseudo-noise in about [-1, 1]: two sines at unrelated rates, never a fresh random per frame (that buzzes). */
const wave = (t: number, seed: number) => .6 * Math.sin(t * 11 + seed * 1.7) + .4 * Math.sin(t * 23 + seed * 3.1);
/** Camera offset in metres (right, up) and roll in radians for a trauma at time t. */
export function shake(trauma: number, t: number) {
  const s = trauma * trauma;
  return {x: .32 * s * wave(t, 1), y: .24 * s * wave(t, 2), roll: .045 * s * wave(t, 3)};
}

/** Ctrl pressed and let go on its own toggles crouch; Ctrl with any other key in between is a shortcut and does nothing. */
export function ctrlTap() {
  let down = false, spoiled = false;
  return {
    /** Feed every key event; true means: toggle crouch now. */
    key(code: string, isDown: boolean): boolean {
      const ctrl = code === 'ControlLeft' || code === 'ControlRight';
      if (isDown) { if (ctrl) { if (!down) { down = true; spoiled = false; } } else if (down) spoiled = true; return false; }
      if (!ctrl) return false;
      const fire = down && !spoiled; down = false; return fire;
    },
    /** A mouse button or losing focus while Ctrl is held also makes it a shortcut, not a crouch. */
    spoil() { if (down) spoiled = true; },
  };
}
