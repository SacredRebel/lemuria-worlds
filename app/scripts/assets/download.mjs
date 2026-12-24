/** A pinned source file from the web, asked for again when the other side is busy: a build must not end because one of some hundred downloads was turned away once. */
const pause = (ms) => new Promise((r) => setTimeout(r, ms)), WAITS = [1000, 3000, 8000, 20000, 40000, 60000, 60000, 60000]; // four minutes: GitHub itself was away for longer than one on 24 December
// No more than six at a time, whoever asks: thirty at once is what gets a build turned away.
let free = 6; const line = [];
const enter = () => free > 0 ? void free-- : new Promise((r) => line.push(r)), leave = () => { const next = line.shift(); if (next) next(); else free++; };
export async function download(url, ask = fetch, waits = WAITS) {
  await enter(); try { return await patient(url, ask, waits); } finally { leave(); }
}
async function patient(url, ask, waits) {
  for (let i = 0; ; i++) {
    let status = 0, headers = null, body = null, why = '';
    try { const res = await ask(url); status = res.status; headers = res.headers; if (res.ok) body = await res.arrayBuffer(); } catch (e) { status = 0; why = String(e?.cause?.code ?? e?.message ?? e); }
    if (body) return {ok: true, status, arrayBuffer: async () => body};
    const again = !status || status === 408 || status === 429 || status >= 500;
    if (!again || i >= waits.length) { console.warn(`Not downloaded (${status || why}, asked ${i + 1} times): ${url}`); return {ok: false, status, arrayBuffer: async () => { throw Error('nothing was downloaded'); }}; }
    const asked = Number(headers?.get?.('retry-after')) * 1000; await pause(Math.min(60000, Math.max(waits[i], asked || 0)));
  }
}
