// Paint a Quanta image into any 2D canvas at any size. One WebGL2 context is shared by every image on the page
// (browsers cap contexts at about 16); without a hardware GPU the CPU renderer runs in row chunks between frames.
import { decode, render, type QuantaImageData, type QuantaView } from './codec.js';
import { makeGPU, type QuantaGPU } from './gpu';

let shared: QuantaGPU | null | undefined, glCanvas: HTMLCanvasElement | null = null;
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;

/** The page's shared GPU renderer, or null when there is no hardware WebGL2 (software GL is slower than the CPU path). */
export function sharedGPU(): QuantaGPU | null {
  if (shared !== undefined) return shared;
  shared = null;
  try {
    glCanvas = document.createElement('canvas');
    const g = makeGPU(glCanvas);
    if (g && !SOFTWARE.test(g.renderer)) shared = g;
    glCanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); shared = null; });
  } catch { shared = null; }
  return shared;
}

/** The largest canvas edge worth rendering on this device. */
export function maxQuantaSize(): number { return sharedGPU()?.maxSize ?? 4096; }

/** View that fits a W×H image into a w×h canvas: contain letterboxes, cover fills and crops. */
export function fitView(img: { W: number; H: number }, w: number, h: number, mode: 'contain' | 'cover' = 'cover', zoom = 1, cx = img.W / 2, cy = img.H / 2): QuantaView {
  const k = (mode === 'cover' ? Math.max(w / img.W, h / img.H) : Math.min(w / img.W, h / img.H)) * zoom;
  return { ox: cx - w / 2 / k, oy: cy - h / 2 / k, k };
}

/** True when the bytes start with the Q2 header (a server that answers a missing file with an HTML page fails this). */
export function isQuanta(bytes: Uint8Array): boolean { return bytes.length >= 8 && bytes[0] === 81 && bytes[1] === 50; }

/** Decodes a complete .q2 file; throws if it is not one or holds no picture. */
export function decodeQuanta(bytes: Uint8Array): QuantaImageData {
  if (!isQuanta(bytes)) throw new Error('Not a Q2 file');
  const img = decode(bytes);
  if (!img.N || !img.W || !img.H) throw new Error('Q2 file holds no picture');
  return img;
}

export interface PaintOptions { view?: QuantaView; count?: number; signal?: AbortSignal; fit?: 'contain' | 'cover' }

/** Draws the first `count` quanta (all by default) into ctx's full canvas. Resolves when the picture is complete. */
export function paintQuanta(ctx: CanvasRenderingContext2D, img: QuantaImageData, opts: PaintOptions = {}): Promise<'gpu' | 'cpu'> {
  const w = ctx.canvas.width, h = ctx.canvas.height, view = opts.view ?? fitView(img, w, h, opts.fit), N = Math.min(img.N, opts.count ?? img.N);
  let gpu = sharedGPU();
  if (gpu?.lost()) { shared = null; gpu = null; } // fall back to the CPU for the rest of the page's life
  if (gpu && glCanvas && w <= gpu.maxSize && h <= gpu.maxSize) {
    if (glCanvas.width !== w || glCanvas.height !== h) { glCanvas.width = w; glCanvas.height = h; }
    gpu.draw(img.P, N, view);
    ctx.drawImage(glCanvas, 0, 0);
    clearOutside(ctx, img, view);
    return Promise.resolve('gpu');
  }
  return new Promise((resolve, reject) => {
    let y = 0;
    const rows = Math.max(8, Math.floor(60000 / Math.max(1, w))); // about one frame of work per chunk on a slow phone
    const chunk = () => {
      if (opts.signal?.aborted) { reject(new DOMException('Aborted', 'AbortError')); return; }
      const n = Math.min(rows, h - y), out = ctx.createImageData(w, n);
      render(img.P, N, w, n, { ox: view.ox, oy: view.oy + y / view.k, k: view.k }, out.data, 16);
      ctx.putImageData(out, 0, y); y += n;
      if (y < h) setTimeout(chunk, 0); else { clearOutside(ctx, img, view); resolve('cpu'); }
    };
    chunk();
  });
}

/**
 * Streams a .q2 file. Quanta are stored largest first, so `onPartial` receives a usable coarse image
 * long before the download ends; the final call has `done` set.
 */
export async function streamQuanta(url: string, onPartial: (img: QuantaImageData, done: boolean) => void, signal?: AbortSignal): Promise<QuantaImageData> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Quanta image ${url}: HTTP ${res.status}`);
  if (!res.body) { const img = decodeQuanta(new Uint8Array(await res.arrayBuffer())); onPartial(img, true); return img; }
  const reader = res.body.getReader(), parts: Uint8Array[] = []; let size = 0, shown = 0, last = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    parts.push(value); size += value.length;
    if (parts.length === 1 && size >= 2 && !(value[0] === 81 && value[1] === 50)) { await reader.cancel(); throw new Error(`Quanta image ${url}: not a Q2 file`); }
    const quanta = Math.floor((size - 8) / 10), now = performance.now();
    if (size > 8 && quanta >= Math.max(16, shown * 1.6) && now - last > 120) {
      const img = decode(join(parts, size)); shown = img.N; last = now; onPartial(img, false);
    }
  }
  let img: QuantaImageData;
  try { img = decodeQuanta(join(parts, size)); } catch (e) { throw new Error(`Quanta image ${url}: ${(e as Error).message}`); }
  onPartial(img, true);
  return img;
}

/** Outside the picture the quanta only extrapolate: leave letterbox margins transparent. */
function clearOutside(ctx: CanvasRenderingContext2D, img: QuantaImageData, v: QuantaView) {
  const w = ctx.canvas.width, h = ctx.canvas.height, x0 = Math.round(-v.ox * v.k), y0 = Math.round(-v.oy * v.k), x1 = Math.round((img.W - v.ox) * v.k), y1 = Math.round((img.H - v.oy) * v.k);
  if (x0 > 0) ctx.clearRect(0, 0, x0, h); if (x1 < w) ctx.clearRect(x1, 0, w - x1, h);
  if (y0 > 0) ctx.clearRect(0, 0, w, y0); if (y1 < h) ctx.clearRect(0, y1, w, h - y1);
}

function join(parts: Uint8Array[], size: number) { const b = new Uint8Array(size); let o = 0; for (const p of parts) { b.set(p, o); o += p.length; } return b; }
