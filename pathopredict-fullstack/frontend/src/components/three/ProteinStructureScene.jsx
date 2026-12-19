import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { OrbitControls, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

function ProteinBackbone({ highlightIndex = 0 }) {
  const groupRef = useRef();

  const { tubeGeo, mutationSites } = useMemo(() => {
    const points = [];
    const total = 42;
    for (let i = 0; i < total; i++) {
      const t = (i / (total - 1)) * Math.PI * 4;
      const r = 0.85 + Math.sin(t * 1.4) * 0.32;
      const x = Math.cos(t) * r;
      const y = (i / (total - 1) - 0.5) * 2.5 + Math.sin(t * 2) * 0.18;
      const z = Math.sin(t) * r;
      points.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    const geo = new THREE.TubeGeometry(curve, 120, 0.065, 12, false);
    const sites = [points[9], points[18], points[26], points[34]];
    return { tubeGeo: geo, mutationSites: sites };
  }, []);

  useFrame((state) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = state.clock.elapsedTime * 0.35;
  });

  return (
    <group ref={groupRef}>
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color="#087F73"
          emissive="#119B89"
          emissiveIntensity={0.35}
          roughness={0.28}
          metalness={0.22}
        />
      </mesh>

      {mutationSites.map((pos, idx) => {
        const isActive = idx === highlightIndex;
        return (
          <group key={idx} position={pos}>
            <mesh>
              <sphereGeometry args={[isActive ? 0.17 : 0.11, 18, 18]} />
              <meshStandardMaterial
                color={isActive ? '#F7FAF8' : '#B8DDD2'}
                emissive={isActive ? '#34D399' : '#119B89'}
                emissiveIntensity={isActive ? 1.4 : 0.65}
                roughness={0.2}
              />
            </mesh>
            {isActive && (
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.28, 0.015, 8, 32]} />
                <meshBasicMaterial color="#B8DDD2" transparent opacity={0.8} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

export function ProteinStructureScene({ highlightIndex = 0 }) {
  return (
    <>
      <ambientLight intensity={0.55} color="#B8DDD2" />
      <directionalLight position={[3, 5, 4]} intensity={1.3} color="#F7FAF8" />
      <pointLight position={[-3, -2, 3]} intensity={1.6} color="#119B89" />
      <ProteinBackbone highlightIndex={highlightIndex} />
      <Sparkles count={24} scale={[3.4, 3.4, 3.4]} size={1.8} speed={0.3} color="#B8DDD2" />
      <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.5} />
    </>
  );
}
