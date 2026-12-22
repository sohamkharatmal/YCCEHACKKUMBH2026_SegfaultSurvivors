import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Eye,
  EyeOff,
  Grid,
  ShieldCheck,
  Shapes,
  Download,
  Film,
  ExternalLink,
  List,
  Box,
  Play,
  Pause,
} from 'lucide-react';
import { Canvas3DWrapper } from '../three/Canvas3DWrapper';
import {
  Protein6VXXScene,
  SPIKE_6VXX_REGIONS,
  CHAIN_COLORS,
} from '../three/Protein6VXXScene';
import { HeroFallbackSVG } from '../three/HeroFallbackSVG';

const CARD_STYLE = {
  background: 'rgba(255, 255, 255, 0.95)',
  backdropFilter: 'blur(16px)',
  WebkitBackdropFilter: 'blur(16px)',
  borderRadius: '24px',
  border: '1px solid rgba(189, 229, 220, 0.45)',
  boxShadow: '0 22px 48px -18px rgba(4, 34, 30, 0.34)',
};

const SPIKE_6VXX_EXCERPT =
  'MFVFLVLLPLVSSQCVNLTTRTQLPPAYTNSFTRGVYYPDKVFRSSVLHSTQDLFLPFFSNVTWFHAIHVSGTNGTKRFDNPVLPFNDGVYFASTEKSNIIRGWIFGTTLDSKTQSLLIVNNATNVVIKVCEFQFCNDPFLGVYYHKNNKSWMESEFRVYSSANNCTFEYVSQPFLMDLEGKQGNFKNLREFVFKNIDGYFKIYSKHTPINLVRDLPQGFSALEPLVDLPIGINITRFQTLLALHRSYLTPGDSSSGWTAGAAAYYVGYLQPRTFLLKYNENGTITDAVDCALDPLSETKCTLKSFTVEKGIYQTSNFRVQPTESIVRFPNITNLCPFGEVFNATRFASVYAWNRKRISNCVADYSVLYNSASFSTFKCYGVSPTKLNDLCFTNVYADSFVIRGDEVRQIAPGQTGKIADYNYKLPDDFTGCVIAWNSNNLDSKVGGNYNYLYRLFRKSNLKPFERDISTEIYQAGSTPCNGVEGFNCYFPLQSYGFQPTNGVGYQPYRVVVLSFELLHAPATVCGPKKSTNLVKNKCVNF';

