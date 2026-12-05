// Live HUD portrait of the actual traveler, rendered by the world's own renderer.
// The page keeps exactly one WebGL canvas: a small off-screen render target is drawn every couple of
// seconds from a camera in front of the traveler's face and handed to the HUD as an image URL.
import {useEffect, useMemo, useRef} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import * as THREE from 'three';

const SIZE = 128;
// Render targets receive linear colour; encode to sRGB like the visible canvas does.
const SRGB = Uint8Array.from({length: 256}, (_, i) => {
  const c = i / 255;
  return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055));
});
export const PLAYER_NODE = 'lemuria-player';

export function PortraitCapture({onImage, enabled, interval = 2}: {onImage: (url: string | null) => void; enabled: boolean; interval?: number}) {
  const {gl, scene} = useThree();
  const target = useMemo(() => new THREE.WebGLRenderTarget(SIZE, SIZE, {samples: 0}), []);
  const camera = useMemo(() => new THREE.PerspectiveCamera(28, 1, 0.05, 30), []);
  const last = useRef(-Infinity), busy = useRef(false), url = useRef<string | null>(null), alive = useRef(true);
  const temp = useMemo(() => ({box: new THREE.Box3(), pos: new THREE.Vector3(), dir: new THREE.Vector3(), head: new THREE.Vector3(), pixels: new Uint8Array(SIZE * SIZE * 4)}), []);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      target.dispose();
      if (url.current) URL.revokeObjectURL(url.current);
      url.current = null;
      onImage(null);
    };
    // onImage is a state setter owned by the HUD; the capture lives as long as the canvas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  useFrame(({clock}) => {
    if (!enabled || busy.current || gl.xr.isPresenting || clock.elapsedTime - last.current < interval) return;
    const player = scene.getObjectByName(PLAYER_NODE);
    if (!player) return;
    last.current = clock.elapsedTime;
    const {box, pos, dir, head, pixels} = temp;
    box.setFromObject(player);
    if (box.isEmpty()) return;
    const facing = player.children[0]?.children[0] ?? player;
    facing.getWorldPosition(pos);
    facing.getWorldDirection(dir);
    dir.y = 0;
    if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
    dir.normalize();
    head.set(pos.x, box.max.y - Math.min(0.16, (box.max.y - box.min.y) * 0.09), pos.z);
    camera.position.copy(head).addScaledVector(dir, 1.1).add(new THREE.Vector3(0, 0.06, 0));
    camera.lookAt(head);
    camera.updateMatrixWorld();
    const previous = gl.getRenderTarget();
    gl.setRenderTarget(target);
    gl.render(scene, camera);
    gl.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, pixels);
    gl.setRenderTarget(previous);
    const image = new ImageData(SIZE, SIZE);
    for (let y = 0; y < SIZE; y++) {
      const from = (SIZE - 1 - y) * SIZE * 4, to = y * SIZE * 4;
      for (let i = 0; i < SIZE * 4; i += 4) {
        image.data[to + i] = SRGB[pixels[from + i]];
        image.data[to + i + 1] = SRGB[pixels[from + i + 1]];
        image.data[to + i + 2] = SRGB[pixels[from + i + 2]];
        image.data[to + i + 3] = 255;
      }
    }
    busy.current = true;
    // Off-document 2D surface only; it never enters the page, so the world keeps one visible canvas.
    const surface = document.createElement('canvas');
    surface.width = SIZE; surface.height = SIZE;
    surface.getContext('2d')?.putImageData(image, 0, 0);
    surface.toBlob(blob => {
      busy.current = false;
      if (!blob || !alive.current) return;
      const next = URL.createObjectURL(blob);
      if (url.current) URL.revokeObjectURL(url.current);
      url.current = next;
      onImage(next);
    }, 'image/png');
  });
  return null;
}
