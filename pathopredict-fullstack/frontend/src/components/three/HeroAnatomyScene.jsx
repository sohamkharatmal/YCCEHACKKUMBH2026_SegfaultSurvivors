import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { usePrefersReducedMotion, useWindowPointer } from './useSceneMotion';

/**
 * Generates evenly distributed unit vectors on a sphere using a Fibonacci lattice.
 */
function fibonacciSphereDirections(count) {
  const dirs = [];
  const phi = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / Math.max(1, count - 1)) * 2;
    const radius = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = phi * i;
    dirs.push(new THREE.Vector3(Math.cos(theta) * radius, y, Math.sin(theta) * radius));
  }
  return dirs;
}

/**
 * Realistic spherical virus with lipid envelope, membrane proteins, and trimeric spike glycoproteins.
 */
export function SpikeVirus({
  position = [0, 0, 0],
  scale = 1,
  color = '#0B8A7E',
  emissive = '#064E46',
  spikeColor = '#BDE5DC',
  tipColor = '#EAF5F1',
  spikeCount = 26,
  speed = 0.25,
  orbitRadius = 0.22,
  phase = 0,
  reducedMotion = false,
}) {
  const groupRef = useRef();

  const { spikes, studs } = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0);
    const spikeDirs = fibonacciSphereDirections(spikeCount);
    const spikeData = spikeDirs.map((dir) => ({
      pos: dir.clone().multiplyScalar(0.38),
      quat: new THREE.Quaternion().setFromUnitVectors(up, dir),
    }));

    const studDirs = fibonacciSphereDirections(Math.floor(spikeCount * 0.7));
    const studData = studDirs.map((dir) =>
      dir
        .clone()
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.35)
        .multiplyScalar(0.34)
    );

    return { spikes: spikeData, studs: studData };
  }, [spikeCount]);

  useFrame((state) => {
    if (!groupRef.current || reducedMotion) return;
    const t = state.clock.elapsedTime + phase;
    groupRef.current.rotation.y = t * speed;
    groupRef.current.rotation.x = Math.sin(t * speed * 0.7) * 0.32;
    groupRef.current.rotation.z = Math.cos(t * speed * 0.5) * 0.18;

    groupRef.current.position.x = position[0] + Math.cos(t * 0.35) * orbitRadius;
    groupRef.current.position.y = position[1] + Math.sin(t * 0.48) * (orbitRadius * 0.85);
    groupRef.current.position.z = position[2] + Math.sin(t * 0.28) * (orbitRadius * 0.5);
  });

  return (
    <group ref={groupRef} position={position} scale={scale}>
      {/* Lipid Envelope Core */}
      <mesh>
        <sphereGeometry args={[0.34, 32, 32]} />
        <meshPhysicalMaterial
          color={color}
          emissive={emissive}
          emissiveIntensity={0.35}
          roughness={0.32}
          metalness={0.08}
          clearcoat={0.55}
          clearcoatRoughness={0.28}
        />
      </mesh>

      {/* Subtle Membrane Protein Studs */}
      {studs.map((pos, idx) => (
        <mesh key={`stud-${idx}`} position={pos}>
          <sphereGeometry args={[0.026, 8, 8]} />
          <meshStandardMaterial
            color={spikeColor}
            emissive={color}
            emissiveIntensity={0.3}
            roughness={0.4}
          />
        </mesh>
      ))}

      {/* Trimeric Spike Glycoproteins */}
      {spikes.map((spike, idx) => (
        <group key={`spike-${idx}`} position={spike.pos} quaternion={spike.quat}>
          {/* Stalk */}
          <mesh position={[0, 0.035, 0]}>
            <cylinderGeometry args={[0.015, 0.024, 0.11, 7]} />
            <meshStandardMaterial
              color={spikeColor}
              emissive={emissive}
              emissiveIntensity={0.25}
              roughness={0.35}
            />
          </mesh>
          {/* Trimeric Receptor-Binding Crown (3-lobed head) */}
          <group position={[0, 0.1, 0]}>
            <mesh position={[0.022, 0.01, 0.012]}>
              <sphereGeometry args={[0.03, 10, 10]} />
              <meshPhysicalMaterial
                color={tipColor}
                emissive={spikeColor}
                emissiveIntensity={0.38}
                roughness={0.25}
                clearcoat={0.4}
              />
            </mesh>
            <mesh position={[-0.022, 0.01, 0.012]}>
              <sphereGeometry args={[0.03, 10, 10]} />
              <meshPhysicalMaterial
                color={tipColor}
                emissive={spikeColor}
                emissiveIntensity={0.38}
                roughness={0.25}
                clearcoat={0.4}
              />
            </mesh>
            <mesh position={[0, 0.015, -0.024]}>
              <sphereGeometry args={[0.03, 10, 10]} />
              <meshPhysicalMaterial
                color={tipColor}
                emissive={spikeColor}
                emissiveIntensity={0.38}
                roughness={0.25}
                clearcoat={0.4}
              />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

/**
 * Rod-shaped bacterium (bacillus) with capsule cell wall and undulating flagellum.
 */
export function RodBacterium({
  position = [0, 0, 0],
  rotation = [0.3, 0.4, 0.7],
  scale = 1,
  color = '#0D9488',
  emissive = '#075B55',
  phase = 0,
  reducedMotion = false,
}) {
  const groupRef = useRef();
  const flagellumRef = useRef();

  const flagellumGeo = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      pts.push(
        new THREE.Vector3(
          Math.sin(t * Math.PI * 3.2) * 0.08 * (0.4 + t),
          -0.36 - t * 0.58,
          Math.cos(t * Math.PI * 3.2) * 0.08 * (0.4 + t)
        )
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 24, 0.012, 8, false);
  }, []);

  useFrame((state) => {
    if (!groupRef.current || reducedMotion) return;
    const t = state.clock.elapsedTime + phase;
    groupRef.current.rotation.x = rotation[0] + Math.sin(t * 0.35) * 0.14;
    groupRef.current.rotation.y = rotation[1] + t * 0.18;
    groupRef.current.rotation.z = rotation[2] + Math.cos(t * 0.28) * 0.12;
    groupRef.current.position.y = position[1] + Math.sin(t * 0.55) * 0.18;
    groupRef.current.position.x = position[0] + Math.cos(t * 0.32) * 0.14;

    if (flagellumRef.current) {
      flagellumRef.current.rotation.y = t * 1.4;
    }
  });

  return (
    <group ref={groupRef} position={position} rotation={rotation} scale={scale}>
      {/* Cell Body */}
      <mesh>
        <capsuleGeometry args={[0.12, 0.46, 12, 24]} />
        <meshPhysicalMaterial
          color={color}
          emissive={emissive}
          emissiveIntensity={0.32}
          roughness={0.26}
          metalness={0.05}
          clearcoat={0.6}
          clearcoatRoughness={0.2}
          transparent
          opacity={0.94}
        />
      </mesh>
      {/* Subtle Inner Nucleoid Core */}
      <mesh scale={[0.55, 0.72, 0.55]}>
        <capsuleGeometry args={[0.1, 0.38, 8, 16]} />
        <meshStandardMaterial
          color="#5EEAD4"
          emissive="#14B8A6"
          emissiveIntensity={0.45}
          transparent
          opacity={0.48}
        />
      </mesh>
      {/* Flagellum */}
      <mesh ref={flagellumRef} geometry={flagellumGeo}>
        <meshStandardMaterial
          color="#BDE5DC"
          emissive="#5EEAD4"
          emissiveIntensity={0.35}
          roughness={0.3}
          transparent
          opacity={0.85}
        />
      </mesh>
    </group>
  );
}

/**
 * Curved bacterium (vibrio / spirillum) with curved tubular soma, rounded caps, and flagellum.
 */
export function CurvedBacterium({
  position = [0, 0, 0],
  rotation = [0.2, 0.5, -0.4],
  scale = 1,
  color = '#14B8A6',
  emissive = '#075B55',
  phase = 0,
  reducedMotion = false,
}) {
  const groupRef = useRef();

  const { bodyGeo, tailGeo, startCap, endCap } = useMemo(() => {
    const bodyPts = [
      new THREE.Vector3(-0.34, -0.14, 0.04),
      new THREE.Vector3(-0.12, 0.14, -0.05),
      new THREE.Vector3(0.16, 0.16, 0.06),
      new THREE.Vector3(0.36, -0.08, -0.03),
    ];
    const bodyCurve = new THREE.CatmullRomCurve3(bodyPts);
    const bodyGeometry = new THREE.TubeGeometry(bodyCurve, 28, 0.095, 16, false);

    const tailPts = [];
    const origin = bodyPts[3];
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      tailPts.push(
        new THREE.Vector3(
          origin.x + t * 0.48,
          origin.y - t * 0.18 + Math.sin(t * Math.PI * 2.5) * 0.07,
          origin.z + Math.cos(t * Math.PI * 2.5) * 0.07
        )
      );
    }
    const tailCurve = new THREE.CatmullRomCurve3(tailPts);
    const tailGeometry = new THREE.TubeGeometry(tailCurve, 20, 0.011, 8, false);

    return {
      bodyGeo: bodyGeometry,
      tailGeo: tailGeometry,
      startCap: bodyPts[0],
      endCap: bodyPts[3],
    };
  }, []);

  useFrame((state) => {
    if (!groupRef.current || reducedMotion) return;
    const t = state.clock.elapsedTime + phase;
    groupRef.current.rotation.y = rotation[1] + t * 0.22;
    groupRef.current.rotation.z = rotation[2] + Math.sin(t * 0.4) * 0.16;
    groupRef.current.position.x = position[0] + Math.sin(t * 0.36) * 0.2;
    groupRef.current.position.y = position[1] + Math.cos(t * 0.44) * 0.16;
  });

  return (
    <group ref={groupRef} position={position} rotation={rotation} scale={scale}>
      <mesh geometry={bodyGeo}>
        <meshPhysicalMaterial
          color={color}
          emissive={emissive}
          emissiveIntensity={0.35}
          roughness={0.28}
          clearcoat={0.55}
          clearcoatRoughness={0.22}
          transparent
          opacity={0.94}
        />
      </mesh>
      <mesh position={startCap}>
        <sphereGeometry args={[0.095, 14, 14]} />
        <meshPhysicalMaterial
          color={color}
          emissive={emissive}
          emissiveIntensity={0.35}
          roughness={0.28}
          clearcoat={0.55}
        />
      </mesh>
      <mesh position={endCap}>
        <sphereGeometry args={[0.095, 14, 14]} />
        <meshPhysicalMaterial
          color={color}
          emissive={emissive}
          emissiveIntensity={0.35}
          roughness={0.28}
          clearcoat={0.55}
        />
      </mesh>
      <mesh geometry={tailGeo}>
        <meshStandardMaterial
          color="#BDE5DC"
          emissive="#5EEAD4"
          emissiveIntensity={0.35}
          transparent
          opacity={0.82}
        />
      </mesh>
    </group>
  );
}

/**
 * Small floating molecular structure (bonded ligand / protein subunit).
 */
function MolecularCluster({
  position = [0, 0, 0],
  scale = 1,
  phase = 0,
  reducedMotion = false,
}) {
  const ref = useRef();

  const atoms = useMemo(
    () => [
      { pos: [0, 0, 0], r: 0.065, color: '#5EEAD4' },
      { pos: [0.16, 0.09, 0.04], r: 0.045, color: '#BDE5DC' },
      { pos: [-0.15, 0.11, -0.05], r: 0.045, color: '#EAF5F1' },
      { pos: [0.02, -0.17, 0.08], r: 0.048, color: '#14B8A6' },
      { pos: [-0.04, 0.03, -0.17], r: 0.042, color: '#BDE5DC' },
    ],
    []
  );

  const bonds = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0);
    return atoms.slice(1).map((atom) => {
      const vec = new THREE.Vector3(...atom.pos);
      const len = vec.length();
      const mid = vec.clone().multiplyScalar(0.5);
      const quat = new THREE.Quaternion().setFromUnitVectors(up, vec.clone().normalize());
      return { mid, len, quat };
    });
  }, [atoms]);

  useFrame((state) => {
    if (!ref.current || reducedMotion) return;
    const t = state.clock.elapsedTime + phase;
    ref.current.rotation.x = t * 0.25;
    ref.current.rotation.y = t * 0.32;
    ref.current.position.y = position[1] + Math.sin(t * 0.65) * 0.14;
  });

  return (
    <group ref={ref} position={position} scale={scale}>
      {atoms.map((atom, i) => (
        <mesh key={`atom-${i}`} position={atom.pos}>
          <sphereGeometry args={[atom.r, 12, 12]} />
          <meshStandardMaterial
            color={atom.color}
            emissive="#087F73"
            emissiveIntensity={0.4}
            roughness={0.25}
          />
        </mesh>
      ))}
      {bonds.map((b, i) => (
        <mesh key={`bond-${i}`} position={b.mid} quaternion={b.quat}>
          <cylinderGeometry args={[0.012, 0.012, b.len, 6]} />
          <meshStandardMaterial color="#EAF5F1" transparent opacity={0.65} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * GPU-efficient instanced microscopic particles spanning foreground, midground, and background.
 */
export function InstancedBioParticles({ count = 130, reducedMotion = false }) {
  const meshRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    const items = [];
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random distribution across full viewport depth
      const seed1 = Math.sin(i * 12.9898) * 43758.5453;
      const seed2 = Math.sin(i * 78.233) * 43758.5453;
      const seed3 = Math.sin(i * 37.719) * 43758.5453;
      const r1 = seed1 - Math.floor(seed1);
      const r2 = seed2 - Math.floor(seed2);
      const r3 = seed3 - Math.floor(seed3);

      items.push({
        x: (r1 - 0.5) * 14,
        y: (r2 - 0.5) * 7.5,
        z: -4.2 + r3 * 6.2,
        size: 0.016 + (i % 5) * 0.008,
        speed: 0.25 + (i % 7) * 0.07,
        phase: i * 0.43,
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
        p.x + Math.sin(t * p.speed + p.phase) * 0.22,
        p.y + Math.cos(t * p.speed * 0.8 + p.phase) * 0.22,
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
        color="#BDE5DC"
        emissive="#5EEAD4"
        emissiveIntensity={0.6}
        transparent
        opacity={0.55}
        roughness={0.3}
      />
    </instancedMesh>
  );
}

export function HeroAnatomyScene() {
  const rigRef = useRef();
  const reducedMotion = usePrefersReducedMotion();
  const pointerRef = useWindowPointer();
  const { viewport } = useThree();

  // Adapt horizontal spread slightly for narrower screens so organisms stay balanced
  const spreadX = Math.min(1.15, Math.max(0.65, viewport.width / 10.5));

  useFrame(() => {
    if (!rigRef.current || reducedMotion) return;
    const targetX = pointerRef.current.x * 0.28;
    const targetY = pointerRef.current.y * 0.18;
    rigRef.current.position.x = THREE.MathUtils.lerp(rigRef.current.position.x, targetX, 0.04);
    rigRef.current.position.y = THREE.MathUtils.lerp(rigRef.current.position.y, targetY, 0.04);
  });

  return (
    <>
      <ambientLight intensity={0.7} color="#EAF5F1" />
      <directionalLight position={[5, 7, 5]} intensity={1.4} color="#FFFFFF" />
      <pointLight position={[-4, 2, 3]} intensity={1.6} color="#5EEAD4" distance={14} />
      <pointLight position={[4, -2, 3]} intensity={1.8} color="#BDE5DC" distance={14} />
      <spotLight position={[0, 6, -3]} intensity={1.4} angle={0.7} penumbra={1} color="#087F73" />

      <group ref={rigRef}>
        {/* FOREGROUND & MIDGROUND VIRUSES (Denser on right, organic periphery on left) */}
        <SpikeVirus
          position={[3.15 * spreadX, 0.35, 0.85]}
          scale={1.45}
          color="#0B8A7E"
          emissive="#05443F"
          spikeColor="#BDE5DC"
          tipColor="#FFFFFF"
          spikeCount={30}
          speed={0.22}
          orbitRadius={0.2}
          phase={0.2}
          reducedMotion={reducedMotion}
        />
        <SpikeVirus
          position={[1.35 * spreadX, -1.55, 1.35]}
          scale={0.95}
          color="#14B8A6"
          emissive="#075B55"
          spikeColor="#EAF5F1"
          tipColor="#BDE5DC"
          spikeCount={24}
          speed={0.28}
          orbitRadius={0.18}
          phase={1.7}
          reducedMotion={reducedMotion}
        />
        <SpikeVirus
          position={[4.65 * spreadX, -1.35, -0.4]}
          scale={1.12}
          color="#075B55"
          emissive="#043A35"
          spikeColor="#5EEAD4"
          tipColor="#EAF5F1"
          spikeCount={26}
          speed={0.2}
          orbitRadius={0.24}
          phase={3.1}
          reducedMotion={reducedMotion}
        />
        {/* Background / Left-Depth Viruses */}
        <SpikeVirus
          position={[-3.45 * spreadX, 1.85, -1.8]}
          scale={0.88}
          color="#087F73"
          emissive="#05443F"
          spikeColor="#BDE5DC"
          tipColor="#EAF5F1"
          spikeCount={22}
          speed={0.19}
          orbitRadius={0.22}
          phase={2.4}
          reducedMotion={reducedMotion}
        />
        <SpikeVirus
          position={[-4.2 * spreadX, -1.6, -1.35]}
          scale={0.78}
          color="#0D9488"
          emissive="#075B55"
          spikeColor="#BDE5DC"
          tipColor="#FFFFFF"
          spikeCount={20}
          speed={0.24}
          orbitRadius={0.16}
          phase={4.2}
          reducedMotion={reducedMotion}
        />
        <SpikeVirus
          position={[0.45 * spreadX, 2.15, -2.5]}
          scale={0.7}
          color="#075B55"
          emissive="#043A35"
          spikeColor="#5EEAD4"
          tipColor="#BDE5DC"
          spikeCount={18}
          speed={0.16}
          orbitRadius={0.26}
          phase={5.0}
          reducedMotion={reducedMotion}
        />

        {/* ROD-SHAPED & CURVED BACTERIA */}
        <RodBacterium
          position={[1.75 * spreadX, 1.65, 0.35]}
          rotation={[0.4, 0.3, 0.85]}
          scale={1.08}
          color="#0D9488"
          phase={0.5}
          reducedMotion={reducedMotion}
        />
        <RodBacterium
          position={[-2.15 * spreadX, -2.05, -0.7]}
          rotation={[-0.3, 0.7, -0.65]}
          scale={0.85}
          color="#087F73"
          phase={2.1}
          reducedMotion={reducedMotion}
        />
        <CurvedBacterium
          position={[4.25 * spreadX, 1.6, -0.8]}
          rotation={[0.25, -0.4, 0.5]}
          scale={1.15}
          color="#14B8A6"
          phase={1.1}
          reducedMotion={reducedMotion}
        />
        <CurvedBacterium
          position={[-0.55 * spreadX, 1.55, -2.2]}
          rotation={[-0.2, 0.5, -0.35]}
          scale={0.82}
          color="#0D9488"
          phase={3.8}
          reducedMotion={reducedMotion}
        />

        {/* FLOATING MOLECULAR CLUSTERS */}
        <MolecularCluster
          position={[2.45 * spreadX, -0.45, 1.6]}
          scale={1.1}
          phase={0.4}
          reducedMotion={reducedMotion}
        />
        <MolecularCluster
          position={[-1.4 * spreadX, 0.4, -1.9]}
          scale={0.95}
          phase={2.3}
          reducedMotion={reducedMotion}
        />
        <MolecularCluster
          position={[0.65 * spreadX, -0.1, -1.4]}
          scale={0.85}
          phase={4.1}
          reducedMotion={reducedMotion}
        />

        {/* INSTANCED MICROSCOPIC PARTICLES */}
        <InstancedBioParticles count={135} reducedMotion={reducedMotion} />
      </group>
    </>
  );
}
