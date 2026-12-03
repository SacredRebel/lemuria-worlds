// Higher Self motion source (editable). Original keyframe motion authored for Lemuria; not motion capture.
// Each clip is sampled into glTF rotation/translation/weights channels by avatar-pilot.mjs on the stock
// Rocketbox 80-joint rig. Axis vocabulary (character faces +Z, left is +X, up is +Y):
//   X      pitch: + leans an upward bone forward, + swings a downward limb backward
//   Y      yaw:   + turns toward the character's left
//   Z      roll:  + tilts an upward bone toward the character's right
//   fwd    -X:    + swings a downward limb forward (thigh, arm)
//   out    side-aware abduction: + moves a downward limb away from the body
//   elbow  side-aware hinge from the rest pose: + flexes the forearm forward
//   wrist  hinge: + flexes the palm toward the inner forearm
//   twist  current bone axis, side-aware: + rotates the limb outward (external rotation / supination)
//   curl   knuckle axis: + curls a finger toward the palm
//   thumb  thumb hinge: + brings the thumb across the palm
// Angles are radians. hip() returns metres {up, fwd, left}. face() returns ARKit-style morph weights 0..1.

const TAU = Math.PI * 2;
const wave = (t, period, phase = 0) => Math.sin((t / period + phase) * TAU);
const ease = x => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
const sides = [['Left', 1], ['Right', -1]];
const fingerNames = ['Index', 'Middle', 'Ring', 'Pinky'];

// Shared relaxed stance: arms 9 degrees out from vertical, soft elbows, hands with palms toward the thighs.
export const stance = { armOut: 0.16, armTwist: -0.35, elbow: 0.22, fingerCurl: [0.22, 0.32, 0.2], thumb: 0.12 };

function add(p, bone, ...deltas) { (p[bone] ??= []).push(...deltas); return p; }
function fingers(p, side, curl, spread = 0) {
  for (const f of fingerNames) for (let j = 1; j <= 3; j++) {
    const a = curl[j - 1] ?? curl[curl.length - 1];
    add(p, `${side}Hand${f}${j}`, ['curl', a]);
  }
  if (spread) add(p, `${side}HandPinky1`, ['Y', spread * (side === 'Left' ? 1 : -1)]);
  return p;
}
// Finger presets are constant per clip so they share glTF accessors (the private-import budget is 512).
const handPresets = {
  relaxed: { curl: stance.fingerCurl, thumb: stance.thumb, thumb2: 0.12 },
  open: { curl: [0.05, 0.08, 0.05], thumb: -0.1, thumb2: 0.04 },
};
function hand(p, s, preset = 'relaxed') { const h = handPresets[preset]; fingers(p, s, h.curl); add(p, `${s}HandThumb1`, ['thumb', h.thumb]); add(p, `${s}HandThumb2`, ['curl', h.thumb2]); return p; }
function relaxedHands(p) { for (const [s] of sides) hand(p, s); return p; }
function arms(p, { swingL = 0, swingR = 0, outL = 0, outR = 0, elbowL = 0, elbowR = 0, twistL = 0, twistR = 0, wristL = 0, wristR = 0 } = {}) {
  add(p, 'LeftArm', ['out', stance.armOut + outL], ['twist', stance.armTwist + twistL], ['fwd', swingL]);
  add(p, 'RightArm', ['out', stance.armOut + outR], ['twist', stance.armTwist + twistR], ['fwd', swingR]);
  add(p, 'LeftForeArm', ['elbow', stance.elbow + elbowL]);
  add(p, 'RightForeArm', ['elbow', stance.elbow + elbowR]);
  add(p, 'LeftHand', ['wrist', wristL]);
  add(p, 'RightHand', ['wrist', wristR]);
  return p;
}
const blinkAt = (t, at, w = 0.85) => { const d = Math.abs(t - at); return d < 0.12 ? w * (1 - d / 0.12) : 0; };
const blink = (t, ...at) => Math.max(0, ...at.map(a => blinkAt(t, a)));
const eyes = w => ({ eyeBlinkLeft: w, eyeBlinkRight: w });

