// How a world joins the movement of the game: one call, and whoever walks there walks, runs, sprints, jumps, lands, climbs, swims and
// is seen by the camera exactly as in every other world. A world never copies this file, it calls it: what gets better in the
// movement kit is better in every world the same day. docs/NEW-WORLD.md shows it step by step.
//   const walk = joinWorld({ world: 'tea-garden', floor: (x, z, y) => height });       that is all a world must know
//   each frame:  walk.step(hands, dt)                                                  hands: what keys, thumb and controller say
// Plain numbers and no browser, so a test walks through a world the same way a player does.
import { carried, createCamera, createClimber, createMover, createPerson, heard, LIBRARY, markClimb, ownMove, place, Robe, stand, stepCamera, stepPerson } from '../movement/index.mjs';
import { hasBones, namesOf } from './names.mjs';

/** What every world shares and none can give another meaning: the steps, stops, turns, jumps, falls, climbs and strokes. */
const SHARED = /^(idle|stroll|walk|jog|run|sprint|crouch|stop|turn|jump|land|fall|climb|vault|swim|dive)([A-Z-]|$)/;
/** Checks the name of a move that belongs to one world. Returns what is wrong in plain words, or null. */
export function ownNameWrong(world, name) {
  const [w, n, more] = String(name).split('/'); if (!world) return 'Say which world this is: joinWorld({ world: \'my-world\', … }).';
  if (w !== world || !n || more !== undefined || !/^[a-z0-9-]+$/i.test(n)) return `"${name}" must be called "${world}/…", so that everybody sees whose move it is.`;
  if (SHARED.test(n)) return `"${n}" is a movement of the whole game and the same in every world. Give your move a name of its own, or improve the shared one in src/movement.`;
  return null;
}
const nobody = { x: 0, z: 0 }, LOST = 60;

/**
 * o.floor(x, z, fromY)     the height one stands on there; -Infinity where there is none. The only thing a world has to say.
 * o.walls(from, by)        how far a body really gets; left out: open land
 * o.water(x, z)            the height of open water, -Infinity where there is none
 * o.climb                  what may be climbed, as markClimb takes it. Only what is named here.
 * o.clear(from, to)        how much of the way is free for the camera, 0 to 1
 * o.figure                 whom to move, a three.js group with its feet at 0 and looking along +z. Left out: the world draws the player itself from walk.mover.
 * o.sex, o.names           whose recorded moves; { 'their bone': 'our bone' } for a skeleton in an unknown language
 * o.pose(walk, dt)         for a figure without a person's skeleton: it poses itself; walk.robe says how cloth, lean and steps go
 * o.moves                  moves of this world: { 'tea-garden/bow': { seconds, pose(t), loop, feet } }
 * o.hear(what, foot)       steps, jumps, landings, for sound and dust
 * o.at                     { x, y, z, yaw } where one begins
 * o.place                  more that the kit's place knows (glide, step, edge)
 * o.person                 more for createPerson: get, base; classic only for a world whose people keep older steps, which its record must say
 */
