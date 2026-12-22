// Measures four ways to draw and query the real Black Mountain land faster, on the twin's own data. Nothing is
// shipped by this script: it prints numbers so a choice can be made on evidence.
//   1 terrain   the 10 m elevation grid as today, against a crack-free adaptive mesh (right-triangulated irregular
//               network); the error is measured back against every elevation sample, not assumed
//   2 parallel  the same meshes made one after another, against one worker per core
//   3 index     "what is near me" over the twin's 199 buildings and 975 vegetation areas: plain loop against a grid
//   4 gpu       frame time of both terrains in Chromium (software renderer here, so compare the two, not the numbers)
// Usage: node scripts/bench-land.mjs <black-mountain-spatial checkout>
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {inflateSync} from 'node:zlib';
import {availableParallelism} from 'node:os';
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
import {fileURLToPath} from 'node:url';

/** 8-bit RGB or RGBA, non-interlaced PNG to raw samples (the twin's elevation format). */
function png(buf) {
  let at = 8, w = 0, h = 0, ch = 3; const idat = [];
  while (at < buf.length) { const n = buf.readUInt32BE(at), t = buf.toString('latin1', at + 4, at + 8), d = buf.subarray(at + 8, at + 8 + n); if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); if (d[8] !== 8 || ![2, 6].includes(d[9]) || d[12]) throw Error('Unsupported PNG'); ch = d[9] === 6 ? 4 : 3; } if (t === 'IDAT') idat.push(d); at += n + 12; }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, out = new Uint8Array(h * stride);
  for (let y = 0; y < h; y++) { const f = raw[y * (stride + 1)]; for (let x = 0; x < stride; x++) {
    const v = raw[y * (stride + 1) + 1 + x], a = x >= ch ? out[y * stride + x - ch] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = x >= ch && y ? out[(y - 1) * stride + x - ch] : 0;
    const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    out[y * stride + x] = v + (f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
  } }
  return {w, h, ch, data: out};
}
function land(root) {
  const twin = JSON.parse(readFileSync(join(root, 'twin/data/twin.json'), 'utf8')), T = twin.terrain, p = png(readFileSync(join(root, 'twin/data', T.file10)));
  const H = new Float32Array(p.w * p.h); for (let i = 0; i < H.length; i++) H[i] = T.zmin + (p.data[i * p.ch] * 256 + p.data[i * p.ch + 1]) / 65535 * (T.zmax - T.zmin);
  return {twin, H, w: p.w, h: p.h, step: T.step};
}
/** Vertical error of every right-isosceles triangle, smallest first, so neighbours always agree (no cracks).
 * Triangles that straddle the edge of the data get an infinite error, so the edge itself is kept exactly. */
