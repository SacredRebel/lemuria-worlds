// Lemuria's avatar pack: natural linen looks on Playground's portable human body.
// Body, face and rig: Microsoft Rocketbox (MIT). Linen pass and motion: original Lemuria work.
// Jewellery is not included until the project owner approves its public redistribution.
import {personOf} from './people';
export const lemurianLooks = [
  {id: 'feminine', label: 'Lemurian linen · feminine', url: '/assets/avatars/lemurian-linen-feminine.glb'},
  {id: 'masculine', label: 'Lemurian linen · masculine', url: '/assets/avatars/lemurian-linen-masculine.glb'},
] as const;
export type LookId = typeof lemurianLooks[number]['id'];
export const avatarClips = ['Idle', 'Walk', 'Run', 'Wave', 'HeartGreeting', 'Meditation', 'Dance', 'Sit', 'Speak', 'Gesture', 'Listen', 'Smile', 'Blink'] as const;

const KEY = 'lemuria-look-v1';
export function isLook(v: unknown): v is LookId {
  return lemurianLooks.some((l) => l.id === v);
}
export function readLook(): LookId {
  try { const v = localStorage.getItem(KEY); return isLook(v) ? v : 'feminine'; } catch { return 'feminine'; }
}
/** True only when the person picked a linen look in Worlds (the default is Playground's Aarav). */
export function hasSavedLook(): boolean {
  try { return isLook(localStorage.getItem(KEY)); } catch { return false; }
}
export function saveLook(id: LookId) {
  try { localStorage.setItem(KEY, id); } catch { /* storage unavailable: choice lasts for this visit */ }
}
/** A Playground body picked in Worlds. It shares the look's key, so the newest pick is the only one. */
export type BodyId = string;
const isBody = (v: unknown): v is BodyId => v === 'aarav' || v === 'ananya' || Boolean(personOf(v));
export function readBody(): BodyId | null {
  try { const v = localStorage.getItem(KEY); return isBody(v) ? v : null; } catch { return null; }
}
export function saveBody(id: BodyId) {
  try { localStorage.setItem(KEY, id); } catch { /* storage unavailable: choice lasts for this visit */ }
}
export function forgetBody() {
  try { if (readBody()) localStorage.removeItem(KEY); } catch { /* nothing was kept */ }
}
export async function fetchLook(id: LookId, signal?: AbortSignal): Promise<File> {
  const look = lemurianLooks.find((l) => l.id === id);
  if (!look) throw Error('Unknown look');
  const res = await fetch(look.url, {signal});
  if (!res.ok) throw Error('Avatar model unavailable');
  const bytes = await res.arrayBuffer();
  const head = new Uint32Array(bytes.slice(0, 4));
  if (head[0] !== 0x46546c67) throw Error('Avatar file is not a GLB (is Git LFS enabled on this deployment?)');
  return new File([bytes], look.url.split('/').pop()!, {type: 'model/gltf-binary'});
}
