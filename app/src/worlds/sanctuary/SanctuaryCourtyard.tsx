import { useLayoutEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, InstancedMesh, Object3D, type Mesh } from 'three';
import { CourtyardLanterns } from './CourtyardDetails';
import { sanctuaryBasin } from './sanctuary-movement';

const paving = Array.from({ length: 48 }, (_, i) => ({
  x: ((i % 6) - 2.5) * 0.63,
  z: -6 + Math.floor(i / 6) * 0.97,
  shade: ['#c6a784', '#baa184', '#d7bf9b', '#b69b79'][i % 4],
}));
const plants = Array.from({ length: 96 }, (_, i) => {
  const angle = i * 2.399963;
  const distance = 8.8 + (i % 9) * 0.42;
  return {
    x: Math.cos(angle) * distance,
    z: Math.sin(angle) * distance,
    size: 0.3 + (i % 7) * 0.11,
    shade: ['#45654a', '#61805a', '#87945a', '#a6a373'][i % 4],
  };
});

export function SanctuaryCourtyard({ reducedMotion, natural = false }: { reducedMotion: boolean; /** CourtyardNature draws the stones, planting and water. */ natural?: boolean }) {
  const stones = useRef<InstancedMesh>(null);
  const greenery = useRef<InstancedMesh>(null);
  const ripple = useRef<Mesh>(null);
  useLayoutEffect(() => {
    const object = new Object3D();
    paving.forEach(({ x, z, shade }, i) => {
      object.position.set(x, 0.009, z);
      object.rotation.y = Math.sin(i * 2) * 0.025;
      object.scale.set(1, 1, 1);
      object.updateMatrix();
      stones.current?.setMatrixAt(i, object.matrix);
      stones.current?.setColorAt(i, new Color(shade));
    });
    plants.forEach(({ x, z, size, shade }, i) => {
      object.position.set(x, size * 0.5, z);
      object.rotation.y = i;
      object.scale.set(size * 0.7, size, size * 0.55);
      object.updateMatrix();
      greenery.current?.setMatrixAt(i, object.matrix);
      greenery.current?.setColorAt(i, new Color(shade));
    });
  }, []);
  useFrame(({ clock }) => {
    if (!ripple.current || reducedMotion) return;
    const pulse = 0.8 + Math.sin(clock.elapsedTime * 1.4) * 0.18;
    ripple.current.scale.set(pulse, pulse, 1);
  });

  return <>
    {!natural && <><instancedMesh ref={stones} args={[undefined, undefined, paving.length]}>
      <boxGeometry args={[0.6, 0.045, 0.93]} />
      <meshStandardMaterial roughness={0.94} />
    </instancedMesh>
    <instancedMesh ref={greenery} args={[undefined, undefined, plants.length]}>
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial roughness={0.95} flatShading />
    </instancedMesh></>}
    <group position={[sanctuaryBasin.x, 0, sanctuaryBasin.z]}>
      <mesh position={[0, 0.14, 0]}>
        <cylinderGeometry args={[1.05, 1.19, 0.28, 40]} />
        <meshStandardMaterial color="#9d8268" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.31, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.94, 0.115, 8, 40]} />
        <meshStandardMaterial color="#d6b88d" roughness={0.85} />
      </mesh>
      {!natural && <mesh position={[0, 0.29, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.9, 40]} />
        <meshStandardMaterial color="#3e8e82" roughness={0.24} metalness={0.18} />
      </mesh>}
      {!natural && <mesh ref={ripple} position={[0, 0.294, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.52, 0.54, 40]} />
        <meshBasicMaterial color="#9dc9b7" transparent opacity={0.65} />
      </mesh>}
    </group>
    {natural ? <CourtyardLanterns /> : [-1, 1].map(side => [-2.2, 1.2].map(z =>
      <group key={side + ':' + z} position={[side * 2.3, 0, z]}>
        <mesh position={[0, 0.23, 0]}>
          <cylinderGeometry args={[0.13, 0.21, 0.46, 8]} />
          <meshStandardMaterial color="#9b8062" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.51, 0]}>
          <octahedronGeometry args={[0.15]} />
          <meshStandardMaterial color="#f2c477" emissive="#dc9135" emissiveIntensity={0.7} roughness={0.42} />
        </mesh>
      </group>,
    ))}
  </>;
}
