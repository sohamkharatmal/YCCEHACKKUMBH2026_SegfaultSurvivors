import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF, Html } from '@react-three/drei';
import * as THREE from 'three';

const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 0.14, 5.35);
const DEFAULT_TARGET = new THREE.Vector3(0, 0.06, 0);

const ANATOMY_URLS = {
  skin: '/models/anatomy/VH_M_Skin.glb',
  brain: '/models/anatomy/Allen_M_Brain.glb',
  lungs: '/models/anatomy/VH_M_Lung.glb',
  liver: '/models/anatomy/VH_M_Liver.glb',
  smallIntestine: '/models/anatomy/VH_M_Small_Intestine.glb',
  largeIntestine: '/models/anatomy/SBU_M_Intestine_Large.glb',
  larynx: '/models/anatomy/VH_M_Larynx.glb',
  trachea: '/models/anatomy/VH_M_Trachea.glb',
  heart: '/models/anatomy/VH_M_Heart.glb',
  vasculature: '/models/anatomy/VH_M_Blood_Vasculature.glb',
};

// Label anchor coordinates in HuBMAP CCF meter space (before 1.85x group scale)
const ORGAN_LABEL_ANCHORS = {
  brain: [0.14, 0.85, 0.08],
  nasal: [0.14, 0.76, 0.11],
  lungs: [0.15, 0.56, 0.10],
  liver: [-0.14, 0.37, 0.11],
  gut: [0.15, 0.22, 0.13],
};

function createFresnelShellMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uRimColor: { value: new THREE.Color('#6EE7D8') },
      uCoreColor: { value: new THREE.Color('#075B55') },
      uRimPower: { value: 2.35 },
      uRimIntensity: { value: 0.9 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewPosition = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uRimColor;
      uniform vec3 uCoreColor;
      uniform float uRimPower;
      uniform float uRimIntensity;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      void main() {
        vec3 normal = normalize(vNormal);
        vec3 viewDir = normalize(vViewPosition);
        float ndotv = abs(dot(normal, viewDir));
        float rim = pow(1.0 - clamp(ndotv, 0.0, 1.0), uRimPower);
        vec3 color = mix(uCoreColor, uRimColor, rim);
        float alpha = clamp(0.025 + rim * uRimIntensity, 0.025, 0.80);
        gl_FragColor = vec4(color, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.NormalBlending,
  });
}

function extractMeshes(scene) {
  const list = [];
  scene.traverse((child) => {
    if (child.isMesh && child.geometry) {
      list.push(child.geometry);
    }
  });
  return list;
}

