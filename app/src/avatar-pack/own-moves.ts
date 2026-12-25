// A partner's sealed model stands on the same skeleton as the others but has only its own few poses. Here it gets the moves every world
// asks a body for, from the captured clips the game already has (motion-kit.ts).
import type {GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {loadKitClips, type KitMove} from './motion-kit';

const MOVES: [string, KitMove][] = [['Idle', 'idle'], ['Walk', 'walk'], ['Run', 'run'], ['Wave', 'wave'], ['Dance', 'dance1'], ['Sit', 'sit'], ['Meditation', 'sit'], ['Speak', 'talk']];
/** Worn only in one of the map's poses there; everywhere else the body goes in the shirt, as on the map.
 *  Taken off, not hidden: the body is scaled to a person's height by its box, which counts hidden things too. */
const PUT_AWAY = ['Coat', 'Shoes2', 'Toy'];

export async function dressOwn(gltf: GLTF) {
  for (const n of PUT_AWAY) gltf.scene.getObjectByName(n)?.removeFromParent();
  const has = new Set(gltf.animations.map((c) => c.name.toLowerCase())), missing = MOVES.filter(([n]) => !has.has(n.toLowerCase()));
  try {
    const kit = await loadKitClips(clone(gltf.scene), 'masculine', [...new Set(missing.map(([, m]) => m))], gltf.scene);
    for (const [name, move] of missing) { const c = kit[move]?.clone(); if (c) { c.name = name; gltf.animations.push(c); } }
    const bow = gltf.animations.find((c) => c.name === 'bow')?.clone(); if (bow && !has.has('heartgreeting')) { bow.name = 'HeartGreeting'; gltf.animations.push(bow); }
  } catch (e) { console.warn('The own character keeps its simple walk.', e); }
}
