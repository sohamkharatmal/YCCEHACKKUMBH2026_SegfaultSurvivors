import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { usePrefersReducedMotion, useWindowPointer } from './useSceneMotion';
import {
  SpikeVirus,
  RodBacterium,
  CurvedBacterium,
  InstancedBioParticles,
} from './HeroAnatomyScene';

/**
 * Realistic floating 3D glycoprotein fold with primary folded polypeptide ribbon,
 * secondary structural loop, and receptor-binding domain nodes.
 */
function GlycoproteinFold3D({
  position = [0, 0, 0],
  rotation = [0.2, 0.3, -0.15],
  scale = 1,
  phase = 0,
  reducedMotion = false,
}) {
  const groupRef = useRef();

  const { primaryGeo, secondaryGeo, rbdNodes, bridges } = useMemo(() => {
    const pts1 = [];
    const total = 64;
    for (let i = 0; i < total; i++) {
      const t = (i / (total - 1)) * Math.PI * 4.5;
      const r = 0.78 + Math.sin(t * 1.5) * 0.34;
      const x = Math.cos(t) * r + Math.sin(t * 0.5) * 0.22;
      const y = (i / (total - 1) - 0.5) * 2.8 + Math.cos(t * 1.8) * 0.16;
      const z = Math.sin(t) * r;
      pts1.push(new THREE.Vector3(x, y, z));
    }
    const curve1 = new THREE.CatmullRomCurve3(pts1);
    const geo1 = new THREE.TubeGeometry(curve1, 140, 0.068, 14, false);

    // Secondary receptor-binding loop
    const pts2 = [];
    for (let i = 0; i < 32; i++) {
      const t = (i / 31) * Math.PI * 2.2;
      const r = 0.52 + Math.cos(t * 2) * 0.18;
      pts2.push(
        new THREE.Vector3(
          Math.sin(t) * r + 0.35,
          (i / 31 - 0.5) * 1.65 + 0.2,
          Math.cos(t) * r - 0.15
        )
      );
    }
    const curve2 = new THREE.CatmullRomCurve3(pts2);
    const geo2 = new THREE.TubeGeometry(curve2, 72, 0.046, 12, false);

    const nodes = [
      { pos: pts1[14], r: 0.13, color: '#5EEAD4', emissive: '#14B8A6' },
      { pos: pts1[28], r: 0.16, color: '#EAF5F1', emissive: '#5EEAD4' },
      { pos: pts1[42], r: 0.14, color: '#BDE5DC', emissive: '#0D9488' },
      { pos: pts2[16], r: 0.12, color: '#99F6E4', emissive: '#14B8A6' },
    ];

    const up = new THREE.Vector3(0, 1, 0);
    const bridgePairs = [
      [pts1[14], pts2[8]],
      [pts1[42], pts2[24]],
    ].map(([a, b]) => {
      const dir = b.clone().sub(a);
      const len = dir.length();
      const mid = a.clone().addScaledVector(dir, 0.5);
      const quat = new THREE.Quaternion().setFromUnitVectors(up, dir.normalize());
      return { mid, len, quat };
    });

    return { primaryGeo: geo1, secondaryGeo: geo2, rbdNodes: nodes, bridges: bridgePairs };
  }, []);

  useFrame((state) => {
    if (!groupRef.current || reducedMotion) return;
    const t = state.clock.elapsedTime + phase;
    groupRef.current.rotation.y = rotation[1] + t * 0.22;
    groupRef.current.rotation.x = rotation[0] + Math.sin(t * 0.35) * 0.12;
    groupRef.current.position.y = position[1] + Math.sin(t * 0.45) * 0.16;
  });

  return (
    <group ref={groupRef} position={position} rotation={rotation} scale={scale}>
      {/* Primary Folded Polypeptide Ribbon */}
      <mesh geometry={primaryGeo}>
        <meshPhysicalMaterial
          color="#0D9488"
          emissive="#075B55"
          emissiveIntensity={0.32}
          roughness={0.24}
          metalness={0.08}
          clearcoat={0.62}
          clearcoatRoughness={0.2}
        />
      </mesh>

      {/* Secondary Domain Loop */}
      <mesh geometry={secondaryGeo}>
        <meshPhysicalMaterial
          color="#5EEAD4"
          emissive="#087F73"
          emissiveIntensity={0.28}
          roughness={0.26}
          clearcoat={0.55}
        />
      </mesh>

      {/* Disulfide-Style Structural Bridges */}
      {bridges.map((b, i) => (
        <mesh key={`bridge-${i}`} position={b.mid} quaternion={b.quat}>
          <cylinderGeometry args={[0.018, 0.018, b.len, 8]} />
          <meshStandardMaterial color="#BDE5DC" emissive="#5EEAD4" emissiveIntensity={0.4} />
        </mesh>
      ))}

      {/* Highlighted Receptor-Binding Domain Nodes */}
      {rbdNodes.map((node, idx) => (
        <group key={`node-${idx}`} position={node.pos}>
          <mesh>
            <sphereGeometry args={[node.r, 16, 16]} />
            <meshPhysicalMaterial
              color={node.color}
              emissive={node.emissive}
              emissiveIntensity={0.55}
              roughness={0.2}
              clearcoat={0.5}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2.4, 0.3, 0]}>
            <torusGeometry args={[node.r * 1.55, 0.012, 8, 32]} />
            <meshBasicMaterial color="#BDE5DC" transparent opacity={0.45} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function MutationBackgroundScene() {
  const rigRef = useRef();
  const reducedMotion = usePrefersReducedMotion();
  const pointerRef = useWindowPointer();
  const { viewport } = useThree();

  const spreadX = Math.min(1.15, Math.max(0.65, viewport.width / 10.5));

  useFrame(() => {
    if (!rigRef.current || reducedMotion) return;
    const targetX = pointerRef.current.x * 0.25;
    const targetY = pointerRef.current.y * 0.16;
    rigRef.current.position.x = THREE.MathUtils.lerp(rigRef.current.position.x, targetX, 0.04);
    rigRef.current.position.y = THREE.MathUtils.lerp(rigRef.current.position.y, targetY, 0.04);
  });

  return (
    <>
      <ambientLight intensity={0.72} color="#EAF5F1" />
      <directionalLight position={[5, 7, 5]} intensity={1.4} color="#FFFFFF" />
      <pointLight position={[-4, 2, 3]} intensity={1.55} color="#5EEAD4" distance={14} />
      <pointLight position={[4, -2, 3]} intensity={1.75} color="#BDE5DC" distance={14} />
      <spotLight position={[0, 6, -3]} intensity={1.3} angle={0.7} penumbra={1} color="#087F73" />

      <group ref={rigRef}>
        {/* Floating 3D Glycoprotein Fold (Right-Midground Focal Structure) */}
        <GlycoproteinFold3D
          position={[3.45 * spreadX, 0.1, 0.35]}
          rotation={[0.22, 0.4, -0.18]}
          scale={1.08}
          phase={0.3}
          reducedMotion={reducedMotion}
        />

        {/* Secondary Deeper Glycoprotein Fold on Left Periphery */}
        <GlycoproteinFold3D
          position={[-4.2 * spreadX, -1.2, -2.4]}
          rotation={[-0.25, -0.5, 0.35]}
          scale={0.72}
          phase={2.5}
          reducedMotion={reducedMotion}
        />

        {/* Spherical Viruses with Spike Proteins across Depths */}
        <SpikeVirus
          position={[-3.35 * spreadX, 1.85, -0.6]}
          scale={0.95}
          color="#0B8A7E"
          emissive="#05443F"
          spikeColor="#BDE5DC"
          tipColor="#FFFFFF"
          spikeCount={26}
          speed={0.22}
          orbitRadius={0.2}
          phase={0.8}
          reducedMotion={reducedMotion}
        />
        <SpikeVirus
          position={[1.5 * spreadX, -2.05, 1.1]}
          scale={0.86}
          color="#14B8A6"
          emissive="#075B55"
          spikeColor="#EAF5F1"
          tipColor="#BDE5DC"
          spikeCount={24}
          speed={0.26}
          orbitRadius={0.18}
          phase={1.9}
          reducedMotion={reducedMotion}
        />
        <SpikeVirus
          position={[4.85 * spreadX, 2.0, -1.6]}
          scale={0.78}
          color="#075B55"
          emissive="#043A35"
          spikeColor="#5EEAD4"
          tipColor="#EAF5F1"
          spikeCount={22}
          speed={0.18}
          orbitRadius={0.22}
          phase={3.6}
          reducedMotion={reducedMotion}
        />

        {/* Floating Bacterial Structures */}
        <RodBacterium
          position={[4.6 * spreadX, -1.75, -0.5]}
          rotation={[0.4, 0.3, 0.75]}
          scale={1.0}
          color="#0D9488"
          phase={0.7}
          reducedMotion={reducedMotion}
        />
        <CurvedBacterium
          position={[-1.9 * spreadX, -2.15, -1.4]}
          rotation={[0.25, -0.4, 0.45]}
          scale={0.95}
          color="#14B8A6"
          phase={2.2}
          reducedMotion={reducedMotion}
        />
        <RodBacterium
          position={[0.6 * spreadX, 2.15, -2.3]}
          rotation={[-0.3, 0.6, -0.55]}
          scale={0.82}
          color="#087F73"
          phase={4.1}
          reducedMotion={reducedMotion}
        />

        {/* Instanced Microscopic Particles */}
        <InstancedBioParticles count={125} reducedMotion={reducedMotion} />
      </group>
    </>
  );
}