export function ProteinVisualisationView() {
  const sceneRef = useRef(null);
  const viewerRef = useRef(null);

  const [viewMode, setViewMode] = useState('3d'); // '1d' | '3d'
  const [selectedChain, setSelectedChain] = useState('ALL');
  const [activeRegionId, setActiveRegionId] = useState('CR-04');
  const [pdbStats, setPdbStats] = useState(null);
  const [showPolymer, setShowPolymer] = useState(true);
  const [showCarbohydrate, setShowCarbohydrate] = useState(true);
  const [showDensity, setShowDensity] = useState(false);
  const [qualityMode, setQualityMode] = useState(false);
  const [showSymmetry, setShowSymmetry] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [openTool, setOpenTool] = useState(null); // 'density' | 'quality' | 'symmetry' | null
  const [exportStatus, setExportStatus] = useState('');

  const activeRegion =
    SPIKE_6VXX_REGIONS.find((r) => r.id === activeRegionId) || SPIKE_6VXX_REGIONS[0];

  const handleSelectRegion = (region) => {
    setActiveRegionId(region.id);
    setSelectedChain(region.chain);
  };

  const handleExportModels = () => {
    const canvas = viewerRef.current?.querySelector('canvas');
    if (canvas) {
      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `6VXX_Spike_${activeRegion.id}_Chain${selectedChain}.png`;
      a.click();
      setExportStatus('Exported 6VXX 3D snapshot (PNG).');
      return;
    }

    const metadata = {
      pdbId: '6VXX',
      title: 'SARS-CoV-2 Spike Glycoprotein (Closed State)',
      resolution: '2.80 Å (Cryo-EM)',
      symmetry: 'C3',
      activeRegion,
      components: { polymer: showPolymer, carbohydrate: showCarbohydrate },
    };
    const blob = new Blob([JSON.stringify(metadata, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '6VXX_model_state.json';
    a.click();
    URL.revokeObjectURL(url);
    setExportStatus('Exported 6VXX model metadata (JSON).');
  };

  const handleExportAnimation = () => {
    const canvas = viewerRef.current?.querySelector('canvas');
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      handleExportModels();
      return;
    }

    setExportStatus('Recording 3-second turntable animation...');
    try {
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = '6VXX_turntable.webm';
        a.click();
        URL.revokeObjectURL(url);
        setExportStatus('Exported 6VXX turntable animation (WebM).');
      };
      recorder.start();
      setTimeout(() => {
        if (recorder.state !== 'inactive') recorder.stop();
      }, 3000);
    } catch {
      handleExportModels();
    }
  };

  return (
    <div style={{ display: 'grid', gap: '22px' }}>
      {/* Main Protein Sequence & Domain Visualization Card */}
      <div className="card-3d-pop" style={{ ...CARD_STYLE, padding: '26px 28px' }}>
        {/* Header Row */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '16px',
            marginBottom: '20px',
          }}
        >
          <div>
            <h2 className="font-display" style={{ fontSize: 'clamp(1.35rem, 2.3vw, 1.7rem)', fontWeight: 800, color: '#173C3A' }}>
              Protein Sequence &amp; Domain Visualization
            </h2>
            <p style={{ fontSize: '0.88rem', color: 'rgba(23, 60, 58, 0.72)', marginTop: '4px' }}>
              Verified 3D reference: <strong>RCSB PDB 6VXX</strong> (2.80 Å (Cryo-EM))
            </p>
          </div>

          {/* 1D Sequence | 3D (6VXX) Toggle */}
          <div
            style={{
              display: 'inline-flex',
              background: '#EAF5F1',
              borderRadius: '999px',
              padding: '4px',
              border: '1px solid rgba(8, 127, 115, 0.2)',
            }}
          >
            <button
              type="button"
              onClick={() => setViewMode('1d')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                border: 'none',
                borderRadius: '999px',
                padding: '8px 16px',
                fontSize: '0.84rem',
                fontWeight: 700,
                background: viewMode === '1d' ? '#075B55' : 'transparent',
                color: viewMode === '1d' ? '#FFFFFF' : '#173C3A',
                transition: 'all 0.2s ease',
              }}
            >
              <List size={15} />
              1D Sequence
            </button>
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                border: 'none',
                borderRadius: '999px',
                padding: '8px 16px',
                fontSize: '0.84rem',
                fontWeight: 700,
                background: viewMode === '3d' ? '#075B55' : 'transparent',
                color: viewMode === '3d' ? '#FFFFFF' : '#173C3A',
                transition: 'all 0.2s ease',
              }}
            >
              <Box size={15} />
              3D (6VXX)
            </button>
          </div>
        </div>

        {/* Interactive Body: 3D Viewer + Components Panel OR 1D Sequence Map */}
        {viewMode === '3d' ? (
          <div
            className="protein-6vxx-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1.45fr) minmax(280px, 340px)',
              gap: '18px',
              alignItems: 'stretch',
            }}
          >
            {/* Left: Interactive 3D Molecular Viewer */}
            <div
              ref={viewerRef}
              style={{
                position: 'relative',
                minHeight: '460px',
                borderRadius: '20px',
                overflow: 'hidden',
                background: 'radial-gradient(circle at 50% 45%, #073B37 0%, #04211F 100%)',
                border: '1px solid rgba(8, 127, 115, 0.28)',
              }}
            >
              {/* Top-Left Chain Selector */}
              <div
                style={{
                  position: 'absolute',
                  top: '14px',
                  left: '14px',
                  zIndex: 10,
                  display: 'flex',
                  gap: '6px',
                  flexWrap: 'wrap',
                }}
              >
                <button
                  type="button"
                  onClick={() => setSelectedChain('ALL')}
                  className="mono-tag"
                  style={{
                    padding: '5px 11px',
                    borderRadius: '999px',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    border: '1px solid rgba(189, 229, 220, 0.35)',
                    background: selectedChain === 'ALL' ? '#BDE5DC' : 'rgba(7, 91, 85, 0.82)',
                    color: selectedChain === 'ALL' ? '#075B55' : '#FFFFFF',
                  }}
                >
                  All Chains
                </button>
                {['A', 'B', 'C'].map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setSelectedChain(ch)}
                    className="mono-tag"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '5px 11px',
                      borderRadius: '999px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      border: '1px solid rgba(189, 229, 220, 0.3)',
                      background: selectedChain === ch ? '#BDE5DC' : 'rgba(7, 91, 85, 0.82)',
                      color: selectedChain === ch ? '#075B55' : '#FFFFFF',
                    }}
                  >
                    <span
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: CHAIN_COLORS[ch],
                      }}
                    />
                    Chain {ch}
                  </button>
                ))}
              </div>

              {/* Top-Right Camera Controls */}
              <div
                style={{
                  position: 'absolute',
                  top: '14px',
                  right: '14px',
                  zIndex: 10,
                  display: 'flex',
                  gap: '6px',
                  background: 'rgba(7, 91, 85, 0.82)',
                  backdropFilter: 'blur(10px)',
                  padding: '5px',
                  borderRadius: '12px',
                  border: '1px solid rgba(189, 229, 220, 0.25)',
                }}
              >
                <button type="button" onClick={() => sceneRef.current?.zoomIn()} title="Zoom In" style={iconBtn}>
                  <ZoomIn size={15} />
                </button>
                <button type="button" onClick={() => sceneRef.current?.zoomOut()} title="Zoom Out" style={iconBtn}>
                  <ZoomOut size={15} />
                </button>
                <button type="button" onClick={() => sceneRef.current?.resetView()} title="Reset Camera" style={iconBtn}>
                  <RotateCcw size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setAutoRotate((v) => !v)}
                  title={autoRotate ? 'Pause Rotation' : 'Auto-Rotate'}
                  style={{ ...iconBtn, background: autoRotate ? 'rgba(189, 229, 220, 0.22)' : 'transparent' }}
                >
                  {autoRotate ? <Pause size={15} /> : <Play size={15} />}
                </button>
              </div>

              <div style={{ width: '100%', height: '460px' }}>
                <Canvas3DWrapper
                  camera={{ position: [0, 0.5, 5.2], fov: 42 }}
                  fallback={<HeroFallbackSVG />}
                >
                  <Protein6VXXScene
                    ref={sceneRef}
                    showPolymer={showPolymer}
                    showCarbohydrate={showCarbohydrate}
                    showDensity={showDensity}
                    qualityMode={qualityMode}
                    showSymmetry={showSymmetry}
                    autoRotate={autoRotate}
                    activeRegionId={activeRegionId}
                    selectedChain={selectedChain}
                    onSelectChain={setSelectedChain}
                    onStructureLoaded={setPdbStats}
                  />
                </Canvas3DWrapper>
              </div>

              <div
                className="mono-tag"
                style={{
                  position: 'absolute',
                  bottom: '12px',
                  left: '14px',
                  fontSize: '0.72rem',
                  color: '#BDE5DC',
                  background: 'rgba(7, 91, 85, 0.78)',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  pointerEvents: 'none',
                }}
              >
                Drag to rotate · Scroll to zoom · Right-drag to pan
              </div>
            </div>

            {/* Right: Components & Structural Tools Panel */}
            <div
              style={{
                background: '#F4FAF8',
                border: '1px solid rgba(8, 127, 115, 0.18)',
                borderRadius: '20px',
                padding: '18px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="font-display" style={{ fontWeight: 700, fontSize: '0.98rem', color: '#173C3A' }}>
                  Components
                </span>
                <span className="mono-tag" style={{ fontSize: '0.74rem', color: '#087F73', fontWeight: 700 }}>
                  6VXX
                </span>
              </div>

              {/* Polymer & Carbohydrate Rows */}
              <div style={{ display: 'grid', gap: '8px' }}>
                <div style={componentRowStyle}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#173C3A' }}>Polymer</div>
                    <div style={{ fontSize: '0.74rem', color: 'rgba(23, 60, 58, 0.65)' }}>
                      Cartoon · {pdbStats ? `${pdbStats.totalCaAtoms.toLocaleString()} CA` : 'Chains A–C'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPolymer((v) => !v)}
                    aria-label="Toggle Polymer visibility"
                    style={visBtnStyle(showPolymer)}
                  >
                    {showPolymer ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>
                </div>

                <div style={componentRowStyle}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#173C3A' }}>Carbohydrate</div>
                    <div style={{ fontSize: '0.74rem', color: 'rgba(23, 60, 58, 0.65)' }}>
                      2 reprs · {pdbStats ? `${pdbStats.totalGlycanNodes} glycan nodes` : 'N-linked'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCarbohydrate((v) => !v)}
                    aria-label="Toggle Carbohydrate visibility"
                    style={visBtnStyle(showCarbohydrate)}
                  >
                    {showCarbohydrate ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>
                </div>
              </div>

              <div style={{ height: '1px', background: 'rgba(8, 127, 115, 0.14)' }} />

              {/* Structural Tool Buttons */}
              <div style={{ display: 'grid', gap: '7px' }}>
                <ToolRow
                  icon={Grid}
                  label="Density"
                  active={showDensity}
                  onClick={() => {
                    setShowDensity((v) => !v);
                    setOpenTool(openTool === 'density' ? null : 'density');
                  }}
                />
                {openTool === 'density' && (
                  <div style={toolDetailBox}>
                    Cryo-EM 2.80 Å map envelope {showDensity ? 'enabled' : 'hidden'} on 3D viewer.
                  </div>
                )}

                <ToolRow
                  icon={ShieldCheck}
                  label="Quality Assessment"
                  active={qualityMode}
                  onClick={() => {
                    setQualityMode((v) => !v);
                    setOpenTool(openTool === 'quality' ? null : 'quality');
                  }}
                />
                {openTool === 'quality' && (
                  <div style={toolDetailBox}>
                    Resolution: 2.80 Å · Cryo-EM · Modeled residues 27–1147 · Quality coloring{' '}
                    {qualityMode ? 'active' : 'off'}.
                  </div>
                )}

                <ToolRow
                  icon={Shapes}
                  label="Assembly Symmetry"
                  active={showSymmetry}
                  onClick={() => {
                    setShowSymmetry((v) => !v);
                    setOpenTool(openTool === 'symmetry' ? null : 'symmetry');
                  }}
                />
                {openTool === 'symmetry' && (
                  <div style={toolDetailBox}>
                    Global C3 (3-fold) homotrimer symmetry axis {showSymmetry ? 'visible' : 'hidden'}.
                  </div>
                )}

                <ToolRow icon={Download} label="Export Models" onClick={handleExportModels} />
                <ToolRow icon={Film} label="Export Animation" onClick={handleExportAnimation} />
              </div>

              {/* Region Selector Pills */}
              <div style={{ marginTop: 'auto', paddingTop: '6px' }}>
                <div className="mono-tag" style={{ fontSize: '0.7rem', color: '#087F73', fontWeight: 700, marginBottom: '6px' }}>
                  FOCUS REGION
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {SPIKE_6VXX_REGIONS.map((reg) => (
                    <button
                      key={reg.id}
                      type="button"
                      onClick={() => handleSelectRegion(reg)}
                      className="mono-tag"
                      style={{
                        padding: '4px 9px',
                        borderRadius: '999px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        background: activeRegionId === reg.id ? '#075B55' : '#FFFFFF',
                        color: activeRegionId === reg.id ? '#FFFFFF' : '#173C3A',
                        border: '1px solid rgba(8, 127, 115, 0.22)',
                      }}
                    >
                      {reg.id}
                    </button>
                  ))}
                </div>
              </div>

              {exportStatus && (
                <div style={{ fontSize: '0.75rem', color: '#087F73', fontWeight: 600 }}>
                  {exportStatus}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* 1D Sequence & Domain Map View */
          <div
            style={{
              background: '#F4FAF8',
              borderRadius: '20px',
              padding: '22px',
              border: '1px solid rgba(8, 127, 115, 0.18)',
              display: 'grid',
              gap: '16px',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
              <div className="font-display" style={{ fontWeight: 700, color: '#173C3A', fontSize: '1.02rem' }}>
                6VXX Spike Ectodomain · 1D Domain &amp; Sequence Track (aa 27–1147)
              </div>
              <span className="mono-tag" style={{ fontSize: '0.76rem', color: '#087F73', fontWeight: 700 }}>
                Homotrimer (Chains A, B, C)
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
              {SPIKE_6VXX_REGIONS.map((reg) => {
                const isActive = reg.id === activeRegionId;
                return (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => handleSelectRegion(reg)}
                    style={{
                      textAlign: 'left',
                      padding: '12px 14px',
                      borderRadius: '14px',
                      background: isActive ? '#075B55' : '#FFFFFF',
                      color: isActive ? '#FFFFFF' : '#173C3A',
                      border: '1px solid rgba(8, 127, 115, 0.22)',
                    }}
                  >
                    <div className="mono-tag" style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                      {reg.id} · Chain {reg.chain} (aa {reg.range})
                    </div>
                    <div style={{ fontSize: '0.78rem', opacity: 0.85, marginTop: '3px' }}>
                      {reg.domain}
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              className="mono-tag"
              style={{
                background: '#FFFFFF',
                border: '1px solid rgba(8, 127, 115, 0.16)',
                borderRadius: '14px',
                padding: '14px',
                fontSize: '0.78rem',
                lineHeight: 1.7,
                color: '#173C3A',
                wordBreak: 'break-all',
              }}
            >
              <div style={{ color: '#087F73', fontWeight: 700, marginBottom: '6px' }}>
                &gt;6VXX_1|Chains A, B, C|Spike glycoprotein|SARS-CoV-2 (N-terminal &amp; RBD excerpt)
              </div>
              {SPIKE_6VXX_EXCERPT}
            </div>
          </div>
        )}

        {/* Bottom Active Region Focus & RCSB Link Bar */}
        <div
          style={{
            marginTop: '18px',
            paddingTop: '16px',
            borderTop: '1px solid rgba(8, 127, 115, 0.14)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div>
            <div className="font-display" style={{ fontWeight: 700, fontSize: '0.96rem', color: '#075B55' }}>
              Active Region Focus: {activeRegion.label}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'rgba(23, 60, 58, 0.7)' }}>
              Verified trimeric Spike ectodomain reference structure (residues 27–1147)
            </div>
          </div>

          <a
            href="https://www.rcsb.org/structure/6VXX"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline-dark"
            style={{ padding: '8px 14px', fontSize: '0.84rem' }}
          >
            <span>RCSB Entry 6VXX</span>
            <ExternalLink size={14} />
          </a>
        </div>
      </div>

      {/* Navigation Continuity Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <Link
          to="/modules/infection-spread-simulation"
          className="btn btn-outline-light"
          style={{ padding: '12px 20px', fontSize: '0.92rem' }}
        >
          <ArrowLeft size={17} />
          <span>Back to Infection Spread Simulation</span>
        </Link>

        <Link
          to="/modules/vulnerability-identification"
          className="btn btn-mint"
          style={{
            padding: '12px 22px',
            fontSize: '0.94rem',
            fontWeight: 700,
            boxShadow: '0 12px 28px rgba(4, 34, 30, 0.32)',
          }}
        >
          <span>Continue to Vulnerability Identification</span>
          <ArrowRight size={17} />
        </Link>
      </div>

      <style>{`
        @media (max-width: 960px) {
          .protein-6vxx-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}

function ToolRow({ icon: Icon, label, active = false, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px',
        padding: '9px 12px',
        borderRadius: '11px',
        background: active ? '#075B55' : '#FFFFFF',
        color: active ? '#FFFFFF' : '#173C3A',
        border: '1px solid rgba(8, 127, 115, 0.16)',
        fontSize: '0.84rem',
        fontWeight: 600,
        transition: 'all 0.18s ease',
      }}
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
        <Icon size={15} />
        <span>{label}</span>
      </span>
    </button>
  );
}

const iconBtn = {
  width: '32px',
  height: '32px',
  borderRadius: '8px',
  border: '1px solid rgba(189, 229, 220, 0.22)',
  background: 'transparent',
  color: '#FFFFFF',
  display: 'grid',
  placeItems: 'center',
};

const componentRowStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  background: '#FFFFFF',
  padding: '9px 12px',
  borderRadius: '11px',
  border: '1px solid rgba(8, 127, 115, 0.14)',
};

const visBtnStyle = (visible) => ({
  width: '32px',
  height: '32px',
  borderRadius: '8px',
  border: '1px solid rgba(8, 127, 115, 0.18)',
  background: visible ? '#EAF5F1' : '#F3F4F6',
  color: visible ? '#075B55' : '#6B7280',
  display: 'grid',
  placeItems: 'center',
});

const toolDetailBox = {
  fontSize: '0.76rem',
  color: '#075B55',
  background: '#EAF5F1',
  borderRadius: '9px',
  padding: '7px 10px',
  border: '1px solid rgba(8, 127, 115, 0.16)',
  lineHeight: 1.45,
};
