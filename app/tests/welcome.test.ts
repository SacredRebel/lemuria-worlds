import {afterEach, describe, expect, it, vi} from 'vitest';
import {seal} from '../scripts/welcome-seal.mjs';

const ID = 'abcdefghijklmnop', KEY = 'A'.repeat(43);
/** The page as it is when the module is first read: an address, a history and a store that keep what they are told. */
async function page(hash: string, kept: Record<string, string> = {}) {
  const store = new Map(Object.entries(kept)), location = {hash, pathname: '/sanctuary', search: '?a=1'}, replaced: string[] = [], heard: Record<string, () => void> = {};
  vi.stubGlobal('location', location);
  vi.stubGlobal('history', {state: {idx: 3}, replaceState: (_: unknown, __: string, to: string) => { replaced.push(to); location.hash = ''; }});
  vi.stubGlobal('localStorage', {getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k)});
  vi.stubGlobal('addEventListener', (n: string, f: () => void) => { heard[n] = f; });
  vi.resetModules();
  return {w: await import('../src/avatar-pack/welcome'), store, replaced, location, heard};
}
const serve = (file: Uint8Array | null) => { const f = vi.fn(async () => (file ? new Response(file) : new Response('no', {status: 404}))); vi.stubGlobal('fetch', f); return f; };
afterEach(() => vi.unstubAllGlobals());

describe('a partner\'s sealed character', () => {
  it('knows a link, and nothing else', async () => {
    const {w} = await page('');
    expect(w.linkFrom(`#welcome=${ID}.${KEY}`)).toEqual({id: ID, key: KEY});
    for (const h of ['', '#welcome=', `#welcome=${ID}`, `#welcome=../../secret.${KEY}`, `#character=${ID}.${KEY}`]) expect(w.linkFrom(h)).toBeNull();
  });
  it('changes nothing without a link', async () => {
    const {w, replaced, store} = await page('#sanctuary-xr');
    expect(w.ownNow()).toEqual({id: null, worn: false}); expect(replaced).toEqual([]); expect(store.size).toBe(0);
  });
  it('takes the key out of the address at once, good link or not', async () => {
    for (const h of [`#welcome=${ID}.${KEY}`, '#welcome=broken']) { const {replaced} = await page(h); expect(replaced).toEqual(['/sanctuary?a=1']); }
  });
  it('opens the map\'s file, asks for it by its id only, and keeps the link on this device after it opened', async () => {
    const model = new Uint8Array(5000).map((_, i) => i * 7), {file, key} = await seal(ID, {v: 1, name: 'Nobody', greeting: 'Hello'}, model);
    const {w, store} = await page(`#welcome=${ID}.${key}`), asked = serve(file);
    expect(w.ownNow()).toEqual({id: ID, worn: true}); expect(store.size).toBe(0);
    const opened = await w.openOwn(); expect(new Uint8Array(await opened.arrayBuffer())).toEqual(model); expect(opened.name).toBe('Your own.glb');
    expect(JSON.stringify(asked.mock.calls)).toContain(`/welcome/${ID}.bin`); expect(JSON.stringify(asked.mock.calls)).not.toContain(key);
    expect([...store.values()]).toContain(`${ID}.${key}`);
    const again = await page('', Object.fromEntries(store)); expect(again.w.ownNow()).toEqual({id: ID, worn: true});
  });
  it('a wrong key, a changed file and a missing file all end the same way: no character, nothing kept', async () => {
    const {file, key} = await seal(ID, {v: 1}, new Uint8Array(900)), bad = file.slice(); bad[400] ^= 1;
    for (const [f, k] of [[file, KEY], [bad, key], [null, key]] as const) {
      const {w, store} = await page(`#welcome=${ID}.${k}`); serve(f);
      await expect(w.openOwn()).rejects.toThrow('This private link could not be opened.'); expect(w.ownNow()).toEqual({id: null, worn: false}); expect(store.size).toBe(0);
    }
  });
  it('another pick is remembered, and the character stays there to come back to', async () => {
    const {w, store} = await page('', {'lemuria-welcome-v1': `${ID}.${KEY}`});
    w.wearOwn(false); expect(w.ownNow()).toEqual({id: ID, worn: false});
    expect((await page('', Object.fromEntries(store))).w.ownNow()).toEqual({id: ID, worn: false});
  });
  it('a link pasted into an open game is taken the same way', async () => {
    const {w, location, heard, replaced} = await page(''); let told = 0; w.onOwn(() => told++);
    location.hash = `#welcome=${ID}.${KEY}`; heard.popstate(); expect(replaced).toHaveLength(1); expect(told).toBe(1); expect(w.ownNow()).toEqual({id: ID, worn: true});
  });
});
