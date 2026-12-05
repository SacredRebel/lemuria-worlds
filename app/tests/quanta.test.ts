import {describe, it, expect} from 'vitest';
import {deflateSync} from 'node:zlib';
import {encode, decode, render, NP} from '../src/quanta/codec.js';
import {makeBand, fitQuanta, inlineExec} from '../src/quanta/fit.js';
import {fitView, decodeQuanta, isQuanta, streamQuanta} from '../src/quanta/paint';
// @ts-expect-error plain ES module build script
import {readPng, resample} from '../scripts/assets/build-quanta.mjs';

// Each call has its own seed, so adding a test never changes another test's inputs. The loss has small jumps where a
// pixel crosses a quantum's 3.5-sigma cut-off, so finite-difference checks need inputs that avoid one (seed 11 does).
function randomQuanta(N: number, W: number, H: number, s = 11) {
  let seed = s; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const P = new Float32Array(N * NP);
  for (let i = 0; i < N; i++) { const o = i * NP; P.set([rnd() * W, rnd() * H, Math.log(0.5 + rnd() * 5), Math.log(0.5 + rnd() * 5), rnd() * 3, rnd(), rnd(), rnd(), rnd() * 2 - 1], o); }
  return P;
}
function scene(W: number, H: number) {
  const T = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = (y * W + x) * 3, sun = Math.hypot(x / W - .7, y / H - .3) < .12, hill = y / H > .6 + .1 * Math.sin(x / W * 9);
    T[p] = sun ? 1 : hill ? .25 : .2 + .6 * y / H; T[p + 1] = sun ? .9 : hill ? .15 : .2 + .3 * y / H; T[p + 2] = sun ? .6 : hill ? .35 : .55 - .2 * y / H;
  }
  return T;
}
const psnr = (out: Uint8ClampedArray, T: Float32Array, n: number) => { let e = 0; for (let p = 0; p < n; p++) for (let c = 0; c < 3; c++) { const v = out[p * 4 + c] / 255 - T[p * 3 + c]; e += v * v; } return 10 * Math.log10(n * 3 / e); };

describe('Quanta format', () => {
  const W = 120, H = 90, N = 300, P = randomQuanta(N, W, H), bytes = encode(P, N, W, H), d = decode(bytes);
  it('stores 10 bytes per quantum after an 8-byte header', () => { expect(bytes.length).toBe(8 + N * 10); expect([d.W, d.H, d.N]).toEqual([W, H, N]); expect(String.fromCharCode(bytes[0], bytes[1])).toBe('Q2'); });
  it('stores the largest quanta first so a prefix is a coarse picture', () => {
    const mass = (i: number) => d.P[i * NP + 8] + d.P[i * NP + 2] + d.P[i * NP + 3];
    expect(mass(0)).toBeGreaterThan(mass(N - 1));
    for (let i = 1; i < N; i++) expect(mass(i)).toBeLessThanOrEqual(mass(i - 1) + 0.1); // rounding of the stored fields
  });
  it('decodes only the complete quanta of a partial download', () => { expect(decode(bytes.subarray(0, 8 + 10 * 37 + 6)).N).toBe(37); expect(decode(bytes.subarray(0, 8)).N).toBe(0); });
  it('keeps positions, sizes and colours within their quantisation steps', () => {
    for (let i = 0; i < 20; i++) {
      const j = [...Array(N).keys()].find(k => Math.abs(P[k * NP] - d.P[i * NP]) < .05 && Math.abs(P[k * NP + 1] - d.P[i * NP + 1]) < .05);
      expect(j).toBeDefined();
      for (const f of [5, 6, 7]) expect(Math.abs(P[j! * NP + f] - d.P[i * NP + f])).toBeLessThan(.003);
      expect(Math.abs(P[j! * NP + 2] - d.P[i * NP + 2])).toBeLessThan(.015);
    }
  });
});

describe('Quanta failure recovery', () => {
  const good = encode(randomQuanta(30, 40, 30), 30, 40, 30);
  it('rejects an HTML page served in place of a missing .q2 file', () => {
    const html = new TextEncoder().encode('<!doctype html><html><body>index</body></html>');
    expect(isQuanta(html)).toBe(false); expect(() => decodeQuanta(html)).toThrow('Not a Q2 file');
  });
  it('rejects a Q2 header that holds no picture', () => { expect(() => decodeQuanta(good.subarray(0, 8))).toThrow('no picture'); });
  it('decodes a valid file', () => { expect(decodeQuanta(good).N).toBe(30); });
  it('reports HTTP errors and non-Q2 bodies from a stream, and streams a good file to completion', async () => {
    const real = globalThis.fetch, calls: boolean[] = [];
    try {
      globalThis.fetch = (async () => new Response('missing', {status: 404})) as typeof fetch;
      await expect(streamQuanta('/quanta/x.q2', () => {})).rejects.toThrow('HTTP 404');
      globalThis.fetch = (async () => new Response('<!doctype html>')) as typeof fetch;
      await expect(streamQuanta('/quanta/x.q2', () => {})).rejects.toThrow('not a Q2 file');
      globalThis.fetch = (async () => new Response(good)) as typeof fetch;
      const img = await streamQuanta('/quanta/x.q2', (_q, d) => calls.push(d));
      expect(img.N).toBe(30); expect(calls.at(-1)).toBe(true);
    } finally { globalThis.fetch = real; }
  });
});

