// V17 appearance layer for the canonical character kit. It does not load, clone or animate anything: it adds
// colour uniforms to the provider-owned materials of the accepted linen model, so every world's clone of that one
// model (studio, arrival, Sanctuary, village, seven worlds, XR) shows the same traveler with no second engine.
// Default choices ("As modelled", "Natural linen", "Undyed") switch every region off, so the default look renders
// exactly as before.
import {Color, Material, Mesh, NoColorSpace, Texture, LinearMipmapLinearFilter, LinearFilter, type Object3D, type IUniform} from 'three';
import {eyeColors, hairColors, hex, outfits, personalColors, skinTones, type CharacterProfile} from './character-profile';

export type RegionReference = {
  version: 1;
  body: {top: number; bottom: number; under: number};
  bodySkin: [number, number, number];
  head: {hair: number; iris: number; cards: number};
  headSkin: [number, number, number];
};
export type CharacterRegions = {bodyPng: Uint8Array; headPng: Uint8Array; reference: RegionReference};

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 1;
function validReference(r: unknown): r is RegionReference {
  const s = r as RegionReference;
  return Boolean(s && s.version === 1 && finite(s.body?.top) && finite(s.body?.bottom) && finite(s.body?.under)
    && finite(s.head?.hair) && finite(s.head?.iris) && finite(s.head?.cards)
    && [s.bodySkin, s.headSkin].every(c => Array.isArray(c) && c.length === 3 && c.every(finite)));
}

/** Read the region masks the asset build embedded (images named in asset.extras.lemuriaCharacter). Models without
 * them (the stock pilot bodies, a private import) return null and simply keep their painted colours. */
export function readCharacterRegions(bytes: ArrayBuffer): CharacterRegions | null {
  try {
    const v = new DataView(bytes);
    if (v.getUint32(0, true) !== 0x46546c67) return null;
    const jl = v.getUint32(12, true), doc = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, jl)));
    const meta = doc?.asset?.extras?.lemuriaCharacter;
    if (!meta || meta.version !== 1 || !validReference(meta.reference)) return null;
    const binStart = 20 + jl + 8;
    const png = (index: unknown) => {
      if (!Number.isInteger(index)) throw Error('region image');
      const image = doc.images?.[index as number], view = doc.bufferViews?.[image?.bufferView];
      if (!image || image.mimeType !== 'image/png' || !view) throw Error('region image');
      const start = binStart + (view.byteOffset ?? 0);
      if (start + view.byteLength > bytes.byteLength) throw Error('region image');
      return new Uint8Array(bytes.slice(start, start + view.byteLength));
    };
    return {bodyPng: png(meta.bodyRegions), headPng: png(meta.headRegions), reference: meta.reference};
  } catch { return null; }
}

async function maskTexture(png: Uint8Array): Promise<Texture> {
  // Masks are data: no colour conversion, no premultiplied alpha (the body mask's alpha channel is the skin region).
  const bitmap = await createImageBitmap(new Blob([png as BlobPart], {type: 'image/png'}), {premultiplyAlpha: 'none', colorSpaceConversion: 'none'});
  const t = new Texture(bitmap as unknown as HTMLImageElement);
  t.flipY = false; t.colorSpace = NoColorSpace; t.premultiplyAlpha = false;
  t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.needsUpdate = true;
  return t;
}

type U = IUniform<unknown>;
export type AppearanceRig = {apply: (p: CharacterProfile) => void; dispose: () => void; uniforms: Record<string, U>};
const color = (h: string | null) => new Color(h ?? '#ffffff');

const LUMA = 'const vec3 lemuriaLuma = vec3(0.2126, 0.7152, 0.0722);';
const bodyShader = `
  vec4 lemuriaMask = texture2D(lemuriaRegions, vMapUv);
  vec3 lemuriaBase = diffuseColor.rgb;
  float lemuriaL = dot(lemuriaBase, lemuriaLuma);
  vec3 lemuriaC = lemuriaBase;
  lemuriaC = mix(lemuriaC, lemuriaTop * clamp(lemuriaL / lemuriaRefTop, 0.0, 2.6), lemuriaMask.r * lemuriaOnTop);
  lemuriaC = mix(lemuriaC, lemuriaBottom * clamp(lemuriaL / lemuriaRefBottom, 0.0, 2.6), lemuriaMask.g * lemuriaOnBottom);
  lemuriaC = mix(lemuriaC, lemuriaUnder * clamp(lemuriaL / lemuriaRefUnder, 0.0, 2.2), lemuriaMask.b * lemuriaOnUnder);
  lemuriaC = mix(lemuriaC, lemuriaBase * lemuriaSkin / lemuriaRefSkin, lemuriaMask.a * lemuriaOnSkin);
  diffuseColor.rgb = lemuriaC;`;
