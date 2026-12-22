/** One small bus between the walker and the feel/sound layers, so each can be added or removed alone. */
export type KitEvent =
  | {type: 'step'; x: number; y: number; z: number; speed: number; foot: 0 | 1}
  | {type: 'jump'; x: number; y: number; z: number}
  | {type: 'land'; x: number; y: number; z: number; impact: number} // impact = downward speed in m/s at touch-down
  | {type: 'act'; move: string}
  | {type: 'sprint'; on: boolean}
  | {type: 'reward'; x: number; y: number; z: number; big: boolean}; // a mission step done (big: the whole mission)
/** True while kit/Sound.tsx has its recorded footsteps loaded: the land's soundscape (sound.ts) then leaves its own out. */
export const kitSound = {steps: false};
const listeners = new Set<(e: KitEvent) => void>();
export const emitKit = (e: KitEvent) => { for (const f of listeners) f(e); };
/** Subscribe; returns the unsubscribe (fits useEffect). */
export const onKit = (f: (e: KitEvent) => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
