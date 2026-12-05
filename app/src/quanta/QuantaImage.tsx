// <QuantaImage>: shows a .q2 picture at the full device-pixel resolution of its box, on any device.
// It paints a coarse picture as soon as the first quanta arrive, then sharpens; it redraws on resize.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { QuantaImageData } from './codec.js';
import { paintQuanta, streamQuanta, decodeQuanta, sharedGPU } from './paint';

export interface QuantaImageProps {
  /** URL of a .q2 file (built by `npm run assets`), or the bytes themselves. */
  src?: string; bytes?: Uint8Array;
  /** Required: describe the picture, or pass "" when it is purely decorative. */
  alt: string;
  fit?: 'cover' | 'contain'; className?: string; style?: CSSProperties;
  /** Cap the device-pixel ratio, e.g. 1.5 for big background art on battery-limited phones. Default: the screen's own. */
  maxDpr?: number;
  onReady?: (info: { renderer: 'gpu' | 'cpu'; width: number; height: number; quanta: number }) => void;
  /** The file could not be fetched or is not a Q2 file. Show your own fallback; nothing is drawn. */
  onError?: (error: Error) => void;
}

export function QuantaImage({ src, bytes, alt, fit = 'cover', className, style, maxDpr, onReady, onError }: QuantaImageProps) {
  const ref = useRef<HTMLCanvasElement>(null), img = useRef<QuantaImageData | null>(null), done = useRef(false), job = useRef<AbortController | null>(null);
  const [error, setError] = useState('');
  const ready = useRef(onReady); ready.current = onReady;
  const failed = useRef(onError); failed.current = onError;

  useEffect(() => {
    const canvas = ref.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    let alive = true, queued = false;
    const draw = () => {
      queued = false; const q = img.current; if (!alive || !q || !q.N) return;
      const r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, maxDpr ?? 4, sharedGPU() ? 4 : 2);
      const cap = sharedGPU()?.maxSize ?? 4096, s = Math.min(1, cap / Math.max(1, r.width * dpr, r.height * dpr));
      const w = Math.max(1, Math.round(r.width * dpr * s)), h = Math.max(1, Math.round(r.height * dpr * s));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      job.current?.abort(); const ac = new AbortController(); job.current = ac;
      const final = done.current;
      paintQuanta(ctx, q, { fit, signal: ac.signal }).then(renderer => { if (final && alive && !ac.signal.aborted) ready.current?.({ renderer, width: w, height: h, quanta: q.N }); }, () => {});
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
    const ro = new ResizeObserver(ask); ro.observe(canvas);
    const ac = new AbortController(); done.current = false; setError('');
    if (bytes) { img.current = decodeQuanta(bytes); done.current = true; ask(); }
    else if (src) streamQuanta(src, (q, d) => { img.current = q; done.current = d; ask(); }, ac.signal).catch(e => { if (alive && e?.name !== 'AbortError') { setError('Picture could not be loaded.'); failed.current?.(e instanceof Error ? e : new Error(String(e))); } });
    return () => { alive = false; ac.abort(); job.current?.abort(); ro.disconnect(); };
  }, [src, bytes, fit, maxDpr]);

  return (
    <canvas ref={ref} role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}
      title={error || undefined} className={className} style={{ display: 'block', width: '100%', height: '100%', ...style }} />
  );
}
