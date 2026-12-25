import {afterEach, expect, it, vi} from 'vitest';
import {AnimationClip, Box3, BoxGeometry, Group, Mesh, Vector3} from 'three';
import type {GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {dressOwn} from '../src/avatar-pack/own-moves';

afterEach(() => vi.unstubAllGlobals());
// The body is scaled to a person's height by its box, and a box counts hidden things too.
it('what is only for the map\'s poses does not make the walking body smaller', async () => {
  vi.stubGlobal('fetch', async () => new Response('', {status: 404})); vi.spyOn(console, 'warn').mockImplementation(() => {});
  const scene = new Group(), body = new Mesh(new BoxGeometry(.5, 1.8, .3)), toy = new Mesh(new BoxGeometry(.2, 6, .2)); toy.name = 'Toy'; scene.add(body, toy);
  const gltf = {scene, animations: [new AnimationClip('bow', 1, [])]} as unknown as GLTF;
  await dressOwn(gltf);
  expect(new Box3().setFromObject(scene).getSize(new Vector3()).y).toBeCloseTo(1.8);
  expect(gltf.animations.map((c) => c.name)).toContain('bow'); // no captured clips on the line: the body stays, with the poses it came with
});