export function joinWorld(o) {
  if (typeof o?.floor !== 'function') throw Error('A world has to say how high its floor is: joinWorld({ floor: (x, z, fromY) => height }).');
  const wrong = Object.keys(o.moves ?? {}).map(n => ownNameWrong(o.world, n)).find(Boolean); if (wrong) throw Error(wrong);
  const at = { x: 0, z: 0, yaw: 0, ...o.at }, marks = o.climb?.length ? (o.climb[0].tx !== undefined || o.climb[0].nx !== undefined ? o.climb : markClimb(o.climb)) : undefined;
  const world = { ground: o.floor, ...(o.walls && { move: o.walls }), ...(o.water && { water: o.water }), ...(marks && { climb: marks }), ...(o.clear && { clear: o.clear }), ...o.place };
  const first = at.y ?? o.floor(at.x, at.z, 1e4), mover = createMover(at.x, first > -Infinity ? first : 0, at.z, at.yaw), camera = createCamera(at.yaw - Math.PI); let climber = createClimber(), person = null, robe = null, held = null, missing = [], tongue = null; const safe = { x: mover.x, y: mover.y, z: mover.z, yaw: mover.yaw }; let calm = 0;
  if (o.figure) {
    if (hasBones(o.figure)) {
      const n = namesOf(o.figure, o.names); missing = n.missing; tongue = n.tongue;
      if (!missing.length) person = createPerson(o.figure, { ...o.person, sex: o.sex ?? 'masculine', rename: n.rename });
      else console.warn(`The figure of ${o.world ?? 'this world'} cannot walk with its skeleton yet. Bones without a name: ${missing.join(', ')}. Say which ones they are with names: { 'their name': 'our name' }.`);
    }
    if (person) { mover.scale = person.scale; for (const [n, m] of Object.entries(o.moves ?? {})) ownMove(person, n, m); } else robe = new Robe();
  }
  const walk = {
    world, mover, camera, person, robe, /** Bones the figure still has to name; empty when all is well. */ missing, /** The language its skeleton speaks. */ tongue,
    get climber() { return climber; },
    /** What the one button would do here now: { word } to show, or null. */ get offer() { return held ? null : climber.offer; },
    /** Puts the player somewhere. */
    go(x, z, yaw = mover.yaw, y) { const h = y ?? o.floor(x, z, 1e4); place(mover, x, h > -Infinity ? h : 0, z, yaw); climber = createClimber(); held = null; Object.assign(safe, { x, y: mover.y, z, yaw }); return walk; },
    /** Something else carries the player from now on (a horse, a wind, a train): where() says where each frame. Until release(). */
    carry(where) { held = where; return walk; },
    release() { held = null; climber = createClimber(); mover.mode = mover.y - o.floor(mover.x, mover.z, mover.y + .5) > .5 ? 'air' : 'ground'; return walk; },
    /** Plays a move while standing: one of the library or one of this world's own. False when there is no such move. */
    play(name, how) { if (!person || !(name in LIBRARY || name in (o.moves ?? {}) || name.startsWith('act-'))) return false; person.play(name, how); return true; },
    /** One frame. hands: { x, z, full, sprint, crouch, jump, action, hold, yaw, pitch, face, pace }. x and z point into the world; whatever is missing is not pressed. */
    step(h = nobody, dt = 0, view) {
      if (!(dt > 0)) dt = 0; const H = Number.isFinite(h.x) && Number.isFinite(h.z) ? h : { ...h, ...nobody };
      if (held) carried(mover, held(), dt);
      else {
        stepPerson(climber, mover, { x: H.x, z: H.z, run: !!(H.full ?? H.run), sprint: !!H.sprint, crouch: !!H.crouch, jump: !!H.jump, action: !!H.action, hold: !!H.hold, ...(H.face !== undefined && { face: H.face }), ...(H.look !== undefined && { look: H.look }), ...(H.pace && { pace: H.pace }) }, world, dt);
        // Nobody is lost: whoever falls out of the world, or whom a broken floor sends nowhere, stands again where they last stood well.
        if (!(mover.y > safe.y - LOST) || !Number.isFinite(mover.x + mover.z)) { place(mover, safe.x, safe.y, safe.z, safe.yaw); climber = createClimber(); mover.events.push('back'); }
        else if (mover.mode === 'ground' && (calm += dt) > .5) { calm = 0; if (o.floor(mover.x, mover.z, mover.y) > -Infinity) Object.assign(safe, { x: mover.x, y: mover.y, z: mover.z, yaw: mover.yaw }); }
      }
      if (H.yaw !== undefined) camera.yaw = H.yaw; if (H.pitch !== undefined) camera.pitch = H.pitch; if (o.camera !== false) stepCamera(camera, mover, world, dt, view);
      if (o.figure) {
        stand(o.figure, mover);
        if (person) { person.update(mover, dt, { ground: o.floor }, view?.detail); if (o.hear) heard(person.body, mover, o.hear); }
        else { robe.step({ x: mover.x, y: mover.y, z: mover.z, ry: mover.yaw, air: mover.mode === 'air' }, dt); o.pose?.(walk, dt); }
      }
      if (o.hear && !person) for (const e of mover.events) o.hear(e);
      return walk;
    },
  };
  return walk;
}
