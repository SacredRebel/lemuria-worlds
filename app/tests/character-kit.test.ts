import {describe, it, expect} from 'vitest';
import {existsSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {Bone, BufferGeometry, Float32BufferAttribute, Group, MeshStandardMaterial, Skeleton, SkinnedMesh, Uint16BufferAttribute, Vector3, Object3D} from 'three';
import {embedCharacterRegions, validRegionStats} from '../scripts/assets/character-regions.mjs';
import {readCharacterRegions} from '../src/avatar-pack/character-appearance';
import {attach, attachmentKeys, captureIdlePose} from '../src/avatar-pack/character-attachments';
import {defaultProfile, normalizeProfile} from '../src/avatar-pack/character-profile';

const stats = {version: 1, body: {top: 0.4, bottom: 0.25, under: 0.5}, bodySkin: [0.6, 0.34, 0.24], head: {hair: 0.017, iris: 0.15, cards: 0.024}, headSkin: [0.49, 0.25, 0.14]};
const png = (tag: number) => { const b = new Uint8Array(80); b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]); b[40] = tag; return b; };
function tinyGlb(extras: Record<string, unknown> = {}) {
  const bin = new Uint8Array([1, 2, 3, 4]);
  const json = JSON.stringify({asset: {version: '2.0', extras}, buffers: [{byteLength: 4}], bufferViews: [{buffer: 0, byteOffset: 0, byteLength: 4}], images: [], meshes: [{primitives: []}], nodes: [{mesh: 0}]});
  const j = new TextEncoder().encode(json.padEnd(Math.ceil(json.length / 4) * 4, ' '));
  const out = new Uint8Array(12 + 8 + j.length + 8 + bin.length), v = new DataView(out.buffer);
  v.setUint32(0, 0x46546c67, true); v.setUint32(4, 2, true); v.setUint32(8, out.length, true);
  v.setUint32(12, j.length, true); v.setUint32(16, 0x4e4f534a, true); out.set(j, 20);
  v.setUint32(20 + j.length, bin.length, true); v.setUint32(24 + j.length, 0x004e4942, true); out.set(bin, 28 + j.length);
  return out;
}
const buffer = (u: Uint8Array) => u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer;

describe('V17 character regions in the GLB', () => {
  it('embeds both masks and the reference, and the browser reads back exactly those bytes', () => {
    const out = embedCharacterRegions(tinyGlb(), {bodyPng: png(1), headPng: png(2), stats});
    const regions = readCharacterRegions(buffer(out))!;
    expect(regions.bodyPng[40]).toBe(1);
    expect(regions.headPng[40]).toBe(2);
    expect(regions.reference).toEqual(stats);
    expect(new DataView(buffer(out)).getUint32(8, true)).toBe(out.length);
  });
  it('refuses non-PNG masks, invalid statistics and a second embedding', () => {
    expect(() => embedCharacterRegions(tinyGlb(), {bodyPng: new Uint8Array(80), headPng: png(2), stats})).toThrow('PNG');
    expect(() => embedCharacterRegions(tinyGlb(), {bodyPng: png(1), headPng: png(2), stats: {...stats, head: {hair: 0, iris: 0.1, cards: 0.1}}})).toThrow('statistics');
    const once = embedCharacterRegions(tinyGlb(), {bodyPng: png(1), headPng: png(2), stats});
    expect(() => embedCharacterRegions(once, {bodyPng: png(1), headPng: png(2), stats})).toThrow('already');
    expect(validRegionStats(stats)).toBe(true);
  });
  it('models without regions (stock bodies, private imports) simply keep their painted colours', () => {
    expect(readCharacterRegions(buffer(tinyGlb()))).toBeNull();
    expect(readCharacterRegions(buffer(tinyGlb({lemuriaCharacter: {version: 1, bodyRegions: 0, headRegions: 0, reference: {version: 1}}})))).toBeNull();
    expect(readCharacterRegions(new ArrayBuffer(8))).toBeNull();
  });
  it('both built linen bodies carry 512 px region masks and a usable reference (when assets are built)', () => {
    const dir = fileURLToPath(new URL('../../assets/export/assets/avatars/', import.meta.url));
    for (const id of ['feminine', 'masculine']) {
      const file = dir + 'lemurian-linen-' + id + '.glb';
      if (!existsSync(file)) continue;
      const regions = readCharacterRegions(buffer(new Uint8Array(readFileSync(file))))!;
      expect(regions).not.toBeNull();
      for (const p of [regions.bodyPng, regions.headPng]) { const v = new DataView(p.buffer, p.byteOffset); expect(v.getUint32(16)).toBe(512); expect(v.getUint32(20)).toBe(512); }
      expect(validRegionStats(regions.reference)).toBe(true);
    }
  });
});

