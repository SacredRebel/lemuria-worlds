import { Component, Suspense, useEffect, useMemo, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import { Group, Mesh, type BufferGeometry, type Material } from 'three';
import { BedPlants, turned } from './CourtyardDetails';
import type { Placed } from './courtyard-land';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LemuriaSanctuary } from './LemuriaSanctuary';

class AssetFallback extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

// The model's ring is sixteen flat blocks with gaps, and its bed plants are plain octahedra.
const REPLACED = { temple: /^(Ring.lintel|Gold.trim)/, garden: /^(Stem|Leaf)/ };
const crown: Record<string, readonly (readonly [number, number])[]> = {
  'Pale stone': [[1, 1.94], [1.29, 1.94], [1.29, 1.99], [1.31, 2], [1.31, 2.1], [1.35, 2.115], [1.35, 2.135], [0.96, 2.135], [0.96, 2.115], [1, 2.1], [1, 1.94]],
  Brass: [[1.33, 2.135], [1.33, 2.17], [0.98, 2.17], [0.98, 2.135]],
};
const bedPlants: Placed[] = [-0.94, 0, 0.94].flatMap((x, row) => [0, 1, 2, 3, 4].flatMap(n => [-0.16, 0.16].map((dx, k) => ({
  x: -3.8 + 0.8 * (x + dx), y: 0.225, z: 1.2 + 0.8 * (n * 0.45 - 0.9 + dx * 0.6), s: 0.3 + ((row + n * 2 + k) % 4) * 0.05, turn: row + n * 2.1 + k, tone: ((row + n) * 0.37 + k * 0.2) % 1,
}))));

function LocalModel({ kind, position, scale, natural }: {
  kind: 'temple' | 'garden';
  position: [number, number, number];
  scale: number;
  natural: boolean;
}) {
  const { scene } = useGLTF('/assets/lemuria/' + kind + '-v1.glb');
  const batch = useMemo(() => {
    // The two procedural GLBs contain compatible static meshes. Bake their
    // transforms so each natural material can be drawn in one call.
    scene.updateMatrixWorld(true);
    const materials = new Map<Material, BufferGeometry[]>();
    const root = new Group();
    const owned: BufferGeometry[] = [];
    scene.traverse(object => {
      if (!(object instanceof Mesh) || Array.isArray(object.material)) return;
      if (natural && REPLACED[kind].test(object.name)) return;
      const geometry = object.geometry.clone().applyMatrix4(object.matrixWorld);
      const group = materials.get(object.material) ?? [];
      group.push(geometry);
      materials.set(object.material, group);
    });
    for (const [material, pieces] of materials) {
      const geometry = mergeGeometries(pieces);
      if (geometry) {
        root.add(new Mesh(geometry, material));
        owned.push(geometry);
        pieces.forEach(piece => piece.dispose());
      } else {
        for (const piece of pieces) root.add(new Mesh(piece, material));
        owned.push(...pieces);
      }
    }
    if (natural && kind === 'temple') for (const material of materials.keys()) {
      const profile = crown[material.name];
      if (!profile) continue;
      const geometry = turned(profile, 72);
      root.add(new Mesh(geometry, material));
      owned.push(geometry);
    }
    return { root, owned };
  }, [scene, kind, natural]);
  useEffect(() => () => batch.owned.forEach(geometry => geometry.dispose()), [batch]);

  return <group position={position} scale={scale}><primitive object={batch.root} dispose={null} /></group>;
}

export function SanctuaryAssetScene({ natural = false }: { /** The full landscape: closed pavilion ring and leafy beds. */ natural?: boolean }) {
  return <>
    <AssetFallback fallback={<LemuriaSanctuary />}>
      <Suspense fallback={<LemuriaSanctuary />}>
        <LocalModel kind="temple" position={[0, 0, -4.8]} scale={2.2} natural={natural} />
      </Suspense>
    </AssetFallback>
    <AssetFallback fallback={null}>
      <Suspense fallback={null}>
        <LocalModel kind="garden" position={[-3.8, 0, 1.2]} scale={0.8} natural={natural} />
        {natural && <BedPlants items={bedPlants} />}
      </Suspense>
    </AssetFallback>
  </>;
}
