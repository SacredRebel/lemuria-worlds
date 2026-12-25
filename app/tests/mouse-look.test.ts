import {expect, test} from 'vitest';
import {alongView, MAX_PITCH, MIN_PITCH, turn} from '../src/game/mouse-look';

const near = (a: {x: number; z: number}, x: number, z: number) => { expect(a.x).toBeCloseTo(x); expect(a.z).toBeCloseTo(z); };

test('mouse right looks right, mouse down looks down, and the neck has limits', () => {
  const g = {yaw: 0, pitch: 0}; turn(g, .5, .2);
  expect(g.yaw).toBeCloseTo(-.5); expect(g.pitch).toBeCloseTo(-.2);
  turn(g, 0, 9); expect(g.pitch).toBe(MIN_PITCH); turn(g, 0, -9); expect(g.pitch).toBe(MAX_PITCH);
});

test('forward goes where the view looks, whichever way that is', () => {
  near(alongView(0, -1, 0), 0, -1);                 // north
  near(alongView(0, -1, -Math.PI / 2), 1, 0);       // turned right: east
  near(alongView(0, -1, Math.PI), 0, 1);            // south
  near(alongView(1, 0, Math.PI), -1, 0);            // facing south, a step to the right goes west
});