// Gait shared by Walk and Run. phase 0 = left heel strike.
function gait(t, period, g) {
  const p = {};
  const ph = t / period;
  for (const [s, side] of sides) {
    const local = s === 'Left' ? ph : ph + 0.5;
    const c = Math.cos(local * TAU);            // +1 at own heel strike (leg forward), -1 at toe-off
    const swing = Math.sin(local * TAU);       // + during swing toward front
    const swingPhase = ((local % 1) + 1) % 1;  // 0..1
    const inSwing = swingPhase > 0.5 + g.stance * 0 && swingPhase < 1 ? 1 : 0;
    add(p, `${s}UpLeg`, ['fwd', g.thigh * c + g.thighBias]);
    // knee: small flexion at loading, large flexion mid-swing
    const swingKnee = Math.max(0, Math.sin((swingPhase - 0.55) / 0.45 * Math.PI)) * (swingPhase > 0.55 ? 1 : 0);
    const loadKnee = Math.max(0, Math.sin(swingPhase / 0.3 * Math.PI)) * (swingPhase < 0.3 ? 1 : 0);
    add(p, `${s}Leg`, ['X', g.kneeBase + g.kneeSwing * swingKnee + g.kneeLoad * loadKnee]);
    // ankle: dorsiflex at strike, plantarflex at push-off
    const push = Math.max(0, Math.sin((swingPhase - 0.35) / 0.25 * Math.PI)) * (swingPhase > 0.35 && swingPhase < 0.6 ? 1 : 0);
    add(p, `${s}Foot`, ['X', -g.dorsi * Math.max(0, c) * (1 - inSwing * 0) + g.plantar * push]);
    void swing;
  }
  // pelvis rotation and counter-rotating chest
  const turn = g.pelvis * Math.sin(ph * TAU);
  add(p, 'Spine', ['Y', turn], ['Z', g.pelvisDrop * Math.cos(ph * 2 * TAU)]);
  add(p, 'Spine1', ['X', g.lean * 0.5], ['Y', -turn * 0.6]);
  add(p, 'Spine2', ['X', g.lean * 0.5 + g.breath * wave(t, period)], ['Y', -turn * 0.6]);
  add(p, 'Neck', ['X', -g.lean * 0.4]);
  add(p, 'Head', ['X', -g.lean * 0.4], ['Y', turn * 0.3]);
  // arms counter-swing to legs
  const armSwing = Math.cos(ph * TAU) * g.arm;
  arms(p, { swingL: -armSwing + g.armBias, swingR: armSwing + g.armBias, elbowL: g.elbow + g.elbowSwing * Math.max(0, -armSwing / g.arm), elbowR: g.elbow + g.elbowSwing * Math.max(0, armSwing / g.arm), outL: g.armOut, outR: g.armOut });
  return relaxedHands(p);
}
const gaitHip = (period, g) => t => {
  const ph = t / period;
  return { up: g.bob * Math.cos(ph * 2 * TAU) - g.sink, fwd: 0, left: g.sway * Math.cos(ph * TAU) };
};

const walk = { thigh: 0.38, thighBias: 0.04, kneeBase: 0.06, kneeSwing: 0.95, kneeLoad: 0.18, dorsi: 0.18, plantar: 0.32, pelvis: 0.09, pelvisDrop: 0.035, lean: 0.035, breath: 0.01, arm: 0.28, armBias: 0.02, elbow: 0.1, elbowSwing: 0.25, armOut: 0.02, bob: 0.012, sink: 0.012, sway: 0.016, stance: 0.6 };
const run = { thigh: 0.62, thighBias: 0.16, kneeBase: 0.25, kneeSwing: 1.55, kneeLoad: 0.38, dorsi: 0.22, plantar: 0.55, pelvis: 0.13, pelvisDrop: 0.04, lean: 0.17, breath: 0.02, arm: 0.55, armBias: 0.05, elbow: 1.05, elbowSwing: 0.25, armOut: 0.06, bob: 0.03, sink: 0.04, sway: 0.01, stance: 0.4 };