function VisibleHumanModel({
  organPredictions = [],
  selectedOrganId = 'nasal',
  hoveredOrganId,
  onSelectOrgan,
  onHoverOrgan,
  showLabels = true,
}) {
  const skinGltf = useGLTF(ANATOMY_URLS.skin);
  const brainGltf = useGLTF(ANATOMY_URLS.brain);
  const lungsGltf = useGLTF(ANATOMY_URLS.lungs);
  const liverGltf = useGLTF(ANATOMY_URLS.liver);
  const smallIntGltf = useGLTF(ANATOMY_URLS.smallIntestine);
  const largeIntGltf = useGLTF(ANATOMY_URLS.largeIntestine);
  const larynxGltf = useGLTF(ANATOMY_URLS.larynx);
  const tracheaGltf = useGLTF(ANATOMY_URLS.trachea);
  const heartGltf = useGLTF(ANATOMY_URLS.heart);
  const vascGltf = useGLTF(ANATOMY_URLS.vasculature);

  const fresnelMaterial = useMemo(() => createFresnelShellMaterial(), []);
  const organMaterialRefs = useRef({});

  useEffect(() => {
    return () => {
      fresnelMaterial.dispose();
      document.body.style.cursor = 'auto';
    };
  }, [fresnelMaterial]);

  const predictionById = useMemo(() => {
    const map = {};
    for (const p of organPredictions) {
      map[p.id] = p;
    }
    return map;
  }, [organPredictions]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    Object.entries(organMaterialRefs.current).forEach(([organId, mat]) => {
      if (!mat) return;
      const isSelected = organId === selectedOrganId;
      const isHovered = organId === hoveredOrganId;
      if (isSelected) {
        mat.emissiveIntensity = 0.72 + Math.sin(t * 3.0) * 0.22;
      } else if (isHovered) {
        mat.emissiveIntensity = 0.45;
      } else {
        mat.emissiveIntensity = 0.16;
      }
    });
  });

  const geometries = useMemo(
    () => ({
      skin: extractMeshes(skinGltf.scene),
      brain: extractMeshes(brainGltf.scene),
      lungs: extractMeshes(lungsGltf.scene),
      liver: extractMeshes(liverGltf.scene),
      gut: [...extractMeshes(smallIntGltf.scene), ...extractMeshes(largeIntGltf.scene)],
      nasalLarynx: extractMeshes(larynxGltf.scene),
      trachea: extractMeshes(tracheaGltf.scene),
      heart: extractMeshes(heartGltf.scene),
      vasculature: extractMeshes(vascGltf.scene),
    }),
    [
      skinGltf,
      brainGltf,
      lungsGltf,
      liverGltf,
      smallIntGltf,
      largeIntGltf,
      larynxGltf,
      tracheaGltf,
      heartGltf,
      vascGltf,
    ]
  );

  const getOrganMat = (organId) => {
    const pred = predictionById[organId];
    const color = pred?.riskColor || '#087F73';
    const emissive = pred?.emissiveColor || color;
    const isSelected = organId === selectedOrganId;
    const isHovered = organId === hoveredOrganId;
    return {
      color,
      emissive,
      emissiveIntensity: isSelected ? 0.72 : isHovered ? 0.45 : 0.16,
      roughness: 0.34,
      metalness: 0.06,
      clearcoat: 0.26,
      clearcoatRoughness: 0.32,
    };
  };

  const makeHandlers = (organId) => ({
    onClick: (e) => {
      e.stopPropagation();
      onSelectOrgan?.(organId);
    },
    onPointerOver: (e) => {
      e.stopPropagation();
      document.body.style.cursor = 'pointer';
      onHoverOrgan?.(organId);
    },
    onPointerOut: (e) => {
      e.stopPropagation();
      document.body.style.cursor = 'auto';
      onHoverOrgan?.(null);
    },
  });

  const selectedPred = predictionById[selectedOrganId];
  const selectedAnchor = ORGAN_LABEL_ANCHORS[selectedOrganId];

  const renderOrganGroup = (organId, geoList) => {
    const props = getOrganMat(organId);
    const handlers = makeHandlers(organId);
    return (
      <group key={organId} {...handlers}>
        {geoList.map((geo, idx) => (
          <mesh key={idx} geometry={geo} renderOrder={3}>
            <meshPhysicalMaterial
              ref={
                idx === 0
                  ? (el) => {
                      if (el) organMaterialRefs.current[organId] = el;
                    }
                  : undefined
              }
              {...props}
            />
          </mesh>
        ))}
      </group>
    );
  };

  // Nasal cavity / nasopharynx interactive overlay aligned between Allen_M_Brain and VH_M_Larynx
  const nasalProps = getOrganMat('nasal');
  const nasalHandlers = makeHandlers('nasal');

  return (
    <group scale={1.85} position={[0, 0.02, 0]}>
      {/* 1. Semi-transparent Visible Human Male Skin Shell (CC BY 4.0) */}
      {geometries.skin.map((geo, idx) => (
        <mesh key={`skin-${idx}`} geometry={geo} material={fresnelMaterial} renderOrder={5} />
      ))}

      {/* 2. Anatomical Context: Blood Vasculature, Heart & Trachea */}
      {geometries.vasculature.map((geo, idx) => (
        <mesh key={`vasc-${idx}`} geometry={geo} renderOrder={1}>
          <meshStandardMaterial
            color="#B93838"
            emissive="#7F1D1D"
            emissiveIntensity={0.35}
            roughness={0.4}
            transparent
            opacity={0.55}
          />
        </mesh>
      ))}
      {geometries.heart.map((geo, idx) => (
        <mesh key={`heart-${idx}`} geometry={geo} renderOrder={2}>
          <meshStandardMaterial
            color="#9F2B2B"
            emissive="#581C1C"
            emissiveIntensity={0.25}
            roughness={0.38}
            transparent
            opacity={0.72}
          />
        </mesh>
      ))}
      {geometries.trachea.map((geo, idx) => (
        <mesh key={`trachea-${idx}`} geometry={geo} renderOrder={2}>
          <meshStandardMaterial
            color="#CBD5E1"
            roughness={0.45}
            transparent
            opacity={0.55}
          />
        </mesh>
      ))}

      {/* 3. Selectable Target Organs (HuBMAP Visible Human Male GLBs) */}
      {renderOrganGroup('brain', geometries.brain)}
      {renderOrganGroup('lungs', geometries.lungs)}
      {renderOrganGroup('liver', geometries.liver)}
      {renderOrganGroup('gut', geometries.gut)}

      {/* 4. Nasal Region: VH_M_Larynx GLB + aligned Nasal Cavity / Nasopharynx overlay */}
      <group {...nasalHandlers}>
        {geometries.nasalLarynx.map((geo, idx) => (
          <mesh key={`larynx-${idx}`} geometry={geo} renderOrder={3}>
            <meshPhysicalMaterial {...nasalProps} />
          </mesh>
        ))}
        {/* Nasal cavity & nasopharynx bridge aligned between Brain (y=0.76) & Larynx (y=0.70) */}
        <mesh position={[0, 0.775, 0.088]} rotation={[0.35, 0, 0]} renderOrder={3}>
          <capsuleGeometry args={[0.017, 0.042, 10, 16]} />
          <meshPhysicalMaterial
            ref={(el) => {
              if (el) organMaterialRefs.current.nasal = el;
            }}
            {...nasalProps}
          />
        </mesh>
        <mesh position={[0, 0.742, 0.052]} rotation={[-0.2, 0, 0]} renderOrder={3}>
          <cylinderGeometry args={[0.014, 0.016, 0.068, 14]} />
          <meshPhysicalMaterial {...nasalProps} />
        </mesh>
      </group>

      {/* 5. Floating Callout for Selected Organ */}
      {showLabels && selectedPred && selectedAnchor && (
        <Html position={selectedAnchor} center distanceFactor={2.8} style={{ pointerEvents: 'none' }}>
          <div
            style={{
              background: 'rgba(10, 26, 25, 0.92)',
              backdropFilter: 'blur(8px)',
              border: `1.5px solid ${selectedPred.riskColor}`,
              borderRadius: '10px',
              padding: '5px 10px',
              color: '#FFFFFF',
              whiteSpace: 'nowrap',
              boxShadow: '0 8px 20px rgba(0, 0, 0, 0.42)',
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              fontFamily: 'Inter, system-ui, sans-serif',
            }}
          >
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: selectedPred.riskColor,
                boxShadow: `0 0 8px ${selectedPred.riskColor}`,
              }}
            />
            <span style={{ fontSize: '11px', fontWeight: 700 }}>{selectedPred.name}</span>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                fontFamily: 'JetBrains Mono, monospace',
                color: '#BDE5DC',
              }}
            >
              {selectedPred.score}%
            </span>
          </div>
        </Html>
      )}
    </group>
  );
}

