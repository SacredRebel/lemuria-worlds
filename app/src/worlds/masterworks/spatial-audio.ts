// Sound placed in space: every source is made here with Web Audio (no recordings) and heard through an HRTF panner at its
// spot in the model. The room echo is noise shaped by the building's own reverberation estimate; it is an illustration, not a prediction.
import type {Emitter} from './spaces';

export class SpaceSound {
  readonly ctx: AudioContext; private out: GainNode; private hush = false; private wet: GainNode; private echo: ConvolverNode; private timers: number[] = []; private tubes: {name: string; hz: number; to: AudioNode}[] = [];
  constructor(emitters: readonly Emitter[], echoSeconds: number | null) {
    const c = this.ctx = new AudioContext(); this.out = c.createGain(); this.out.gain.value = .8; const lim = c.createDynamicsCompressor(); this.out.connect(lim).connect(c.destination);
    this.wet = c.createGain(); this.wet.gain.value = 0; this.echo = c.createConvolver(); const s = Math.min(6, echoSeconds ?? .3), n = Math.ceil(c.sampleRate * s), buf = c.createBuffer(2, n, c.sampleRate);
    for (let k = 0; k < 2; k++) { const d = buf.getChannelData(k); let low = 0; for (let i = 0; i < n; i++) { low += ((Math.random() * 2 - 1) - low) * .35; d[i] = low * 10 ** (-3 * i / n); } }
    this.echo.buffer = buf; this.echo.connect(this.wet).connect(this.out);
    for (const e of emitters) this.place(e);
  }
  private place(e: Emitter) {
    const c = this.ctx, p = new PannerNode(c, {panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 2, rolloffFactor: 1.1, positionX: e.at[0], positionY: e.at[1], positionZ: e.at[2]}), g = c.createGain(); g.gain.value = e.gain ?? .5; g.connect(p); p.connect(this.out); p.connect(this.echo);
    const every = (lo: number, hi: number, f: () => void) => { const go = () => { if (c.state === 'running') f(); this.timers.push(window.setTimeout(go, (lo + Math.random() * (hi - lo)) * 1000)); }; this.timers.push(window.setTimeout(go, Math.random() * hi * 1000)); };
    if (e.kind === 'tube') { const t = {name: e.name ?? '', hz: e.hz ?? 128, to: g}; g.gain.value = .5; this.tubes.push(t); if (this.tubes.length === 1) every(7, 13, () => { const q = this.tubes[Math.floor(Math.random() * this.tubes.length)]; this.bar(q.hz, .22, q.to); }); return; }
    if (e.kind === 'wind') return this.noise(g, 'bandpass', 320, .7, .11, 140);
    if (e.kind === 'water') { this.noise(g, 'bandpass', 1900, .5, .3, 500); return this.noise(g, 'lowpass', 500, .4, .2, 90); }
    if (e.kind === 'fire') { this.noise(g, 'lowpass', 180, .5, .6, 60); return every(.08, .7, () => this.burst(g, 1800 + Math.random() * 2600, .02, .5)); }
    if (e.kind === 'bees') return this.hum(g, 185, .05, 9);
    if (e.kind === 'voice') return this.hum(g, 110, .16, 1.2, 620);
    if (e.kind === 'drip') return every(1.2, 4.5, () => this.tone(g, 900 + Math.random() * 500, .14, .35, 1.7));
    if (e.kind === 'chime') return every(3, 9, () => this.bar([392, 440, 523, 587, 659][Math.floor(Math.random() * 5)], .3, g));
    if (e.kind === 'crickets') return every(.9, 1.6, () => { for (let i = 0; i < 4; i++) this.tone(g, 4300, .035, .25, 1, i * .06); });
    if (e.kind === 'birds') every(2.5, 8, () => { const f = 2100 + Math.random() * 1500; for (let i = 0; i < 2 + Math.random() * 3; i++) this.tone(g, f * (1 + Math.random() * .25), .11, .35, 1.25, i * .16); });
  }
  private noise(to: AudioNode, type: BiquadFilterType, hz: number, q: number, gain: number, sway: number) {
    const c = this.ctx, b = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = new AudioBufferSourceNode(c, {buffer: b, loop: true}), f = new BiquadFilterNode(c, {type, frequency: hz, Q: q}), g = new GainNode(c, {gain}), l = new OscillatorNode(c, {frequency: .09 + Math.random() * .08}), m = new GainNode(c, {gain: sway}); l.connect(m).connect(f.frequency); s.connect(f).connect(g).connect(to); s.start(); l.start();
  }
  private hum(to: AudioNode, hz: number, gain: number, flutter: number, formant = 900) {
    const c = this.ctx, o = new OscillatorNode(c, {type: 'sawtooth', frequency: hz}), f = new BiquadFilterNode(c, {type: 'bandpass', frequency: formant, Q: 1.4}), g = new GainNode(c, {gain: gain / 2}), l = new OscillatorNode(c, {frequency: flutter / 6}), m = new GainNode(c, {gain: gain / 2}); l.connect(m).connect(g.gain); o.connect(f).connect(g).connect(to); o.start(); l.start();
  }
  private tone(to: AudioNode, hz: number, s: number, gain: number, bend = 1, after = 0) {
    const c = this.ctx, t = c.currentTime + after, o = new OscillatorNode(c, {frequency: hz}), g = new GainNode(c, {gain: 0}); o.frequency.exponentialRampToValueAtTime(hz * bend, t + s); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .008); g.gain.exponentialRampToValueAtTime(.0005, t + s); o.connect(g).connect(to); o.start(t); o.stop(t + s + .05);
  }
  private burst(to: AudioNode, hz: number, s: number, gain: number) { this.tone(to, hz, s, gain * Math.random(), .5); }
  /** A struck free bar: its partials stand at 1, 2.756 and 5.404 times the note, the high ones dying first. */
  private bar(hz: number, gain: number, to: AudioNode) { [[1, 1, 7], [2.756, .45, 3.2], [5.404, .18, 1.2]].forEach(([r, a, s]) => this.tone(to, hz * r, s, gain * a)); }
  strike(i: number) { const t = this.tubes[i]; if (t) this.bar(t.hz, .45, t.to); }
  /** A single bell from a spot in the space, through the same panner and echo as everything else. */
  bell(at: readonly [number, number, number], hz = 262) { const p = new PannerNode(this.ctx, {panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 2, positionX: at[0], positionY: at[1], positionZ: at[2]}); p.connect(this.out); p.connect(this.echo); this.bar(hz, .3, p); window.setTimeout(() => p.disconnect(), 9000); }
  /** 0 to 1, eased so a change never clicks. */
  set level(v: number) { this.out.gain.setTargetAtTime(Math.max(0, Math.min(1, v)), this.ctx.currentTime, .08); }
  get notes() { return this.tubes.map(({name, hz}) => ({name, hz})); }
  /** Moves the ears. `inside` fades the echo in under a roof. */
  hear(x: number, y: number, z: number, f: readonly number[], u: readonly number[], inside: boolean) {
    const L = this.ctx.listener, t = this.ctx.currentTime; this.wet.gain.setTargetAtTime(inside ? .5 : 0, t, .3);
    if (L.positionX) { const set = (p: AudioParam, v: number) => p.setTargetAtTime(v, t, .03); set(L.positionX, x); set(L.positionY, y); set(L.positionZ, z); set(L.forwardX, f[0]); set(L.forwardY, f[1]); set(L.forwardZ, f[2]); set(L.upX, u[0]); set(L.upY, u[1]); set(L.upZ, u[2]); }
    else { L.setPosition(x, y, z); L.setOrientation(f[0], f[1], f[2], u[0], u[1], u[2]); }
  }
  /** Fades everything out in a room that is kept silent, and back in on leaving it. */
  quiet(on: boolean) { if (on === this.hush) return; this.hush = on; this.out.gain.setTargetAtTime(on ? 0 : .8, this.ctx.currentTime, on ? .5 : .9); }
  close() { this.timers.forEach(clearTimeout); this.timers = []; void this.ctx.close().catch(() => {}); }
}
