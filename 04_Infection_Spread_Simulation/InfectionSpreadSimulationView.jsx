import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Pause,
  RotateCcw,
  Download,
  ArrowRight,
  Sliders,
  ArrowLeftRight,
  Activity,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  COMPARTMENTS,
  DEFAULT_SIMULATION_PARAMS,
  PATHOGEN_PROFILES,
  buildSimulationCsv,
  formatLoad,
  getCompartmentStatus,
  runInfectionSimulation,
} from '../../lib/infectionOdeSolver';

const CARD_STYLE = {
  background: 'rgba(255, 255, 255, 0.94)',
  backdropFilter: 'blur(16px)',
  WebkitBackdropFilter: 'blur(16px)',
  borderRadius: '22px',
  border: '1px solid rgba(189, 229, 220, 0.4)',
  boxShadow: '0 20px 44px -18px rgba(4, 34, 30, 0.32)',
};

function DemoBadge() {
  return (
    <span
      className="mono-tag"
      style={{
        fontSize: '0.68rem',
        fontWeight: 700,
        padding: '3px 8px',
        borderRadius: '999px',
        background: '#EAF5F1',
        color: '#075B55',
        border: '1px solid rgba(8, 127, 115, 0.22)',
        whiteSpace: 'nowrap',
      }}
    >
      DEMO DATA
    </span>
  );
}

function CircularRing({ percent, color }) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const r = 18;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" style={{ flexShrink: 0 }}>
      <circle cx="24" cy="24" r={r} fill="none" stroke="rgba(7, 91, 85, 0.12)" strokeWidth="4" />
      <circle
        cx="24"
        cy="24"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform="rotate(-90 24 24)"
        style={{ transition: 'stroke-dashoffset 0.25s ease' }}
      />
      <text
        x="24"
        y="27"
        textAnchor="middle"
        fontSize="10"
        fontWeight="700"
        fill="#173C3A"
        fontFamily="var(--font-mono)"
      >
        {clamped}%
      </text>
    </svg>
  );
}

