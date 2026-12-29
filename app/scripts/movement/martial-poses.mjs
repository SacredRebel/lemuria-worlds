// Practice forms posed by hand, for which no free recording exists. A form is a list of key poses [seconds, pose]; each pose
// says where the hips, ankles and wrists are (metres; +x the body's left, +z ahead, y from the ground) and how the trunk, head,
// palms and fingers turn. Between keys everything eases without overshooting, so a foot that is in the same place in two keys
// stays planted. Two-bone reaching puts knees and elbows where the pose points them.
import * as T from 'three';
import {AT, BONES, COUNT, PARENT, TOWARDS} from '../../src/movement/bones.mjs';
import {CANON} from '../../src/movement/canon.mjs';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), D2R = Math.PI / 180;
const canon = (i) => V(...CANON[i]).normalize();
// the resting body: our canonical directions, a grown person's lengths
const LONG = {Hips: .08, Spine: .11, Spine1: .11, Spine2: .17, Neck: .1, UpLeg: .43, Leg: .43, Foot: .145, Shoulder: .13, Arm: .28, ForeArm: .26, Hand: .085, Thumb1: .035, Thumb2: .03, Index1: .035, Index2: .025, Middle1: .038, Middle2: .027, Ring1: .035, Ring2: .025, Pinky1: .028, Pinky2: .022};
const REST = [];
BONES.forEach((n, i) => {
  const u = PARENT[i], side = n.startsWith('Left') ? 1 : n.startsWith('Right') ? -1 : 0, bare = n.replace(/^(Left|Right)/, '');
  if (u < 0) REST[i] = V(0, .945, 0);
  else if (TOWARDS[u] === i) REST[i] = REST[u].clone().addScaledVector(canon(u), LONG[BONES[u].replace(/^(Left|Right)/, '').replace(/^Hand(?=.)/, '')] ?? .1);
  else if (bare === 'UpLeg') REST[i] = REST[u].clone().add(V(side * .095, 0, 0));
  else if (bare === 'Shoulder') REST[i] = REST[u].clone().add(V(side * .04, .1, 0));
  else REST[i] = REST[u].clone().add(V(side * .012, -.03, {Thumb1: .03, Index1: .025, Ring1: -.022, Pinky1: -.04}[bare.replace('Hand', '')] ?? 0).addScaledVector(canon(u), .05));
});
const rest = Object.fromEntries(BONES.map((n, i) => [n, {p: REST[i], r: Q()}]));
const OFF = BONES.map((_, i) => i ? REST[i].clone().sub(REST[PARENT[i]]) : V());

// --- poses -------------------------------------------------------------------------------------------------------------
/** Standing quietly. Everything a pose does not say stays as here. */
export const STAND = {h: [0, .935, 0], yaw: 0, pit: 0, rl: 0, sp: [0, 0, 0], hd: [0, 0, 0], fl: [.13, 0, 8, 0, 0], fr: [-.13, 0, -8, 0, 0], kl: [.12, 0, 1], kr: [-.12, 0, 1],
  hl: [.23, .815, .03], hr: [-.23, .815, .03], el: [.5, 0, -1], er: [-.5, 0, -1], dl: [0, -1, .08], dr: [0, -1, .08], pl: [-1, 0, 0], pr: [1, 0, 0], cl: [.25, .2, .2, .25, .3], cr: [.25, .2, .2, .25, .3]};
