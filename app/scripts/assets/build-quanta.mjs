// Encode raster pictures as Quanta (.q2): a few KB of fitted ellipses that <QuantaImage> and quantaTexture()
// redraw at any screen resolution. Raster files are never committed here (CI binary guard), so pictures are listed
// in assets/quanta.json with a generator or a pinned source, and encoded by `npm run assets` like every model.
//
//   node scripts/assets/build-quanta.mjs                          encode everything in assets/quanta.json
//   node scripts/assets/build-quanta.mjs in.png out.q2 [--quanta 2500] [--detail 256] [--iters 1500]
//
// assets/quanta.json: [{ "id": "name", "png": "path from repo root, produced by an earlier build step",
//                        "quanta": 2500, "detail": 256, "iters": 1500 }]  → assets/export/quanta/<id>.q2
// Bands are fixed at 8 whatever the core count, so the output is the same on every machine.
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {inflateSync} from 'node:zlib';
import {encode, decode, render, NP} from '../../src/quanta/codec.js';
import {makeBand, fitQuanta} from '../../src/quanta/fit.js';

const BANDS = 8;

if (!isMainThread) {
  let grad = null;
  parentPort.on('message', m => {
    if (m.cmd === 'level') { grad = makeBand(m.T, m.W, m.H, m.y0, m.y1, m.npx); parentPort.postMessage({id: m.id}); }
    else { const r = grad(m.P, m.n, m.err); parentPort.postMessage({id: m.id, sse: r.sse, G: r.G, Err: r.Err}, [r.G.buffer, ...(r.Err ? [r.Err.buffer] : [])]); }
  });
} else if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();

/** Decodes an 8-bit, non-interlaced PNG (grey, grey+alpha, RGB or RGBA) to RGB floats. */
export function readPng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw Error('Not a PNG');
  let o = 8, W = 0, H = 0, type = 0, depth = 0, interlace = 0; const idat = [];
  while (o < buf.length) {
    const len = buf.readUInt32BE(o), t = buf.toString('latin1', o + 4, o + 8), d = buf.subarray(o + 8, o + 8 + len);
    if (t === 'IHDR') { W = d.readUInt32BE(0); H = d.readUInt32BE(4); depth = d[8]; type = d[9]; interlace = d[12]; }
    else if (t === 'IDAT') idat.push(d); else if (t === 'IEND') break;
    o += 12 + len;
  }
  const ch = {0: 1, 2: 3, 4: 2, 6: 4}[type];
  if (depth !== 8 || !ch || interlace) throw Error(`Unsupported PNG (depth ${depth}, colour type ${type}, interlace ${interlace}): save as 8-bit RGB/RGBA`);
  const raw = inflateSync(Buffer.concat(idat)), stride = W * ch, px = new Uint8Array(W * H * ch), T = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, row = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? px[row + x - ch] : 0, b = y ? px[row - stride + x] : 0, c = x >= ch && y ? px[row - stride + x - ch] : 0;
      let v = raw[src + x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[row + x] = v & 255;
    }
  }
  for (let i = 0; i < W * H; i++) {
    const s = i * ch, al = ch === 4 ? px[s + 3] / 255 : ch === 2 ? px[s + 1] / 255 : 1; // alpha is flattened onto black
    for (let c = 0; c < 3; c++) T[i * 3 + c] = (ch < 3 ? px[s] : px[s + c]) / 255 * al;
  }
  return {T, W, H};
}

/** Area-average resample of an RGB float image to w×h. */
export function resample(img, w, h) {
  const {T, W, H} = img, out = new Float32Array(w * h * 3), sx = W / w, sy = H / h;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = x * sx, x1 = x0 + sx, y0 = y * sy, y1 = y0 + sy; let r = 0, g = 0, b = 0, a = 0;
    for (let yy = Math.floor(y0); yy < Math.min(H, Math.ceil(y1)); yy++) {
      const wy = Math.min(y1, yy + 1) - Math.max(y0, yy);
      for (let xx = Math.floor(x0); xx < Math.min(W, Math.ceil(x1)); xx++) {
        const wt = wy * (Math.min(x1, xx + 1) - Math.max(x0, xx)), p = (yy * W + xx) * 3;
        r += T[p] * wt; g += T[p + 1] * wt; b += T[p + 2] * wt; a += wt;
      }
    }
    const q = (y * w + x) * 3; out[q] = r / a; out[q + 1] = g / a; out[q + 2] = b / a;
  }
  return {T: out, W: w, H: h};
}