function errorMap({H, w, h}, size = 1024) {
  const g = size + 1, E = new Float32Array(g * g), at = (x, y) => H[Math.min(y, h - 1) * w + Math.min(x, w - 1)], total = size * size * 2 - 2, parents = total - size * size;
  for (let i = total - 1; i >= 0; i--) {
    let id = i + 2, ax = 0, ay = 0, bx = 0, by = 0, cx = 0, cy = 0; if (id & 1) bx = by = cx = size; else ax = ay = cy = size;
    while ((id >>= 1) > 1) { const mx = (ax + bx) >> 1, my = (ay + by) >> 1; if (id & 1) { bx = ax; by = ay; ax = cx; ay = cy; } else { ax = bx; ay = by; bx = cx; by = cy; } cx = mx; cy = my; }
    const mx = (ax + bx) >> 1, my = (ay + by) >> 1, m = my * g + mx, inX = Math.min(ax, bx, cx) < w - 1, inY = Math.min(ay, by, cy) < h - 1;
    if (!inX || !inY) continue;
    let e = Math.max(ax, bx, cx) > w - 1 || Math.max(ay, by, cy) > h - 1 ? Infinity : Math.abs((at(ax, ay) + at(bx, by)) / 2 - at(mx, my));
    if (i < parents) e = Math.max(e, E[((ay + cy) >> 1) * g + ((ax + cx) >> 1)], E[((by + cy) >> 1) * g + ((bx + cx) >> 1)]);
    E[m] = Math.max(E[m], e);
  }
  return {E, g, size};
}
function mesh({E, g, size}, {w, h}, max) {
  const index = new Int32Array(g * g).fill(-1), xy = [], tri = [], v = (x, y) => { const k = y * g + x; if (index[k] < 0) { index[k] = xy.length / 2; xy.push(x, y); } return index[k]; };
  const walk = (ax, ay, bx, by, cx, cy) => {
    if (Math.min(ax, bx, cx) >= w - 1 || Math.min(ay, by, cy) >= h - 1) return;
    const mx = (ax + bx) >> 1, my = (ay + by) >> 1;
    if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && E[my * g + mx] > max) { walk(cx, cy, ax, ay, mx, my); walk(bx, by, cx, cy, mx, my); }
    else if (Math.max(ax, bx, cx) < w && Math.max(ay, by, cy) < h) tri.push(v(ax, ay), v(bx, by), v(cx, cy));
  };
  walk(0, 0, size, size, size, 0); walk(size, size, 0, 0, 0, size);
  return {xy: Uint16Array.from(xy), tri: Uint32Array.from(tri)};
}
/** Largest and typical gap between the mesh and every elevation sample it covers, and how many samples it covers. */
function measure({H, w, h}, {xy, tri}) {
  const seen = new Uint8Array(w * h); let worst = 0, sum = 0, n = 0;
  for (let t = 0; t < tri.length; t += 3) {
    const [a, b, c] = [tri[t], tri[t + 1], tri[t + 2]].map((k) => [xy[k * 2], xy[k * 2 + 1]]), d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]), ha = H[a[1] * w + a[0]], hb = H[b[1] * w + b[0]], hc = H[c[1] * w + c[0]];
    for (let y = Math.min(a[1], b[1], c[1]); y <= Math.max(a[1], b[1], c[1]); y++) for (let x = Math.min(a[0], b[0], c[0]); x <= Math.max(a[0], b[0], c[0]); x++) {
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d; if (u < -1e-9 || v < -1e-9 || u + v > 1 + 1e-9 || seen[y * w + x]) continue;
      seen[y * w + x] = 1; const e = Math.abs(u * ha + v * hb + (1 - u - v) * hc - H[y * w + x]); worst = Math.max(worst, e); sum += e * e; n++;
    }
  }
  return {worst: +worst.toFixed(2), rms: +Math.sqrt(sum / n).toFixed(2), covered: +(n / (w * h) * 100).toFixed(2)};
}
const time = (fn, runs = 5) => { const all = []; let r; for (let i = 0; i < runs; i++) { const t = performance.now(); r = fn(); all.push(performance.now() - t); } return [r, +all.sort((a, b) => a - b)[runs >> 1].toFixed(2)]; };