const pose = (from, part) => ({...from, ...part});
/** Change left for right. */
export function mirror(p) {
  const m = (v) => [-v[0], v[1], v[2]], foot = (f) => [-f[0], f[1], -f[2], f[3], f[4]];
  return {...p, h: m(p.h), yaw: -p.yaw, rl: -p.rl, sp: [p.sp[0], -p.sp[1], -p.sp[2]], hd: [p.hd[0], -p.hd[1], -p.hd[2]], fl: foot(p.fr), fr: foot(p.fl), kl: m(p.kr), kr: m(p.kl), hl: m(p.hr), hr: m(p.hl), el: m(p.er), er: m(p.el), dl: m(p.dr), dr: m(p.dl), pl: m(p.pr), pr: m(p.pl), cl: p.cr, cr: p.cl};
}
const KEYS = Object.keys(STAND);
const flat = (p) => KEYS.flatMap((k) => k[0] === 'c' && typeof p[k] === 'number' ? Array(5).fill(p[k]) : p[k]);
const unflat = (a) => { let i = 0; return Object.fromEntries(KEYS.map((k) => { const n = k[0] === 'c' ? 5 : Array.isArray(STAND[k]) ? STAND[k].length : 0; const v = n ? a.slice(i, i + n) : a[i]; i += n || 1; return [k, v]; })); };
/** Monotone cubic per number: no overshoot, at rest where a key is a turning point or held. */
function ease(keys, t, loop) {
  const n = keys.length; let k = 0; while (k < n - 2 && keys[k + 1][0] <= t) k++;
  const at = (i) => loop ? (i < 0 ? [keys[n - 2 + i + 1][0] - keys[n - 1][0], keys[n - 2 + i + 1][1]] : i >= n ? [keys[n - 1][0] + keys[i - n + 1][0], keys[i - n + 1][1]] : keys[i]) : keys[Math.max(0, Math.min(n - 1, i))];
  const [t1, a] = keys[k], [t2, b] = keys[k + 1], p = at(k - 1), q = at(k + 2), h = t2 - t1, u = Math.max(0, Math.min(1, (t - t1) / h)), u2 = u * u, u3 = u2 * u;
  return a.map((v, i) => {
    const d = (b[i] - v) / h, d0 = k || loop ? (v - p[1][i]) / (t1 - p[0]) : 0, d1 = k < n - 2 || loop ? (q[1][i] - b[i]) / (q[0] - t2) : 0;
    const m = (x, y) => x * y <= 0 ? 0 : 2 * x * y / (x + y), m0 = m(d0, d), m1 = m(d, d1);
    return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * b[i] + (u3 - u2) * h * m1;
  });
}
const euler = (yaw, pitch, roll) => Q().setFromEuler(new T.Euler(pitch * D2R, yaw * D2R, roll * D2R, 'YXZ'));
const basis = (a, b) => { const x = a.clone().normalize(), z = x.clone().cross(b).normalize(), y = z.clone().cross(x); return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); };
/** The turn that takes direction a0 with side b0 to direction a with side b. */
const aim = (a0, b0, a, b) => basis(a, b).multiply(basis(a0, b0).invert());

