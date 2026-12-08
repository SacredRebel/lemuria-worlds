// Player settings for the play mode, kept on this device. Every value is validated on read.
export type Guidance = 'guided' | 'free';
export type Quality = 'auto' | 'low' | 'high';
export type PlaySettings = {
  guidance: Guidance;
  quality: Quality;
  /** Camera turn speed multiplier. */
  cameraSpeed: number;
  invertCamera: boolean;
  /** 'hold' runs while Shift/B is held; 'toggle' flips running on each press. */
  runMode: 'hold' | 'toggle';
  reducedMotion: 'system' | 'on' | 'off';
  textScale: 1 | 1.15 | 1.3;
  touchControls: 'auto' | 'on' | 'off';
};

export const defaultSettings: PlaySettings = {guidance: 'guided', quality: 'auto', cameraSpeed: 1, invertCamera: false, runMode: 'hold', reducedMotion: 'system', textScale: 1, touchControls: 'auto'};
export const settingsKey = 'lemuria:play:settings:v1';

const pick = <T extends string | number>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed as readonly unknown[]).includes(v) ? v as T : fallback;

export function decodeSettings(raw: string | null): PlaySettings {
  let o: any = null;
  try { o = raw ? JSON.parse(raw) : null; } catch { o = null; }
  if (!o || typeof o !== 'object') return {...defaultSettings};
  return {
    guidance: pick(o.guidance, ['guided', 'free'] as const, defaultSettings.guidance),
    quality: pick(o.quality, ['auto', 'low', 'high'] as const, defaultSettings.quality),
    cameraSpeed: typeof o.cameraSpeed === 'number' && Number.isFinite(o.cameraSpeed) ? Math.min(2, Math.max(0.4, o.cameraSpeed)) : 1,
    invertCamera: o.invertCamera === true,
    runMode: pick(o.runMode, ['hold', 'toggle'] as const, defaultSettings.runMode),
    reducedMotion: pick(o.reducedMotion, ['system', 'on', 'off'] as const, defaultSettings.reducedMotion),
    textScale: pick(o.textScale, [1, 1.15, 1.3] as const, 1),
    touchControls: pick(o.touchControls, ['auto', 'on', 'off'] as const, defaultSettings.touchControls),
  };
}

export function readSettings(storage: Pick<Storage, 'getItem'>): PlaySettings {
  try { return decodeSettings(storage.getItem(settingsKey)); } catch { return {...defaultSettings}; }
}
export function writeSettings(storage: Pick<Storage, 'setItem'>, s: PlaySettings) {
  try { storage.setItem(settingsKey, JSON.stringify(s)); return true; } catch { return false; }
}

/** Device facts used to pick the low-cost renderer on ordinary phones. */
export type DeviceHints = {coarsePointer: boolean; width: number; cores: number; memoryGB?: number};
/** 'auto' picks low quality on phones, small screens and low-core or low-memory devices. */
export function resolveQuality(q: Quality, d: DeviceHints): 'low' | 'high' {
  if (q !== 'auto') return q;
  return d.coarsePointer || d.width < 900 || d.cores <= 4 || (d.memoryGB !== undefined && d.memoryGB <= 4) ? 'low' : 'high';
}
export function showTouchControls(mode: PlaySettings['touchControls'], coarsePointer: boolean) { return mode === 'on' || (mode === 'auto' && coarsePointer); }
