// Deterministic WebXR runtime for browser tests. Injected with page.addInitScript before the app
// loads; it replaces navigator.xr so the real WorldXR, three.js WebXRManager and SanctuaryXRStage
// run end to end in desktop Chromium. It is a test double: it proves the app's session lifecycle,
// permission handling, input mapping and reference-space maths, never real headset or phone tracking.
// Opt-in, off by default: `stereo` gives two eyes IPD metres apart, `rates` a list of display rates, and an input may be a
// tracked hand (`hand: true`) or an eye-and-pinch pointer (`targetRayMode: 'transient-pointer'`) held with pinch()/release.
// Control and observation live on window.__xr.
(() => {
  const DEG = 180 / Math.PI;
  const state = {
    config: {vr: true, ar: true, deny: false, hold: false, endDuringSetup: false, domOverlay: true, denyName: 'NotAllowedError', stereo: false, rates: null},
    log: {requests: [], sessions: 0, ended: 0, offsets: [], hitSourcesCreated: 0, hitSourcesCancelled: 0, getUserMedia: 0, geolocation: 0, frames: 0, activeMax: 0, referenceSpaceSets: 0, rateRequests: [], foveation: []},
    head: {x: 0, y: 1.6, z: 0, yaw: 0, pitch: 0},
    tracking: 'tracked', // 'tracked' | 'lost' | 'emulated'
    inputs: [],
    hit: null,
    session: null,
    held: null,
  };
  let active = 0;
  const IPD = .064; // metres, a common adult average

  const quatFromMatrix = (m) => {
    const a = m.toFloat32Array(); // column-major
    const m00 = a[0], m01 = a[4], m02 = a[8], m10 = a[1], m11 = a[5], m12 = a[9], m20 = a[2], m21 = a[6], m22 = a[10];
    const tr = m00 + m11 + m22; let x, y, z, w;
    if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; w = s / 4; x = (m21 - m12) / s; y = (m02 - m20) / s; z = (m10 - m01) / s; }
    else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; w = (m21 - m12) / s; x = s / 4; y = (m01 + m10) / s; z = (m02 + m20) / s; }
    else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; w = (m02 - m20) / s; x = (m01 + m10) / s; y = s / 4; z = (m12 + m21) / s; }
    else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; w = (m10 - m01) / s; x = (m02 + m20) / s; y = (m12 + m21) / s; z = s / 4; }
    return {x, y, z, w};
  };
  const matrixFrom = (p, q) => {
    const {x, y, z, w} = q; const x2 = x + x, y2 = y + y, z2 = z + z;
    const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
    return DOMMatrix.fromFloat32Array(new Float32Array([1 - (yy + zz), xy + wz, xz - wy, 0, xy - wz, 1 - (xx + zz), yz + wx, 0, xz + wy, yz - wx, 1 - (xx + yy), 0, p.x, p.y, p.z, 1]));
  };
  class RigidTransform {
    constructor(position = {}, orientation = {}) {
      this.position = {x: position.x ?? 0, y: position.y ?? 0, z: position.z ?? 0, w: 1};
      const o = {x: orientation.x ?? 0, y: orientation.y ?? 0, z: orientation.z ?? 0, w: orientation.w ?? 1};
      const n = Math.hypot(o.x, o.y, o.z, o.w) || 1;
      this.orientation = {x: o.x / n, y: o.y / n, z: o.z / n, w: o.w / n};
      this._m = matrixFrom(this.position, this.orientation);
      this.matrix = this._m.toFloat32Array();
    }
    get inverse() { return rigidFromMatrix(this._m.inverse()); }
  }
  const rigidFromMatrix = (m) => { const t = new RigidTransform({x: m.m41, y: m.m42, z: m.m43}, quatFromMatrix(m)); return t; };
  const headMatrix = () => new DOMMatrix().translate(state.head.x, state.head.y, state.head.z).rotateAxisAngle(0, 1, 0, state.head.yaw).rotateAxisAngle(1, 0, 0, state.head.pitch);
  const rayMatrix = (o, d) => {
    const n = Math.hypot(d.x, d.y, d.z) || 1; const dx = d.x / n, dy = d.y / n, dz = d.z / n;
    const yaw = Math.atan2(-dx, -dz) * DEG, pitch = Math.asin(Math.max(-1, Math.min(1, dy))) * DEG;
    return new DOMMatrix().translate(o.x, o.y, o.z).rotateAxisAngle(0, 1, 0, yaw).rotateAxisAngle(1, 0, 0, pitch);
  };

  class Space extends EventTarget { constructor(world) { super(); this._world = world; } }
  class ReferenceSpace extends Space {
    constructor(origin) { super(origin); this._origin = origin; }
    getOffsetReferenceSpace(t) {
      state.log.offsets.push({x: t.position.x, y: t.position.y, z: t.position.z, qy: t.orientation.y, qw: t.orientation.w, yawDeg: 2 * Math.atan2(t.orientation.y, t.orientation.w) * DEG});
      const parent = this; const space = new ReferenceSpace(() => parent._origin().multiply(t._m)); space._parent = parent; return space;
    }
  }
  const poseIn = (world, ref) => ref._origin().inverse().multiply(world);

  class WebGLLayer {
    constructor(session, gl, init = {}) {
      this.framebuffer = null; this.framebufferWidth = gl.drawingBufferWidth; this.framebufferHeight = gl.drawingBufferHeight;
      this.ignoreDepthValues = false; this.antialias = Boolean(init.antialias); this._foveation = 0; this._scale = init.framebufferScaleFactor ?? 1;
      state.log.framebufferScale = this._scale;
    }
    get fixedFoveation() { return this._foveation; }
    set fixedFoveation(v) { this._foveation = v; state.log.foveation.push(v); }
    getViewport(view) { const w = this.framebufferWidth, h = this.framebufferHeight; return !state.config.stereo ? {x: 0, y: 0, width: w, height: h} : {x: view.eye === 'right' ? Math.floor(w / 2) : 0, y: 0, width: Math.floor(w / 2), height: h}; }
  }

  const projection = (aspect) => { const f = 1 / Math.tan(Math.PI / 4), near = .1, far = 1000; return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]); };

  // An open right hand, wrist first, in metres: x across the palm towards the thumb, -z along the fingers.
  const NAMES = ['wrist', ...['metacarpal', 'phalanx-proximal', 'phalanx-distal', 'tip'].map((n) => 'thumb-' + n), ...['index', 'middle', 'ring', 'pinky'].flatMap((f) => ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map((n) => f + '-finger-' + n))];
  const jointAt = (i, left) => { const s = left ? 1 : -1; if (i === 0) return [0, 0, 0]; if (i < 5) return [s * (.02 + i * .013), -.01, -.02 - i * .022]; const f = Math.floor((i - 5) / 5), k = (i - 5) % 5; return [s * (.026 - f * .018), 0, -[.03, .085, .125, .15, .17][k] * [1, 1.05, 1, .85][f]]; };
  const makeHand = (d) => { const left = d.handedness === 'left'; const joints = NAMES.map((name, i) => { const [x, y, z] = jointAt(i, left); const sp = new Space(() => rayMatrix(d.origin, d.dir).translate(x, y, z)); sp.jointName = name; return [name, sp]; }); return new Map(joints); };

  class Session extends EventTarget {
    constructor(mode, init) {
      super();
      this.mode = mode; this.renderState = {baseLayer: null, depthNear: .1, depthFar: 1000, inlineVerticalFieldOfView: null};
      this.enabledFeatures = [...(init.requiredFeatures ?? []), ...(init.optionalFeatures ?? []).filter(f => f !== 'dom-overlay' || (state.config.domOverlay && init.domOverlay))];
      this.environmentBlendMode = mode === 'immersive-ar' ? 'alpha-blend' : 'opaque';
      this.domOverlayState = mode === 'immersive-ar' && init.domOverlay && state.config.domOverlay ? {type: 'screen'} : null;
      this.visibilityState = 'visible'; this.inputSources = []; this._ended = false; this._raf = 0; this._callbacks = new Map();
      this._base = new ReferenceSpace(() => new DOMMatrix());
      this._viewer = new ReferenceSpace(headMatrix);
      if (state.config.rates) { this.supportedFrameRates = new Float32Array(state.config.rates); this.frameRate = state.config.rates[0]; this.updateTargetFrameRate = async (hz) => { state.log.rateRequests.push(hz); if (![...this.supportedFrameRates].includes(hz)) throw new DOMException('rate not supported', 'TypeError'); this.frameRate = hz; }; }
    }
    updateRenderState(s) {
      Object.assign(this.renderState, s);
      if (state.config.endDuringSetup && s.baseLayer) setTimeout(() => void this.end(), 0);
    }
    async requestReferenceSpace(type) {
      if (this._ended) throw new DOMException('Session ended', 'InvalidStateError');
      if (type === 'viewer') return this._viewer;
      if ((type === 'local' || type === 'local-floor') && this.enabledFeatures.includes(type)) return this._base;
      if (type === 'local' && this.mode !== 'inline') return this._base;
      throw new DOMException('Reference space not enabled: ' + type, 'NotSupportedError');
    }
    async requestHitTestSource() {
      if (!this.enabledFeatures.includes('hit-test')) throw new DOMException('hit-test not enabled', 'NotSupportedError');
      state.log.hitSourcesCreated++; let cancelled = false;
      return {cancel() { if (!cancelled) { cancelled = true; state.log.hitSourcesCancelled++; } }, get _cancelled() { return cancelled; }};
    }
    requestAnimationFrame(cb) {
      const id = ++this._raf;
      const handle = window.requestAnimationFrame((t) => { this._callbacks.delete(id); if (!this._ended) { state.log.frames++; cb(t, this._frame()); } });
      this._callbacks.set(id, handle); return id;
    }
    cancelAnimationFrame(id) { const h = this._callbacks.get(id); if (h) window.cancelAnimationFrame(h); this._callbacks.delete(id); }
    _frame() {
      const session = this;
      return {
        session,
        getViewerPose(ref) {
          state.lastRef = ref;
          if (state.tracking === 'lost') return null;
          const m = poseIn(headMatrix(), ref);
          const canvas = document.querySelector('canvas'); const aspect = canvas ? canvas.width / Math.max(1, canvas.height) : 1;
          if (state.config.stereo) {
            const eye = (name, x) => ({eye: name, projectionMatrix: projection(aspect / 2), transform: rigidFromMatrix(poseIn(headMatrix().translate(x, 0, 0), ref)), recommendedViewportScale: null, requestViewportScale() {}});
            return {transform: rigidFromMatrix(m), emulatedPosition: state.tracking === 'emulated', views: [eye('left', -IPD / 2), eye('right', IPD / 2)]};
          }
          return {transform: rigidFromMatrix(m), emulatedPosition: state.tracking === 'emulated', views: [{eye: 'none', projectionMatrix: projection(aspect), transform: rigidFromMatrix(m), recommendedViewportScale: null, requestViewportScale() {}}]};
        },
        getPose(space, ref) { if (!space || !space._world) return null; if (state.tracking === 'lost' && space === session._viewer) return null; return {transform: rigidFromMatrix(poseIn(space._world(), ref)), emulatedPosition: false}; },
        getHitTestResults(source) {
          if (!state.hit || source._cancelled || state.tracking === 'lost') return [];
          const world = DOMMatrix.fromFloat32Array(new Float32Array(state.hit));
          return [{getPose(ref) { const m = poseIn(world, ref); return {transform: {matrix: m.toFloat32Array(), position: {x: m.m41, y: m.m42, z: m.m43, w: 1}, orientation: quatFromMatrix(m)}, emulatedPosition: false}; }}];
        },
        getJointPose(joint, ref) { return joint?._world ? {transform: rigidFromMatrix(poseIn(joint._world(), ref)), radius: joint.jointName.endsWith('tip') ? .006 : .009, emulatedPosition: false} : null; },
      };
    }
    async end() {
      if (this._ended) return;
      this._ended = true; state.log.ended++; active--;
      for (const h of this._callbacks.values()) window.cancelAnimationFrame(h); this._callbacks.clear();
      if (state.session === this) state.session = null;
      await new Promise((r) => setTimeout(r, 0));
      this.dispatchEvent(new Event('end'));
    }
    _setInputs(list) {
      const removed = this.inputSources; const added = list.map((d) => {
        const src = {handedness: d.handedness ?? 'none', targetRayMode: d.targetRayMode ?? 'tracked-pointer', profiles: [], hand: undefined, gripSpace: d.grip ? new Space(() => rayMatrix(d.origin, d.dir)) : undefined,
          targetRaySpace: new Space(() => rayMatrix(d.origin ?? {x: 0, y: 1.2, z: 0}, d.dir ?? {x: 0, y: -.5, z: -1})),
          gamepad: d.axes ? {axes: d.axes, buttons: (d.buttons ?? [false, false, false, false]).map((pressed) => ({pressed, touched: pressed, value: pressed ? 1 : 0})), mapping: 'xr-standard', connected: true} : null};
        d.origin ??= {x: 0, y: 1.2, z: 0}; d.dir ??= {x: 0, y: -.5, z: -1}; if (d.hand) src.hand = makeHand(d);
        src._def = d; return src;
      });
      this.inputSources = added;
      const e = new Event('inputsourceschange'); e.added = added; e.removed = removed; e.session = this; this.dispatchEvent(e);
    }
    _updateInput(index, patch) {
      const src = this.inputSources[index]; if (!src) throw Error('no input ' + index);
      Object.assign(src._def, patch);
      if (patch.axes && src.gamepad) src.gamepad.axes = patch.axes;
      if (patch.buttons && src.gamepad) src.gamepad.buttons = patch.buttons.map((pressed) => ({pressed, touched: pressed, value: pressed ? 1 : 0}));
      if (patch.origin || patch.dir) { const d = src._def; src.targetRaySpace._world = () => rayMatrix(d.origin, d.dir); }
    }
  }

  const xr = {
    async isSessionSupported(mode) { return mode === 'immersive-vr' ? state.config.vr : mode === 'immersive-ar' ? state.config.ar : mode === 'inline'; },
    requestSession(mode, init = {}) {
      const activation = Boolean(navigator.userActivation?.isActive);
      state.log.requests.push({mode, init: JSON.parse(JSON.stringify({requiredFeatures: init.requiredFeatures ?? [], optionalFeatures: init.optionalFeatures ?? [], domOverlay: Boolean(init.domOverlay)})), activation, at: performance.now()});
      if (!activation) return Promise.reject(new DOMException('requestSession requires a user gesture', 'SecurityError'));
      if (active > 0) return Promise.reject(new DOMException('An immersive session is already active', 'InvalidStateError'));
      const supported = mode === 'immersive-vr' ? state.config.vr : mode === 'immersive-ar' ? state.config.ar : false;
      if (!supported) return Promise.reject(new DOMException('Mode not supported', 'NotSupportedError'));
      if (state.config.deny) return Promise.reject(new DOMException('Permission denied', state.config.denyName));
      const create = () => { const s = new Session(mode, init); active++; state.log.sessions++; state.log.activeMax = Math.max(state.log.activeMax, active); state.session = s; return s; };
      if (state.config.hold) return new Promise((resolve, reject) => { state.held = {resolve: () => resolve(create()), reject: (name) => reject(new DOMException('held', name))}; });
      return Promise.resolve(create());
    },
    addEventListener() {}, removeEventListener() {},
  };
  Object.defineProperty(Navigator.prototype, 'xr', {configurable: true, get: () => xr});
  window.XRRigidTransform = RigidTransform;
  window.XRWebGLLayer = WebGLLayer;
  try { delete window.XRWebGLBinding; } catch { window.XRWebGLBinding = undefined; }
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) if (C) C.prototype.makeXRCompatible = function () { return Promise.resolve(); };
  // Any camera, microphone or location request during XR would be a policy failure; record it.
  if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => { state.log.getUserMedia++; return Promise.reject(new DOMException('blocked in test', 'NotAllowedError')); };
  if (navigator.geolocation) { navigator.geolocation.getCurrentPosition = (_, err) => { state.log.geolocation++; err?.({code: 1, message: 'blocked in test'}); }; navigator.geolocation.watchPosition = (_, err) => { state.log.geolocation++; err?.({code: 1, message: 'blocked in test'}); return 0; }; }

  window.__xr = {
    state,
    get config() { return state.config; },
    get log() { return state.log; },
    get session() { return state.session; },
    set(patch) { Object.assign(state.config, patch); },
    setHead(h) { Object.assign(state.head, h); },
    setTracking(t) { state.tracking = t; },
    setHit(m) { state.hit = m; },
    setInputs(list) { state.session?._setInputs(list); },
    updateInput(i, patch) { state.session?._updateInput(i, patch); },
    select(i = 0) { const s = state.session; if (!s) throw Error('no session'); const src = s.inputSources[i]; const e = new Event('select'); e.inputSource = src; e.frame = s._frame(); s.dispatchEvent(e); },
    /** One phase of a pinch or trigger: 'selectstart', 'select' or 'selectend'. */
    fire(type, i = 0) { const s = state.session; if (!s) throw Error('no session'); const e = new Event(type); e.inputSource = s.inputSources[i]; e.frame = s._frame(); s.dispatchEvent(e); },
    visibility(v) { const s = state.session; if (s) { s.visibilityState = v; s.dispatchEvent(new Event('visibilitychange')); } },
    resetSpace() { state.session?._base.dispatchEvent(new Event('reset')); },
    release() { const h = state.held; state.held = null; h?.resolve(); },
    rejectHeld(name = 'AbortError') { const h = state.held; state.held = null; h?.reject(name); },
    end() { return state.session?.end(); },
    // Viewer pose of the current three.js reference space, for asserting turns and seated lift.
    viewerIn(spaceGetter) { const s = state.session; if (!s) return null; const ref = spaceGetter?.() ?? state.lastRef ?? s._base; const m = poseIn(headMatrix(), ref); const q = quatFromMatrix(m); return {x: m.m41, y: m.m42, z: m.m43, yawDeg: 2 * Math.atan2(q.y, q.w) * DEG}; },
  };
})();