/** The body in one pose: joint places P and turns D (from rest, seen from the body). */
/** wrist: how far (degrees) the hand may bend from the forearm; heavy: elbows hang lower. */
export function solve(s, wrist = 180, heavy = 0) {
  const D = BONES.map(() => Q()), P = BONES.map(() => V()), Y = euler(s.yaw, 0, 0), [spP, spY, spR] = s.sp;
  P[0].fromArray(s.h); D[0] = euler(s.yaw, s.pit, s.rl);
  ['Spine', 'Spine1', 'Spine2'].forEach((n, k) => { const f = (k + 1) / 3; D[AT[n]] = euler(s.yaw + spY * f, s.pit + spP * f, s.rl + spR * f); });
  const chest = D[AT.Spine2], head = chest.clone().multiply(euler(s.hd[1], s.hd[0], s.hd[2])); D[AT.Neck] = chest.clone().slerp(head, .5); D[AT.Head] = head;
  for (const side of ['Left', 'Right']) D[AT[side + 'Shoulder']] = chest.clone();
  for (let i = 1; i < COUNT; i++) P[i].copy(OFF[i]).applyQuaternion(D[PARENT[i]]).add(P[PARENT[i]]);
  /** Two bones from a to c reaching for `to`, the middle joint pointing towards `pole`. */
  const two = (a, b, c, to, pole, restPole, share) => {
    const l1 = OFF[b].length(), l2 = OFF[c].length(), way = to.clone().sub(P[a]), far = way.length(), d = Math.max(Math.abs(l1 - l2) + .01, Math.min(far, (l1 + l2) * .999)); way.normalize();
    const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), out = Math.sqrt(Math.max(0, l1 * l1 - along * along)), p = pole.clone().addScaledVector(way, -pole.dot(way)).normalize();
    P[b].copy(P[a]).addScaledVector(way, along).addScaledVector(p, out); P[c].copy(P[a]).addScaledVector(way, d);
    D[a] = aim(OFF[b], restPole, P[b].clone().sub(P[a]), p); D[b] = aim(OFF[c], restPole, P[c].clone().sub(P[b]), p);
    return share;
  };
  for (const [side, f, k] of [['Left', 'fl', 'kl'], ['Right', 'fr', 'kr']]) {
    const [fx, fz, yaw, lift, pitch] = s[f], u = AT[side + 'UpLeg'], l = AT[side + 'Leg'], a = AT[side + 'Foot'], t = AT[side + 'ToeBase'];
    const turn = euler(yaw, pitch, 0), ankle = V(fx, REST[a].y + lift, fz);
    // a raised heel turns about the ball of the foot, which stays where it was
    if (pitch > 0 && pitch < 80) { const ball = OFF[t].clone().applyQuaternion(euler(yaw, 0, 0)); ankle.add(ball).sub(OFF[t].clone().applyQuaternion(turn)); }
    two(u, l, a, ankle, V(...s[k]).applyQuaternion(Y), V(0, 0, 1));
    D[a] = turn; D[t] = pitch > 0 && pitch < 80 ? euler(yaw, 0, 0) : turn.clone(); P[t].copy(OFF[t]).applyQuaternion(D[a]).add(P[a]);
  }
  const Yc = euler(s.yaw + spY, 0, 0);
  for (const [side, x, h, e, d, pn, c] of [['Left', 1, 'hl', 'el', 'dl', 'pl', 'cl'], ['Right', -1, 'hr', 'er', 'dr', 'pr', 'cr']]) {
    const a = AT[side + 'Arm'], b = AT[side + 'ForeArm'], w = AT[side + 'Hand'];
    const to = V(s[h][0], 0, s[h][2]).applyQuaternion(Yc).add(V(s.h[0], s[h][1], s.h[2]));
    two(a, b, w, to, V(...s[e]).add(V(0, -heavy, 0)).applyQuaternion(Yc), V(0, 0, -1));
    // palm and fingers as asked; the forearm takes most of the wrist's twist
    const f0 = canon(w), n0 = V(-x, 0, 0).addScaledVector(f0, f0.dot(V(x, 0, 0))).normalize(), fingers = V(...s[d]).normalize().applyQuaternion(Yc), palm = V(...s[pn]).applyQuaternion(Yc);
    const arm = P[w].clone().sub(P[b]).normalize(), bent = arm.angleTo(fingers), most = (s[c][1] > .6 ? Math.max(wrist, 75) : wrist) * D2R; // a hooked hand may bend more
    if (bent > most) fingers.copy(arm).applyQuaternion(Q().setFromUnitVectors(arm, fingers.clone()).slerp(Q(), 1 - most / bent));
    D[w] = aim(f0, n0, fingers, palm);
    const axis = P[w].clone().sub(P[b]).normalize(), rel = D[w].clone().multiply(D[b].clone().invert()), along = axis.dot(V(rel.x, rel.y, rel.z)), twist = Q().set(axis.x * along, axis.y * along, axis.z * along, rel.w).normalize();
    if (twist.w < 0) twist.set(-twist.x, -twist.y, -twist.z, -twist.w);
    D[b].premultiply(Q().slerp(twist, .7));
    // fingers curl towards the palm
    const bend = f0.clone().cross(n0).normalize();
    ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].forEach((name, k) => { let turn = D[w].clone(); for (let j = 1; j <= 3; j++) { const i = AT[`${side}Hand${name}${j}`]; turn = turn.clone().multiply(Q().setFromAxisAngle(bend, s[c][k] * (heavy && s[c][1] <= .6 ? .65 : 1) * (k ? [1.3, 1.6, 1.1] : [.5, .6, .8])[j - 1])); D[i] = turn; P[i].copy(OFF[i]).applyQuaternion(D[PARENT[i]]).add(P[PARENT[i]]); } });
  }
  return {P, D};
}

// --- forms -------------------------------------------------------------------------------------------------------------
/** keys: [seconds to get there from the key before, pose]; a pose is laid over the one before it unless it starts afresh from STAND. */
const form = (name, keys, {loop = false, breath = 1} = {}) => { let t = 0, last = STAND; const out = keys.map(([dt, p]) => { t += dt; last = p.fresh ? pose(STAND, p) : pose(last, p); return [t, last]; }); return [name, {keys: out, loop, breath}]; };
export const POSED = {};
export const add = (name, keys, o) => Object.assign(POSED, Object.fromEntries([form(name, keys, o)]));
export function posed(name) {
  const F = POSED[name]; if (!F) throw Error('no such form ' + name);
  const keys = F.keys.map(([t, p]) => [t, flat(p)]), seconds = keys.at(-1)[0];
  const at = (time) => {
    const s = unflat(ease(keys, time, F.loop)), b = F.breath * Math.sin(time * Math.PI * 2 / (F.loop ? seconds / Math.max(1, Math.round(seconds / 4.5)) : 4.5));
    s.sp = [s.sp[0] - .8 * b, s.sp[1], s.sp[2]];
    const tai = name.startsWith('tai-'), {P, D} = solve(s, tai ? 22 : 180, tai ? .6 : 0); return Object.fromEntries(BONES.map((n, i) => [n, {p: P[i], r: D[i]}]));
  };
  return {source: {rest, seconds, at}, base: rest};
}
