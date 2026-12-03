import { useEffect, useRef } from 'react';

export function useWorldGamepad(
  enabled: boolean,
  move: (x: number, z: number) => void,
  interact: () => void,
) {
  const controls = useRef({ move, interact });
  controls.current = { move, interact };

  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    let nextStep = 0;
    let previousPad: number | null = null;
    let actionHeld = false;

    function keydown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key.toLowerCase() !== 'e') return;
      if (event.target instanceof Element && event.target.closest('input,select,textarea,button,a,[contenteditable]')) return;
      event.preventDefault();
      controls.current.interact();
    }

    function poll(now: number) {
      frame = requestAnimationFrame(poll);
      if (document.hidden || !document.hasFocus()) {
        previousPad = null;
        return;
      }
      let pads: Gamepad[];
      try {
        pads = Array.from(navigator.getGamepads?.() ?? []);
      } catch {
        return;
      }
      const pad = pads.find(p => p?.connected && p.mapping === 'standard');
      if (!pad) {
        previousPad = null;
        return;
      }
      const pressed = (index: number) => Boolean(pad.buttons[index]?.pressed);
      const action = pressed(0);
      if (previousPad === pad.index && action && !actionHeld) controls.current.interact();
      previousPad = pad.index;
      actionHeld = action;

      if (now < nextStep) return;
      const horizontal = Number(pressed(15)) - Number(pressed(14));
      const vertical = Number(pressed(13)) - Number(pressed(12));
      const x = horizontal || (Math.abs(pad.axes[0]) > 0.35 ? Math.sign(pad.axes[0]) : 0);
      const z = vertical || (Math.abs(pad.axes[1]) > 0.35 ? Math.sign(pad.axes[1]) : 0);
      if (!x && !z) return;
      const distance = Math.hypot(x, z);
      controls.current.move(x / distance, z / distance);
      nextStep = now + 180;
    }

    window.addEventListener('keydown', keydown);
    frame = requestAnimationFrame(poll);
    return () => {
      window.removeEventListener('keydown', keydown);
      cancelAnimationFrame(frame);
    };
  }, [enabled]);
}
