import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
  Dna,
  Lock,
  ArrowRight,
  CheckCircle2,
  Clock,
  Microscope,
  Tag,
  BarChart3,
} from 'lucide-react';
import { useAnalysis } from '../../context/AnalysisContext';
import { RISK_COLORS } from '../../lib/tropismPipeline';
import { Canvas3DWrapper } from '../three/Canvas3DWrapper';
import { AnatomicalOrganScene } from '../three/AnatomicalOrganScene';
import { HeroFallbackSVG } from '../three/HeroFallbackSVG';

export function OrganTropismMapView() {
  const {
    fastaUploaded,
    analysisResult,
    selectedOrganId,
    setSelectedOrganId,
  } = useAnalysis();

  const sceneRef = useRef(null);
  const viewportContainerRef = useRef(null);
  const [hoveredOrganId, setHoveredOrganId] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [show3DLabels, setShow3DLabels] = useState(true);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = async () => {
    if (!viewportContainerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await viewportContainerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if fullscreen is blocked by browser policy
    }
  };

  // Gated Pending / Unavailable State when FASTA upload & Mutation Analysis are not complete
  if (!analysisResult || !analysisResult.isComplete) {
    return (
      <div
        className="card-elevated"
        style={{
          background: '#FFFFFF',
          padding: '44px 32px',
          borderRadius: '24px',
          border: '1px solid rgba(8, 127, 115, 0.18)',
        }}
      >
        <div style={{ maxWidth: '640px', margin: '0 auto', textAlign: 'center' }}>
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '18px',
              background: '#EAF5F1',
              color: '#075B55',
              display: 'grid',
              placeItems: 'center',
              margin: '0 auto 20px',
              border: '1px solid rgba(8, 127, 115, 0.22)',
            }}
          >
            <Lock size={28} />
          </div>

          <span className="eyebrow" style={{ marginBottom: '12px' }}>
            Pipeline Dependency Required
          </span>

          <h2
            className="font-display"
            style={{ fontSize: '1.65rem', color: '#173C3A', fontWeight: 700, marginBottom: '12px' }}
          >
            Organ Tropism Map Awaits Mutation Analysis
          </h2>

          <p
            style={{
              color: 'rgba(23, 60, 58, 0.74)',
              fontSize: '0.96rem',
              lineHeight: 1.65,
              marginBottom: '28px',
            }}
          >
            To ensure all organ susceptibility scores and host-receptor interactions are derived
            strictly from your analyzed pathogen sequence, please complete FASTA upload and Mutation
            Analysis first.
          </p>

          {/* Pipeline Status Checklist */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '12px',
              marginBottom: '28px',
              textAlign: 'left',
            }}
          >
            <div
              style={{
                background: '#EAF5F1',
                padding: '14px 16px',
                borderRadius: '14px',
                border: '1px solid rgba(8, 127, 115, 0.16)',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              {fastaUploaded ? (
                <CheckCircle2 size={20} color="#087F73" />
              ) : (
                <Clock size={20} color="#D97706" />
              )}
              <div>
                <div style={{ fontSize: '0.8rem', color: 'rgba(23, 60, 58, 0.65)', fontWeight: 600 }}>
                  Step 1 · FASTA Dataset
                </div>
                <div style={{ fontSize: '0.92rem', color: '#173C3A', fontWeight: 700 }}>
                  {fastaUploaded ? 'Sequence Loaded' : 'Pending Upload / Selection'}
                </div>
              </div>
            </div>

            <div
              style={{
                background: '#EAF5F1',
                padding: '14px 16px',
                borderRadius: '14px',
                border: '1px solid rgba(8, 127, 115, 0.16)',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <Clock size={20} color="#D97706" />
              <div>
                <div style={{ fontSize: '0.8rem', color: 'rgba(23, 60, 58, 0.65)', fontWeight: 600 }}>
                  Step 2 · Mutation Analysis
                </div>
                <div style={{ fontSize: '0.92rem', color: '#173C3A', fontWeight: 700 }}>
                  Pending Execution
                </div>
              </div>
            </div>
          </div>

          <Link to="/modules/mutation-analysis" className="btn btn-primary">
            <Dna size={17} />
            Go to Mutation Analysis
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    );
  }

  const { datasetName, pathogen, residueSummary, mutations, organPredictions } = analysisResult;
  const selectedOrgan =
    organPredictions.find((o) => o.id === selectedOrganId) || organPredictions[0];
  const hoveredOrgan = hoveredOrganId
    ? organPredictions.find((o) => o.id === hoveredOrganId)
    : null;
  const selectedRiskStyle = RISK_COLORS[selectedOrgan.riskLevel];

  const comparisonSummary = useMemo(() => {
    const sorted = [...organPredictions].sort((a, b) => b.score - a.score);
    const top = sorted[0];
    const avg =
      organPredictions.length > 0
        ? Math.round(
            organPredictions.reduce((sum, o) => sum + o.score, 0) / organPredictions.length
          )
        : 0;
    const highCount = organPredictions.filter((o) => o.riskLevel === 'high').length;
    return { top, avg, highCount };
  }, [organPredictions]);

  return (
    <div style={{ display: 'grid', gap: '24px' }}>
      {/* 1. Analysis Context Banner (read-only from FASTA + Mutation Analysis) */}
      <div
        className="card-elevated"
        style={{
          background: '#FFFFFF',
          padding: '20px 24px',
          borderRadius: '20px',
          border: '1px solid rgba(8, 127, 115, 0.18)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '20px' }}>
          <div>
            <div className="mono-tag" style={{ fontSize: '0.72rem', color: '#087F73', fontWeight: 700 }}>
              DATASET
            </div>
            <div className="font-display" style={{ fontSize: '1.02rem', fontWeight: 700, color: '#173C3A' }}>
              {datasetName}
            </div>
          </div>

          <div style={{ width: '1px', height: '32px', background: 'rgba(8, 127, 115, 0.18)' }} />

          <div>
            <div className="mono-tag" style={{ fontSize: '0.72rem', color: '#087F73', fontWeight: 700 }}>
              PATHOGEN
            </div>
            <div className="font-display" style={{ fontSize: '1.02rem', fontWeight: 700, color: '#173C3A' }}>
              {pathogen}
            </div>
          </div>

          <div style={{ width: '1px', height: '32px', background: 'rgba(8, 127, 115, 0.18)' }} />

          <div>
            <div className="mono-tag" style={{ fontSize: '0.72rem', color: '#087F73', fontWeight: 700 }}>
              SEQUENCE PROFILE
            </div>
            <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#173C3A' }}>
              {residueSummary.length} aa · Net Charge {residueSummary.netCharge >= 0 ? '+' : ''}
              {residueSummary.netCharge} · {mutations.length} Detected Variant
              {mutations.length === 1 ? '' : 's'}
            </div>
          </div>
        </div>

        {/* Detected Mutation Chips */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
          {mutations.length === 0 ? (
            <span
              className="mono-tag"
              style={{
                padding: '5px 11px',
                borderRadius: '999px',
                background: '#EAF5F1',
                color: '#075B55',
                fontSize: '0.78rem',
                fontWeight: 600,
                border: '1px solid rgba(8, 127, 115, 0.2)',
              }}
            >
              Reference Baseline (0 Substitutions)
            </span>
          ) : (
            <>
              {mutations.slice(0, 6).map((m) => (
                <span
                  key={m.code}
                  className="mono-tag"
                  title={m.impact}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '999px',
                    background: m.knownEffect ? '#075B55' : '#EAF5F1',
                    color: m.knownEffect ? '#FFFFFF' : '#173C3A',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    border: '1px solid rgba(8, 127, 115, 0.22)',
                  }}
                >
                  {m.code}
                </span>
              ))}
              {mutations.length > 6 && (
                <span
                  className="mono-tag"
                  style={{
                    padding: '4px 10px',
                    borderRadius: '999px',
                    background: '#BDE5DC',
                    color: '#075B55',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                  }}
                >
                  +{mutations.length - 6} more
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* 2. Main Centrepiece: Interactive 3D Human Anatomical Model + Synchronised Organ Details */}
      <div
        className="tropism-main-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.45fr) minmax(320px, 1fr)',
          gap: '24px',
          alignItems: 'stretch',
        }}
      >
        {/* Left / Centrepiece: 3D Full-Body Human Anatomical Viewport */}
        <div
          ref={viewportContainerRef}
          className="card-elevated"
          style={{
            position: 'relative',
            background: '#063F3B',
            borderRadius: '24px',
            overflow: 'hidden',
            minHeight: isFullscreen ? '100vh' : '600px',
            display: 'flex',
            flexDirection: 'column',
            border: '1px solid rgba(189, 229, 220, 0.22)',
          }}
        >
          {/* Top Viewport Header Bar */}
          <div
            style={{
              position: 'absolute',
              top: '16px',
              left: '16px',
              right: '16px',
              zIndex: 10,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              pointerEvents: 'none',
              gap: '12px',
            }}
          >
            <div
              style={{
                background: 'rgba(7, 91, 85, 0.78)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(189, 229, 220, 0.24)',
                borderRadius: '14px',
                padding: '10px 14px',
                color: '#FFFFFF',
                pointerEvents: 'auto',
              }}
            >
              <div className="font-display" style={{ fontSize: '0.98rem', fontWeight: 700 }}>
                3D Human Anatomical Tropism Model
              </div>
              <div style={{ fontSize: '0.78rem', color: '#BDE5DC', marginTop: '2px' }}>
                Drag for 360° rotation · Scroll to zoom · Click any organ
              </div>
            </div>

            {/* Camera & Viewport Controls */}
            <div
              style={{
                display: 'flex',
                gap: '6px',
                pointerEvents: 'auto',
                background: 'rgba(7, 91, 85, 0.78)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(189, 229, 220, 0.24)',
                borderRadius: '14px',
                padding: '6px',
              }}
            >
              <button
                type="button"
                onClick={() => sceneRef.current?.zoomIn()}
                title="Zoom In"
                aria-label="Zoom In"
                style={controlBtnStyle}
              >
                <ZoomIn size={16} />
              </button>
              <button
                type="button"
                onClick={() => sceneRef.current?.zoomOut()}
                title="Zoom Out"
                aria-label="Zoom Out"
                style={controlBtnStyle}
              >
                <ZoomOut size={16} />
              </button>
              <button
                type="button"
                onClick={() => sceneRef.current?.resetView()}
                title="Reset Camera View"
                aria-label="Reset Camera View"
                style={controlBtnStyle}
              >
                <RotateCcw size={16} />
              </button>
              <button
                type="button"
                onClick={() => setShow3DLabels((v) => !v)}
                title={show3DLabels ? 'Hide 3D Callout' : 'Show 3D Callout'}
                aria-label="Toggle 3D Callout"
                style={{
                  ...controlBtnStyle,
                  background: show3DLabels ? 'rgba(189, 229, 220, 0.22)' : 'transparent',
                }}
              >
                <Tag size={16} />
              </button>
              <button
                type="button"
                onClick={handleToggleFullscreen}
                title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                aria-label="Toggle Fullscreen"
                style={controlBtnStyle}
              >
                {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              </button>
            </div>
          </div>

          {/* 3D Canvas */}
          <div
            style={{
              flex: 1,
              width: '100%',
              height: isFullscreen ? '100vh' : '600px',
              background:
                'radial-gradient(circle at 50% 42%, #073330 0%, #041D1B 58%, #020D0C 100%)',
            }}
          >
            <Canvas3DWrapper
              camera={{ position: [0, 0.14, 5.35], fov: 40 }}
              fallback={<HeroFallbackSVG />}
            >
              <AnatomicalOrganScene
                ref={sceneRef}
                organPredictions={organPredictions}
                selectedOrganId={selectedOrgan.id}
                onSelectOrgan={setSelectedOrganId}
                onHoverOrgan={setHoveredOrganId}
                showLabels={show3DLabels}
              />
            </Canvas3DWrapper>
          </div>

          {/* Bottom Overlay: Risk Legend & Hovered Organ Readout */}
          <div
            style={{
              position: 'absolute',
              bottom: '16px',
              left: '16px',
              right: '16px',
              zIndex: 10,
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              pointerEvents: 'none',
            }}
          >
            {/* Susceptibility Risk Legend */}
            <div
              style={{
                background: 'rgba(7, 91, 85, 0.84)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(189, 229, 220, 0.24)',
                borderRadius: '14px',
                padding: '9px 14px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '14px',
                color: '#FFFFFF',
                fontSize: '0.78rem',
                fontWeight: 600,
                pointerEvents: 'auto',
              }}
            >
              <span style={{ color: '#BDE5DC', textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '0.72rem' }}>
                Susceptibility Risk
              </span>
              {(['low', 'moderate', 'high']).map((level) => {
                const meta = RISK_COLORS[level];
                const rangeLabel =
                  level === 'low' ? '<40%' : level === 'moderate' ? '40–69%' : '≥70%';
                return (
                  <span key={level} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <span
                      style={{
                        width: '10px',
                        height: '10px',
                        borderRadius: '50%',
                        background: meta.hex,
                        boxShadow: `0 0 8px ${meta.hex}`,
                      }}
                    />
                    <span>
                      {meta.label.replace(' Risk', '')} ({rangeLabel})
                    </span>
                  </span>
                );
              })}
            </div>

            {/* Live Hover Indicator or Model Attribution */}
            {hoveredOrgan ? (
              <div
                style={{
                  background: 'rgba(13, 38, 36, 0.9)',
                  backdropFilter: 'blur(10px)',
                  border: `1px solid ${hoveredOrgan.riskColor}`,
                  borderRadius: '12px',
                  padding: '8px 14px',
                  color: '#FFFFFF',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: hoveredOrgan.riskColor,
                  }}
                />
                <span>{hoveredOrgan.name}:</span>
                <span className="mono-tag" style={{ color: '#BDE5DC' }}>
                  {hoveredOrgan.score}% ({hoveredOrgan.riskLabel})
                </span>
              </div>
            ) : (
              <div
                style={{
                  background: 'rgba(7, 91, 85, 0.65)',
                  backdropFilter: 'blur(8px)',
                  border: '1px solid rgba(189, 229, 220, 0.2)',
                  borderRadius: '10px',
                  padding: '6px 11px',
                  color: 'rgba(234, 245, 241, 0.85)',
                  fontSize: '0.72rem',
                  fontWeight: 500,
                }}
              >
                HuBMAP Visible Human 3D Atlas (CC BY 4.0)
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Synchronised Organ Details & Susceptibility */}
        <div
          className="card-elevated"
          style={{
            background: '#FFFFFF',
            padding: '26px',
            borderRadius: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
            border: '1px solid rgba(8, 127, 115, 0.16)',
          }}
        >
          <div>
            <div className="mono-tag" style={{ color: '#087F73', fontWeight: 700, fontSize: '0.75rem' }}>
              SYNCHRONISED ORGAN INSPECTOR
            </div>
            <h2 className="font-display" style={{ fontSize: '1.28rem', color: '#173C3A', marginTop: '4px' }}>
              Organ Details &amp; Susceptibility
            </h2>
          </div>

          {/* Synchronised 5-Organ Selector Pills */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {organPredictions.map((organ) => {
              const isSelected = organ.id === selectedOrgan.id;
              return (
                <button
                  key={organ.id}
                  type="button"
                  onClick={() => setSelectedOrganId(organ.id)}
                  style={{
                    padding: '7px 12px',
                    borderRadius: '999px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    border: isSelected
                      ? `1.5px solid ${organ.riskColor}`
                      : '1px solid rgba(8, 127, 115, 0.2)',
                    background: isSelected ? '#075B55' : '#EAF5F1',
                    color: isSelected ? '#FFFFFF' : '#173C3A',
                    transition: 'all 0.18s ease',
                  }}
                >
                  <span
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background: organ.riskColor,
                    }}
                  />
                  <span>{organ.name}</span>
                  <span
                    className="mono-tag"
                    style={{
                      fontSize: '0.74rem',
                      opacity: isSelected ? 0.95 : 0.75,
                    }}
                  >
                    {organ.score}%
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Organ Score & Risk Card */}
          <div
            style={{
              background: '#EAF5F1',
              borderRadius: '18px',
              padding: '18px',
              border: '1px solid rgba(8, 127, 115, 0.16)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
              <div>
                <h3 className="font-display" style={{ fontSize: '1.22rem', color: '#173C3A', fontWeight: 700 }}>
                  {selectedOrgan.name}
                </h3>
                <div style={{ fontSize: '0.84rem', color: 'rgba(23, 60, 58, 0.72)', marginTop: '2px' }}>
                  {selectedOrgan.anatomicalSubtitle}
                </div>
              </div>

              <span
                style={{
                  padding: '5px 12px',
                  borderRadius: '999px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  background: selectedRiskStyle.bg,
                  color: selectedRiskStyle.text,
                  border: `1px solid ${selectedRiskStyle.border}`,
                  whiteSpace: 'nowrap',
                }}
              >
                {selectedOrgan.riskLabel}
              </span>
            </div>

            <div style={{ marginTop: '14px', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'rgba(23, 60, 58, 0.72)' }}>
                Predicted Susceptibility Score
              </span>
              <span
                className="font-display"
                style={{ fontSize: '1.85rem', fontWeight: 800, color: selectedOrgan.riskColor }}
              >
                {selectedOrgan.score}%
              </span>
            </div>

            <div
              style={{
                width: '100%',
                height: '9px',
                borderRadius: '999px',
                background: 'rgba(7, 91, 85, 0.12)',
                overflow: 'hidden',
                marginTop: '6px',
              }}
            >
              <div
                style={{
                  width: `${selectedOrgan.score}%`,
                  height: '100%',
                  borderRadius: '999px',
                  background: selectedOrgan.riskColor,
                  transition: 'width 0.35s ease',
                }}
              />
            </div>
          </div>

          {/* Host-Receptor Expression Profile */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '8px',
              }}
            >
              <span
                className="font-display"
                style={{
                  fontSize: '0.94rem',
                  fontWeight: 700,
                  color: '#173C3A',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Microscope size={16} color="#087F73" />
                Host-Receptor Expression
              </span>
              <span style={{ fontSize: '0.74rem', color: 'rgba(23, 60, 58, 0.6)' }}>
                {selectedOrgan.hpaSource}
              </span>
            </div>

            <div style={{ display: 'grid', gap: '8px' }}>
              {selectedOrgan.primaryReceptors.map((rec) => (
                <div
                  key={rec.name}
                  style={{
                    background: '#F7FAF8',
                    border: '1px solid rgba(8, 127, 115, 0.12)',
                    borderRadius: '12px',
                    padding: '10px 12px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.84rem',
                      marginBottom: '5px',
                    }}
                  >
                    <span className="mono-tag" style={{ fontWeight: 700, color: '#075B55' }}>
                      {rec.name}
                    </span>
                    <span style={{ color: 'rgba(23, 60, 58, 0.78)', fontSize: '0.79rem', fontWeight: 500 }}>
                      {rec.expression}
                    </span>
                  </div>
                  <div
                    style={{
                      width: '100%',
                      height: '5px',
                      borderRadius: '999px',
                      background: '#BDE5DC',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.round(rec.normalized * 100)}%`,
                        height: '100%',
                        background: '#087F73',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Redesigned Organ-wise Susceptibility Comparison Dashboard */}
      <div
        className="card-elevated"
        style={{
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          padding: '28px',
          borderRadius: '24px',
          border: '1px solid rgba(189, 229, 220, 0.45)',
          boxShadow: '0 24px 52px -18px rgba(4, 34, 30, 0.35)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: '16px',
            marginBottom: '22px',
          }}
        >
          <div>
            <div
              className="mono-tag"
              style={{
                color: '#087F73',
                fontWeight: 700,
                fontSize: '0.75rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <BarChart3 size={14} />
              COMPARATIVE TROPISM DASHBOARD
            </div>
            <h2 className="font-display" style={{ fontSize: '1.35rem', color: '#173C3A', marginTop: '4px' }}>
              Organ-wise Susceptibility Comparison
            </h2>
          </div>

          {/* Calculated Summary KPIs */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {comparisonSummary.top && (
              <div
                style={{
                  background: '#EAF5F1',
                  border: '1px solid rgba(8, 127, 115, 0.18)',
                  borderRadius: '12px',
                  padding: '8px 14px',
                }}
              >
                <div style={{ fontSize: '0.7rem', color: 'rgba(23, 60, 58, 0.65)', fontWeight: 600 }}>
                  Highest Susceptibility
                </div>
                <div className="font-display" style={{ fontSize: '0.92rem', fontWeight: 700, color: '#075B55' }}>
                  {comparisonSummary.top.name} ({comparisonSummary.top.score}%)
                </div>
              </div>
            )}
            <div
              style={{
                background: '#EAF5F1',
                border: '1px solid rgba(8, 127, 115, 0.18)',
                borderRadius: '12px',
                padding: '8px 14px',
              }}
            >
              <div style={{ fontSize: '0.7rem', color: 'rgba(23, 60, 58, 0.65)', fontWeight: 600 }}>
                Mean Organ Score
              </div>
              <div className="font-display" style={{ fontSize: '0.92rem', fontWeight: 700, color: '#075B55' }}>
                {comparisonSummary.avg}%
              </div>
            </div>
            <div
              style={{
                background: comparisonSummary.highCount > 0 ? '#FEF2F2' : '#EAF5F1',
                border: `1px solid ${
                  comparisonSummary.highCount > 0
                    ? 'rgba(220, 38, 38, 0.22)'
                    : 'rgba(8, 127, 115, 0.18)'
                }`,
                borderRadius: '12px',
                padding: '8px 14px',
              }}
            >
              <div style={{ fontSize: '0.7rem', color: 'rgba(23, 60, 58, 0.65)', fontWeight: 600 }}>
                High-Risk Organs
              </div>
              <div
                className="font-display"
                style={{
                  fontSize: '0.92rem',
                  fontWeight: 700,
                  color: comparisonSummary.highCount > 0 ? '#991B1B' : '#075B55',
                }}
              >
                {comparisonSummary.highCount} / {organPredictions.length}
              </div>
            </div>
          </div>
        </div>

        {/* Comparison Bars */}
        <div style={{ display: 'grid', gap: '12px' }}>
          {organPredictions.map((organ) => {
            const isSelected = organ.id === selectedOrgan.id;
            const riskMeta = RISK_COLORS[organ.riskLevel];
            return (
              <button
                key={organ.id}
                type="button"
                onClick={() => setSelectedOrganId(organ.id)}
                className="tropism-bar-row"
                style={{
                  width: '100%',
                  textAlign: 'left',
                  background: isSelected ? '#EAF5F1' : '#F8FCFA',
                  border: isSelected
                    ? `1.5px solid ${organ.riskColor}`
                    : '1px solid rgba(8, 127, 115, 0.14)',
                  borderLeft: isSelected
                    ? `5px solid ${organ.riskColor}`
                    : '1px solid rgba(8, 127, 115, 0.14)',
                  borderRadius: '16px',
                  padding: '16px 20px',
                  display: 'grid',
                  gridTemplateColumns: 'minmax(165px, 220px) 1fr auto',
                  alignItems: 'center',
                  gap: '18px',
                  transition: 'all 0.22s ease',
                  boxShadow: isSelected ? '0 12px 26px -10px rgba(7, 91, 85, 0.2)' : 'none',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span className="font-display" style={{ fontWeight: 700, fontSize: '0.98rem', color: '#173C3A' }}>
                      {organ.name}
                    </span>
                    {isSelected && (
                      <span
                        className="mono-tag"
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '2px 7px',
                          borderRadius: '999px',
                          background: '#075B55',
                          color: '#FFFFFF',
                        }}
                      >
                        Selected
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'rgba(23, 60, 58, 0.66)', marginTop: '3px' }}>
                    {organ.primaryReceptors.map((r) => r.name).slice(0, 2).join(' · ')}
                  </div>
                </div>

                {/* Animated Horizontal Bar Track */}
                <div
                  style={{
                    width: '100%',
                    height: '16px',
                    borderRadius: '999px',
                    background: 'rgba(7, 91, 85, 0.1)',
                    overflow: 'hidden',
                    position: 'relative',
                  }}
                >
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${organ.score}%` }}
                    transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      height: '100%',
                      borderRadius: '999px',
                      background: `linear-gradient(90deg, ${organ.riskColor}CC 0%, ${organ.riskColor} 100%)`,
                    }}
                  />
                </div>

                {/* Score & Risk Level Indicator */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', justifyContent: 'flex-end' }}>
                  <span
                    className="font-display"
                    style={{
                      fontWeight: 800,
                      fontSize: '1.08rem',
                      color: organ.riskColor,
                      minWidth: '48px',
                      textAlign: 'right',
                    }}
                  >
                    {organ.score}%
                  </span>
                  <span
                    style={{
                      padding: '5px 12px',
                      borderRadius: '999px',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      background: riskMeta.bg,
                      color: riskMeta.text,
                      border: `1px solid ${riskMeta.border}`,
                      minWidth: '104px',
                      textAlign: 'center',
                    }}
                  >
                    {organ.riskLabel}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Next-Page Navigation CTA */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          paddingTop: '6px',
        }}
      >
        <Link
          to="/modules/infection-spread-simulation"
          className="btn btn-mint"
          style={{
            padding: '14px 26px',
            fontSize: '0.98rem',
            fontWeight: 700,
            boxShadow: '0 14px 32px rgba(4, 34, 30, 0.35)',
          }}
        >
          <span>Continue to Infection Spread Simulation</span>
          <ArrowRight size={18} />
        </Link>
      </div>

      <style>{`
        @media (max-width: 1024px) {
          .tropism-main-grid {
            grid-template-columns: 1fr !important;
          }
        }
        @media (max-width: 720px) {
          .tropism-bar-row {
            grid-template-columns: 1fr !important;
            gap: 10px !important;
          }
        }
      `}</style>
    </div>
  );
}

const controlBtnStyle = {
  width: '34px',
  height: '34px',
  borderRadius: '10px',
  border: '1px solid rgba(189, 229, 220, 0.22)',
  background: 'transparent',
  color: '#FFFFFF',
  display: 'grid',
  placeItems: 'center',
  transition: 'background 0.18s ease',
};