export function InfectionSpreadSimulationView() {
  const [draftParams, setDraftParams] = useState(DEFAULT_SIMULATION_PARAMS);
  const [simResult, setSimResult] = useState(() =>
    runInfectionSimulation(DEFAULT_SIMULATION_PARAMS)
  );
  const [selectedId, setSelectedId] = useState('L');
  const [timeUnit, setTimeUnit] = useState('hours'); // 'hours' | 'days'
  const [scaleMode, setScaleMode] = useState('linear'); // 'linear' | 'log10'
  const [windowMode, setWindowMode] = useState('full'); // 'full' | 'playback'
  const [playbackIdx, setPlaybackIdx] = useState(simResult.series.length - 1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hoverIdx, setHoverIdx] = useState(null);

  // Playback timer
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setPlaybackIdx((prev) => {
        if (prev >= simResult.series.length - 1) {
          setIsPlaying(false);
          return simResult.series.length - 1;
        }
        return prev + 1;
      });
    }, 65);
    return () => clearInterval(timer);
  }, [isPlaying, simResult.series.length]);

  const handleRunSimulation = (overrideParams) => {
    const target = overrideParams || draftParams;
    const next = runInfectionSimulation(target);
    setSimResult(next);
    setPlaybackIdx(next.series.length - 1);
    setIsPlaying(false);
  };

  const handleReset = () => {
    setDraftParams(DEFAULT_SIMULATION_PARAMS);
    const next = runInfectionSimulation(DEFAULT_SIMULATION_PARAMS);
    setSimResult(next);
    setPlaybackIdx(next.series.length - 1);
    setIsPlaying(false);
  };

  const handleTogglePlayback = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (playbackIdx >= simResult.series.length - 1) {
        setPlaybackIdx(0);
      }
      setIsPlaying(true);
    }
  };

  const handleProfileChange = (profileLabel) => {
    const profile = PATHOGEN_PROFILES.find((p) => p.label === profileLabel);
    if (!profile) return;
    const nextParams = {
      pathogenProfile: profile.label,
      L0: profile.L0,
      B0: profile.B0,
      replicationRate: profile.replicationRate,
      clearanceRate: profile.clearanceRate,
      transferRate: profile.transferRate,
      durationHours: profile.durationHours,
    };
    setDraftParams(nextParams);
    handleRunSimulation(nextParams);
  };

  const handleExportCsv = () => {
    const csv = buildSimulationCsv(simResult);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pathopredict_within_host_simulation_${simResult.params.durationHours}h.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeIdx = Math.min(playbackIdx, simResult.series.length - 1);
  const activePoint = simResult.series[activeIdx] || simResult.series[0];
  const selectedComp = COMPARTMENTS.find((c) => c.id === selectedId) || COMPARTMENTS[0];
  const selectedPeak = simResult.peaks[selectedId];
  const selectedStatus = getCompartmentStatus(simResult.series, activeIdx, selectedId);

  // Chart geometry & scaling
  const chartData = useMemo(() => {
    const series =
      windowMode === 'playback'
        ? simResult.series.slice(0, Math.max(2, activeIdx + 1))
        : simResult.series;
    const maxHours = simResult.params.durationHours;

    const W = 720;
    const H = 310;
    const pad = { top: 20, right: 24, bottom: 42, left: 68 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const transformY = (val) => {
      if (scaleMode === 'log10') {
        return Math.log10(Math.max(1, val));
      }
      return Math.max(0, val);
    };

    const rawMax = Math.max(10, simResult.summary.highestBurden);
    const yMax = scaleMode === 'log10' ? Math.ceil(Math.log10(rawMax) * 10) / 10 : rawMax * 1.06;
    const yMin = 0;

    const toX = (t) => pad.left + (t / Math.max(1, maxHours)) * plotW;
    const toY = (val) => {
      const v = transformY(val);
      const frac = (v - yMin) / Math.max(1e-6, yMax - yMin);
      return pad.top + plotH - Math.max(0, Math.min(1, frac)) * plotH;
    };

    const paths = {};
    for (const comp of COMPARTMENTS) {
      paths[comp.id] = series
        .map((pt, i) => `${i === 0 ? 'M' : 'L'}${toX(pt.t).toFixed(1)},${toY(pt[comp.id]).toFixed(1)}`)
        .join(' ');
    }

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => {
      const v = yMin + f * (yMax - yMin);
      const label = scaleMode === 'log10' ? `1e${v.toFixed(1)}` : v === 0 ? '0' : formatLoad(v);
      return { y: pad.top + plotH - f * plotH, label };
    });

    const xTickCount = 8;
    const xTicks = Array.from({ length: xTickCount + 1 }, (_, i) => {
      const t = Math.round((i / xTickCount) * maxHours);
      const label = timeUnit === 'days' ? `${(t / 24).toFixed(1)}d` : `${t}`;
      return { x: toX(t), label };
    });

    return { W, H, pad, plotW, plotH, paths, yTicks, xTicks, toX, toY };
  }, [simResult, windowMode, activeIdx, scaleMode, timeUnit]);

  const hoverPoint =
    hoverIdx !== null && simResult.series[hoverIdx] ? simResult.series[hoverIdx] : null;

  return (
    <div style={{ display: 'grid', gap: '22px' }}>
      {/* 1. Within-Host Infection Simulation Header & Controls */}
      <div
        className="glass-dark"
        style={{
          borderRadius: '24px',
          padding: '24px 28px',
          color: '#FFFFFF',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '20px',
        }}
      >
        <div style={{ maxWidth: '520px' }}>
          <h2 className="font-display" style={{ fontSize: 'clamp(1.4rem, 2.4vw, 1.85rem)', fontWeight: 800 }}>
            Within-Host Infection Simulation
          </h2>
          <p style={{ color: 'rgba(234, 245, 241, 0.85)', fontSize: '0.92rem', marginTop: '6px', lineHeight: 1.55 }}>
            Coupled ODE compartment model simulating within-host pathogen load trajectories across
            lung, liver, kidney, and systemic bloodstream
          </p>
        </div>

        <div style={{ display: 'grid', gap: '10px', justifyItems: 'end' }}>
          {/* Status & Profile Badges */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', justifyContent: 'flex-end' }}>
            <select
              aria-label="Select Pathogen Demo Profile"
              value={draftParams.pathogenProfile}
              onChange={(e) => handleProfileChange(e.target.value)}
              style={{
                background: 'rgba(255, 255, 255, 0.12)',
                color: '#FFFFFF',
                border: '1px solid rgba(189, 229, 220, 0.3)',
                borderRadius: '999px',
                padding: '6px 12px',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {PATHOGEN_PROFILES.map((p) => (
                <option key={p.id} value={p.label} style={{ color: '#173C3A' }}>
                  Pathogen: {p.label}
                </option>
              ))}
            </select>

            <span
              className="mono-tag"
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(189, 229, 220, 0.22)',
                fontSize: '0.76rem',
                color: '#BDE5DC',
              }}
            >
              Model: Coupled ODE (RK4)
            </span>

            <span
              className="mono-tag"
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                background: 'rgba(94, 234, 212, 0.16)',
                border: '1px solid rgba(94, 234, 212, 0.35)',
                fontSize: '0.76rem',
                color: '#EAF5F1',
              }}
            >
              Status: {isPlaying ? 'Playing' : 'Ready'}
            </span>

            <DemoBadge />
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={handleReset}
              className="btn btn-outline-light"
              style={{ padding: '8px 14px', fontSize: '0.82rem' }}
            >
              <RotateCcw size={14} />
              Reset Parameters
            </button>
            <button
              type="button"
              onClick={handleTogglePlayback}
              className="btn btn-outline-light"
              style={{ padding: '8px 14px', fontSize: '0.82rem' }}
            >
              {isPlaying ? <Pause size={14} /> : <Play size={14} />}
              {isPlaying ? 'Pause Playback' : 'Resume Playback'}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="btn btn-outline-light"
              style={{ padding: '8px 14px', fontSize: '0.82rem' }}
            >
              <Download size={14} />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => handleRunSimulation()}
              className="btn btn-mint"
              style={{ padding: '8px 16px', fontSize: '0.84rem', fontWeight: 700 }}
            >
              <Play size={14} />
              Run Simulation
            </button>
          </div>
        </div>
      </div>

      {/* 2. Four Interactive Infection Cards: Lung, Bloodstream, Liver, Kidney */}
      <div
        className="sim-kpi-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: '16px',
        }}
      >
        {COMPARTMENTS.map((comp) => {
          const isSelected = comp.id === selectedId;
          const currentVal = activePoint[comp.id] ?? 0;
          const peakVal = simResult.peaks[comp.id]?.value ?? 0;
          const status = getCompartmentStatus(simResult.series, activeIdx, comp.id);
          const pctOfMax =
            simResult.summary.highestBurden > 0
              ? (peakVal / simResult.summary.highestBurden) * 100
              : 0;

          return (
            <button
              key={comp.id}
              type="button"
              onClick={() => setSelectedId(comp.id)}
              style={{
                ...CARD_STYLE,
                textAlign: 'left',
                padding: '18px 20px',
                border: isSelected
                  ? `2px solid ${comp.color}`
                  : '1px solid rgba(189, 229, 220, 0.45)',
                boxShadow: isSelected
                  ? `0 16px 32px -12px rgba(7, 91, 85, 0.35)`
                  : CARD_STYLE.boxShadow,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                transition: 'all 0.2s ease',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap', marginBottom: '8px' }}>
                  <span
                    style={{
                      width: '9px',
                      height: '9px',
                      borderRadius: '50%',
                      background: comp.color,
                      flexShrink: 0,
                    }}
                  />
                  <span className="font-display" style={{ fontWeight: 700, fontSize: '0.94rem', color: '#173C3A' }}>
                    {comp.name}
                  </span>
                  <DemoBadge />
                </div>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginBottom: '8px' }}>
                  <span className="font-display" style={{ fontSize: '1.45rem', fontWeight: 800, color: '#173C3A' }}>
                    {formatLoad(currentVal)}
                  </span>
                  <span style={{ fontSize: '0.76rem', color: 'rgba(23, 60, 58, 0.65)' }}>copies/mL</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '0.76rem' }}>
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: '999px',
                      background: '#EAF5F1',
                      color: '#075B55',
                      fontWeight: 600,
                    }}
                  >
                    {status}
                  </span>
                  <span className="mono-tag" style={{ color: 'rgba(23, 60, 58, 0.72)' }}>
                    Peak: {formatLoad(peakVal)}
                  </span>
                </div>
              </div>

              <CircularRing percent={pctOfMax} color={comp.color} />
            </button>
          );
        })}
      </div>

      {/* 3. Infection Dynamics Graph (Left) + Human Organ Visualization (Right) */}
      <div
        className="sim-main-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.65fr) minmax(300px, 1fr)',
          gap: '20px',
          alignItems: 'stretch',
        }}
      >
        {/* Left: Infection Dynamics Graph (RK4 ODE Solver) */}
        <div style={{ ...CARD_STYLE, padding: '24px 26px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h3 className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700, color: '#173C3A' }}>
                Infection Dynamics Graph (RK4 ODE Solver)
              </h3>
              <DemoBadge />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <select
                aria-label="Graph Time Window"
                value={windowMode}
                onChange={(e) => setWindowMode(e.target.value)}
                style={{
                  border: '1px solid rgba(8, 127, 115, 0.22)',
                  borderRadius: '999px',
                  padding: '5px 12px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: '#173C3A',
                  background: '#F8FCFA',
                }}
              >
                <option value="full">Full Duration (0–{simResult.params.durationHours} h)</option>
                <option value="playback">Playback Window (0–{activePoint.t} h)</option>
              </select>

              <div style={pillToggleGroup}>
                <button
                  type="button"
                  onClick={() => setTimeUnit('hours')}
                  style={pillBtnStyle(timeUnit === 'hours')}
                >
                  Hours
                </button>
                <button
                  type="button"
                  onClick={() => setTimeUnit('days')}
                  style={pillBtnStyle(timeUnit === 'days')}
                >
                  Days
                </button>
              </div>

              <div style={pillToggleGroup}>
                <button
                  type="button"
                  onClick={() => setScaleMode('linear')}
                  style={pillBtnStyle(scaleMode === 'linear')}
                >
                  Linear
                </button>
                <button
                  type="button"
                  onClick={() => setScaleMode('log10')}
                  style={pillBtnStyle(scaleMode === 'log10')}
                >
                  Log₁₀
                </button>
              </div>
            </div>
          </div>

          {/* Legend */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '18px', marginBottom: '10px', fontSize: '0.82rem', fontWeight: 600 }}>
            {COMPARTMENTS.map((comp) => (
              <button
                key={comp.id}
                type="button"
                onClick={() => setSelectedId(comp.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'transparent',
                  border: 'none',
                  padding: '2px 4px',
                  color: comp.id === selectedId ? '#075B55' : 'rgba(23, 60, 58, 0.78)',
                  fontWeight: comp.id === selectedId ? 700 : 600,
                }}
              >
                <span style={{ width: '12px', height: '3px', borderRadius: '2px', background: comp.color }} />
                <span>{comp.name}</span>
              </button>
            ))}
          </div>

          {/* SVG 4-Series Chart */}
          <div style={{ position: 'relative', flex: 1, minHeight: '290px' }}>
            <svg
              viewBox={`0 0 ${chartData.W} ${chartData.H}`}
              style={{ width: '100%', height: 'auto', display: 'block' }}
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const relX = ((e.clientX - rect.left) / rect.width) * chartData.W;
                const frac = (relX - chartData.pad.left) / chartData.plotW;
                if (frac >= 0 && frac <= 1) {
                  const idx = Math.round(frac * (simResult.series.length - 1));
                  setHoverIdx(Math.max(0, Math.min(simResult.series.length - 1, idx)));
                } else {
                  setHoverIdx(null);
                }
              }}
              onMouseLeave={() => setHoverIdx(null)}
            >
              {/* Horizontal Gridlines & Y Labels */}
              {chartData.yTicks.map((tick, idx) => (
                <g key={idx}>
                  <line
                    x1={chartData.pad.left}
                    y1={tick.y}
                    x2={chartData.W - chartData.pad.right}
                    y2={tick.y}
                    stroke="rgba(8, 127, 115, 0.1)"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={chartData.pad.left - 8}
                    y={tick.y + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill="rgba(23, 60, 58, 0.65)"
                    fontFamily="var(--font-mono)"
                  >
                    {tick.label}
                  </text>
                </g>
              ))}

              {/* Axes */}
              <line
                x1={chartData.pad.left}
                y1={chartData.pad.top}
                x2={chartData.pad.left}
                y2={chartData.H - chartData.pad.bottom}
                stroke="rgba(23, 60, 58, 0.25)"
              />
              <line
                x1={chartData.pad.left}
                y1={chartData.H - chartData.pad.bottom}
                x2={chartData.W - chartData.pad.right}
                y2={chartData.H - chartData.pad.bottom}
                stroke="rgba(23, 60, 58, 0.25)"
              />

              {/* X-Axis Ticks */}
              {chartData.xTicks.map((tick, idx) => (
                <text
                  key={idx}
                  x={tick.x}
                  y={chartData.H - chartData.pad.bottom + 16}
                  textAnchor="middle"
                  fontSize="10"
                  fill="rgba(23, 60, 58, 0.65)"
                  fontFamily="var(--font-mono)"
                >
                  {tick.label}
                </text>
              ))}

              {/* Axis Titles */}
              <text
                x={14}
                y={chartData.pad.top + chartData.plotH / 2}
                textAnchor="middle"
                fontSize="10.5"
                fill="rgba(23, 60, 58, 0.7)"
                transform={`rotate(-90 14 ${chartData.pad.top + chartData.plotH / 2})`}
              >
                Simulated Pathogen Load
              </text>
              <text
                x={chartData.pad.left + chartData.plotW / 2}
                y={chartData.H - 6}
                textAnchor="middle"
                fontSize="10.5"
                fill="rgba(23, 60, 58, 0.7)"
              >
                Time ({timeUnit})
              </text>

              {/* 4 Compartment Curves */}
              {COMPARTMENTS.map((comp) => (
                <path
                  key={comp.id}
                  d={chartData.paths[comp.id]}
                  fill="none"
                  stroke={comp.color}
                  strokeWidth={comp.id === selectedId ? 3.2 : 2}
                  strokeOpacity={comp.id === selectedId ? 1 : 0.78}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}

              {/* Playback / Hover Cursor Line */}
              {(hoverPoint || isPlaying || activeIdx < simResult.series.length - 1) && (
                <line
                  x1={chartData.toX((hoverPoint || activePoint).t)}
                  y1={chartData.pad.top}
                  x2={chartData.toX((hoverPoint || activePoint).t)}
                  y2={chartData.H - chartData.pad.bottom}
                  stroke="#087F73"
                  strokeWidth="1.2"
                  strokeDasharray="4 4"
                />
              )}
            </svg>

            {/* Hover Tooltip */}
            {hoverPoint && (
              <div
                style={{
                  position: 'absolute',
                  top: '8px',
                  right: '12px',
                  background: 'rgba(7, 91, 85, 0.92)',
                  color: '#FFFFFF',
                  borderRadius: '12px',
                  padding: '8px 12px',
                  fontSize: '0.76rem',
                  pointerEvents: 'none',
                  display: 'grid',
                  gap: '3px',
                }}
              >
                <div className="mono-tag" style={{ color: '#BDE5DC', fontWeight: 700 }}>
                  t = {timeUnit === 'days' ? `${(hoverPoint.t / 24).toFixed(2)} d` : `${hoverPoint.t} h`}
                </div>
                {COMPARTMENTS.map((c) => (
                  <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                    <span>{c.name}:</span>
                    <span className="mono-tag" style={{ fontWeight: 700 }}>{formatLoad(hoverPoint[c.id])}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Interactive Human Organ Visualization */}
        <div style={{ ...CARD_STYLE, padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
            <div>
              <h3 className="font-display" style={{ fontSize: '1.12rem', fontWeight: 700, color: '#173C3A' }}>
                Human Organ Visualization
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'rgba(23, 60, 58, 0.68)', marginTop: '2px' }}>
                Click a compartment to inspect simulated ODE dynamics
              </p>
            </div>
            <DemoBadge />
          </div>

          {/* Interactive SVG Human Torso Compartments */}
          <div style={{ display: 'grid', placeItems: 'center', background: '#F4FAF8', borderRadius: '16px', padding: '12px' }}>
            <svg viewBox="0 0 220 230" style={{ width: '100%', maxWidth: '210px', height: 'auto' }}>
              {/* Torso Silhouette */}
              <circle cx="110" cy="24" r="16" fill="#E2EFEA" stroke="#99C7BC" strokeWidth="1.5" />
              <path
                d="M66 58C66 48 84 44 110 44C136 44 154 48 154 58L162 155C162 164 155 170 146 170H140V212C140 218 134 222 128 222H92C86 222 80 218 80 212V170H74C65 170 58 164 58 155L66 58Z"
                fill="#E8F3EF"
                stroke="#99C7BC"
                strokeWidth="1.5"
              />

              {/* Central Vascular / Bloodstream (B) */}
              <g onClick={() => setSelectedId('B')} style={{ cursor: 'pointer' }}>
                <line x1="110" y1="54" x2="110" y2="188" stroke={selectedId === 'B' ? '#14B8A6' : '#5EEAD4'} strokeWidth="4" />
                <circle
                  cx="110"
                  cy="92"
                  r="9"
                  fill="#14B8A6"
                  stroke={selectedId === 'B' ? '#075B55' : '#FFFFFF'}
                  strokeWidth={selectedId === 'B' ? 2.5 : 1.5}
                />
                <text x="110" y="95" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">B</text>
              </g>

              {/* Lung (L) */}
              <g onClick={() => setSelectedId('L')} style={{ cursor: 'pointer' }}>
                <ellipse
                  cx="88"
                  cy="88"
                  rx="16"
                  ry="24"
                  fill={selectedId === 'L' ? '#075B55' : '#0D9488'}
                  fillOpacity={selectedId === 'L' ? 0.95 : 0.72}
                  stroke={selectedId === 'L' ? '#BDE5DC' : '#075B55'}
                  strokeWidth="2"
                />
                <ellipse
                  cx="132"
                  cy="88"
                  rx="16"
                  ry="24"
                  fill={selectedId === 'L' ? '#075B55' : '#0D9488'}
                  fillOpacity={selectedId === 'L' ? 0.95 : 0.72}
                  stroke={selectedId === 'L' ? '#BDE5DC' : '#075B55'}
                  strokeWidth="2"
                />
                <text x="88" y="91" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FFFFFF">Lung</text>
              </g>

              {/* Liver (H) */}
              <g onClick={() => setSelectedId('H')} style={{ cursor: 'pointer' }}>
                <path
                  d="M74 124C86 118 110 120 112 132C113 140 94 146 76 138C71 135 70 127 74 124Z"
                  fill={selectedId === 'H' ? '#D97706' : '#F59E0B'}
                  fillOpacity={selectedId === 'H' ? 0.95 : 0.7}
                  stroke={selectedId === 'H' ? '#173C3A' : '#D97706'}
                  strokeWidth="1.8"
                />
                <text x="91" y="133" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">Liver</text>
              </g>

              {/* Kidney (K) */}
              <g onClick={() => setSelectedId('K')} style={{ cursor: 'pointer' }}>
                <ellipse
                  cx="88"
                  cy="162"
                  rx="9"
                  ry="13"
                  fill={selectedId === 'K' ? '#DC2626' : '#F87171'}
                  fillOpacity={selectedId === 'K' ? 0.95 : 0.72}
                  stroke={selectedId === 'K' ? '#173C3A' : '#DC2626'}
                  strokeWidth="1.8"
                />
                <ellipse
                  cx="132"
                  cy="162"
                  rx="9"
                  ry="13"
                  fill={selectedId === 'K' ? '#DC2626' : '#F87171'}
                  fillOpacity={selectedId === 'K' ? 0.95 : 0.72}
                  stroke={selectedId === 'K' ? '#173C3A' : '#DC2626'}
                  strokeWidth="1.8"
                />
                <text x="132" y="165" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#FFFFFF">Kidney</text>
              </g>
            </svg>
          </div>

          {/* Selected Compartment Readout */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div>
                <div className="font-display" style={{ fontWeight: 700, fontSize: '1.02rem', color: '#173C3A' }}>
                  {selectedComp.name}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'rgba(23, 60, 58, 0.68)' }}>{selectedComp.subtitle}</div>
              </div>
              <span
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  padding: '3px 10px',
                  borderRadius: '999px',
                  background: '#EAF5F1',
                  color: '#075B55',
                }}
              >
                {selectedStatus}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '10px', textAlign: 'center' }}>
              <div style={{ background: '#F8FCFA', borderRadius: '10px', padding: '8px' }}>
                <div style={{ fontSize: '0.7rem', color: 'rgba(23, 60, 58, 0.65)' }}>Active Load</div>
                <div className="mono-tag" style={{ fontWeight: 700, fontSize: '0.86rem', color: '#173C3A' }}>
                  {formatLoad(activePoint[selectedId])}
                </div>
              </div>
              <div style={{ background: '#F8FCFA', borderRadius: '10px', padding: '8px' }}>
                <div style={{ fontSize: '0.7rem', color: 'rgba(23, 60, 58, 0.65)' }}>Peak Load</div>
                <div className="mono-tag" style={{ fontWeight: 700, fontSize: '0.86rem', color: '#173C3A' }}>
                  {formatLoad(selectedPeak?.value)}
                </div>
              </div>
              <div style={{ background: '#F8FCFA', borderRadius: '10px', padding: '8px' }}>
                <div style={{ fontSize: '0.7rem', color: 'rgba(23, 60, 58, 0.65)' }}>Peak Time</div>
                <div className="mono-tag" style={{ fontWeight: 700, fontSize: '0.86rem', color: '#173C3A' }}>
                  {Math.round(selectedPeak?.time || 0)} h
                </div>
              </div>
            </div>

            <div
              className="mono-tag"
              style={{
                background: '#075B55',
                color: '#EAF5F1',
                borderRadius: '10px',
                padding: '8px 12px',
                fontSize: '0.74rem',
                lineHeight: 1.45,
              }}
            >
              {selectedComp.equation}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Bottom Three-Column Grid: Simulation Parameters | Organ-to-Organ Transfer | Simulation Summary */}
      <div
        className="sim-bottom-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: '20px',
          alignItems: 'start',
        }}
      >
        {/* Column 1: 6 Adjustable Simulation Parameter Sliders */}
        <div style={{ ...CARD_STYLE, padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <Sliders size={17} color="#087F73" />
            <h3 className="font-display" style={{ fontSize: '1.08rem', fontWeight: 700, color: '#173C3A' }}>
              Simulation Parameters
            </h3>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'rgba(23, 60, 58, 0.68)', marginBottom: '16px' }}>
            Adjust biological rates and click Run Simulation to re-integrate the ODEs.
          </p>

          <div style={{ display: 'grid', gap: '14px', marginBottom: '18px' }}>
            <SliderRow
              label="Initial Lung Load (L₀)"
              value={draftParams.L0}
              unit="copies/mL"
              min={100}
              max={20000}
              step={100}
              onChange={(v) => setDraftParams((p) => ({ ...p, L0: v }))}
            />
            <SliderRow
              label="Initial Bloodstream Load (B₀)"
              value={draftParams.B0}
              unit="copies/mL"
              min={0}
              max={5000}
              step={50}
              onChange={(v) => setDraftParams((p) => ({ ...p, B0: v }))}
            />
            <SliderRow
              label="Replication Rate (r)"
              value={draftParams.replicationRate}
              unit="h⁻¹"
              min={0.05}
              max={0.5}
              step={0.01}
              decimals={2}
              onChange={(v) => setDraftParams((p) => ({ ...p, replicationRate: v }))}
            />
            <SliderRow
              label="Immune Clearance Rate (c)"
              value={draftParams.clearanceRate}
              unit="h⁻¹"
              min={0.05}
              max={0.5}
              step={0.01}
              decimals={2}
              onChange={(v) => setDraftParams((p) => ({ ...p, clearanceRate: v }))}
            />
            <SliderRow
              label="Organ Transfer Rate (k)"
              value={draftParams.transferRate}
              unit="h⁻¹"
              min={0.01}
              max={0.25}
              step={0.01}
              decimals={2}
              onChange={(v) => setDraftParams((p) => ({ ...p, transferRate: v }))}
            />
            <SliderRow
              label="Simulation Duration"
              value={draftParams.durationHours}
              unit="hours"
              min={24}
              max={336}
              step={24}
              onChange={(v) => setDraftParams((p) => ({ ...p, durationHours: v }))}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              onClick={() => handleRunSimulation()}
              className="btn btn-primary"
              style={{ flex: 1, justifyContent: 'center', padding: '10px 14px', fontSize: '0.86rem' }}
            >
              <Play size={15} />
              Run Simulation
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="btn btn-outline-dark"
              style={{ padding: '10px 14px', fontSize: '0.84rem' }}
            >
              <RotateCcw size={14} />
              Reset
            </button>
          </div>
        </div>

        {/* Column 2: Bloodstream-Centered Organ-to-Organ Transfer */}
        <div style={{ ...CARD_STYLE, padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <ArrowLeftRight size={17} color="#087F73" />
            <h3 className="font-display" style={{ fontSize: '1.08rem', fontWeight: 700, color: '#173C3A' }}>
              Organ-to-Organ Transfer
            </h3>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'rgba(23, 60, 58, 0.68)', marginBottom: '14px' }}>
            Bidirectional vascular exchange pathways coupled through Bloodstream (B).
          </p>

          <div style={{ textAlign: 'center', marginBottom: '14px' }}>
            <span
              className="mono-tag"
              style={{
                display: 'inline-block',
                padding: '6px 14px',
                borderRadius: '999px',
                background: '#EAF5F1',
                border: '1px solid rgba(8, 127, 115, 0.28)',
                color: '#075B55',
                fontWeight: 700,
                fontSize: '0.78rem',
              }}
            >
              Central Hub: Bloodstream (B)
            </span>
          </div>

          <div style={{ display: 'grid', gap: '12px', marginBottom: '14px' }}>
            {[
              {
                id: 'L',
                title: 'Lung (L)',
                color: '#075B55',
                fwdLabel: 'B → L (k_BL)',
                fwdRate: simResult.rates.k_BL,
                revLabel: 'L → B (k_LB)',
                revRate: simResult.rates.k_LB,
              },
              {
                id: 'H',
                title: 'Liver (H)',
                color: '#D97706',
                fwdLabel: 'B → H (k_BH)',
                fwdRate: simResult.rates.k_BH,
                revLabel: 'H → B (k_HB)',
                revRate: simResult.rates.k_HB,
              },
              {
                id: 'K',
                title: 'Kidney (K)',
                color: '#DC2626',
                fwdLabel: 'B → K (k_BK)',
                fwdRate: simResult.rates.k_BK,
                revLabel: 'K → B (k_KB)',
                revRate: simResult.rates.k_KB,
              },
            ].map((row) => {
              const active = selectedId === row.id || selectedId === 'B';
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => setSelectedId(row.id)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    background: active ? '#F4FAF8' : '#FFFFFF',
                    border: active
                      ? `1.5px solid ${row.color}`
                      : '1px solid rgba(8, 127, 115, 0.16)',
                    borderRadius: '14px',
                    padding: '12px 14px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontSize: '0.84rem', fontWeight: 700 }}>
                    <span style={{ color: '#173C3A' }}>Bloodstream (B)</span>
                    <span style={{ color: 'rgba(23, 60, 58, 0.45)' }}>↔</span>
                    <span style={{ color: row.color }}>{row.title}</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.76rem' }}>
                    <div style={{ background: '#EAF5F1', borderRadius: '8px', padding: '6px 8px', display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'rgba(23, 60, 58, 0.68)' }}>{row.fwdLabel}</span>
                      <span className="mono-tag" style={{ fontWeight: 700, color: '#173C3A' }}>{row.fwdRate} h⁻¹</span>
                    </div>
                    <div style={{ background: '#EAF5F1', borderRadius: '8px', padding: '6px 8px', display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'rgba(23, 60, 58, 0.68)' }}>{row.revLabel}</span>
                      <span className="mono-tag" style={{ fontWeight: 700, color: '#173C3A' }}>{row.revRate} h⁻¹</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <p style={{ fontSize: '0.76rem', color: 'rgba(23, 60, 58, 0.65)', textAlign: 'center', lineHeight: 1.45 }}>
            Effective transfer rates dynamically scale with the Organ Transfer Rate (k) slider.
          </p>
        </div>

        {/* Column 3: Simulation Summary & CSV Export */}
        <div style={{ ...CARD_STYLE, padding: '24px', display: 'grid', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                <Activity size={17} color="#087F73" />
                <h3 className="font-display" style={{ fontSize: '1.08rem', fontWeight: 700, color: '#173C3A' }}>
                  Simulation Summary
                </h3>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'rgba(23, 60, 58, 0.68)', marginTop: '2px' }}>
                Computed metrics from the RK4 solver
              </p>
            </div>
            <DemoBadge />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <SummaryBox
              label="Highest Pathogen Burden"
              value={formatLoad(simResult.summary.highestBurden)}
              sub="copies/mL equiv."
            />
            <SummaryBox
              label="Peak Burden Organ"
              value={COMPARTMENTS.find((c) => c.id === simResult.summary.peakOrganId)?.name || 'Lung (L)'}
              sub={`At t = ${simResult.summary.peakTimeHours} h`}
            />
            <SummaryBox
              label="Post-Peak Reduction"
              value={`${simResult.summary.postPeakReductionPct}%`}
              sub={`By t = ${simResult.params.durationHours} h`}
              accent="#087F73"
            />
            <SummaryBox
              label="Numerical Method"
              value="RK4"
              sub={`Δt = ${simResult.dt} h step`}
            />
          </div>

          <div style={{ background: '#F4FAF8', border: '1px solid rgba(8, 127, 115, 0.16)', borderRadius: '12px', padding: '12px 14px', fontSize: '0.8rem', color: '#173C3A', lineHeight: 1.5 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, color: '#075B55', marginBottom: '4px' }}>
              <CheckCircle2 size={14} />
              Overall Simulated Trend
            </div>
            <div>{simResult.summary.trendLabel}</div>
          </div>

          <div style={{ background: '#FFFBEB', border: '1px solid rgba(217, 119, 6, 0.25)', borderRadius: '12px', padding: '12px 14px', fontSize: '0.78rem', color: '#92400E', lineHeight: 1.5, display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>Computational Estimates Only:</strong> Outputs are simplified mathematical ODE
              simulations using DEMO DATA parameters — not actual measurements from a human patient.
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="btn btn-outline-dark"
            style={{ width: '100%', justifyContent: 'center', padding: '10px 14px', fontSize: '0.82rem' }}
          >
            <Download size={15} />
            Export Simulation CSV (Time, L, H, K, B &amp; Params)
          </button>
        </div>
      </div>

      {/* 5. Bottom Navigation Button */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '6px' }}>
        <Link
          to="/modules/3d-protein-visualisation"
          className="btn btn-mint"
          style={{
            padding: '14px 26px',
            fontSize: '0.98rem',
            fontWeight: 700,
            boxShadow: '0 14px 32px rgba(4, 34, 30, 0.35)',
          }}
        >
          <span>Proceed to 3D Protein Visualisation</span>
          <ArrowRight size={18} />
        </Link>
      </div>

      <style>{`
        @media (max-width: 1120px) {
          .sim-kpi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          }
          .sim-main-grid {
            grid-template-columns: 1fr !important;
          }
          .sim-bottom-grid {
            grid-template-columns: 1fr !important;
          }
        }
        @media (max-width: 600px) {
          .sim-kpi-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}

function SliderRow({ label, value, unit, min, max, step, decimals = 0, onChange }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', marginBottom: '4px' }}>
        <span style={{ fontWeight: 600, color: '#173C3A' }}>{label}</span>
        <span className="mono-tag" style={{ fontWeight: 700, color: '#075B55' }}>
          {decimals > 0 ? Number(value).toFixed(decimals) : value}{' '}
          <span style={{ fontWeight: 500, color: 'rgba(23, 60, 58, 0.65)' }}>{unit}</span>
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{ width: '100%', accentColor: '#087F73' }}
      />
    </div>
  );
}

function SummaryBox({ label, value, sub, accent = '#173C3A' }) {
  return (
    <div style={{ background: '#F8FCFA', border: '1px solid rgba(8, 127, 115, 0.14)', borderRadius: '12px', padding: '10px 12px' }}>
      <div style={{ fontSize: '0.72rem', color: 'rgba(23, 60, 58, 0.66)', marginBottom: '3px' }}>{label}</div>
      <div className="font-display" style={{ fontSize: '1.05rem', fontWeight: 800, color: accent }}>{value}</div>
      <div className="mono-tag" style={{ fontSize: '0.7rem', color: 'rgba(23, 60, 58, 0.65)', marginTop: '2px' }}>{sub}</div>
    </div>
  );
}

const pillToggleGroup = {
  display: 'inline-flex',
  background: '#EAF5F1',
  borderRadius: '999px',
  padding: '3px',
  border: '1px solid rgba(8, 127, 115, 0.16)',
};

const pillBtnStyle = (active) => ({
  border: 'none',
  borderRadius: '999px',
  padding: '4px 10px',
  fontSize: '0.74rem',
  fontWeight: 700,
  background: active ? '#075B55' : 'transparent',
  color: active ? '#FFFFFF' : '#173C3A',
  transition: 'all 0.18s ease',
});
