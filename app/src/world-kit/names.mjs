// Skeletons speak many languages. This finds out which one a figure speaks and answers with the kit's own bone names, so that a
// character somebody bought, made or drew walks at once. Plain text; a name nobody knows is simply left alone.
const sides = (l, r, list) => list.flatMap(([theirs, ours]) => [[theirs.replace('*', l), 'Left' + ours], [theirs.replace('*', r), 'Right' + ours]]);
const fingers = (make) => [['Thumb', 0], ['Index', 1], ['Middle', 2], ['Ring', 3], ['Pinky', 4]].flatMap(([f, i]) => [1, 2, 3].map(n => [make(f, n, i), `Hand${f}${n}`]));
/** One language: how its names are cleaned first, and its words for ours. */
const TONGUES = [
  { name: 'Lemuria and Mixamo', clean: n => n.replace(/^mixamorig\d*:?_?/i, ''), words: null },
  { name: 'VRM', clean: n => n.replace(/^J_(Bip|Sec|Adj)_/, ''), words: [['C_Hips', 'Hips'], ['C_Spine', 'Spine'], ['C_Chest', 'Spine1'], ['C_UpperChest', 'Spine2'], ['C_Neck', 'Neck'], ['C_Head', 'Head'],
    ...sides('L', 'R', [['*_UpperLeg', 'UpLeg'], ['*_LowerLeg', 'Leg'], ['*_Foot', 'Foot'], ['*_ToeBase', 'ToeBase'], ['*_Shoulder', 'Shoulder'], ['*_UpperArm', 'Arm'], ['*_LowerArm', 'ForeArm'], ['*_Hand', 'Hand'], ...fingers((f, n) => `*_${f === 'Pinky' ? 'Little' : f}${n}`)])] },
  { name: 'Unreal', clean: n => n.toLowerCase(), words: [['pelvis', 'Hips'], ['spine_01', 'Spine'], ['spine_02', 'Spine1'], ['spine_03', 'Spine2'], ['neck_01', 'Neck'], ['head', 'Head'],
    ...sides('l', 'r', [['thigh_*', 'UpLeg'], ['calf_*', 'Leg'], ['foot_*', 'Foot'], ['ball_*', 'ToeBase'], ['clavicle_*', 'Shoulder'], ['upperarm_*', 'Arm'], ['lowerarm_*', 'ForeArm'], ['hand_*', 'Hand'], ...fingers((f, n) => `${f.toLowerCase()}_0${n}_*`)])] },
  // Blender's Rigify. Loading a file takes the dots out of names, so both ways of writing are known.
  { name: 'Rigify', clean: n => n.replace(/^(DEF|ORG)-?/, '').replace(/[.\s]/g, ''), words: [['spine', 'Hips'], ['spine001', 'Spine'], ['spine002', 'Spine1'], ['spine003', 'Spine2'], ['spine004', 'Neck'], ['spine006', 'Head'], ['spine005', 'Head'],
    ...sides('L', 'R', [['thigh*', 'UpLeg'], ['shin*', 'Leg'], ['foot*', 'Foot'], ['toe*', 'ToeBase'], ['shoulder*', 'Shoulder'], ['upper_arm*', 'Arm'], ['forearm*', 'ForeArm'], ['hand*', 'Hand'], ...fingers((f, n) => `${f === 'Thumb' ? 'thumb' : 'f_' + f.toLowerCase()}0${n}*`)])] },
  { name: 'plain words', clean: n => n.replace(/[.\s_-]/g, '').toLowerCase(), words: [['hips', 'Hips'], ['hip', 'Hips'], ['root', null], ['spine', 'Spine'], ['abdomen', 'Spine'], ['chest', 'Spine1'], ['torso', 'Spine1'], ['upperchest', 'Spine2'], ['neck', 'Neck'], ['head', 'Head'],
    ...sides('l', 'r', [['upperleg*', 'UpLeg'], ['thigh*', 'UpLeg'], ['lowerleg*', 'Leg'], ['shin*', 'Leg'], ['foot*', 'Foot'], ['toes*', 'ToeBase'], ['toe*', 'ToeBase'], ['shoulder*', 'Shoulder'], ['upperarm*', 'Arm'], ['lowerarm*', 'ForeArm'], ['forearm*', 'ForeArm'], ['hand*', 'Hand']])] },
].map(t => ({ ...t, map: t.words && new Map(t.words) }));
/** Without these nobody can walk. */
export const NEEDED = ['Hips', 'Spine', 'Head', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot', 'LeftArm', 'RightArm'];

/**
 * frame: the figure. own: { 'their name': 'ours' } for what no known language says; it always wins.
 * Returns { rename, tongue, missing }: missing names what the kit still needs; empty when the figure can walk with its skeleton.
 */
export function namesOf(frame, own = {}) {
  const all = []; frame.traverse(o => { if (o.name && !o.isMesh) all.push(o.name); }); let best = null;
  for (const t of TONGUES) { const rename = n => own[n] ?? (t.map ? t.map.get(t.clean(n)) ?? n : t.clean(n)), has = new Set(all.map(rename)), missing = NEEDED.filter(n => !has.has(n)); if (!best || missing.length < best.missing.length) best = { rename, tongue: t.name, missing }; if (!missing.length) break; }
  return best;
}
/** Is there a skeleton at all, or is this a drawing that moves as one piece? */
export const hasBones = (frame) => { let n = 0; frame.traverse(o => { if (o.isBone) n++; }); return n > 2; };
