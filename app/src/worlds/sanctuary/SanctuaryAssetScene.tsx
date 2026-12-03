import { Component, Suspense, useEffect, useMemo, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import { Group, Mesh, type BufferGeometry, type Material } from 'three';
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

function LocalModel({ kind, position, scale }: {
  kind: 'temple' | 'garden';
  position: [number, number, number];
  scale: number;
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
    return { root, owned };
  }, [scene]);
  useEffect(() => () => batch.owned.forEach(geometry => geometry.dispose()), [batch]);

  return <group position={position} scale={scale}><primitive object={batch.root} dispose={null} /></group>;
}

export function SanctuaryAssetScene() {
  return <>
    <AssetFallback fallback={<LemuriaSanctuary />}>
      <Suspense fallback={<LemuriaSanctuary />}>
        <LocalModel kind="temple" position={[0, 0, -4.8]} scale={2.2} />
      </Suspense>
    </AssetFallback>
    <AssetFallback fallback={null}>
      <Suspense fallback={null}>
        <LocalModel kind="garden" position={[-3.8, 0, 1.2]} scale={0.8} />
      </Suspense>
    </AssetFallback>
  </>;
}
