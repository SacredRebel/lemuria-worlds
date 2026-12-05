// Analogue movement stick with the four step buttons on its ring (keyboard and screen-reader friendly).
import {useEffect, useRef, useState, type ComponentType, type PointerEvent as ReactPointerEvent} from 'react';
import {ArrowDown, ArrowLeft, ArrowRight, ArrowUp} from 'lucide-react';
import {joystickVector} from './hud-model';

type Step = readonly [label: string, x: number, z: number, Icon: ComponentType<{className?: string}>];
export const hudSteps: readonly Step[] = [['Move north', 0, -1, ArrowUp], ['Move west', -1, 0, ArrowLeft], ['Move south', 0, 1, ArrowDown], ['Move east', 1, 0, ArrowRight]];
const place = ['left-1/2 top-0 -translate-x-1/2', 'left-0 top-1/2 -translate-y-1/2', 'left-1/2 bottom-0 -translate-x-1/2', 'right-0 top-1/2 -translate-y-1/2'];

/** onMove receives a world-space direction (length ≤ 1) about every 60 ms while the stick is held. */
export function VirtualJoystick({disabled, onMove, onStep, onRelease}: {disabled: boolean; onMove: (x: number, z: number, magnitude: number) => void; onStep: (x: number, z: number) => void; onRelease?: () => void}) {
  const pad = useRef<HTMLDivElement>(null), vector = useRef({x: 0, z: 0, magnitude: 0}), pointer = useRef<number | null>(null);
  const [knob, setKnob] = useState({x: 0, y: 0}), [held, setHeld] = useState(false);
  const move = useRef(onMove);
  move.current = onMove;
  useEffect(() => {
    if (!held || disabled) return;
    const timer = window.setInterval(() => { const v = vector.current; if (v.magnitude > 0) move.current(v.x, v.z, v.magnitude); }, 60);
    return () => window.clearInterval(timer);
  }, [held, disabled]);
  useEffect(() => { if (disabled) release(); /* stop at once when a menu or text field takes over */ }, [disabled]); // eslint-disable-line react-hooks/exhaustive-deps
  function update(e: ReactPointerEvent) {
    const rect = pad.current?.getBoundingClientRect();
    if (!rect) return;
    const radius = rect.width / 2 - 18, dx = e.clientX - (rect.left + rect.width / 2), dy = e.clientY - (rect.top + rect.height / 2);
    const v = joystickVector(dx, dy, radius);
    vector.current = v;
    const length = Math.hypot(dx, dy), clamp = length > radius ? radius / length : 1;
    setKnob({x: dx * clamp, y: dy * clamp});
  }
  function release() {
    pointer.current = null; vector.current = {x: 0, z: 0, magnitude: 0}; setKnob({x: 0, y: 0});
    setHeld(was => { if (was) onRelease?.(); return false; });
  }
  return <div ref={pad} role="group" aria-label="World movement" data-held={held || undefined} className="world-hud-joystick relative h-36 w-36 touch-none select-none rounded-full border border-white/30 bg-[#102d28]/80 shadow-lg backdrop-blur-sm"
    onPointerDown={e => { if (disabled || (e.target as Element).closest('button')) return; pointer.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); setHeld(true); update(e); }}
    onPointerMove={e => { if (pointer.current === e.pointerId) update(e); }}
    onPointerUp={e => { if (pointer.current === e.pointerId) release(); }}
    onPointerCancel={release} onLostPointerCapture={release}>
    <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-14 w-14 rounded-full border-2 border-[#e3c689] bg-[#e3c689]/30" style={{transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`}}/>
    {hudSteps.map(([label, x, z, Icon], i) => <button key={label} type="button" aria-label={'HUD: ' + label} disabled={disabled} onClick={() => onStep(x, z)} className={'absolute grid h-11 w-11 place-items-center rounded-full text-[#f7f0df] hover:bg-[#32695d] focus-visible:outline focus-visible:outline-2 disabled:opacity-40 ' + place[i]}><Icon className="h-5 w-5"/></button>)}
  </div>;
}