export const AnatomicalOrganScene = forwardRef(function AnatomicalOrganScene(
  {
    organPredictions = [],
    selectedOrganId = 'nasal',
    onSelectOrgan,
    onHoverOrgan,
    showLabels = true,
  },
  ref
) {
  const controlsRef = useRef();
  const { camera } = useThree();
  const [hoveredOrganId, setHoveredOrganId] = useState(null);

  const handleHover = (id) => {
    setHoveredOrganId(id);
    onHoverOrgan?.(id);
  };

  useImperativeHandle(ref, () => ({
    zoomIn: () => {
      if (!controlsRef.current) return;
      const target = controlsRef.current.target;
      const dir = camera.position.clone().sub(target);
      const nextDist = Math.max(1.6, dir.length() * 0.8);
      dir.setLength(nextDist);
      camera.position.copy(target).add(dir);
      controlsRef.current.update();
    },
    zoomOut: () => {
      if (!controlsRef.current) return;
      const target = controlsRef.current.target;
      const dir = camera.position.clone().sub(target);
      const nextDist = Math.min(7.6, dir.length() * 1.25);
      dir.setLength(nextDist);
      camera.position.copy(target).add(dir);
      controlsRef.current.update();
    },
    resetView: () => {
      camera.position.copy(DEFAULT_CAMERA_POS);
      if (controlsRef.current) {
        controlsRef.current.target.copy(DEFAULT_TARGET);
        controlsRef.current.update();
      }
    },
  }));

  return (
    <>
      <ambientLight intensity={0.45} color="#EAF5F1" />
      <hemisphereLight args={['#FFFFFF', '#073B37', 0.45]} />
      <directionalLight position={[4, 5, 5]} intensity={1.65} color="#FFFFFF" />
      <directionalLight position={[-4, 2, 3]} intensity={0.85} color="#D1FAE5" />
      <directionalLight position={[0, 3, -5]} intensity={0.9} color="#6EE7D8" />

      <VisibleHumanModel
        organPredictions={organPredictions}
        selectedOrganId={selectedOrganId}
        hoveredOrganId={hoveredOrganId}
        onSelectOrgan={onSelectOrgan}
        onHoverOrgan={handleHover}
        showLabels={showLabels}
      />

      <OrbitControls
        ref={controlsRef}
        target={[DEFAULT_TARGET.x, DEFAULT_TARGET.y, DEFAULT_TARGET.z]}
        enableRotate
        enableZoom
        enablePan
        enableDamping
        dampingFactor={0.07}
        minDistance={1.6}
        maxDistance={7.6}
      />
    </>
  );
});

Object.values(ANATOMY_URLS).forEach((url) => useGLTF.preload(url));
