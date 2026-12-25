import {isWorldInputPaused,worldInputRevision} from '../../plugs/world-input';
import { useEffect, useRef } from 'react';

export function useWorldGamepad(
  enabled: boolean,
  move: (x: number, z: number) => void,
  interact: () => void,
  /** The stick or cross was let go. */ stop?: () => void,
) {
  const controls = useRef({ move, interact, stop });
  controls.current = { move, interact, stop };

  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    let nextStep = 0;
    let previousPad: number | null = null;
    let actionHeld = false;
    let moving = false;
    let revision=worldInputRevision(),needsNeutral=isWorldInputPaused()||revision>0;

    function keydown(event: KeyboardEvent) {
      if (isWorldInputPaused() || event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key.toLowerCase() !== 'e') return;
      if (event.target instanceof Element && event.target.closest('input,select,textarea,button,a,[contenteditable]')) return;
      event.preventDefault();
      controls.current.interact();
    }

    function poll(now: number) {
      frame = requestAnimationFrame(poll);
      if (revision!==worldInputRevision()){revision=worldInputRevision();needsNeutral=true;previousPad=null;actionHeld=false;nextStep=0;}
      if (isWorldInputPaused())return;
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

      const horizontal = Number(pressed(15)) - Number(pressed(14));
      const vertical = Number(pressed(13)) - Number(pressed(12));
      const x = horizontal || (Math.abs(pad.axes[0]) > 0.35 ? Math.sign(pad.axes[0]) : 0);
      const z = vertical || (Math.abs(pad.axes[1]) > 0.35 ? Math.sign(pad.axes[1]) : 0);
      if(needsNeutral){if(!x&&!z&&!action)needsNeutral=false;previousPad=pad.index;actionHeld=action;return;}
      if(previousPad===pad.index&&action&&!actionHeld)controls.current.interact();
      previousPad=pad.index;actionHeld=action;
      if(!x&&!z){if(moving){moving=false;controls.current.stop?.();}return;}
      if(now<nextStep)return;
      moving=true;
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