if (!isMainThread) {
  const L = land(workerData.root); parentPort.postMessage('ready');
  parentPort.on('message', (max) => parentPort.postMessage(mesh(errorMap(L), L, max).tri.length));
} else {
  const root = process.argv[2]; if (!root) throw Error('Usage: node scripts/bench-land.mjs <black-mountain-spatial checkout>');
  const L = land(root), full = (L.w - 1) * (L.h - 1) * 2, km = (L.w - 1) * (L.h - 1) * L.step ** 2 / 1e6;
  const [map, mapMs] = time(() => errorMap(L)), terrain = [];
  for (const max of [0.5, 1, 2, 4]) { const [m, ms] = time(() => mesh(map, L, max)); terrain.push({maxError: max, triangles: m.tri.length / 3, share: +(m.tri.length / 3 / full * 100).toFixed(1) + '%', vertices: m.xy.length / 2, ms, measured: measure(L, m), m}); }

  const jobs = [0.5, 0.75, 1, 1.5, 2, 3, 4, 6], cores = availableParallelism();
  const [, serial] = time(() => jobs.forEach((j) => mesh(errorMap(L), L, j)), 3);
  const pool = await Promise.all(Array.from({length: cores}, () => new Promise((ok) => { const w = new Worker(fileURLToPath(import.meta.url), {workerData: {root}}); w.once('message', () => ok(w)); })));
  const runs = []; for (let r = 0; r < 3; r++) { const queue = [...jobs], t = performance.now(); await Promise.all(pool.map(async (w) => { while (queue.length) { const j = queue.shift(); await new Promise((ok) => { w.once('message', ok); w.postMessage(j); }); } })); runs.push(performance.now() - t); }
  pool.forEach((w) => w.terminate());
  const parallel = +runs.sort((a, b) => a - b)[1].toFixed(1);

  const {twin} = L, rng = ((s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)(7), W = twin.terrain.width, D = twin.terrain.height, points = Array.from({length: 20000}, () => [rng() * W, rng() * D]);
  const ring = (v) => (Array.isArray(v?.[0]) && typeof v[0][0] === 'number' ? v : Array.isArray(v?.[0]) ? ring(v[0]) : null), veg = twin.layers.vegetation.map((v) => ring(v.p ?? v.poly ?? v.ring ?? v.rings ?? v.pts ?? Object.values(v).find(Array.isArray))).filter(Boolean);
  const box = (r) => { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, y] of r) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; };
  const compare = (boxes, cell) => {
    const grid = new Map(), key = (i, k) => i * 4096 + k; boxes.forEach((b, n) => { for (let i = Math.floor(b[0] / cell); i <= Math.floor(b[2] / cell); i++) for (let k = Math.floor(b[1] / cell); k <= Math.floor(b[3] / cell); k++) { const q = key(i, k); grid.has(q) ? grid.get(q).push(n) : grid.set(q, [n]); } });
    const hit = (b, x, y) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3];
    const [a, loop] = time(() => { let n = 0; for (const [x, y] of points) for (const b of boxes) if (hit(b, x, y)) n++; return n; }), [c, fast] = time(() => { let n = 0; for (const [x, y] of points) for (const q of grid.get(key(Math.floor(x / cell), Math.floor(y / cell))) ?? []) if (hit(boxes[q], x, y)) n++; return n; });
    if (a !== c) throw Error('The grid and the loop disagree'); return {items: boxes.length, loopMicros: +(loop / points.length * 1000).toFixed(3), gridMicros: +(fast / points.length * 1000).toFixed(3), sameAnswers: a};
  };
  const index = {buildingsWithin70m: compare(twin.buildings.map((b) => [b.x - 70, b.y - 70, b.x + 70, b.y + 70]), 200), vegetation: compare(veg.map(box), 200)};

  const {chromium} = await import('playwright'), browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), page = await browser.newPage({viewport: {width: 1280, height: 720}});
  const three = readFileSync(fileURLToPath(new URL('../node_modules/three/build/three.module.js', import.meta.url)), 'utf8'), core = (() => { try { return readFileSync(fileURLToPath(new URL('../node_modules/three/build/three.core.js', import.meta.url)), 'utf8'); } catch { return ''; } })();
  await page.route('http://bench/**', (r) => { const u = r.request().url(); r.fulfill(u.endsWith('three.module.js') ? {contentType: 'text/javascript', body: three} : u.endsWith('three.core.js') ? {contentType: 'text/javascript', body: core} : {contentType: 'text/html', body: '<!doctype html><body>'}); });
  await page.goto('http://bench/');
  const grid = {xy: new Uint16Array(L.w * L.h * 2), tri: new Uint32Array(full * 3)}; for (let y = 0, o = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { const k = y * L.w + x; grid.xy[k * 2] = x; grid.xy[k * 2 + 1] = y; if (x < L.w - 1 && y < L.h - 1) { grid.tri.set([k, k + L.w, k + 1, k + 1, k + L.w, k + L.w + 1], o); o += 6; } }
  const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64'), draw = (m) => page.evaluate(async ([xy64, tri64, h64, w]) => {
    const T = await import('http://bench/three.module.js'), un = (s, C) => new C(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer), xy = un(xy64, Uint16Array), tri = un(tri64, Uint32Array), H = un(h64, Float32Array), p = new Float32Array(xy.length / 2 * 3);
    for (let i = 0; i < xy.length / 2; i++) { p[i * 3] = xy[i * 2] * 10 - 3130; p[i * 3 + 1] = H[xy[i * 2 + 1] * w + xy[i * 2]]; p[i * 3 + 2] = xy[i * 2 + 1] * 10 - 2340; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(new T.BufferAttribute(tri, 1)); g.computeVertexNormals();
    const s = new T.Scene(); s.add(new T.HemisphereLight('#dfeaf2', '#5a4a30', 1.2), new T.DirectionalLight('#fff1d6', 2), new T.Mesh(g, new T.MeshLambertMaterial({color: '#8c8a5a', side: T.DoubleSide})));
    const r = new T.WebGLRenderer(), c = new T.PerspectiveCamera(55, 1280 / 720, 1, 20000), gl = r.getContext(), px = new Uint8Array(4), all = []; r.setSize(1280, 720); document.body.replaceChildren(r.domElement);
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; c.position.set(Math.cos(a) * 3600, 2300, Math.sin(a) * 3600); c.lookAt(0, 400, 0); const t = performance.now(); r.render(s, c); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i > 3) all.push(performance.now() - t); }
    r.dispose(); r.forceContextLoss(); return +all.sort((x, y) => x - y)[all.length >> 1].toFixed(1);
  }, [b64(m.xy), b64(m.tri), b64(L.H), L.w]);
  const gpu = {fullMs: await draw(grid)}; for (const t of terrain) gpu['error' + t.maxError + 'mMs'] = await draw(t.m);
  await browser.close();
  console.log(JSON.stringify({land: {samples: L.w * L.h, stepMetres: L.step, squareKm: +km.toFixed(2), acres: Math.round(km * 247.105), trianglesToday: full, fullGridMeasured: measure(L, grid)}, terrain: {errorMapMs: mapMs, meshes: terrain.map(({m, ...t}) => t)}, parallel: {jobs: jobs.length, workers: cores, serialMs: serial, parallelMs: parallel, speedup: +(serial / parallel).toFixed(2)}, index, gpu}, null, 1));
}