// One worker per row band (at most 8). The band split never depends on the core count, so results are reproducible.
function pool() {
  const ws = [], pend = new Map(); let id = 0, bands = [], lvl = null;
  const callBand = (b, msg, tr) => {
    while (ws.length <= b) { const w = new Worker(fileURLToPath(import.meta.url)); w.on('message', m => { const f = pend.get(m.id); pend.delete(m.id); f(m); }); ws.push(w); }
    return new Promise(res => { msg.id = ++id; pend.set(msg.id, res); ws[b].postMessage(msg, tr ?? []); });
  };
  return {
    close: () => Promise.all(ws.map(w => w.terminate())),
    async setLevel(l) {
      lvl = l; const nb = Math.max(1, Math.min(BANDS, Math.floor(l.H / 12))); bands = [];
      await Promise.all([...Array(nb).keys()].map(b => { const y0 = Math.floor(b * l.H / nb), y1 = Math.floor((b + 1) * l.H / nb) - 1, T = l.T.slice(y0 * l.W * 3, (y1 + 1) * l.W * 3); bands.push([b, y0]); return callBand(b, {cmd: 'level', T, W: l.W, H: l.H, y0, y1, npx: l.W * l.H}, [T.buffer]); }));
    },
    async grad(P, n, err) {
      const Pn = P.slice(0, n * NP), rs = await Promise.all(bands.map(([b]) => callBand(b, {cmd: 'grad', P: Pn, n, err})));
      const G = new Float32Array(n * NP), Err = err ? new Float32Array(lvl.W * lvl.H) : null; let sse = 0;
      rs.forEach((r, j) => { sse += r.sse; for (let i = 0; i < r.G.length; i++) G[i] += r.G[i]; if (Err) Err.set(r.Err, bands[j][1] * lvl.W); });
      return {sse, G, Err};
    }
  };
}

/** Fits one picture; returns the .q2 bytes and the PSNR of the shipped bytes at fit resolution. */
export async function encodePicture(img, {quanta = 2500, detail = 256, iters = 1500} = {}) {
  const s = detail / Math.max(img.W, img.H), W = Math.max(16, Math.round(img.W * Math.min(1, s))), H = Math.max(16, Math.round(img.H * Math.min(1, s)));
  const full = resample(img, W, H), levels = [full];
  while (levels.length < 3 && Math.max(levels[0].W, levels[0].H) >= 80) levels.unshift(resample(levels[0], levels[0].W >> 1, levels[0].H >> 1));
  const exec = pool();
  try {
    const r = await fitQuanta(levels, Math.min(quanta, 65535), iters, exec, null);
    const bytes = encode(r.P, r.n, W, H), d = decode(bytes), out = new Uint8ClampedArray(W * H * 4);
    render(d.P, d.N, W, H, {ox: 0, oy: 0, k: 1}, out, 32, true);
    let e = 0; for (let p = 0; p < W * H; p++) for (let c = 0; c < 3; c++) { const v = out[p * 4 + c] / 255 - full.T[p * 3 + c]; e += v * v; }
    return {bytes, psnr: 10 * Math.log10(W * H * 3 / Math.max(e, 1e-12)), W, H};
  } finally { await exec.close(); }
}

async function main() {
  const here = fileURLToPath(new URL('.', import.meta.url)), repo = join(here, '../../..');
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? +process.argv[i + 1] : d; };
  const files = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && !(i > 0 && all[i - 1].startsWith('--')));
  let jobs;
  if (files.length === 2) jobs = [{png: files[0], out: files[1], quanta: arg('quanta', 2500), detail: arg('detail', 256), iters: arg('iters', 1500)}];
  else {
    const manifest = join(repo, 'assets/quanta.json');
    jobs = existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')).map(j => ({...j, png: join(repo, j.png), out: join(repo, 'assets/export/quanta', j.id + '.q2')})) : [];
    if (!jobs.length) { console.log('no Quanta pictures listed in assets/quanta.json'); return; }
  }
  for (const j of jobs) {
    const t = Date.now(), {bytes, psnr, W, H} = await encodePicture(readPng(readFileSync(j.png)), j);
    mkdirSync(dirname(j.out), {recursive: true}); writeFileSync(j.out, bytes);
    console.log(`${j.out}: ${bytes.length} bytes, ${(bytes.length - 8) / 10} quanta, fitted at ${W}×${H}, ${psnr.toFixed(1)} dB, ${((Date.now() - t) / 1000).toFixed(1)} s`);
  }
}
