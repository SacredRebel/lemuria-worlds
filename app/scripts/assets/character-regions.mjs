// V17 character regions: embeds the studio's recolour masks into a dressed Lemurian linen GLB.
// The masks are generated data textures (assets/source/higher-self/linen_wardrobe.py --regions), not pictures:
// R/G/B/A channels say which texels are garment, skin, hair or iris, so one material shader can apply the
// traveler's chosen colours to every world's copy of the body. Geometry, rig and the 13 clips are untouched.
import {readPilotGlb} from '../../src/avatar-pack/avatar-pilot.mjs';

const align = (n) => (n + 3) & ~3;
const isPng = (b) => b.length > 64 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
const finite = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;

export function validRegionStats(s) {
  return Boolean(s && s.version === 1 && ['top', 'bottom', 'under'].every((k) => finite(s.body?.[k]) && s.body[k] > 0)
    && ['hair', 'iris', 'cards'].every((k) => finite(s.head?.[k]) && s.head[k] > 0)
    && [s.bodySkin, s.headSkin].every((c) => Array.isArray(c) && c.length === 3 && c.every((x) => finite(x) && x > 0)));
}

export function embedCharacterRegions(glbBytes, {bodyPng, headPng, stats}) {
  const {doc: d, bin} = readPilotGlb(glbBytes);
  if (d.asset?.extras?.lemuriaCharacter) throw Error('Character regions already embedded');
  const body = new Uint8Array(bodyPng), head = new Uint8Array(headPng);
  if (!isPng(body) || !isPng(head)) throw Error('Region masks must be PNG');
  if (!validRegionStats(stats)) throw Error('Invalid region statistics');
  const chunks = [bin];
  let offset = bin.length;
  const pad = () => { const p = align(offset) - offset; if (p) { chunks.push(new Uint8Array(p)); offset += p; } };
  pad();
  const view = (bytes) => { const at = offset; chunks.push(bytes); offset += bytes.length; pad(); return d.bufferViews.push({buffer: 0, byteOffset: at, byteLength: bytes.length}) - 1; };
  const image = (name, bytes) => d.images.push({name, mimeType: 'image/png', bufferView: view(bytes)}) - 1;
  const bodyRegions = image('lemuria_body_regions', body), headRegions = image('lemuria_head_regions', head);
  if (d.images.length > 16) throw Error('Image budget exceeded');
  d.asset.extras = {...d.asset.extras, lemuriaCharacter: {version: 1, bodyRegions, headRegions, channels: {body: 'R tunic, G trousers, B under-layer, A skin', head: 'R hair, G skin, B iris'}, reference: stats}};
  const binData = new Uint8Array(offset);
  let at = 0;
  for (const c of chunks) { binData.set(c, at); at += c.length; }
  d.buffers[0].byteLength = binData.length;
  const json = JSON.stringify(d);
  if (/[^\x00-\x7f]/.test(json)) throw Error('Non-ASCII metadata');
  const jsonBytes = new TextEncoder().encode(json.padEnd(align(json.length), ' '));
  const total = 12 + 8 + jsonBytes.length + 8 + binData.length;
  const out = new Uint8Array(total), v = new DataView(out.buffer);
  v.setUint32(0, 0x46546c67, true); v.setUint32(4, 2, true); v.setUint32(8, total, true);
  v.setUint32(12, jsonBytes.length, true); v.setUint32(16, 0x4e4f534a, true); out.set(jsonBytes, 20);
  const p = 20 + jsonBytes.length;
  v.setUint32(p, binData.length, true); v.setUint32(p + 4, 0x004e4942, true); out.set(binData, p + 8);
  return out;
}