describe('Quanta rendering', () => {
  const W = 96, H = 72, N = 200, P = randomQuanta(N, W, H);
  it('renders the same pixels in strips of any height', () => {
    const a = new Uint8ClampedArray(W * H * 4), b = new Uint8ClampedArray(W * H * 4);
    render(P, N, W, H, {ox: 0, oy: 0, k: 1}, a, 4096, true); render(P, N, W, H, {ox: 0, oy: 0, k: 1}, b, 7, true);
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(true);
  });
  it('dithers by at most one level', () => {
    const a = new Uint8ClampedArray(W * H * 4), b = new Uint8ClampedArray(W * H * 4);
    render(P, N, W, H, {ox: 0, oy: 0, k: 1}, a, 32, true); render(P, N, W, H, {ox: 0, oy: 0, k: 1}, b, 32);
    let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); expect(m).toBeLessThanOrEqual(1);
  });
  it('keeps the average colour when drawn smaller than it was fitted', () => {
    const mean = (k: number) => { const w = Math.round(W * k), h = Math.round(H * k), o = new Uint8ClampedArray(w * h * 4); render(P, N, w, h, {ox: 0, oy: 0, k}, o, 32, true); let s = 0; for (let i = 0; i < w * h; i++) s += o[i * 4]; return s / (w * h); };
    expect(Math.abs(mean(0.25) - mean(1))).toBeLessThan(4);
  });
  it('fits views to cover or contain the canvas', () => {
    expect(fitView({W: 200, H: 100}, 100, 100, 'cover').k).toBe(1);
    expect(fitView({W: 200, H: 100}, 100, 100, 'contain').k).toBe(0.5);
  });
});

describe('Quanta fitting', () => {
  const W = 48, H = 36, T = scene(W, H);
  it('splits gradients into row bands without changing them', () => {
    const N = 40, P = randomQuanta(N, W, H), one = makeBand(T, W, H, 0, H - 1, W * H)(P, N, false), G = new Float32Array(N * NP); let sse = 0;
    for (const [y0, y1] of [[0, 9], [10, 22], [23, 35]]) { const r = makeBand(T.subarray(y0 * W * 3, (y1 + 1) * W * 3), W, H, y0, y1, W * H)(P, N, false); sse += r.sse; r.G.forEach((g, i) => { G[i] += g; }); }
    expect(sse).toBeCloseTo(one.sse, 6);
    let m = 0; G.forEach((g, i) => { m = Math.max(m, Math.abs(g - one.G[i])); }); expect(m).toBeLessThan(1e-7);
  });
  it('matches finite differences for a colour and a position gradient', () => {
    const N = 25, P = randomQuanta(N, W, H), band = makeBand(T, W, H, 0, H - 1, W * H), G = band(P, N, false).G;
    for (const j of [5 * NP + 5, 7 * NP + 0]) {
      const o = P[j], h = 1e-3; P[j] = o + h; const a = band(P, N, false).sse; P[j] = o - h; const b = band(P, N, false).sse; P[j] = o;
      expect((a - b) / (2 * h) / (W * H * 3)).toBeCloseTo(G[j], 5);
    }
  });
  it('fits a small scene to a clean picture in a few hundred steps', async () => {
    const r = await fitQuanta([{T, W, H}], 90, 400, inlineExec(), null);
    const d = decode(encode(r!.P, r!.n, W, H)), out = new Uint8ClampedArray(W * H * 4);
    render(d.P, d.N, W, H, {ox: 0, oy: 0, k: 1}, out, 32, true);
    expect(psnr(out, T, W * H)).toBeGreaterThan(27);
  }, 30000);
});

describe('Quanta build script', () => {
  it('reads 8-bit RGB PNGs under every row filter', () => {
    const W = 6, H = 5, ch = 3, img = Uint8Array.from({length: W * H * ch}, (_, i) => (i * 37 + (i >> 3) * 11) & 255), raw: number[] = [];
    const at = (x: number, y: number, c: number) => x < 0 || y < 0 ? 0 : img[(y * W + x) * ch + c];
    for (let y = 0; y < H; y++) { // filter type = row number: none, sub, up, average, paeth
      raw.push(y);
      for (let x = 0; x < W; x++) for (let c = 0; c < ch; c++) {
        const v = at(x, y, c), a = at(x - 1, y, c), b = at(x, y - 1, c), d = at(x - 1, y - 1, c), pp = a + b - d;
        const pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - d), pred = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : d][y];
        raw.push((v - pred) & 255);
      }
    }
    const chunk = (t: string, d: Buffer) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); return b; };
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
    const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(Buffer.from(raw))), chunk('IEND', Buffer.alloc(0))]);
    const out = readPng(png);
    expect([out.W, out.H]).toEqual([W, H]);
    for (let i = 0; i < img.length; i++) expect(Math.round(out.T[i] * 255)).toBe(img[i]);
  });
  it('area-averages when shrinking', () => {
    const T = new Float32Array([0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0]), r = resample({T, W: 2, H: 2}, 1, 1);
    expect(r.T[0]).toBeCloseTo(0.5, 6);
  });
});
