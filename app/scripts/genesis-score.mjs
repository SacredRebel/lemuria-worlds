// The music of the Genesis film, written and played by this file: no samples, no outside sound, the same bytes every time.
// D major, in five parts: a drone at dawn, the theme on a plucked string, a quiet middle, the full theme, and home.
// Usage: node scripts/genesis-score.mjs <seconds> <out.wav>
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

export function score(seconds) {
  const R = 48000, N = Math.round(seconds * R), wet = [new Float32Array(N), new Float32Array(N)], dry = [new Float32Array(N), new Float32Array(N)], TAU = Math.PI * 2;
  const bars = Math.max(10, Math.round(seconds / 3.6)), bar = seconds / bars, beat = bar / 4, hz = (m) => 440 * 2 ** ((m - 69) / 12);
  let seed = 20261222; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2147483648 - 1; };
  const put = (at, len, pan, send, f) => { const a = Math.round(at * R), n = Math.min(N - a, Math.round(len * R)), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = Math.max(0, -a); i < n; i++) { const v = f(i / R, i); dry[0][a + i] += v * l * (1 - send); dry[1][a + i] += v * r * (1 - send); wet[0][a + i] += v * l * send; wet[1][a + i] += v * r * send; } };
  const pad = (at, len, m, vol, bright = .5) => [-1, 1].forEach((side) => { const f = hz(m) * (1 + side * .0016), up = Math.min(1.8, len * .4), down = 2.6, all = len + down; put(at, all, side * .55, .55, (t) => { const e = Math.min(1, t / up) * (t > len ? Math.max(0, 1 - (t - len) / down) : 1), s = e * e * (3 - 2 * e), w = TAU * f * t, b = bright * (.7 + .3 * Math.sin(TAU * .11 * t + side)); return vol * s * (Math.sin(w) + b * .42 * Math.sin(2 * w + .4) + b * b * .22 * Math.sin(3 * w + 1.1) + b * b * .08 * Math.sin(4 * w)); }); });
  const pluck = (at, m, vol, pan) => { const p = R / hz(m), n = Math.floor(p), k = p - n, buf = new Float32Array(n + 1), damp = .9965; let last = 0; for (let i = 0; i <= n; i++) buf[i] = last = last * .55 + rnd() * .45; let j = 0, low = 0; put(at, 3.2, pan, .4, (t) => { const a = buf[j], b = buf[(j + 1) % (n + 1)], v = a * (1 - k) + b * k; low += (v - low) * .62; buf[j] = low * damp; j = (j + 1) % (n + 1); return vol * v * Math.min(1, t * 400) * Math.min(1, (3.2 - t) * 3); }); };
  const keys = (at, m, vol, len = 3) => { const f = hz(m); put(at, len, (m - 70) / 40, .5, (t) => { const w = TAU * f * t; return vol * Math.min(1, t * 160) * Math.min(1, (len - t) * 4) * (Math.exp(-t * 1.5) * Math.sin(w) + .32 * Math.exp(-t * 2.8) * Math.sin(2.001 * w) + .12 * Math.exp(-t * 5) * Math.sin(3.004 * w)); }); };
  const bell = (at, m, vol, pan) => { const f = hz(m); put(at, 5, pan, .8, (t) => vol * Math.min(1, t * 90) * Math.min(1, (5 - t) * 2) * (Math.exp(-t * 1.1) * Math.sin(TAU * f * t) + .3 * Math.exp(-t * 2.2) * Math.sin(TAU * f * 2.76 * t))); };
  const bass = (at, len, m, vol) => { const f = hz(m); put(at, len + .6, 0, .12, (t) => { const e = Math.min(1, t * 9) * (t > len ? Math.max(0, 1 - (t - len) / .6) : 1), w = TAU * f * t; return vol * e * (Math.sin(w) + .3 * Math.sin(2 * w) + .08 * Math.sin(3 * w)); }); };
  const drum = (at, vol) => put(at, .9, 0, .3, (t) => vol * Math.min(1, t * 300) * Math.exp(-t * 6) * Math.sin(TAU * (52 * t + 5 * (1 - Math.exp(-t * 22)))));
  const brush = (at, vol, pan) => { let low = 0; put(at, .22, pan, .35, (t) => { const v = rnd(); low += (v - low) * .35; return vol * (v - low) * Math.min(1, t * 90) * Math.exp(-t * 20); }); };

  // Chords, low to high. The bass note is the root an octave or two below.
  const C = {D: [50, 57, 62, 64, 66], Bm: [47, 54, 59, 62, 66], G: [43, 55, 59, 62, 66], A: [45, 52, 59, 62, 64], Em: [40, 55, 59, 62, 66], DF: [42, 57, 62, 64, 69]};
  // The theme: a rising question over four bars and its answer. [bar, beat, note, beats]
  const THEME = [[0, 0, 66, 1.5], [0, 1.5, 69, .5], [0, 2, 71, 2], [1, 0, 69, 1], [1, 1, 66, 1], [1, 2, 64, 2], [2, 0, 66, 1.5], [2, 1.5, 69, .5], [2, 2, 74, 2], [3, 0, 73, 1], [3, 1, 71, 1], [3, 2, 69, 2]];
  const ANSWER = [[0, 0, 74, 1.5], [0, 1.5, 76, .5], [0, 2, 78, 2], [1, 0, 76, 1], [1, 1, 74, 1], [1, 2, 71, 2], [2, 0, 74, 1], [2, 1, 73, 1], [2, 2, 71, 1], [2, 3, 69, 1], [3, 0, 69, 1], [3, 1, 66, 1], [3, 2, 64, 2]];
  const open = Math.round(bars * .14), mid = Math.round(bars * .42), full = Math.round(bars * .64), home = bars - 3;
  const ring = {open: ['D'], song: ['D', 'Bm', 'G', 'A'], quiet: ['Bm', 'G', 'DF', 'Em'], full: ['G', 'A', 'Bm', 'G', 'D', 'A', 'Em', 'A']};
  for (let b = 0; b < bars; b++) {
    const at = b * bar, part = b < open ? 'open' : b < mid ? 'song' : b < full ? 'quiet' : b < home ? 'full' : 'home';
    const from = {open: 0, song: open, quiet: mid, full, home}[part], n = b - from, name = part === 'home' ? (n === 0 ? 'G' : 'D') : ring[part][n % ring[part].length], ch = C[name];
    const swell = part === 'open' ? .3 + .25 * n / open : part === 'song' ? .55 + .2 * n / (mid - open) : part === 'quiet' ? .45 : part === 'full' ? .85 : .8;
    if (part !== 'home' || n < 2) ch.forEach((m, i) => pad(at, part === 'home' && n === 1 ? bar * 1.35 : bar * .96, m + (part === 'open' && i > 2 ? 12 : 0), .035 * swell, part === 'full' ? .85 : .5));
    if (part === 'open') { bell(at + beat * 1.5, [81, 86, 78, 88][n % 4], .035, n % 2 ? .5 : -.5); if (n) bell(at + beat * 3, 74, .025, .2); }
    if (part === 'song' || part === 'full') { const up = [0, 2, 3, 4, 3, 2, 3, 1]; for (let e = 0; e < 8; e++) pluck(at + e * beat / 2, ch[up[(e + n) % 8]] + (e % 4 === 3 ? 12 : 0), (e % 4 ? .1 : .15) * (part === 'full' ? .9 : 1), e % 2 ? .4 : -.4); }
    if (part === 'quiet') { for (let e = 0; e < 4; e++) keys(at + e * beat, ch[[1, 3, 4, 2][e]] + 12, .055); }
    const root = ch[0] > 45 ? ch[0] - 12 : ch[0];
    if (part === 'song' && n >= 2) bass(at, bar * .9, root, .09);
    if (part === 'full') { bass(at, beat * 2.4, root, .15); bass(at + beat * 2.5, beat * 1.3, root + (n % 2 ? 7 : 0), .11); drum(at, .34); drum(at + beat * 2.5, .2); for (let e = 1; e < 4; e += 2) brush(at + e * beat, .05, .25); for (let e = 0; e < 8; e++) brush(at + e * beat / 2, .012, -.3); }
    if (part === 'home' && n < 2) { bass(at, n ? bar * 1.3 : bar * .9, root, .13); if (n) { drum(at, .3); [62, 69, 74, 78, 86].forEach((m, i) => keys(at + i * beat * .5, m, .07, 4)); bell(at + beat * 3, 90, .03, .3); } }
  }
  const sing = (tune, from, to, voice) => tune.forEach(([b, q, m, d]) => { if (from + b < to) voice((from + b) * bar + q * beat, m, d * beat); });
  for (let p = open + 2, k = 0; p < mid; p += 4, k++) sing(k % 2 ? ANSWER : THEME, p, mid, (t, m) => keys(t, m, .1));
  sing(THEME.map(([b, q, m, d]) => [b * 2 + (q >= 2 ? 1 : 0), q >= 2 ? (q - 2) * 2 : q * 2, m + 12, d * 2]), mid + 1, full, (t, m) => bell(t, m, .045, -.2));
  for (let p = full, k = 0; p < home; p += 4, k++) sing(k % 2 ? THEME : ANSWER, p, home, (t, m, d) => { keys(t, m, .12); pad(t, d * .8, m, .05, .9); });

  // One shared room: eight crossed delays, darker with every pass.
  const L = [1557, 1867, 2293, 2609, 3011, 3407, 3821, 4259], lines = L.map((n) => new Float32Array(n)), at = L.map(() => 0), dull = L.map(() => 0), o = new Float32Array(8), out = [new Float32Array(N), new Float32Array(N)];
  let top = 0;
  for (let i = 0; i < N; i++) {
    let sum = 0; for (let k = 0; k < 8; k++) { dull[k] += (lines[k][at[k]] - dull[k]) * .42; o[k] = dull[k]; sum += o[k]; }
    for (let k = 0; k < 8; k++) { lines[k][at[k]] = (o[k] - sum / 4) * .86 + wet[k & 1][i]; at[k] = (at[k] + 1) % L[k]; }
    const end = Math.min(1, (N - i) / (R * 1.5)), start = Math.min(1, i / (R * .4));
    out[0][i] = (dry[0][i] + .5 * (o[0] + o[2] - o[4] + o[6])) * end * start; out[1][i] = (dry[1][i] + .5 * (o[1] - o[3] + o[5] + o[7])) * end * start;
    top = Math.max(top, Math.abs(out[0][i]), Math.abs(out[1][i]));
  }
  // Even out the loudest moments a little, then leave 1.5 dB of room.
  const drive = 1.6 / top, scale = 10 ** (-1.5 / 20) / Math.tanh(1.6), wav = Buffer.alloc(44 + N * 4);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + N * 4, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22); wav.writeUInt32LE(R, 24); wav.writeUInt32LE(R * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) for (let c = 0; c < 2; c++) wav.writeInt16LE(Math.round(Math.tanh(out[c][i] * drive) * scale * 32767), 44 + i * 4 + c * 2);
  return wav;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) { const [s, f] = process.argv.slice(2); if (!(Number(s) > 0) || !f) throw Error('Usage: node scripts/genesis-score.mjs <seconds> <out.wav>'); writeFileSync(f, score(Number(s))); }
