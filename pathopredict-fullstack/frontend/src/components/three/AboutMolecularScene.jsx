import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { usePrefersReducedMotion, useWindowPointer } from './useSceneMotion';

const BASE_PAIR_COLORS = [
  ['#087F73', '#5EEAD4'],
  ['#075B55', '#2DD4BF'],
  ['#0D9488', '#99F6E4'],
  ['#119B89', '#BDE5DC'],
];

/**
 * Realistic 3D DNA double-helix with smooth sugar-phosphate TubeGeometry backbones,
 * phosphate nodes, and two-tone nucleotide base-pair rungs with hydrogen-bond nodes.
 */
function DnaDoubleHelix({
  position = [0, 0, 0],
  rotation = [0.22, 0, -0.34],
  scale = 1,
  pairCount = 22,
  radius = 0.56,
  height = 5.4,
  turns = 2.1,
  speed = 0.24,
  phase = 0,
  reducedMotion = false,
}) {
  const groupRef = useRef();

  const { strandAGeo, strandBGeo, pairs } = useMemo(() => {
    const ptsA = [];
    const ptsB = [];
    const pairItems = [];
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i < pairCount; i++) {
      const t = i / (pairCount - 1);
      const y = (t - 0.5) * height;
      const angle = t * Math.PI * 2 * turns;

      const xA = Math.cos(angle) * radius;
      const zA = Math.sin(angle) * radius;
      const xB = -xA;
      const zB = -zA;

      const pA = new THREE.Vector3(xA, y, zA);
      const pB = new THREE.Vector3(xB, y, zB);
      ptsA.push(pA);
      ptsB.push(pB);

      const dir = pB.clone().sub(pA);
      const dist = dir.length();
      const normDir = dir.clone().normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(up, normDir);

      // Asymmetric purine/pyrimidine split for biological realism
      const split = i % 2 === 0 ? 0.56 : 0.44;
      const lenA = dist * split - 0.04;
      const lenB = dist * (1 - split) - 0.04;

      const midA = pA.clone().addScaledVector(normDir, lenA * 0.5);
      const midB = pB.clone().addScaledVector(normDir, -lenB * 0.5);
      const hBondPos = pA.clone().addScaledVector(normDir, dist * split);

      const [colorA, colorB] = BASE_PAIR_COLORS[i % BASE_PAIR_COLORS.length];

      pairItems.push({
        pA,
        pB,
        midA,
        midB,
        lenA,
        lenB,
        hBondPos,
        quat,
        colorA,
        colorB,
      });
    }

    const curveA = new THREE.CatmullRomCurve3(ptsA);
    const curveB = new THREE.CatmullRomCurve3(ptsB);

    return {
      strandAGeo: new THREE.TubeGeometry(curveA, 96, 0.052, 12, false),
      strandBGeo: new THREE.TubeGeometry(curveB, 96, 0.052, 12, false),
      pairs: pairItems,
    };
  }, [pairCount, radius, height, turns]);

  useFrame((state) => {
    if (!groupRef.current || reducedMotion) return;
    const t = state.clock.elapsedTime + phase;
    groupRef.current.rotation.y = t * speed;
    groupRef.current.position.y = position[1] + Math.sin(t * 0.5) * 0.14;
  });

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group ref={groupRef}>
        {/* Sugar-Phosphate Backbones */}
        <mesh geometry={strandAGeo}>
          <meshPhysicalMaterial
            color="#075B55"
            emissive="#05443F"
            emissiveIntensity={0.22}
            roughness={0.24}
            clearcoat={0.6}
            clearcoatRoughness={0.2}
          />
        </mesh>
        <mesh geometry={strandBGeo}>
          <meshPhysicalMaterial
            color="#0D9488"
            emissive="#087F73"
            emissiveIntensity={0.24}
            roughness={0.24}
            clearcoat={0.6}
            clearcoatRoughness={0.2}
          />
        </mesh>

        {/* Phosphate Backbone Nodes & Nucleotide Base Pairs */}
        {pairs.map((pair, idx) => (
          <group key={`bp-${idx}`}>
            {/* Backbone Phosphate Spheres */}
            <mesh position={pair.pA}>
              <sphereGeometry args={[0.082, 12, 12]} />
              <meshPhysicalMaterial
                color="#14B8A6"
                emissive="#087F73"
                emissiveIntensity={0.25}
                roughness={0.22}
                clearcoat={0.5}
              />
            </mesh>
            <mesh position={pair.pB}>
              <sphereGeometry args={[0.082, 12, 12]} />
              <meshPhysicalMaterial
                color="#2DD4BF"
                emissive="#0D9488"
                emissiveIntensity={0.25}
                roughness={0.22}
                clearcoat={0.5}
              />
            </mesh>

            {/* Purine / Pyrimidine Base Stems */}
            <mesh position={pair.midA} quaternion={pair.quat}>
              <cylinderGeometry args={[0.028, 0.032, pair.lenA, 8]} />
              <meshStandardMaterial color={pair.colorA} roughness={0.32} />
            </mesh>
            <mesh position={pair.midB} quaternion={pair.quat}>
              <cylinderGeometry args={[0.028, 0.032, pair.lenB, 8]} />
              <meshStandardMaterial color={pair.colorB} roughness={0.32} />
            </mesh>

            {/* Hydrogen Bond Junction Node */}
            <mesh position={pair.hBondPos}>
              <sphereGeometry args={[0.044, 10, 10]} />
              <meshStandardMaterial
                color="#EAF5F1"
                emissive="#5EEAD4"
                emissiveIntensity={0.45}
                roughness={0.2}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/**
 * Floating 3D single-stranded RNA structure with ribose-phosphate backbone
 * and protruding unpaired nucleotide bases.
 */
function RnaSingleStrand({
  position = [0, 0, 0],
  rotation = [0.2, 0.4, 0.1],
  scale = 1,
  phase = 0,
  reducedMotion = false,
}) {
  const groupRef = useRef();

  const { backboneGeo, nucleotides } = useMemo(() => {
    const pts = [];
    const nodeItems = [];
    const count = 18;
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const angle = t * Math.PI * 2.4;
      const x = Math.sin(angle) * 0.52 + (t - 0.5) * 1.4;
      const y = (t - 0.5) * 2.2 + Math.cos(angle * 0.8) * 0.18;
      const z = Math.cos(angle) * 0.48;
      pts.push(new THREE.Vector3(x, y, z));
    }

    const curve = new THREE.CatmullRomCurve3(pts);

    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const p = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      // Protrude base outward perpendicular to backbone tangent
      const radial = new THREE.Vector3(Math.cos(t * 9.5), 0.25, Math.sin(t * 9.5))
        .cross(tangent)
        .normalize();
      if (radial.lengthSq() < 0.01) radial.set(1, 0, 0);

      const baseLen = 0.22;
      const stemMid = p.clone().addScaledVector(radial, baseLen * 0.5);
      const baseTip = p.clone().addScaledVector(radial, baseLen);
      const quat = new THREE.Quaternion().setFromUnitVectors(up, radial);
      const color = BASE_PAIR_COLORS[i % BASE_PAIR_COLORS.length][i % 2];

      nodeItems.push({ p, stemMid, baseTip, quat, baseLen, color });
    }

    return {
      backboneGeo: new THREE.TubeGeometry(curve, 72, 0.042, 10, false),
      nucleotides: nodeItems,
    };
  }, []);

  useFrame((state) => {
    if (!groupRef.current || reducedMotion) return;
    const t = state.clock.elapsedTime + phase;
    groupRef.current.rotation.y = rotation[1] + t * 0.2;
    groupRef.current.rotation.x = rotation[0] + Math.sin(t * 0.35) * 0.16;
    groupRef.current.position.y = position[1] + Math.sin(t * 0.58) * 0.18;
    groupRef.current.position.x = position[0] + Math.cos(t * 0.32) * 0.12;
  });

  return (
    <group ref={groupRef} position={position} rotation={rotation} scale={scale}>
      <mesh geometry={backboneGeo}>
        <meshPhysicalMaterial
          color="#14B8A6"
          emissive="#087F73"
          emissiveIntensity={0.22}
          roughness={0.25}
          clearcoat={0.55}
        />
      </mesh>
      {nucleotides.map((nuc, idx) => (
        <group key={`rna-${idx}`}>
          <mesh position={nuc.p}>
            <sphereGeometry args={[0.066, 10, 10]} />
            <meshStandardMaterial color="#075B55" roughness={0.28} />
          </mesh>
          <mesh position={nuc.stemMid} quaternion={nuc.quat}>
            <cylinderGeometry args={[0.022, 0.024, nuc.baseLen, 7]} />
            <meshStandardMaterial color="#99F6E4" roughness={0.35} />
          </mesh>
          <mesh position={nuc.baseTip}>
            <sphereGeometry args={[0.056, 10, 10]} />
            <meshPhysicalMaterial
              color={nuc.color}
              emissive="#0D9488"
              emissiveIntensity={0.2}
              roughness={0.24}
              clearcoat={0.4}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Floating hexagonal molecular ring node (nucleotide ring motif) with atomic vertices.
 */
function NucleotideRingNode({
  position = [0, 0, 0],
  scale = 1,
  phase = 0,
  reducedMotion = false,
}) {
  const ref = useRef();

  const vertices = useMemo(() => {
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      pts.push([Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0]);
    }
    return pts;
  }, []);

  useFrame((state) => {
    if (!ref.current || reducedMotion) return;
    const t = state.clock.elapsedTime + phase;
    ref.current.rotation.x = t * 0.28;
    ref.current.rotation.y = t * 0.35;
    ref.current.position.y = position[1] + Math.sin(t * 0.6) * 0.15;
  });

  return (
    <group ref={ref} position={position} scale={scale}>
      <mesh>
        <torusGeometry args={[0.24, 0.018, 8, 6]} />
        <meshStandardMaterial color="#0D9488" roughness={0.3} transparent opacity={0.78} />
      </mesh>
      {vertices.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <sphereGeometry args={[0.042, 10, 10]} />
          <meshStandardMaterial
            color={idx % 2 === 0 ? '#075B55' : '#2DD4BF'}
            roughness={0.25}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * GPU-efficient instanced molecular motes spanning the full About section.
 */
function InstancedMolecularParticles({ count = 110, reducedMotion = false }) {
  const meshRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    const items = [];
    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 19.31) * 43758.5453;
      const s2 = Math.sin(i * 53.17) * 43758.5453;
      const s3 = Math.sin(i * 91.73) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const r2 = s2 - Math.floor(s2);
      const r3 = s3 - Math.floor(s3);

      items.push({
        x: (r1 - 0.5) * 14,
        y: (r2 - 0.5) * 7.8,
        z: -4.2 + r3 * 5.8,
        size: 0.018 + (i % 4) * 0.009,
        speed: 0.22 + (i % 6) * 0.06,
        phase: i * 0.51,
      });
    }
    return items;
  }, [count]);

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = reducedMotion ? 0 : state.clock.elapsedTime;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      dummy.position.set(
        p.x + Math.sin(t * p.speed + p.phase) * 0.2,
        p.y + Math.cos(t * p.speed * 0.85 + p.phase) * 0.2,
        p.z
      );
      dummy.scale.setScalar(p.size);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshStandardMaterial
        color="#14B8A6"
        emissive="#5EEAD4"
        emissiveIntensity={0.3}
        transparent
        opacity={0.42}
        roughness={0.3}
      />
    </instancedMesh>
  );
}

export function AboutMolecularScene() {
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
      <ambientLight intensity={0.85} color="#FFFFFF" />
      <directionalLight position={[5, 7, 6]} intensity={1.25} color="#FFFFFF" />
      <directionalLight position={[-5, -3, 4]} intensity={0.65} color="#BDE5DC" />
      <pointLight position={[-3, 2, 3]} intensity={1.1} color="#5EEAD4" distance={14} />

      <group ref={rigRef}>
        {/* Primary DNA Double-Helix floating in the left/midground space */}
        <DnaDoubleHelix
          position={[-2.55 * spreadX, 0.05, 0.45]}
          rotation={[0.2, 0, -0.34]}
          scale={1.06}
          pairCount={22}
          speed={0.24}
          phase={0}
          reducedMotion={reducedMotion}
        />

        {/* Secondary Deeper DNA Helix spanning across the background */}
        <DnaDoubleHelix
          position={[3.85 * spreadX, -0.8, -2.5]}
          rotation={[-0.25, 0.4, 0.48]}
          scale={0.72}
          pairCount={16}
          speed={0.18}
          phase={2.2}
          reducedMotion={reducedMotion}
        />

        {/* Floating RNA Single-Strand Structures */}
        <RnaSingleStrand
          position={[-0.65 * spreadX, -1.35, -0.55]}
          rotation={[0.25, 0.4, 0.35]}
          scale={0.95}
          phase={0.8}
          reducedMotion={reducedMotion}
        />
        <RnaSingleStrand
          position={[2.9 * spreadX, 1.85, -1.85]}
          rotation={[-0.2, -0.5, -0.4]}
          scale={0.78}
          phase={3.4}
          reducedMotion={reducedMotion}
        />

        {/* Floating Nucleotide Ring Nodes */}
        <NucleotideRingNode
          position={[-4.2 * spreadX, 1.9, -0.8]}
          scale={1.05}
          phase={0.5}
          reducedMotion={reducedMotion}
        />
        <NucleotideRingNode
          position={[0.3 * spreadX, 1.85, -1.4]}
          scale={0.88}
          phase={1.9}
          reducedMotion={reducedMotion}
        />
        <NucleotideRingNode
          position={[-1.45 * spreadX, 2.15, -1.2]}
          scale={0.72}
          phase={3.1}
          reducedMotion={reducedMotion}
        />
        <NucleotideRingNode
          position={[4.6 * spreadX, 0.25, -1.6]}
          scale={0.9}
          phase={4.4}
          reducedMotion={reducedMotion}
        />

        {/* Instanced Molecular Particles */}
        <InstancedMolecularParticles count={115} reducedMotion={reducedMotion} />
      </group>
    </>
  );
}
