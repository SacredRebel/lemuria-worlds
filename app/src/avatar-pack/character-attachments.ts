// V17 accessories, hair styles and equipment for the canonical character kit: small original low-poly meshes
// parented to the existing rig's bones, so they follow all 13 clips in every world. No new skeleton, no new engine.
// Placement is authored in character space (metres, +Y up, the traveler faces +Z) against the bone positions of the
// Idle pose, then converted into each bone's local frame once.
import {BoxGeometry, Bone, Color, SkinnedMesh, CylinderGeometry, Group, Matrix4, Mesh, MeshStandardMaterial, Object3D, Quaternion, SphereGeometry, TorusGeometry, Vector3, Euler, ConeGeometry, type BufferGeometry} from 'three';
import {hairColors, hex, handsBusy, personalColors, type CharacterProfile, type ItemId, type AccessoryId} from './character-profile';
import type {LookId} from './wardrobe';

/** Bones whose Idle-pose transforms anchor attachments. */
export const anchorBones = ['Head', 'Neck', 'Spine2', 'Spine1', 'Hips', 'RightHand', 'LeftHand', 'RightHandMiddle1', 'LeftHandMiddle1'] as const;
type Anchor = typeof anchorBones[number];
export type IdlePose = Map<string, Matrix4>;

/** Per-body fitting in metres, measured from the skinned Idle pose of the two linen bodies (normalised to 1.8 m;
 * head sizes include the modelled hair). Offsets are from the named bone's rendered position. */
const fit: Record<LookId, {wrapBack: number; crownY: number; crownZ: number; headR: number; bandY: number; bandR: number; neckR: number; throatZ: number; backZ: number}> = {
  feminine: {wrapBack: -0.035, crownY: 0.112, crownZ: 0.0, headR: 0.094, bandY: 0.138, bandR: 0.09, neckR: 0.062, throatZ: 0.118, backZ: -0.112},
  masculine: {wrapBack: -0.008, crownY: 0.135, crownZ: 0.012, headR: 0.13, bandY: 0.142, bandR: 0.128, neckR: 0.07, throatZ: 0.112, backZ: -0.165},
};

export type AttachmentKey = AccessoryId | ItemId | 'hair-tied' | 'hair-wrapped';
type Spec = {key: AttachmentKey; bone: Anchor; held: boolean; build: (ctx: Ctx) => {object: Object3D; at: Vector3; rotation?: Euler}};
type Ctx = {pose: (b: Anchor) => Vector3; fit: typeof fit[LookId]; personal: Color; hair: Color; linen: Color; undyed: boolean};

const geometries: BufferGeometry[] = [], materials: MeshStandardMaterial[] = [];
const mat = (c: Color | string, extra: Partial<{roughness: number; metalness: number; emissive: Color; emissiveIntensity: number}> = {}) => {
  const m = new MeshStandardMaterial({color: c instanceof Color ? c : new Color(c), roughness: 0.82, metalness: 0, ...extra});
  materials.push(m); return m;
};
const mesh = (g: BufferGeometry, m: MeshStandardMaterial, p: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1]) => {
  geometries.push(g); const x = new Mesh(g, m); x.position.set(...p); x.rotation.set(...r); x.scale.set(...s); x.castShadow = true; return x;
};
const group = (...children: Object3D[]) => { const g = new Group(); g.add(...children); return g; };
const mid = (a: Vector3, b: Vector3, t: number) => a.clone().lerp(b, t);
const at = (v: Vector3, x: number, y: number, z: number) => v.clone().add(new Vector3(x, y, z));

