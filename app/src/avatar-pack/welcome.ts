// A partner's own character: #welcome=<id>.<key>, the same link and the same sealed file as on the Black Mountain map (its docs/welcome/CLAIM.md).
// /welcome/<id>.bin is sealed with AES-GCM. The key is only in the part of the link after #, which browsers never send. This module is the first
// thing main.tsx loads, so the key is out of the address before anything else can read it. Without a link nothing here does anything.
import {useSyncExternalStore} from 'react';

const KEPT = 'lemuria-welcome-v1', OTHER = 'lemuria-welcome-other-v1', LINK = /^([a-z0-9]{16})\.([A-Za-z0-9_-]{43})$/;
type Link = {id: string; key: string};
export function linkFrom(hash: string): Link | null {
  const m = hash.startsWith('#welcome=') && LINK.exec(hash.slice(9)); return m ? {id: m[1], key: m[2]} : null;
}
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private window: lasts for this page */ } };

function take(): Link | null {
  if (typeof location === 'undefined' || !location.hash.startsWith('#welcome=')) return null; // the tests have no page
  const link = linkFrom(location.hash);
  history.replaceState(history.state, '', location.pathname + location.search); // whatever it was
  return link;
}
const fresh = take();
let link = fresh ?? linkFrom('#welcome=' + read(KEPT));
const state = (worn: boolean) => ({id: link?.id ?? null, worn: worn && !!link});
/** Which character of their own this device has, and whether it is the one worn. The key is never part of it. */
let now = state(!!fresh || !read(OTHER));
const listeners = new Set<() => void>();
const tell = (worn: boolean) => { now = state(worn); listeners.forEach((l) => l()); };
export const ownNow = () => now;
export const onOwn = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useOwn = () => useSyncExternalStore(onOwn, ownNow);

// A link pasted into a game that is already open. This listener is older than the router's, so the router never sees the key.
globalThis.addEventListener?.('popstate', () => { const l = take(); if (l) { link = l; tell(true); } });

/** The person wears their own character, or picked another one. */
export function wearOwn(worn: boolean) {
  if (!link || worn === now.worn) return;
  write(OTHER, worn ? null : '1'); tell(worn);
}

/** The link or what is behind it is no good: for this visit the game goes on as without one. */
export function dropOwn() { link = null; tell(false); }

const un64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
/** The model inside the sealed file. A wrong key, a changed file and a missing one look the same: no character, and the game goes on as without a link. */
export async function openOwn(signal?: AbortSignal): Promise<File> {
  const l = link;
  try {
    if (!l) throw Error();
    const r = await fetch(`/welcome/${l.id}.bin`, {signal}); if (!r.ok) throw Error();
    const file = new Uint8Array(await r.arrayBuffer()), k = await crypto.subtle.importKey('raw', un64(l.key), 'AES-GCM', false, ['decrypt']);
    const plain = new Uint8Array(await crypto.subtle.decrypt({name: 'AES-GCM', iv: file.slice(0, 12), additionalData: new TextEncoder().encode(l.id)}, k, file.slice(12)));
    const model = plain.slice(4 + new DataView(plain.buffer).getUint32(0));
    write(KEPT, l.id + '.' + l.key); write(OTHER, null);
    return new File([model], 'Your own.glb'); // the name inside stays inside
  } catch {
    if (!signal?.aborted && l === link) dropOwn();
    throw Error('This private link could not be opened.');
  }
}
