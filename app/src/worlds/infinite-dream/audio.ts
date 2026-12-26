/* eslint-disable @typescript-eslint/no-explicit-any -- patched shader materials, merged buffers and saved data have no useful static type */
// Original generative sound: one score per realm, written and synthesised here. No samples.
import type {RealmId} from './realms/types';
import {rng} from './core';
interface Tune { root: number; scale: number[]; beat: number; pad: number; air: number; water: number; bell: number; life: 'cricket' | 'bird' | 'none'; chords: number[][] }
const PENT = [0, 2, 4, 7, 9], LYD = [0, 2, 4, 6, 7, 9, 11], DOR = [0, 2, 3, 5, 7, 9, 10], MIX = [0, 2, 4, 5, 7, 9, 10];
export const TUNES: Record<RealmId, Tune> = {
  hub: {root: 50, scale: LYD, beat: 1.5, pad: .9, air: .5, water: 0, bell: .5, life: 'none', chords: [[0, 2, 4], [3, 5, 7], [1, 3, 5], [4, 6, 8]]},
  mushroom: {root: 45, scale: DOR, beat: 1.25, pad: .8, air: .3, water: .6, bell: .8, life: 'cricket', chords: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [6, 8, 10]]},
  unicorn: {root: 55, scale: PENT, beat: 1.1, pad: .7, air: .5, water: .5, bell: .5, life: 'bird', chords: [[0, 2, 4], [3, 5, 7], [1, 3, 5], [2, 4, 6]]},
  fractal: {root: 48, scale: LYD, beat: .6, pad: .6, air: .2, water: 0, bell: 1, life: 'none', chords: [[0, 2, 4, 6], [1, 3, 5, 7], [4, 6, 8, 10], [2, 4, 6, 8]]},
  jungle: {root: 43, scale: MIX, beat: .9, pad: .7, air: .4, water: .7, bell: .6, life: 'bird', chords: [[0, 2, 4], [6, 8, 10], [3, 5, 7], [0, 4, 7]]},
  crystal: {root: 57, scale: LYD, beat: 1.7, pad: .8, air: .6, water: 0, bell: 1.1, life: 'none', chords: [[0, 4, 8], [1, 5, 8], [2, 6, 9], [4, 7, 11]]},
  fairytale: {root: 53, scale: MIX, beat: .85, pad: .7, air: .4, water: .5, bell: .7, life: 'bird', chords: [[0, 2, 4], [4, 6, 8], [5, 7, 9], [3, 5, 7]]},
  temple: {root: 41, scale: LYD, beat: 2, pad: 1.1, air: .5, water: 0, bell: .9, life: 'none', chords: [[0, 4, 7, 9], [1, 4, 8, 10], [3, 5, 9, 11], [2, 4, 7, 11]]},
};
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
export const noteOf = (r: RealmId, d: number, oct = 1) => { const t = TUNES[r], n = t.scale.length; return t.root + 12 * oct + t.scale[((d % n) + n) % n] + 12 * Math.floor(d / n); };
/** Builds one realm's sound into any audio context, live or offline. */
export class Score {
  out: GainNode; wet: GainNode; next = 0; step = 0; R; alive = true; private src: AudioScheduledSourceNode[] = [];
  constructor(public ctx: BaseAudioContext, dest: AudioNode, reverb: AudioNode, public realm: RealmId) {
    this.R = rng(realm.length * 131 + 9); this.out = ctx.createGain(); this.wet = ctx.createGain(); this.wet.gain.value = .6; this.out.connect(dest); this.out.connect(this.wet); this.wet.connect(reverb);
    this.next = ctx.currentTime + .1; const T = TUNES[realm]; this.bed(T.air * .05, 420, .5, .07); if (T.water) { this.bed(T.water * .045, 1500, .7, .31); this.bed(T.water * .02, 3600, 1.5, .53); }
  }
  private bed(g: number, f: number, q: number, lfo: number) { const c = this.ctx, n = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { last = last * .97 + (this.R() * 2 - 1) * .1; d[i] = last * 2; } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[d.length - 4000 + i] = d[d.length - 4000 + i] * (1 - k) + d[i] * k; } n.buffer = b; n.loop = true; n.loopStart = 4000 / c.sampleRate; const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q; const a = c.createGain(); a.gain.value = g * 3; const o = c.createOscillator(), og = c.createGain(); o.frequency.value = lfo; og.gain.value = g * 1.2; o.connect(og); og.connect(a.gain); n.connect(fl); fl.connect(a); a.connect(this.out); n.start(); o.start(); this.src.push(n, o); }
  tone(f: number, t: number, len: number, g: number, type: 'pad' | 'bell' | 'pluck' | 'bass', to: AudioNode = this.out) {
    const c = this.ctx, a = c.createGain(); a.connect(to); const stop = t + len + .1;
    if (type === 'pad') { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(300, t); fl.frequency.linearRampToValueAtTime(1100, t + len * .5); fl.frequency.linearRampToValueAtTime(300, t + len); fl.connect(a); for (const d of [-6, 0, 7]) { const o = c.createOscillator(); o.type = d ? 'sawtooth' : 'triangle'; o.frequency.value = f; o.detune.value = d; o.connect(fl); o.start(t); o.stop(stop); } a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + len * .4); a.gain.linearRampToValueAtTime(0, t + len); return; }
    const o = c.createOscillator(); o.frequency.value = f; o.connect(a); if (type === 'bell') { const m = c.createOscillator(), mg = c.createGain(); m.frequency.value = f * 2.756; mg.gain.setValueAtTime(f * 1.3, t); mg.gain.exponentialRampToValueAtTime(1, t + len * .5); m.connect(mg); mg.connect(o.frequency); m.start(t); m.stop(stop); } else o.type = 'triangle';
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + (type === 'bass' ? .4 : .012)); a.gain.exponentialRampToValueAtTime(.0001, t + len); o.start(t); o.stop(stop);
  }
  /** Writes music up to the given time. */
  fill(until: number) {
    const T = TUNES[this.realm], R = this.R; while (this.next < until) { const t = this.next, s = this.step, bar = Math.floor(s / 8), ch = T.chords[bar % T.chords.length];
      if (s % 8 === 0) { ch.forEach((d) => this.tone(hz(noteOf(this.realm, d, 1)), t, T.beat * 10, .018 * T.pad, 'pad')); this.tone(hz(noteOf(this.realm, ch[0], 0)), t, T.beat * 7, .10 * T.pad, 'bass'); }
      const arc = .5 + .5 * Math.sin(bar * .7); if (R() < .3 + .35 * arc) this.tone(hz(noteOf(this.realm, R.pick(ch) + (R() < .3 ? T.scale.length : 0), 2)), t + R.r(0, .04), 2.8, .035 * T.bell * R.r(.5, 1), R() < .55 ? 'bell' : 'pluck'); if (s % 4 === 2 && R() < .5) this.tone(hz(noteOf(this.realm, R.pick(ch) + 1, 2)), t + T.beat / 2, 2, .02, 'pluck');
      if (T.life !== 'none' && R() < .22) { const b = R.r(1700, 3600), n = T.life === 'bird' ? 3 + Math.floor(R() * 4) : 6; for (let i = 0; i < n; i++) this.tone(T.life === 'bird' ? b * (1 + .12 * Math.sin(i * 1.7)) : 4100, t + i * (T.life === 'bird' ? .12 : .06), .07, .005, 'pluck'); }
      this.step++; this.next += T.beat; }
  }
  stop(t: number) { this.alive = false; this.out.gain.setTargetAtTime(0, t, .6); setTimeout(() => { this.src.forEach((s) => { try { s.stop(); } catch { /* already stopped */ } }); this.out.disconnect(); this.wet.disconnect(); }, 3500); }
}
export function makeReverb(ctx: BaseAudioContext, len = 4) { const c = ctx.createConvolver(), n = Math.round(len * ctx.sampleRate), b = ctx.createBuffer(2, n, ctx.sampleRate), R = rng(4); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { l = l * .5 + (R() * 2 - 1) * .5; d[i] = l * Math.pow(1 - i / n, 3); } } c.buffer = b; return c; }
export class Sound {
  ctx: AudioContext | null = null; master!: GainNode; rev!: ConvolverNode; an!: AnalyserNode; score: Score | null = null; data!: any; volume = .7; bands = [0, 0, 0]; realm: RealmId = 'hub'; private spots: AudioNode[] = [];
  /** Must be called from a tap or key press. */
  start() { if (this.ctx) { void this.ctx.resume(); return; } try { const c = this.ctx = new AudioContext(); this.master = c.createGain(); this.master.gain.value = this.volume; const k = c.createDynamicsCompressor(); this.an = c.createAnalyser(); this.an.fftSize = 512; this.data = new Uint8Array(this.an.frequencyBinCount); this.master.connect(k); k.connect(this.an); this.an.connect(c.destination); this.rev = makeReverb(c); this.rev.connect(this.master); this.play(this.realm); } catch { this.ctx = null; } }
  play(r: RealmId, falls: {x: number; y: number; z: number}[] = []) { this.realm = r; if (!this.ctx) return; const t = this.ctx.currentTime; this.score?.stop(t); this.spots.forEach((s) => s.disconnect()); this.spots = []; this.score = new Score(this.ctx, this.master, this.rev, r); this.score.out.gain.setValueAtTime(0, t); this.score.out.gain.linearRampToValueAtTime(1, t + 3); falls.forEach((f) => this.spot(f)); }
  private panner(p: {x: number; y: number; z: number}, ref: number) { const n = this.ctx!.createPanner(); n.panningModel = 'HRTF'; n.distanceModel = 'inverse'; n.refDistance = ref; n.positionX.value = p.x; n.positionY.value = p.y; n.positionZ.value = p.z; n.connect(this.master); return n; }
  private spot(p: {x: number; y: number; z: number}) { const c = this.ctx!, n = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = b; n.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; const g = c.createGain(); g.gain.value = .22; n.connect(f); f.connect(g); g.connect(this.panner(p, 6)); n.start(); this.spots.push(g); }
  note(d: number, p?: {x: number; y: number; z: number}, g = .22) { if (!this.ctx || !this.score) return; const to = p ? this.panner(p, 5) : this.master; const t = this.ctx.currentTime + .01; this.score.tone(hz(noteOf(this.realm, d, 2)), t, 3, g, 'bell', to); this.score.tone(hz(noteOf(this.realm, d, 1)), t, 2, g * .5, 'pluck', to); }
  chime(up = true) { [0, 2, 4, 7].forEach((d, i) => setTimeout(() => this.note(up ? d : 7 - d, undefined, .1), i * 130)); }
  /** Smoothed loudness in three bands. The slow filter is part of the flash guard: nothing can pulse faster than about once a second. */
  update(dt: number, x: {x: number; y: number; z: number}, f: {x: number; z: number}) {
    if (!this.ctx || !this.score || this.ctx.state !== 'running') { this.bands = this.bands.map((b) => b * Math.exp(-dt)); return; } this.score.fill(this.ctx.currentTime + 1.2); this.an.getByteFrequencyData(this.data); const avg = (a: number, b: number) => { let s = 0; for (let i = a; i < b; i++) s += this.data[i]; return s / (b - a) / 255; }, v = [avg(0, 4), avg(4, 24), avg(24, 110) * 1.8]; this.bands = this.bands.map((b, i) => b + (Math.min(1, v[i]) - b) * (1 - Math.exp(-dt * 1.4)));
    const l = this.ctx.listener as any; if (l.positionX) { l.positionX.value = x.x; l.positionY.value = x.y; l.positionZ.value = x.z; l.forwardX.value = f.x; l.forwardY.value = 0; l.forwardZ.value = f.z; }
  }
  setVolume(v: number) { this.volume = v; if (this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, .1); }
  dispose() { this.score?.stop(this.ctx!.currentTime); void this.ctx?.close(); this.ctx = null; }
}
/** Renders a realm's soundscape to samples, for the packaged sound files. */
export async function renderScore(r: RealmId, seconds: number, rate = 44100) { const c = new OfflineAudioContext(2, seconds * rate, rate), m = c.createGain(), k = c.createDynamicsCompressor(); m.connect(k); k.connect(c.destination); m.gain.setValueAtTime(0, 0); m.gain.linearRampToValueAtTime(1.5, 2.5); m.gain.setValueAtTime(1.5, seconds - 4); m.gain.linearRampToValueAtTime(0, seconds); const v = makeReverb(c); v.connect(m); new Score(c, m, v, r).fill(seconds - 3); return c.startRendering(); }