const specs: Record<AttachmentKey, Spec> = {
  'hair-tied': {key: 'hair-tied', bone: 'Head', held: false, build: ({pose, fit: f, hair}) => {
    const m = mat(hair, {roughness: 0.9});
    return {object: group(mesh(new SphereGeometry(0.048, 14, 10), m, [0, 0, 0], [0, 0, 0], [1, 0.9, 0.85]), mesh(new TorusGeometry(0.026, 0.008, 6, 14), mat('#d8cdb4'), [0, 0, 0.03])),
      at: at(pose('Head'), 0, f.crownY + 0.01, f.crownZ - f.headR - 0.02)};
  }},
  'hair-wrapped': {key: 'hair-wrapped', bone: 'Head', held: false, build: ({pose, fit: f, linen, personal, undyed}) => {
    // Soft cloth: a closed ellipsoid set up and back so the face stays clear, a rolled fold at the hairline and a
    // tuck at the nape. Closed shapes only, so the inside is never seen.
    const wrap = mat(linen.clone().multiplyScalar(0.95), {roughness: 1}), fold = mat(linen.clone().multiplyScalar(0.84), {roughness: 1});
    const trim = mat(undyed ? '#b9a57c' : personal, {roughness: 0.95});
    const r = f.headR * 1.1, tilt = -0.35;
    return {object: group(
      mesh(new SphereGeometry(r, 28, 20), wrap, [0, 0.03, f.wrapBack], [tilt, 0, 0], [1.0, 0.9, 1.06]),
      mesh(new TorusGeometry(r * 0.93, 0.016, 8, 36), fold, [0, 0.0, f.wrapBack + 0.005], [Math.PI / 2 + tilt, 0, 0], [1.04, 1.12, 1]),
      mesh(new TorusGeometry(r * 0.94, 0.0045, 4, 36), trim, [0, 0.016, f.wrapBack + 0.005], [Math.PI / 2 + tilt, 0, 0], [1.05, 1.13, 1]),
      mesh(new SphereGeometry(r * 0.34, 14, 10), fold, [0, -0.01, -r * 1.12], [0.3, 0, 0], [1.1, 0.8, 0.9]),
    ), at: at(pose('Head'), 0, f.crownY, f.crownZ)};
  }},
  headband: {key: 'headband', bone: 'Head', held: false, build: ({pose, fit: f, personal, undyed}) => ({
    object: mesh(new TorusGeometry(f.bandR, 0.008, 6, 30), mat(undyed ? '#8f7a52' : personal, {roughness: 0.7}), [0, 0, 0], [Math.PI / 2 - 0.32, 0, 0], [1, 1.14, 1]),
    at: at(pose('Head'), 0, f.bandY, f.crownZ),
  })},
  pendant: {key: 'pendant', bone: 'Spine2', held: false, build: ({pose, fit: f, personal, undyed}) => {
    const cord = mat('#6b5236', {roughness: 0.9}), seed = mat(undyed ? '#c9a95c' : personal, {roughness: 0.35, metalness: 0.15});
    const neck = pose('Neck');
    return {object: group(
      mesh(new TorusGeometry(f.neckR + 0.012, 0.0026, 4, 28), cord, [0, 0.055, -0.04], [Math.PI / 2 + 0.75, 0, 0], [1, 1.3, 1]),
      mesh(new SphereGeometry(0.014, 12, 10), seed, [0, 0, 0], [0, 0, 0], [0.8, 1.2, 0.6]),
    ), at: new Vector3(neck.x, neck.y - 0.12, f.throatZ + 0.004)};
  }},
  scarf: {key: 'scarf', bone: 'Neck', held: false, build: ({pose, fit: f, personal, undyed}) => {
    const cloth = mat(undyed ? '#c9bea4' : personal, {roughness: 0.95});
    return {object: group(
      mesh(new TorusGeometry(f.neckR + 0.018, 0.022, 8, 24), cloth, [0, 0, 0], [Math.PI / 2 + 0.28, 0, 0], [1, 1.12, 1]),
      mesh(new TorusGeometry(f.neckR + 0.012, 0.016, 8, 24), cloth, [0, -0.026, 0.006], [Math.PI / 2 + 0.42, 0, 0.05], [1.04, 1.16, 1]),
      mesh(new SphereGeometry(0.024, 10, 8), cloth, [0.03, -0.045, f.neckR + 0.022], [0, 0, 0], [1, 1.3, 0.7]),
    ), at: at(pose('Neck'), 0, -0.02, 0.012)};
  }},
  staff: {key: 'staff', bone: 'RightHand', held: true, build: ({pose, personal, undyed}) => {
    const wood = mat('#7a5a3a', {roughness: 0.8}), grip = mat(undyed ? '#5b4630' : personal, {roughness: 0.9});
    const g = mid(pose('RightHand'), pose('RightHandMiddle1'), 1.35);
    return {object: group(
      mesh(new CylinderGeometry(0.013, 0.016, 1.55, 8), wood, [0, 1.55 / 2 - g.y, 0]),
      mesh(new CylinderGeometry(0.018, 0.018, 0.09, 8), grip, [0, 0, 0]),
      mesh(new SphereGeometry(0.024, 10, 8), wood, [0, 1.55 - g.y, 0], [0, 0, 0], [1, 0.8, 1]),
    ), at: at(g, 0, 0, 0.02)};
  }},
  lantern: {key: 'lantern', bone: 'LeftHand', held: true, build: ({pose}) => {
    const frame = mat('#5b4a36', {roughness: 0.6, metalness: 0.3}), glow = mat('#ffe2a0', {emissive: new Color('#ffb84a'), emissiveIntensity: 1.4, roughness: 0.4});
    const g = mid(pose('LeftHand'), pose('LeftHandMiddle1'), 1.3);
    return {object: group(
      mesh(new TorusGeometry(0.026, 0.004, 4, 12), frame),
      mesh(new CylinderGeometry(0.003, 0.003, 0.05, 4), frame, [0, -0.04, 0]),
      mesh(new ConeGeometry(0.05, 0.04, 6), frame, [0, -0.085, 0]),
      mesh(new CylinderGeometry(0.038, 0.038, 0.1, 6), glow, [0, -0.155, 0]),
      mesh(new CylinderGeometry(0.048, 0.048, 0.016, 6), frame, [0, -0.212, 0]),
    ), at: g};
  }},
  journal: {key: 'journal', bone: 'LeftHand', held: true, build: ({pose, personal, undyed}) => {
    const g = mid(pose('LeftHand'), pose('LeftHandMiddle1'), 1.2);
    return {object: group(
      mesh(new BoxGeometry(0.032, 0.21, 0.155), mat(undyed ? '#6b4a32' : personal, {roughness: 0.85})),
      mesh(new BoxGeometry(0.026, 0.2, 0.145), mat('#efe6d0'), [0.004, 0, 0.004]),
    ), at: at(g, 0.01, -0.03, 0.02)};
  }},
  satchel: {key: 'satchel', bone: 'Spine1', held: false, build: ({pose, fit: f, personal, undyed}) => {
    const bag = mat('#8a6a46', {roughness: 0.85}), strap = mat(undyed ? '#6b5236' : personal, {roughness: 0.9});
    const spine = pose('Spine1'), chest = pose('Spine2');
    const top = chest.y + 0.06 - spine.y;
    return {object: group(
      mesh(new BoxGeometry(0.25, 0.27, 0.09), bag, [0, -0.02, 0]),
      mesh(new BoxGeometry(0.25, 0.08, 0.094), strap, [0, 0.07, 0.002]),
      mesh(new BoxGeometry(0.03, top, 0.012), strap, [0.075, top / 2 + 0.08, 0.04], [0.16, 0, 0]),
      mesh(new BoxGeometry(0.03, top, 0.012), strap, [-0.075, top / 2 + 0.08, 0.04], [0.16, 0, 0]),
    ), at: new Vector3(spine.x, spine.y, f.backZ - 0.05)};
  }},
  pouch: {key: 'pouch', bone: 'Hips', held: false, build: ({pose, personal, undyed}) => ({
    object: group(
      mesh(new SphereGeometry(0.045, 10, 8), mat('#9a7a52', {roughness: 0.9}), [0, 0, 0], [0, 0, 0], [0.8, 1.1, 0.75]),
      mesh(new TorusGeometry(0.02, 0.006, 4, 10), mat(undyed ? '#5b4630' : personal, {roughness: 0.8}), [0, 0.047, 0], [Math.PI / 2, 0, 0]),
    ),
    at: at(pose('Hips'), 0.175, -0.02, -0.07),
  })},
};

