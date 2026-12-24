import {expect, it} from 'vitest';
// @ts-expect-error plain script, no types
import {download} from '../scripts/assets/download.mjs';

const answers = (...list: (number | Error)[]) => { let n = 0; const ask = async () => { const a = list[Math.min(n++, list.length - 1)]; if (a instanceof Error) throw a; return new Response(a === 200 ? 'bytes' : 'busy', {status: a}); }; return {ask, count: () => n}; };

it('asks again when the other side is busy or the line breaks', async () => {
  const s = answers(429, Error('reset'), 503, 200), res = await download('https://example.test/a', s.ask, [1, 1, 1, 1]);
  expect(res.ok).toBe(true); expect(new TextDecoder().decode(await res.arrayBuffer())).toBe('bytes'); expect(s.count()).toBe(4);
});
it('does not ask again for a file that is not there', async () => {
  const s = answers(404), res = await download('https://example.test/b', s.ask, [1, 1]); expect(res.ok).toBe(false); expect(s.count()).toBe(1);
});
it('gives up in the end', async () => {
  const s = answers(500), res = await download('https://example.test/c', s.ask, [1, 1]); expect(res.ok).toBe(false); expect(s.count()).toBe(3);
});
it('asks for six files at a time at most, and for all of them in the end', async () => {
  let now = 0, most = 0; const ask = async () => { most = Math.max(most, ++now); await new Promise(r => setTimeout(r, 3)); now--; return new Response('x'); };
  const all = await Promise.all(Array.from({length: 40}, (_, i) => download('https://example.test/' + i, ask, [1]))); expect(all.every(r => r.ok)).toBe(true); expect(most).toBe(6);
});
it('has no download in the build that asks only once', async () => {
  const {readdirSync, readFileSync} = await import('node:fs'), dir = new URL('../scripts/assets/', import.meta.url);
  for (const f of readdirSync(dir).filter(f => f.endsWith('.mjs') && f !== 'download.mjs')) expect(readFileSync(new URL(f, dir), 'utf8'), f).not.toMatch(/await fetch\(/);
});
