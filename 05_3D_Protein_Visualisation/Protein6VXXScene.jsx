import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';

const DEFAULT_CAM = new THREE.Vector3(0, 0.35, 4.4);
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);

export const SPIKE_6VXX_REGIONS = [
  {
    id: 'CR-04',
    label: 'CR-04 (Chain A, aa 780–825)',
    chain: 'A',
    startRes: 780,
    endRes: 825,
    range: '780–825',
    domain: 'S2 Fusion-Proximal Conserved Region',
    color: '#5EEAD4',
  },
  {
    id: 'RBD',
    label: 'RBD (Chain A, aa 319–541)',
    chain: 'A',
    startRes: 319,
    endRes: 541,
    range: '319–541',
    domain: 'Receptor-Binding Domain (Closed State)',
    color: '#2DD4BF',
  },
  {
    id: 'NTD',
    label: 'NTD (Chain B, aa 14–305)',
    chain: 'B',
    startRes: 14,
    endRes: 305,
    range: '14–305',
    domain: 'N-Terminal Domain',
    color: '#60A5FA',
  },
  {
    id: 'HR1',
    label: 'HR1 (Chain C, aa 912–984)',
    chain: 'C',
    startRes: 912,
    endRes: 984,
    range: '912–984',
    domain: 'Heptad Repeat 1 Central Helix',
    color: '#F87171',
  },
];

export const CHAIN_COLORS = {
  A: '#0D9488', // Deep Teal
  B: '#2563EB', // Cobalt Blue
  C: '#DC2626', // Terracotta Red
};

function bFactorColor(avgB) {
  if (avgB < 45) return '#0D9488';
  if (avgB < 65) return '#14B8A6';
  if (avgB < 85) return '#F59E0B';
  return '#EF4444';
}

/**
 * Splits a chain's CA atoms into contiguous modeled backbone segments
 * (breaking on missing disordered loops where resSeq jumps > 2).
 */
function buildChainSegments(atoms = []) {
  if (!atoms.length) return [];
  const segments = [];
  let current = [atoms[0]];

  for (let i = 1; i < atoms.length; i++) {
    if (atoms[i].r - atoms[i - 1].r > 2) {
      if (current.length >= 3) segments.push(current);
      current = [atoms[i]];
    } else {
      current.push(atoms[i]);
    }
  }
  if (current.length >= 3) segments.push(current);

  return segments.map((seg) => {
    const pts = seg.map((a) => new THREE.Vector3(a.p[0], a.p[1], a.p[2]));
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubularSegments = Math.min(220, Math.max(12, seg.length * 2));
    const geo = new THREE.TubeGeometry(curve, tubularSegments, 0.022, 6, false);
    const avgB = seg.reduce((s, a) => s + (a.b || 50), 0) / seg.length;
    return {
      geo,
      avgB,
      startRes: seg[0].r,
      endRes: seg[seg.length - 1].r,
    };
  });
}

function buildRegionHighlight(atoms = [], startRes, endRes) {
  const subset = atoms.filter((a) => a.r >= startRes && a.r <= endRes);
  if (subset.length < 3) return { geo: null, center: new THREE.Vector3(0, 0, 0) };

  const pts = subset.map((a) => new THREE.Vector3(a.p[0], a.p[1], a.p[2]));
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, Math.max(24, subset.length * 2), 0.036, 8, false);
  const center = new THREE.Vector3();
  pts.forEach((p) => center.add(p));
  center.divideScalar(pts.length);
  return { geo, center };
}