/** Which attachment meshes a profile needs (in render order). */
export function attachmentKeys(p: CharacterProfile): AttachmentKey[] {
  const keys: AttachmentKey[] = [];
  if (p.hairStyle === 'tied') keys.push('hair-tied');
  if (p.hairStyle === 'wrapped') keys.push('hair-wrapped');
  keys.push(...p.accessories);
  for (const item of Object.values(p.equipment)) if (item) keys.push(item);
  return keys;
}
export const isHeld = (key: AttachmentKey) => specs[key].held;

/** The matrix that maps the skeleton's space to where the skinned mesh actually renders. The Rocketbox export
 * applies its root scale to both the bones and the mesh node, so a plain bone child would render 100x off. */
function renderMatrix(object: Object3D, out = new Matrix4()): Matrix4 {
  let skinned: SkinnedMesh | null = null;
  object.traverse(o => { if (!skinned && o instanceof SkinnedMesh) skinned = o; });
  const m = skinned as SkinnedMesh | null;
  return m ? out.multiplyMatrices(m.matrixWorld, m.bindMatrixInverse) : out.identity();
}

/** Capture the Idle-pose anchors (rendered character space) once per prepared model, before it joins a scene. */
export function captureIdlePose(object: Object3D): IdlePose {
  object.updateMatrixWorld(true);
  const toCharacter = new Matrix4().copy(object.parent ? object.parent.matrixWorld : new Matrix4()).invert();
  const render = renderMatrix(object);
  const pose: IdlePose = new Map();
  object.traverse(o => { if (o instanceof Bone && (anchorBones as readonly string[]).includes(o.name)) pose.set(o.name, toCharacter.clone().multiply(render).multiply(o.matrixWorld)); });
  return pose;
}

