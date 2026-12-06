// Quanta as three.js textures: the same file becomes a texture as sharp as this device can use,
// e.g. 4096 px on a desktop GPU and 2048 px on a small phone, without shipping a larger download.
import * as THREE from 'three';
import type { QuantaImageData } from './codec.js';
import { paintQuanta, streamQuanta, decodeQuanta, maxQuantaSize, fitView } from './paint';

export interface QuantaTextureOptions {
  /** Texture width in pixels; default: 2048, capped by what this device's GPU allows. */
  width?: number;
  /** Called with a coarse texture first, then again when complete (the same Texture object, updated). */
  onUpdate?: (texture: THREE.CanvasTexture, done: boolean) => void;
  signal?: AbortSignal;
}

/** Rejects (and frees what it made) if the file is missing, not a Q2 file, or the signal aborts; load a conventional texture then. */
export async function quantaTexture(src: string | Uint8Array, opts: QuantaTextureOptions = {}): Promise<THREE.CanvasTexture> {
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const paint = async (img: QuantaImageData, done: boolean) => {
    const w = Math.min(opts.width ?? 2048, maxQuantaSize()), h = Math.max(1, Math.round(w * img.H / img.W));
    const scale = done ? 1 : 0.25; // coarse passes are cheap and upscaled by the GPU
    const cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; tex.dispose(); }
    await paintQuanta(ctx, img, { view: fitView(img, cw, ch, 'contain'), signal: opts.signal });
    tex.needsUpdate = true; opts.onUpdate?.(tex, done);
  };
  try {
    if (typeof src !== 'string') { await paint(decodeQuanta(src), true); return tex; }
    let chain = Promise.resolve();
    const img = await streamQuanta(src, (q, d) => { if (!d) chain = chain.then(() => paint(q, false)); }, opts.signal);
    await chain; await paint(img, true);
    return tex;
  } catch (e) {
    tex.dispose(); canvas.width = canvas.height = 0; // free the GPU copy and the canvas memory before reporting
    throw e;
  }
}