/** A small stand-in rig with the kit's bone names: Hips > Spine1 > Spine2 > Neck > Head, and both hands. */
function rig() {
  const make = (name: string, y: number, x = 0, parent?: Bone) => { const b = new Bone(); b.name = name; b.position.set(x, y, 0); parent?.add(b); return b; };
  const hips = make('Hips', 0.95), spine1 = make('Spine1', 0.25, 0, hips), spine2 = make('Spine2', 0.13, 0, spine1), neck = make('Neck', 0.17, 0, spine2), head = make('Head', 0.07, 0, neck);
  const right = make('RightHand', -0.6, -0.18, spine2), left = make('LeftHand', -0.6, 0.18, spine2);
  const rm = make('RightHandMiddle1', -0.08, 0.02, right), lm = make('LeftHandMiddle1', -0.08, -0.02, left);
  const bones = [hips, spine1, spine2, neck, head, right, left, rm, lm];
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 0.1, 1.8, 0, -0.1, 1.8, 0], 3));
  g.setAttribute('skinIndex', new Uint16BufferAttribute([0, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0], 4));
  g.setAttribute('skinWeight', new Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
  const mesh = new SkinnedMesh(g, new MeshStandardMaterial());
  const root = new Group(); root.add(hips); root.add(mesh);
  root.updateMatrixWorld(true);
  mesh.bind(new Skeleton(bones));
  return {root, right, head};
}
const holders = (o: Object3D) => o.children.filter(c => c.userData.lemuriaAttachment);
const worldPos = (o: Object3D) => { o.updateWorldMatrix(true, true); return new Vector3().setFromMatrixPosition(o.matrixWorld); };

describe('V17 accessories and equipment on the existing rig', () => {
  const profile = normalizeProfile({...defaultProfile, hairStyle: 'tied', accessories: ['pendant', 'headband'], equipment: {rightHand: 'staff', leftHand: 'lantern', back: 'satchel', hip: 'pouch'}});
  it('builds exactly the attachments the profile asks for', () => {
    expect(attachmentKeys(profile)).toEqual(['hair-tied', 'pendant', 'headband', 'staff', 'lantern', 'satchel', 'pouch']);
    expect(attachmentKeys(defaultProfile)).toEqual([]);
    const {root} = rig();
    const handle = attach(root, captureIdlePose(root), 'feminine', profile);
    expect(holders(root).map(h => h.userData.lemuriaAttachment)).toEqual(attachmentKeys(profile));
    handle.remove();
  });
  it('held items follow their hand bone through animation', () => {
    const {root, right} = rig();
    const handle = attach(root, captureIdlePose(root), 'feminine', profile);
    const staff = holders(root).find(h => h.userData.lemuriaAttachment === 'staff')!;
    const before = worldPos(staff), hand = worldPos(right);
    expect(before.distanceTo(hand)).toBeLessThan(0.2); // gripped at the hand
    right.position.z += 0.3; // the clip moves the hand forward
    handle.update();
    const after = worldPos(staff);
    expect(after.z - before.z).toBeCloseTo(0.3, 3);
    handle.remove();
  });
  it('puts held items away while the hands are busy and brings them back', () => {
    const {root} = rig();
    const handle = attach(root, captureIdlePose(root), 'masculine', profile);
    handle.setHandsBusy('Meditation');
    expect(handle.attached.filter(a => a.object.visible).map(a => a.key)).toEqual(['hair-tied', 'pendant', 'headband', 'satchel', 'pouch']);
    handle.setHandsBusy('Walk');
    expect(handle.attached.every(a => a.object.visible)).toBe(true);
    handle.remove();
  });
  it('withdrawing removes the meshes and disposes their geometry and materials', () => {
    const {root} = rig();
    const handle = attach(root, captureIdlePose(root), 'feminine', profile);
    let disposed = 0;
    for (const h of holders(root)) h.traverse(o => { const m = o as unknown as {geometry?: BufferGeometry; material?: MeshStandardMaterial}; m.geometry?.addEventListener('dispose', () => disposed++); m.material?.addEventListener('dispose', () => disposed++); });
    handle.remove();
    expect(holders(root)).toEqual([]);
    expect(disposed).toBeGreaterThan(10);
    expect(handle.attached).toEqual([]);
  });
});
