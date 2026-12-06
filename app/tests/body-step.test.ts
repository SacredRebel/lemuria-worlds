import {describe, expect, it} from 'vitest';
import {bodyStep, MAX_BODY_STEP, STALL_FRAME, STALL_STEP} from '../src/avatar-pack/body-step';
import {MAX_FRAME, MAX_STEP} from '../src/worlds/sanctuary/sanctuary-locomotion';

describe('rendered body step', () => {
  it('uses real time on slow frames instead of a 50 ms clamp', () => {
    expect(bodyStep(1 / 60)).toBeCloseTo(1 / 60);
    expect(bodyStep(0.45)).toBeCloseTo(0.45); // CPU-rendered CI frame: previously integrated as 0.05
    expect(bodyStep(1.2)).toBe(MAX_BODY_STEP);
  });
  it('treats long frames as stalls, like the locomotion integrator', () => {
    expect(bodyStep(STALL_FRAME + 0.1)).toBe(STALL_STEP);
    expect(STALL_FRAME).toBe(MAX_FRAME);
    expect(STALL_STEP).toBe(MAX_STEP);
  });
  it('ignores invalid deltas', () => {
    for (const d of [0, -1, NaN, Infinity]) expect(bodyStep(d)).toBe(0);
  });
  it('keeps the damped body within a few centimetres of a running explorer at 2 fps', () => {
    const run = 4.6, frame = 0.5, lambda = 12;
    let target = 0, body = 0;
    for (let i = 0; i < 20; i++) { target += run * frame; body += (target - body) * (1 - Math.exp(-lambda * bodyStep(frame))); }
    expect(target - body).toBeLessThan(0.1);
  });
});