export type Attached = {key: AttachmentKey; object: Object3D; held: boolean};
export type AttachmentHandle = {attached: Attached[]; update: () => void; remove: () => void; setHandsBusy: (clip: string) => void};
/** Build the attachments for a profile as children of the character root. Call update() after the mixer each frame:
 * it moves every attachment with its bone's rendered transform, so items follow all 13 clips. */
export function attach(object: Object3D, pose: IdlePose, body: LookId, p: CharacterProfile): AttachmentHandle {
  const bones = new Map<string, Bone>();
  object.traverse(o => { if (o instanceof Bone) bones.set(o.name, o); });
  const ctx: Ctx = {
    pose: (b) => new Vector3().setFromMatrixPosition(pose.get(b) ?? new Matrix4()),
    fit: fit[body], personal: new Color(hex(personalColors, p.personal) ?? '#d8cdb4'), hair: new Color(hex(hairColors, p.hair) ?? (body === 'masculine' ? '#1d1612' : '#3a2418')), linen: new Color('#d8cdb4'), undyed: !hex(personalColors, p.personal),
  };
  const start = {g: geometries.length, m: materials.length};
  const attached: (Attached & {bone: Bone; local: Matrix4})[] = [];
  for (const key of attachmentKeys(p)) {
    const spec = specs[key], bone = bones.get(spec.bone), anchor = pose.get(spec.bone);
    if (!bone || !anchor) continue;
    const {object: child, at, rotation} = spec.build(ctx);
    // desired (character space) -> rendered-bone local: local = inverse(anchor) * desired
    const desired = new Matrix4().compose(at, new Quaternion().setFromEuler(rotation ?? new Euler()), new Vector3(1, 1, 1));
    const local = new Matrix4().copy(anchor).invert().multiply(desired);
    const holder = new Group();
    holder.name = 'lemuria-attachment-' + key;
    holder.userData.lemuriaAttachment = key;
    holder.matrixAutoUpdate = false;
    holder.add(child);
    object.add(holder);
    attached.push({key, object: holder, held: spec.held, bone, local});
  }
  const ownGeometries = geometries.splice(start.g), ownMaterials = materials.splice(start.m);
  const render = new Matrix4(), inverseRoot = new Matrix4(), m = new Matrix4();
  const update = () => {
    if (!attached.length) return;
    object.updateWorldMatrix(true, true);
    renderMatrix(object, render);
    inverseRoot.copy(object.matrixWorld).invert();
    for (const a of attached) {
      a.object.matrix.copy(m.multiplyMatrices(inverseRoot, render).multiply(a.bone.matrixWorld).multiply(a.local));
      a.object.matrixWorldNeedsUpdate = true;
    }
  };
  update();
  return {
    attached,
    update,
    remove() { for (const a of attached) a.object.removeFromParent(); ownGeometries.forEach(g => g.dispose()); ownMaterials.forEach(x => x.dispose()); attached.length = 0; },
    setHandsBusy(clip) { const busy = handsBusy(clip); for (const a of attached) if (a.held) a.object.visible = !busy; },
  };
}