export const higherSelfClips = [
  {
    name: 'Idle', duration: 4.8, fps: 10, loop: true,
    pose: t => {
      const b = wave(t, 4.8), shift = wave(t, 4.8, 0.25);
      const p = {};
      add(p, 'Spine', ['Z', 0.012 * shift]);
      add(p, 'Spine1', ['X', 0.012 * b], ['Z', -0.01 * shift]);
      add(p, 'Spine2', ['X', 0.018 * b]);
      add(p, 'Neck', ['X', -0.01 * b]);
      add(p, 'Head', ['Y', 0.06 * wave(t, 4.8, 0.1)], ['X', 0.02 * wave(t, 2.4)]);
      arms(p, { swingL: 0.015 * b, swingR: 0.015 * b });
      return relaxedHands(p);
    },
    hip: t => ({ up: 0.002 * wave(t, 4.8), fwd: 0, left: 0.008 * wave(t, 4.8, 0.25) }),
    face: t => eyes(blink(t, 1.7, 3.9)),
  },
  { name: 'Walk', duration: 1.1, fps: 20, loop: true, pose: t => gait(t, 1.1, walk), hip: gaitHip(1.1, walk) },
  {
    name: 'Sit', duration: 2.0, fps: 15, loop: false,
    pose: t => {
      const f = ease(t / 1.4), lean = Math.sin(Math.min(1, t / 1.4) * Math.PI) * 0.32;
      const p = {};
      for (const [s] of sides) {
        add(p, `${s}UpLeg`, ['fwd', 1.48 * f], ['out', 0.08 * f]);
        add(p, `${s}Leg`, ['X', 1.5 * f]);
        add(p, `${s}Foot`, ['X', -0.02 * f]);
      }
      add(p, 'Spine1', ['X', lean * 0.5 + 0.03 * f]);
      add(p, 'Spine2', ['X', lean * 0.5]);
      add(p, 'Head', ['X', -lean * 0.4]);
      arms(p, { swingL: 0.32 * f, swingR: 0.32 * f, elbowL: 0.62 * f, elbowR: 0.62 * f, outL: 0.04 * f, outR: 0.04 * f, twistL: -0.35 * f, twistR: -0.35 * f, wristL: -0.15 * f, wristR: -0.15 * f });
      return relaxedHands(p);
    },
    hip: t => { const f = ease(t / 1.4); return { up: -0.43 * f, fwd: -0.33 * f, left: 0 }; },
    face: t => eyes(blink(t, 1.75)),
  },
  {
    name: 'Dance', duration: 2.4, fps: 15, loop: true,
    pose: t => {
      const w = wave(t, 1.2), u = wave(t, 2.4), bounce = Math.abs(Math.sin(t / 0.6 * Math.PI));
      const p = {};
      add(p, 'Spine', ['Z', 0.05 * u], ['Y', 0.06 * w]);
      add(p, 'Spine1', ['Z', -0.05 * u]); add(p, 'Spine2', ['Z', -0.04 * u], ['Y', -0.05 * w]);
      add(p, 'Head', ['Z', 0.06 * u], ['Y', 0.08 * w]);
      for (const [s, side] of sides) {
        add(p, `${s}UpLeg`, ['fwd', 0.08 + 0.1 * Math.max(0, w * side)]);
        add(p, `${s}Leg`, ['X', 0.18 + 0.16 * Math.max(0, w * side)]);
      }
      arms(p, { outL: 0.35 + 0.25 * u, outR: 0.35 - 0.25 * u, swingL: 0.35 + 0.2 * w, swingR: 0.35 - 0.2 * w, elbowL: 0.7 + 0.3 * u, elbowR: 0.7 - 0.3 * u, wristL: 0.2 * w, wristR: -0.2 * w });
      hand(p, 'Left', 'open'); return hand(p, 'Right', 'open');
    },
    hip: t => ({ up: -0.03 - 0.02 * Math.abs(Math.sin(t / 0.6 * Math.PI)), fwd: 0, left: 0.03 * wave(t, 2.4) }),
    face: t => ({ mouthSmileLeft: 0.45, mouthSmileRight: 0.45, cheekSquintLeft: 0.2, cheekSquintRight: 0.2, ...eyes(blink(t, 1.1)) }),
  },
  {
    name: 'Wave', duration: 2.4, fps: 15, loop: false,
    pose: t => {
      const up = ease(t / 0.45) * (1 - ease((t - 1.85) / 0.5)), osc = wave(t, 0.5) * up;
      const p = {};
      add(p, 'Spine2', ['Z', 0.04 * up]); add(p, 'Head', ['Z', -0.06 * up], ['Y', 0.05 * up]);
      add(p, 'RightShoulder', ['Z', 0.08 * up]);
      arms(p, { outR: 1.0 * up, swingR: 0.35 * up, elbowR: 1.55 * up, twistR: 0.9 * up, wristR: -0.1 * up + 0.0 * osc });
      add(p, 'RightForeArm', ['twist', 0.0], ['Z', 0.0]);
      add(p, 'RightHand', ['out', 0.28 * osc]);
      hand(p, 'Left'); return hand(p, 'Right', 'open');
    },
    face: t => { const up = ease(t / 0.45) * (1 - ease((t - 1.85) / 0.5)); return { mouthSmileLeft: 0.55 * up, mouthSmileRight: 0.55 * up, browInnerUp: 0.15 * up, cheekSquintLeft: 0.2 * up, cheekSquintRight: 0.2 * up }; },
  },
  {
    name: 'Smile', duration: 2.0, fps: 10, loop: false,
    pose: t => { const s = Math.sin(Math.min(1, t / 2) * Math.PI); const p = {}; add(p, 'Head', ['Z', -0.04 * s], ['X', 0.03 * s]); arms(p); return relaxedHands(p); },
    face: t => { const s = Math.sin(Math.min(1, t / 2) * Math.PI); return { mouthSmileLeft: 0.6 * s, mouthSmileRight: 0.6 * s, cheekSquintLeft: 0.3 * s, cheekSquintRight: 0.3 * s, eyeSquintLeft: 0.15 * s, eyeSquintRight: 0.15 * s }; },
  },
  {
    name: 'Blink', duration: 0.3, fps: 20, loop: false,
    pose: () => { const p = {}; arms(p); return relaxedHands(p); },
    face: t => eyes(blinkAt(t, 0.14, 0.95)),
  },
  { name: 'Run', duration: 0.68, fps: 25, loop: true, pose: t => gait(t, 0.68, run), hip: gaitHip(0.68, run) },
  {
    name: 'Meditation', duration: 6.0, fps: 6, loop: true,
    pose: t => {
      const b = wave(t, 6);
      const p = {};
      // easy cross-legged seat: thighs flexed, opened sideways and externally rotated, shins crossing
      for (const [s, side] of sides) {
        add(p, `${s}UpLeg`, ['fwd', 1.35], ['Y', side * 0.78], ['twist', 0.9], ['X', side > 0 ? 0.04 : -0.04]);
        add(p, `${s}Leg`, ['X', 2.45]);
        add(p, `${s}Foot`, ['X', 0.25], ['twist', 0.0]);
      }
      add(p, 'Spine1', ['X', 0.05 + 0.012 * b]); add(p, 'Spine2', ['X', -0.02 + 0.02 * b]);
      add(p, 'Neck', ['X', 0.04]); add(p, 'Head', ['X', 0.08 - 0.01 * b]);
      arms(p, { swingL: 0.36, swingR: 0.36, outL: 0.2, outR: 0.2, elbowL: 0.12, elbowR: 0.12, twistL: 0.45, twistR: 0.45, wristL: -0.3, wristR: -0.3 });
      // relaxed hands with thumb and index meeting (a generic resting hand shape)
      for (const [s] of sides) { hand(p, s); add(p, `${s}HandIndex1`, ['curl', 0.3]); add(p, `${s}HandIndex2`, ['curl', 0.18]); add(p, `${s}HandThumb1`, ['thumb', 0.25]); add(p, `${s}HandThumb2`, ['curl', 0.15]); }
      return p;
    },
    hip: t => ({ up: -0.73 + 0.003 * wave(t, 6), fwd: -0.12, left: 0 }),
    face: () => ({ ...eyes(0.88), mouthSmileLeft: 0.12, mouthSmileRight: 0.12 }),
  },
  {
    name: 'Speak', duration: 2.4, fps: 15, loop: true,
    pose: t => {
      const beat = Math.max(0, Math.sin(t / 0.6 * Math.PI)) ** 2;
      const p = {};
      add(p, 'Spine2', ['Y', 0.03 * wave(t, 2.4)]);
      add(p, 'Head', ['X', 0.05 * beat - 0.02], ['Y', 0.06 * wave(t, 2.4, 0.2)], ['Z', 0.025 * wave(t, 1.2)]);
      arms(p, { swingR: 0.38 + 0.08 * beat, elbowR: 1.05 + 0.15 * beat, twistR: -0.5, wristR: -0.2 * beat, outR: 0.05, swingL: 0.06, elbowL: 0.12 });
      hand(p, 'Left'); return hand(p, 'Right', 'open');
    },
    face: t => {
      // visemes cycle through open/round/closed shapes; not audio-driven lip sync
      const seq = [['viseme_aa', 0.5], ['viseme_O', 0.45], ['viseme_E', 0.4], ['viseme_PP', 0.6], ['viseme_I', 0.35], ['viseme_U', 0.4], ['viseme_DD', 0.4], ['viseme_sil', 0.2]];
      const step = 0.15, i = Math.floor(t / step) % seq.length, f = Math.sin((t % step) / step * Math.PI);
      return { [seq[i][0]]: seq[i][1] * f, jawOpen: (seq[i][0] === 'viseme_aa' || seq[i][0] === 'viseme_O' ? 0.22 : 0.08) * f, browInnerUp: 0.12 * Math.max(0, Math.sin(t / 0.6 * Math.PI)), mouthSmileLeft: 0.12, mouthSmileRight: 0.12, ...eyes(blink(t, 1.3)) };
    },
  },
  {
    name: 'Gesture', duration: 3.2, fps: 15, loop: true,
    pose: t => {
      const open = 0.5 + 0.5 * wave(t, 3.2, -0.25), beat = Math.max(0, Math.sin(t / 0.8 * Math.PI)) ** 2;
      const p = {};
      add(p, 'Spine1', ['X', 0.04]); add(p, 'Spine2', ['X', 0.03 * beat]);
      add(p, 'Head', ['X', 0.04 * beat], ['Y', 0.07 * wave(t, 3.2)]);
      arms(p, { swingL: 0.3, swingR: 0.3, outL: 0.12 + 0.3 * open, outR: 0.12 + 0.3 * open, elbowL: 1.05 - 0.12 * beat, elbowR: 1.05 - 0.12 * beat, twistL: 0.75, twistR: 0.75, wristL: 0.1, wristR: 0.1 });
      hand(p, 'Left', 'open'); return hand(p, 'Right', 'open');
    },
    face: t => ({ browInnerUp: 0.18 * Math.max(0, Math.sin(t / 0.8 * Math.PI)), mouthSmileLeft: 0.18, mouthSmileRight: 0.18, ...eyes(blink(t, 2.1)) }),
  },
  {
    name: 'Listen', duration: 4.0, fps: 10, loop: true,
    pose: t => {
      const nod = Math.max(0, Math.sin((t - 1.2) / 0.8 * Math.PI)) * (t > 1.2 && t < 2.8 ? 1 : 0);
      const p = {};
      add(p, 'Spine', ['Z', 0.015]); add(p, 'Spine1', ['Z', -0.01]);
      add(p, 'Neck', ['X', 0.04]);
      add(p, 'Head', ['Z', -0.09 + 0.01 * wave(t, 4)], ['X', 0.02 + 0.09 * nod], ['Y', 0.04]);
      add(p, 'LeftUpLeg', ['out', 0.01]); add(p, 'RightUpLeg', ['out', 0.05]); add(p, 'RightLeg', ['X', 0.08]);
      arms(p, { swingL: 0.32, swingR: 0.36, elbowL: 0.75, elbowR: 0.7, outL: -0.05, outR: -0.05, twistL: -0.7, twistR: -0.7 });
      return relaxedHands(p);
    },
    hip: () => ({ up: -0.004, fwd: 0, left: 0.015 }),
    face: t => ({ browInnerUp: 0.2, mouthSmileLeft: 0.2, mouthSmileRight: 0.2, ...eyes(blink(t, 0.9, 3.2)) }),
  },
  {
    name: 'HeartGreeting', duration: 3.0, fps: 15, loop: false,
    pose: t => {
      const lift = ease(t / 0.7) * (1 - ease((t - 2.3) / 0.6)), bow = Math.sin(Math.min(1, Math.max(0, (t - 0.6) / 1.6)) * Math.PI);
      const p = {};
      add(p, 'Spine1', ['X', 0.1 * bow]); add(p, 'Spine2', ['X', 0.12 * bow]); add(p, 'Neck', ['X', 0.03 * bow]); add(p, 'Head', ['X', 0.07 * bow]);
      arms(p, { swingR: 0.34 * lift, outR: -0.3 * lift, elbowR: 1.7 * lift, twistR: -0.75 * lift, wristR: 0.1 * lift });
      hand(p, 'Left'); return hand(p, 'Right', 'open');
    },
    face: t => { const s = Math.sin(Math.min(1, t / 3) * Math.PI); return { mouthSmileLeft: 0.45 * s, mouthSmileRight: 0.45 * s, cheekSquintLeft: 0.15 * s, cheekSquintRight: 0.15 * s, ...eyes(0.55 * Math.sin(Math.min(1, Math.max(0, (t - 0.8) / 1.2)) * Math.PI)) }; },
  },
];
