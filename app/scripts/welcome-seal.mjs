// Seals an invented character for the tests, in the map's own format (black-mountain-spatial twin/welcome.mjs, scripts/welcome/pack.mjs).
// The real file is sealed there, never here: the same .bin opens in both.
const b64 = (b) => Buffer.from(b).toString('base64url');

/** 12 bytes nonce, then AES-GCM over [length of meta][meta as JSON][model], with the id bound in. */
export async function seal(id, meta, model, key = crypto.getRandomValues(new Uint8Array(32))) {
  const m = new TextEncoder().encode(JSON.stringify(meta)), plain = new Uint8Array(4 + m.length + model.length);
  new DataView(plain.buffer).setUint32(0, m.length); plain.set(m, 4); plain.set(model, 4 + m.length);
  const iv = crypto.getRandomValues(new Uint8Array(12)), k = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(id)}, k, plain));
  const file = new Uint8Array(12 + sealed.length); file.set(iv); file.set(sealed, 12); return {file, key: b64(key)};
}
