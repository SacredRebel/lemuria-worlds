// Input for the play mode: keyboard, touch joystick and standard-mapping gamepads all reduce to one PlayInput.
// Movement is camera-relative, so "forward" is always away from the camera. Pure functions, no DOM access.

export type PlayInput = {x: number; z: number; run: boolean; look: number; zoom: number};
export const idleInput = (): PlayInput => ({x: 0, z: 0, run: false, look: 0, zoom: 0});

const keyMoves: Record<string, [number, number]> = {
  w: [0, -1], arrowup: [0, -1], s: [0, 1], arrowdown: [0, 1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0],
};
/** Keys the game consumes, normalised to lower case. */
export const keyLook: Record<string, number> = {j: -1, l: 1};
export const keyZoom: Record<string, number> = {'-': 1, '_': 1, '=': -1, '+': -1};
export const interactKeys = new Set(['e', 'enter', ' ']);
export const pauseKeys = new Set(['escape', 'p']);
export const normaliseKey = (key: string) => key.length === 1 ? key.toLowerCase() : key.toLowerCase();
export const isGameKey = (k: string) => k in keyMoves || k in keyLook || k in keyZoom || k === 'shift' || interactKeys.has(k) || pauseKeys.has(k) || k === 'g';

/** Movement from the held keys: a unit-length (or zero) screen-space vector. */
export function keysToMove(held: ReadonlySet<string>): {x: number; z: number} {
  let x = 0, z = 0;
  for (const k of held) { const m = keyMoves[k]; if (m) { x += m[0]; z += m[1]; } }
  const n = Math.hypot(x, z);
  return n > 0 ? {x: x / n, z: z / n} : {x: 0, z: 0};
}
export function keysToLook(held: ReadonlySet<string>) { let v = 0; for (const k of held) v += keyLook[k] ?? 0; return Math.max(-1, Math.min(1, v)); }
export function keysToZoom(held: ReadonlySet<string>) { let v = 0; for (const k of held) v += keyZoom[k] ?? 0; return Math.max(-1, Math.min(1, v)); }

/** Radial dead zone with rescaling, so a resting stick reads exactly zero and full tilt reads one. */
export function deadzone(x: number, y: number, dz = 0.2): {x: number; y: number} {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return {x: 0, y: 0};
  const m = Math.hypot(x, y);
  if (m <= dz) return {x: 0, y: 0};
  const k = Math.min(1, (m - dz) / (1 - dz)) / m;
  return {x: x * k, y: y * k};
}

/** Screen-space input (x right, z toward the camera) to world space for a camera orbiting at `yaw`. */
export function cameraRelative(x: number, z: number, yaw: number): {x: number; z: number} {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return {x: x * c + z * s, z: -x * s + z * c};
}

/** A standard-mapping gamepad (W3C Gamepad "standard" layout), reduced to what the game reads. */
export type PadLike = {connected: boolean; mapping: string; axes: readonly number[]; buttons: readonly {pressed: boolean; value?: number}[]};
export type PadState = {move: {x: number; z: number}; look: number; zoom: number; run: boolean; interact: boolean; pause: boolean; guide: boolean; active: boolean};

export function readPad(pad: PadLike | null | undefined): PadState | null {
  if (!pad || !pad.connected || pad.mapping !== 'standard') return null;
  const b = (i: number) => Boolean(pad.buttons[i]?.pressed);
  const stick = deadzone(pad.axes[0] ?? 0, pad.axes[1] ?? 0);
  const dpad = {x: Number(b(15)) - Number(b(14)), z: Number(b(13)) - Number(b(12))};
  const move = dpad.x || dpad.z ? {x: dpad.x / Math.hypot(dpad.x, dpad.z), z: dpad.z / Math.hypot(dpad.x, dpad.z)} : {x: stick.x, z: stick.y};
  const right = deadzone(pad.axes[2] ?? 0, pad.axes[3] ?? 0, 0.25);
  const look = Math.max(-1, Math.min(1, right.x + Number(b(5)) - Number(b(4))));
  const interact = b(0), run = b(1) || (pad.buttons[7]?.value ?? 0) > 0.4, pause = b(9), guide = b(2);
  return {move, look, zoom: right.y, run, interact, pause, guide, active: Boolean(move.x || move.z || look || interact || run || pause || guide || Math.abs(right.y) > 0)};
}

/** Rising edges of buttons, so holding A interacts once. */
export function edges(prev: PadState | null, next: PadState | null) {
  return {interact: Boolean(next?.interact && !prev?.interact), pause: Boolean(next?.pause && !prev?.pause), guide: Boolean(next?.guide && !prev?.guide)};
}

export type Device = 'keyboard' | 'touch' | 'gamepad';
/** The button name the prompt shows for the device last used. */
export function interactLabel(d: Device) { return d === 'gamepad' ? 'A' : d === 'touch' ? 'Tap' : 'E'; }