const headShader = `
  vec4 lemuriaMask = texture2D(lemuriaRegions, vMapUv);
  vec3 lemuriaBase = diffuseColor.rgb;
  float lemuriaL = dot(lemuriaBase, lemuriaLuma);
  vec3 lemuriaC = lemuriaBase;
  lemuriaC = mix(lemuriaC, lemuriaHair * pow(clamp(lemuriaL / lemuriaRefHair, 0.0, 12.0), 0.72), lemuriaMask.r * lemuriaOnHair);
  lemuriaC = mix(lemuriaC, lemuriaBase * lemuriaSkin / lemuriaRefSkin, lemuriaMask.g * lemuriaOnSkin);
  lemuriaC = mix(lemuriaC, lemuriaEyes * clamp(lemuriaL / lemuriaRefIris, 0.0, 3.0), lemuriaMask.b * lemuriaOnEyes);
  diffuseColor.rgb = lemuriaC;`;
const cardsShader = `
  float lemuriaL = dot(diffuseColor.rgb, lemuriaLuma);
  diffuseColor.rgb = mix(diffuseColor.rgb, lemuriaHair * pow(clamp(lemuriaL / lemuriaRefCards, 0.0, 12.0), 0.72), lemuriaOnHair);`;

function inject(material: Material, kind: string, uniforms: Record<string, U>, declarations: string, body: string) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${LUMA}\n${declarations}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n#ifdef USE_MAP\n${body}\n#endif`);
  };
  material.customProgramCacheKey = () => 'lemuria-character-v1-' + kind;
  material.needsUpdate = true;
}

/** Install the appearance layer on a just-accepted model. Returns null when the model carries no regions. */
export async function createAppearanceRig(scene: Object3D, regions: CharacterRegions | null): Promise<AppearanceRig | null> {
  if (!regions) return null;
  const materials = new Map<string, Material>();
  scene.traverse(o => { if (o instanceof Mesh) for (const m of Array.isArray(o.material) ? o.material : [o.material]) materials.set(m.name, m); });
  const find = (re: RegExp) => [...materials.values()].find(m => re.test(m.name));
  const body = find(/_body(_linen)?$/), head = find(/_head$/), cards = find(/_opacity$/);
  if (!body || !head) return null;
  const [bodyMask, headMask] = await Promise.all([maskTexture(regions.bodyPng), maskTexture(regions.headPng)]);
  const ref = regions.reference;
  // Shared targets: one value object referenced by every material that shows that region.
  const shared: Record<string, U> = {
    lemuriaTop: {value: new Color()}, lemuriaBottom: {value: new Color()}, lemuriaUnder: {value: new Color()}, lemuriaSkin: {value: new Color()},
    lemuriaHair: {value: new Color()}, lemuriaEyes: {value: new Color()},
    lemuriaOnTop: {value: 0}, lemuriaOnBottom: {value: 0}, lemuriaOnUnder: {value: 0}, lemuriaOnSkin: {value: 0}, lemuriaOnHair: {value: 0}, lemuriaOnEyes: {value: 0},
  };
  const v3 = (c: number[]) => ({value: new Color(c[0], c[1], c[2])});
  const bodyU = {...shared, lemuriaRegions: {value: bodyMask}, lemuriaRefTop: {value: ref.body.top}, lemuriaRefBottom: {value: ref.body.bottom}, lemuriaRefUnder: {value: ref.body.under}, lemuriaRefSkin: v3(ref.bodySkin)};
  const headU = {...shared, lemuriaRegions: {value: headMask}, lemuriaRefHair: {value: ref.head.hair}, lemuriaRefIris: {value: ref.head.iris}, lemuriaRefSkin: v3(ref.headSkin)};
  inject(body, 'body', bodyU, 'uniform sampler2D lemuriaRegions; uniform vec3 lemuriaTop, lemuriaBottom, lemuriaUnder, lemuriaSkin, lemuriaRefSkin; uniform float lemuriaOnTop, lemuriaOnBottom, lemuriaOnUnder, lemuriaOnSkin, lemuriaRefTop, lemuriaRefBottom, lemuriaRefUnder;', bodyShader);
  inject(head, 'head', headU, 'uniform sampler2D lemuriaRegions; uniform vec3 lemuriaHair, lemuriaSkin, lemuriaEyes, lemuriaRefSkin; uniform float lemuriaOnHair, lemuriaOnSkin, lemuriaOnEyes, lemuriaRefHair, lemuriaRefIris;', headShader);
  if (cards) inject(cards, 'cards', {...shared, lemuriaRefCards: {value: ref.head.cards}}, 'uniform vec3 lemuriaHair; uniform float lemuriaOnHair, lemuriaRefCards;', cardsShader);
  const set = (key: string, h: string | null) => { (shared['lemuria' + key].value as Color).copy(color(h)); shared['lemuriaOn' + key].value = h ? 1 : 0; };
  return {
    uniforms: shared,
    apply(p) {
      const outfit = outfits.find(o => o.id === p.outfit) ?? outfits[0];
      set('Top', outfit.top); set('Bottom', outfit.bottom); set('Under', hex(personalColors, p.personal));
      set('Skin', hex(skinTones, p.skin)); set('Hair', hex(hairColors, p.hair)); set('Eyes', hex(eyeColors, p.eyes));
    },
    dispose() {
      bodyMask.dispose(); headMask.dispose();
      for (const m of [body, head, cards]) if (m) { m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => ''; }
    },
  };
}
