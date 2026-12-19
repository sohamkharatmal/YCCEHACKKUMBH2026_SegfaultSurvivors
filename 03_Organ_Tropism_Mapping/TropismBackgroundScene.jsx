import React, { useRef } from 'react';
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
 * Full-section 3D biological background for Organ Tropism Mapping:
 * floating spherical viruses, microscopic bacterial forms, and instanced
 * molecular particles across foreground, midground, and background depths.
 */
export function TropismBackgroundScene() {
  const rigRef = useRef();
  const reducedMotion = usePrefersReducedMotion();
  const pointerRef = useWindowPointer();
  const { viewport } = useThree();

  const spreadX = Math.min(1.15, Math.max(0.65, viewport.width / 10.5));

  useFrame(() => {
    if (!rigRef.current || reducedMotion) return;
    const targetX = pointerRef.current.x * 0.24;
    const targetY = pointerRef.current.y * 0.15;
    rigRef.current.position.x = THREE.MathUtils.lerp(rigRef.current.position.x, targetX, 0.04);
    rigRef.current.position.y = THREE.MathUtils.lerp(rigRef.current.position.y, targetY, 0.04);
  });

  return (
    <>
      <ambientLight intensity={0.72} color="#EAF5F1" />
      <directionalLight position={[5, 7, 5]} intensity={1.35} color="#FFFFFF" />
      <pointLight position={[-4, 2, 3]} intensity={1.55} color="#5EEAD4" distance={14} />
      <pointLight position={[4, -2, 3]} intensity={1.7} color="#BDE5DC" distance={14} />
      <spotLight position={[0, 6, -3]} intensity={1.25} angle={0.7} penumbra={1} color="#087F73" />

      <group ref={rigRef}>
        {/* Spherical Biological Structures across Depths */}
        <SpikeVirus
          position={[-4.5 * spreadX, 2.0, -0.8]}
          scale={0.92}
          color="#0B8A7E"
          emissive="#05443F"
          spikeColor="#BDE5DC"
          tipColor="#FFFFFF"
          spikeCount={24}
          speed={0.2}
          orbitRadius={0.22}
          phase={0.5}
          reducedMotion={reducedMotion}
        />
        <SpikeVirus
          position={[4.6 * spreadX, 1.85, -0.4]}
          scale={1.08}
          color="#14B8A6"
          emissive="#075B55"
          spikeColor="#EAF5F1"
          tipColor="#BDE5DC"
          spikeCount={26}
          speed={0.24}
          orbitRadius={0.2}
          phase={1.8}
          reducedMotion={reducedMotion}
        />
        <SpikeVirus
          position={[4.35 * spreadX, -2.05, 0.9]}
          scale={0.85}
          color="#075B55"
          emissive="#043A35"
          spikeColor="#5EEAD4"
          tipColor="#EAF5F1"
          spikeCount={22}
          speed={0.22}
          orbitRadius={0.18}
          phase={3.1}
          reducedMotion={reducedMotion}
        />
        <SpikeVirus
          position={[-3.85 * spreadX, -2.15, -1.8]}
          scale={0.75}
          color="#087F73"
          emissive="#05443F"
          spikeColor="#BDE5DC"
          tipColor="#FFFFFF"
          spikeCount={20}
          speed={0.18}
          orbitRadius={0.24}
          phase={4.4}
          reducedMotion={reducedMotion}
        />

        {/* Floating Microscopic Bacterial Forms */}
        <RodBacterium
          position={[-4.8 * spreadX, -0.25, -1.2]}
          rotation={[0.35, 0.4, 0.72]}
          scale={0.95}
          color="#0D9488"
          phase={0.9}
          reducedMotion={reducedMotion}
        />
        <CurvedBacterium
          position={[4.85 * spreadX, -0.15, -1.3]}
          rotation={[0.2, -0.45, 0.5]}
          scale={1.02}
          color="#14B8A6"
          phase={2.4}
          reducedMotion={reducedMotion}
        />
        <RodBacterium
          position={[0.8 * spreadX, 2.35, -2.6]}
          rotation={[-0.28, 0.55, -0.48]}
          scale={0.78}
          color="#087F73"
          phase={3.7}
          reducedMotion={reducedMotion}
        />

        {/* Instanced Molecular Particles */}
        <InstancedBioParticles count={125} reducedMotion={reducedMotion} />
      </group>
    </>
  );
}