function GlycanInstancedNodes({ glycans = [] }) {
  const meshRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (!meshRef.current || !glycans.length) return;
    glycans.forEach((g, i) => {
      dummy.position.set(g.p[0], g.p[1], g.p[2]);
      dummy.scale.setScalar(0.028);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [glycans, dummy]);

  if (!glycans.length) return null;

  return (
    <instancedMesh ref={meshRef} args={[null, null, glycans.length]}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshStandardMaterial
        color="#5EEAD4"
        emissive="#087F73"
        emissiveIntensity={0.4}
        roughness={0.3}
      />
    </instancedMesh>
  );
}

export const Protein6VXXScene = forwardRef(function Protein6VXXScene(
  {
    showPolymer = true,
    showCarbohydrate = true,
    showDensity = false,
    qualityMode = false,
    showSymmetry = false,
    autoRotate = true,
    activeRegionId = 'CR-04',
    selectedChain = 'A',
    onSelectChain,
    onStructureLoaded,
  },
  ref
) {
  const controlsRef = useRef();
  const { camera } = useThree();
  const [pdbData, setPdbData] = useState(null);

  useEffect(() => {
    let active = true;
    fetch('/models/6vxx_structure.json')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setPdbData(data);
        onStructureLoaded?.(data);
      })
      .catch(() => {
        // Handled gracefully if offline/missing
      });
    return () => {
      active = false;
    };
  }, [onStructureLoaded]);

  const chainGeometries = useMemo(() => {
    if (!pdbData?.chains) return null;
    return {
      A: buildChainSegments(pdbData.chains.A),
      B: buildChainSegments(pdbData.chains.B),
      C: buildChainSegments(pdbData.chains.C),
    };
  }, [pdbData]);

  const activeRegion =
    SPIKE_6VXX_REGIONS.find((r) => r.id === activeRegionId) || SPIKE_6VXX_REGIONS[0];

  const regionHighlight = useMemo(() => {
    if (!pdbData?.chains) return { geo: null, center: new THREE.Vector3(0, 0, 0) };
    const chainAtoms = pdbData.chains[activeRegion.chain] || [];
    return buildRegionHighlight(chainAtoms, activeRegion.startRes, activeRegion.endRes);
  }, [pdbData, activeRegion]);

  useImperativeHandle(ref, () => ({
    zoomIn: () => {
      if (!controlsRef.current) return;
      camera.position.multiplyScalar(0.84);
      controlsRef.current.update();
    },
    zoomOut: () => {
      if (!controlsRef.current) return;
      camera.position.multiplyScalar(1.18);
      controlsRef.current.update();
    },
    resetView: () => {
      camera.position.copy(DEFAULT_CAM);
      if (controlsRef.current) {
        controlsRef.current.target.copy(DEFAULT_TARGET);
        controlsRef.current.update();
      }
    },
  }));

  return (
    <>
      <ambientLight intensity={0.82} color="#FFFFFF" />
      <directionalLight position={[5, 7, 6]} intensity={1.35} color="#FFFFFF" />
      <directionalLight position={[-5, -4, 4]} intensity={0.65} color="#BDE5DC" />
      <pointLight position={[0, 2.5, 3]} intensity={0.9} color="#5EEAD4" distance={12} />

      {/* Rotate trimer upright for clear anatomical Spike silhouette */}
      <group rotation={[-Math.PI / 2, 0, 0]}>
        {chainGeometries &&
          showPolymer &&
          (['A', 'B', 'C']).map((chainId) => {
            const isSelected = selectedChain === chainId;
            const segs = chainGeometries[chainId] || [];
            return (
              <group
                key={chainId}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectChain?.(chainId);
                }}
              >
                {segs.map((seg, idx) => {
                  const color = qualityMode ? bFactorColor(seg.avgB) : CHAIN_COLORS[chainId];
                  return (
                    <mesh key={`${chainId}-${idx}`} geometry={seg.geo}>
                      <meshPhysicalMaterial
                        color={color}
                        emissive={isSelected ? color : '#000000'}
                        emissiveIntensity={isSelected ? 0.22 : 0.04}
                        roughness={0.32}
                        metalness={0.05}
                        clearcoat={0.35}
                        transparent={!isSelected && selectedChain !== 'ALL'}
                        opacity={isSelected || selectedChain === 'ALL' ? 1 : 0.62}
                      />
                    </mesh>
                  );
                })}
              </group>
            );
          })}

        {/* Actual 6VXX Carbohydrate Glycan Shield Nodes */}
        {pdbData?.glycans && showCarbohydrate && (
          <GlycanInstancedNodes glycans={pdbData.glycans} />
        )}

        {/* Active Region Focus Highlighted Backbone & Marker */}
        {regionHighlight.geo && (
          <group>
            <mesh geometry={regionHighlight.geo}>
              <meshStandardMaterial
                color="#FFFFFF"
                emissive={activeRegion.color}
                emissiveIntensity={0.95}
                roughness={0.2}
              />
            </mesh>
            <mesh position={regionHighlight.center}>
              <sphereGeometry args={[0.085, 14, 14]} />
              <meshBasicMaterial color="#FFFFFF" transparent opacity={0.9} />
            </mesh>
            <Html distanceFactor={5.5} position={regionHighlight.center}>
              <div
                style={{
                  background: 'rgba(7, 91, 85, 0.94)',
                  color: '#FFFFFF',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                  border: '1px solid rgba(189, 229, 220, 0.45)',
                  pointerEvents: 'none',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                }}
              >
                {activeRegion.id} · Chain {activeRegion.chain} (aa {activeRegion.range})
              </div>
            </Html>
          </group>
        )}

        {/* Cryo-EM 2.80 Å Density Envelope */}
        {showDensity && (
          <mesh scale={[1.45, 1.45, 1.85]}>
            <icosahedronGeometry args={[1.05, 2]} />
            <meshBasicMaterial color="#5EEAD4" wireframe transparent opacity={0.2} />
          </mesh>
        )}

        {/* C3 Assembly Symmetry Axis */}
        {showSymmetry && (
          <group rotation={[Math.PI / 2, 0, 0]}>
            <mesh>
              <cylinderGeometry args={[0.014, 0.014, 3.6, 8]} />
              <meshBasicMaterial color="#F59E0B" transparent opacity={0.85} />
            </mesh>
            <mesh position={[0, -1.65, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[1.15, 0.012, 8, 48]} />
              <meshBasicMaterial color="#F59E0B" transparent opacity={0.65} />
            </mesh>
          </group>
        )}
      </group>

      <OrbitControls
        ref={controlsRef}
        enableZoom
        enablePan
        enableDamping
        dampingFactor={0.08}
        autoRotate={autoRotate}
        autoRotateSpeed={0.65}
        minDistance={2.2}
        maxDistance={9.5}
      />
    </>
  );
});
