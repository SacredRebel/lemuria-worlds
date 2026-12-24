// Looking around, the same in every building: drag, or click once so the mouse itself looks (Escape frees it).
// Mouse to the right looks right, mouse down looks down, as in Living Earth and on the Black Mountain map.
import {useEffect, useRef, type RefObject} from 'react';

/** Radians per pixel, Living Earth's. */
const DRAG = .0044, TOUCH = .0062, LOCKED = .0024;
/** Some browsers send one huge step right after they capture the mouse. */
const JUMP = 250;
export const MIN_PITCH = -1.35, MAX_PITCH = 1.3;

export type Gaze = {yaw: number; pitch: number};
/** Turns a view by a look: yaw 0 faces north (-z), positive yaw is to the left. */
export function turn(g: Gaze, dx: number, dy: number) { g.yaw -= dx; g.pitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, g.pitch - dy)); }
/** What the keys ask for (z -1 = forward) as a direction in the world, for a view at this yaw. */
export const alongView = (x: number, z: number, yaw: number) => ({x: x * Math.cos(yaw) + z * Math.sin(yaw), z: -x * Math.sin(yaw) + z * Math.cos(yaw)});

/** `look` gets radians, right and down positive; it returns false where this view does not turn (then a click captures nothing). */
export function useMouseLook(stage: RefObject<HTMLElement>, look: (dx: number, dy: number) => boolean) {
  const now = useRef(look); now.current = look;
  useEffect(() => {
    const el = stage.current; if (!el) return;
    let drag: {id: number; x: number; y: number; far: number; at: number} | null = null;
    const down = (e: PointerEvent) => { if (drag || e.button !== 0 || document.pointerLockElement || (e.target as HTMLElement).tagName !== 'CANVAS') return; drag = {id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, at: performance.now()}; try { el.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } };
    const move = (e: PointerEvent) => {
      if (document.pointerLockElement === el) { if (Math.hypot(e.movementX, e.movementY) < JUMP) now.current(e.movementX * LOCKED, e.movementY * LOCKED); return; }
      if (!drag || drag.id !== e.pointerId) return;
      const x = e.clientX - drag.x, y = e.clientY - drag.y, k = e.pointerType === 'touch' ? TOUCH : DRAG; drag.x = e.clientX; drag.y = e.clientY; drag.far += Math.hypot(x, y); now.current(x * k, y * k);
    };
    const up = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return; const click = drag.far < 6 && performance.now() - drag.at < 300; drag = null;
      // Only a plain click captures the mouse, never the end of a drag.
      if (click && e.type === 'pointerup' && e.pointerType === 'mouse' && now.current(0, 0)) void Promise.resolve(el.requestPointerLock?.()).catch(() => {});
    };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
    return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('lostpointercapture', up); if (document.pointerLockElement === el) document.exitPointerLock(); };
  }, [stage]);
}
