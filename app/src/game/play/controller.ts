// The play mode's per-frame controller. It reuses the Sanctuary's own locomotion (stepLocomotion, planPath,
// steer) and collision, so walking, running and the guide behave exactly as in the existing village; it only adds
// a camera that orbits, camera-relative movement and a pause gate. No React, no three.js: tested in Node.
import type {Point, SanctuaryManifest} from '../../worlds/sanctuary/sanctuary';
import {planPath, restingLocomotion, steer, stepLocomotion, type Gait, type Locomotion} from '../../worlds/sanctuary/sanctuary-locomotion';
import {cameraRelative, type PlayInput} from './input';

export const LOOK_SPEED = 2.2;           // rad/s at full stick or key
export const ZOOM_MIN = 4, ZOOM_MAX = 11, ZOOM_SPEED = 6; // metres from the explorer; m/s
export const LOOK_TOTAL_FOR_TUTORIAL = Math.PI / 2;

export class PlayController {
  loco: Locomotion;
  yaw: number;
  zoom = 7;
  paused = false;
  guide: Point[] = [];
  /** Total camera turn so far (radians), for the "look around" objective. */
  looked = 0;
  /** Seconds spent running, for the "run" objective. */
  ranSeconds = 0;
  /** Active play time (not paused), seconds. */
  playSeconds = 0;

  constructor(readonly m: SanctuaryManifest, start: Point, yaw = 0) {
    this.loco = restingLocomotion(start);
    this.yaw = yaw;
  }

  get position() { return this.loco.position; }
  get gait(): Gait { return this.loco.gait; }
  get guiding() { return this.guide.length > 0; }

  /** Turns the camera by a drag or scroll (radians), outside the frame loop. */
  turn(radians: number) {
    if (this.paused || !Number.isFinite(radians)) return;
    this.yaw = wrap(this.yaw + radians);
    this.looked += Math.abs(radians);
  }
  zoomBy(metres: number) { if (Number.isFinite(metres)) this.zoom = clamp(this.zoom + metres, ZOOM_MIN, ZOOM_MAX); }

  /** Advances one frame of dt seconds. Returns true when the explorer moved or changed gait. */
  tick(dt: number, input: PlayInput, cameraSpeed = 1, invert = false): boolean {
    if (this.paused || !(dt > 0)) return false;
    const t = Math.min(dt, 2.5);
    this.playSeconds += Math.min(t, 0.25);
    if (input.look) this.turn((invert ? -1 : 1) * input.look * LOOK_SPEED * cameraSpeed * Math.min(t, 0.1));
    if (input.zoom) this.zoomBy(input.zoom * ZOOM_SPEED * Math.min(t, 0.1));
    let move = {x: input.x, z: input.z}, run = input.run;
    if (move.x || move.z) { this.guide = []; move = cameraRelative(move.x, move.z, this.yaw); }
    else if (this.guide.length) { const g = steer(this.loco.position, this.guide); this.guide = g.path; move = g.input; }
    const before = this.loco;
    this.loco = stepLocomotion(this.m, before, {x: move.x, z: move.z, run}, t);
    if (this.loco.gait === 'run') this.ranSeconds += Math.min(t, 0.25);
    return this.loco.position !== before.position || this.loco.gait !== before.gait;
  }

  /** Walks to a target along the village paths. False when there is no clear route from here. */
  guideTo(target: Point): boolean {
    if (this.paused) return false;
    this.guide = planPath(this.m, this.loco.position, target);
    return this.guide.length > 0;
  }
  stopGuide() { this.guide = []; }

  /** Places the explorer (load, save point, unstuck), at rest. */
  place(p: Point, yaw = this.yaw) { this.loco = restingLocomotion({x: p.x, z: p.z}); this.yaw = wrap(yaw); this.guide = []; }

  setPaused(v: boolean) {
    this.paused = v;
    if (v) { this.guide = []; this.loco = restingLocomotion(this.loco.position); }
  }
}

const wrap = (a: number) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Camera placement for a third-person orbit: behind the explorer at `yaw`, higher as it zooms out. */
export function orbitCamera(p: Point, yaw: number, zoom: number) {
  return {x: p.x + Math.sin(yaw) * zoom, y: 1.6 + zoom * 0.62, z: p.z + Math.cos(yaw) * zoom};
}
