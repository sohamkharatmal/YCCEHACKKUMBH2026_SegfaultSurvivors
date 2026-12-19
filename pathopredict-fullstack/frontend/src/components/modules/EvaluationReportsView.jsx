import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  FileText,
  ArrowLeft,
  Clock,
  Sliders,
} from 'lucide-react';
import { useAnalysis } from '../../context/AnalysisContext';
import {
  EVAL_METADATA,
  MED02_REPORT,
  ROC_CURVE_POINTS,
  evaluateAtThreshold,
} from '../../lib/evaluationData';
import { getPdfReportUrl } from '../../lib/modelInference';
import { CONSERVED_REGIONS } from '../../lib/vulnerabilityData';
import {
  COMPARTMENTS,
  DEFAULT_SIMULATION_PARAMS,
  formatLoad,
  runInfectionSimulation,
} from '../../lib/infectionOdeSolver';
import { downloadCompletePdfReport } from '../../lib/pdfReportGenerator';

const CARD_STYLE = {
  background: 'rgba(255, 255, 255, 0.95)',
  backdropFilter: 'blur(16px)',
  WebkitBackdropFilter: 'blur(16px)',
  borderRadius: '22px',
  border: '1px solid rgba(189, 229, 220, 0.45)',
  boxShadow: '0 20px 44px -18px rgba(4, 34, 30, 0.32)',
};

function RingBadge({ label, percent, color = '#087F73' }) {
  const r = 19;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.max(0, Math.min(100, percent)) / 100) * c;
  return (
    <svg width="50" height="50" viewBox="0 0 50 50" style={{ flexShrink: 0 }}>
      <circle cx="25" cy="25" r={r} fill="none" stroke="rgba(7, 91, 85, 0.12)" strokeWidth="4" />
      <circle
        cx="25"
        cy="25"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform="rotate(-90 25 25)"
        style={{ transition: 'stroke-dashoffset 0.25s ease' }}
      />
      <text
        x="25"
        y="28.5"
        textAnchor="middle"
        fontSize="9.5"
        fontWeight="700"
        fill="#173C3A"
        fontFamily="var(--font-mono)"
      >
        {label}
      </text>
    </svg>
  );
}

export function EvaluationReportsView() {
  const { analysisResult, fileName, fastaUploaded } = useAnalysis();
  const [threshold, setThreshold] = useState(0.5);
  const [showAudit, setShowAudit] = useState(false);

  const evalMetrics = useMemo(() => evaluateAtThreshold(threshold), [threshold]);

  const simSummary = useMemo(() => {
    const res = runInfectionSimulation(DEFAULT_SIMULATION_PARAMS);
    const peakComp = COMPARTMENTS.find((c) => c.id === res.summary.peakOrganId);
    return {
      ...res.summary,
      highestBurdenText: `${formatLoad(res.summary.highestBurden)} copies/mL`,
      peakOrganName: peakComp?.name || 'Lung (L)',
    };
  }, []);

  // SVG ROC Curve geometry
  const rocSvg = useMemo(() => {
    const W = 460;
    const H = 250;
    const pad = { top: 18, right: 20, bottom: 38, left: 46 };
    const pW = W - pad.left - pad.right;
    const pH = H - pad.top - pad.bottom;

    const toX = (fpr) => pad.left + fpr * pW;
    const toY = (tpr) => pad.top + (1 - tpr) * pH;

    const linePath = ROC_CURVE_POINTS.map(
      ([fpr, tpr], idx) => `${idx === 0 ? 'M' : 'L'}${toX(fpr).toFixed(1)},${toY(tpr).toFixed(1)}`
    ).join(' ');

    const areaPath = `${linePath} L${toX(1).toFixed(1)},${toY(0).toFixed(1)} L${toX(0).toFixed(1)},${toY(0).toFixed(1)} Z`;

    return {
      W,
      H,
      pad,
      pW,
      pH,
      toX,
      toY,
      linePath,
      areaPath,
      opX: toX(evalMetrics.fpr),
      opY: toY(evalMetrics.tpr),
    };
  }, [evalMetrics.fpr, evalMetrics.tpr]);

  const handleExportJson = () => {
    const payload = {
      metadata: EVAL_METADATA,
      threshold: evalMetrics.threshold,
      metrics: evalMetrics,
      fastaDataset: analysisResult?.isComplete ? analysisResult.datasetName : fileName || null,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pathopredict_evaluation_t${evalMetrics.threshold.toFixed(2)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPdf = () => {
    downloadCompletePdfReport({
      analysisResult,
      fileName,
      fastaUploaded,
      evalMetrics,
      evalMeta: EVAL_METADATA,
      simSummary,
      conservedRegions: CONSERVED_REGIONS,
    });
  };

  return (
    <div style={{ display: 'grid', gap: '22px' }}>
      {/* 1. Evaluation & Reports Header */}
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
          gap: '18px',
        }}
      >
        <div style={{ maxWidth: '500px' }}>
          <h2 className="font-display" style={{ fontSize: 'clamp(1.4rem, 2.4vw, 1.85rem)', fontWeight: 800 }}>
            Evaluation &amp; Reports
          </h2>
          <p style={{ color: 'rgba(234, 245, 241, 0.85)', fontSize: '0.92rem', marginTop: '4px', lineHeight: 1.5 }}>
            Temporal holdout validation, paired random-baseline comparison, and reproducible PDF
            analysis reporting
          </p>
        </div>

        <div style={{ display: 'grid', gap: '10px', justifyItems: 'end' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'flex-end' }}>
            <span className="mono-tag" style={headerBadge}>{EVAL_METADATA.modelName}</span>
            <span className="mono-tag" style={headerBadge}>{EVAL_METADATA.splitLabel}</span>
            <span className="mono-tag" style={headerBadge}>{EVAL_METADATA.date}</span>
            <span
              className="mono-tag"
              style={{
                ...headerBadge,
                background: 'rgba(94, 234, 212, 0.18)',
                borderColor: 'rgba(94, 234, 212, 0.4)',
              }}
            >
              MED-02 REPORT
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setShowAudit((v) => !v)}
              className="btn btn-outline-light"
              style={{ padding: '8px 13px', fontSize: '0.8rem' }}
            >
              <ShieldCheck size={14} />
              {showAudit ? 'Hide Leakage Audit' : 'Leakage Audit'}
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="btn btn-outline-light"
              style={{ padding: '8px 13px', fontSize: '0.8rem' }}
            >
              <Download size={14} />
              Export JSON
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="btn btn-mint"
              style={{ padding: '8px 16px', fontSize: '0.82rem', fontWeight: 700 }}
            >
              <FileText size={15} />
              Download PDF Report
            </button>
          </div>
        </div>
      </div>

      {showAudit && (
        <div
          style={{
            ...CARD_STYLE,
            padding: '16px 22px',
            borderLeft: '5px solid #087F73',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            fontSize: '0.84rem',
            color: '#173C3A',
          }}
        >
          <div>
            <strong>Temporal Leakage Audit (MED-02 Strict Split):</strong> Zero overlap between pre-cutoff
            training sequences (&le; {MED02_REPORT.zeroLeakageAudit.maxTrainDate}, n={EVAL_METADATA.trainCount}) and
            post-cutoff holdout sequences (&ge; {MED02_REPORT.zeroLeakageAudit.minHoldoutDate}, n={EVAL_METADATA.testCount}).
          </div>
          <span className="mono-tag" style={{ color: '#087F73', fontWeight: 700 }}>PASS (True)</span>
        </div>
      )}

      {/* 2. Six Key Metric Cards */}
      <div
        className="eval-kpi-grid"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '16px' }}
      >
        <div style={kpiCardStyle}>
          <div>
            <div className="mono-tag" style={kpiLabel}>AUROC <span style={demoMini}>DEMO</span></div>
            <div className="font-display" style={kpiNum}>{evalMetrics.auroc.toFixed(3)}</div>
            <div style={kpiDesc}>Area under ROC curve</div>
          </div>
          <RingBadge label={`${Math.round(evalMetrics.auroc * 100)}%`} percent={evalMetrics.auroc * 100} />
        </div>

        <div style={kpiCardStyle}>
          <div>
            <div className="mono-tag" style={kpiLabel}>RECALL <span style={demoMini}>DEMO</span></div>
            <div className="font-display" style={kpiNum}>{evalMetrics.recallPct}%</div>
            <div style={kpiDesc}>{evalMetrics.tp}/{EVAL_METADATA.positivesTotal} concerning caught</div>
          </div>
          <RingBadge label={`${Math.round(evalMetrics.recallPct)}%`} percent={evalMetrics.recallPct} />
        </div>

        <div style={kpiCardStyle}>
          <div>
            <div className="mono-tag" style={kpiLabel}>PRECISION <span style={demoMini}>DEMO</span></div>
            <div className="font-display" style={kpiNum}>{evalMetrics.precisionPct}%</div>
            <div style={kpiDesc}>{evalMetrics.fp} false positives</div>
          </div>
          <RingBadge label={`${Math.round(evalMetrics.precisionPct)}%`} percent={evalMetrics.precisionPct} />
        </div>

        <div style={kpiCardStyle}>
          <div>
            <div className="mono-tag" style={kpiLabel}>F1 SCORE <span style={demoMini}>DEMO</span></div>
            <div className="font-display" style={kpiNum}>{evalMetrics.f1Pct}%</div>
            <div style={kpiDesc}>Harmonic mean balance</div>
          </div>
          <RingBadge label={`${Math.round(evalMetrics.f1Pct)}%`} percent={evalMetrics.f1Pct} />
        </div>

        <div style={kpiCardStyle}>
          <div>
            <div className="mono-tag" style={kpiLabel}>TOTAL EVAL SAMPLES <span style={demoMini}>DEMO</span></div>
            <div className="font-display" style={kpiNum}>{EVAL_METADATA.testCount}</div>
            <div style={kpiDesc}>{EVAL_METADATA.positivesTotal} concerning · {EVAL_METADATA.negativesTotal} neutral</div>
          </div>
          <RingBadge label={`n=${EVAL_METADATA.testCount}`} percent={100} color="#075B55" />
        </div>

        <div style={kpiCardStyle}>
          <div>
            <div className="mono-tag" style={kpiLabel}>VS RANDOM BASELINE <span style={demoMini}>DEMO</span></div>
            <div className="font-display" style={kpiNum}>+{evalMetrics.aurocLift}</div>
            <div style={kpiDesc}>+{evalMetrics.aurocLiftPct}% AUROC lift</div>
          </div>
          <RingBadge label={`+${Math.round(evalMetrics.aurocLiftPct)}%`} percent={evalMetrics.aurocLiftPct} color="#14B8A6" />
        </div>
      </div>

      {/* 3. Interactive ROC Curve + Model vs. Random Baseline */}
      <div
        className="eval-charts-grid"
        style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.15fr) minmax(0, 0.85fr)', gap: '20px' }}
      >
        {/* Left: Interactive ROC Curve */}
        <div style={{ ...CARD_STYLE, padding: '24px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h3 className="font-display" style={{ fontSize: '1.12rem', fontWeight: 700, color: '#173C3A' }}>
                Interactive ROC Curve
              </h3>
              <span className="mono-tag" style={{ background: '#075B55', color: '#FFFFFF', padding: '3px 9px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700 }}>
                AUROC = {evalMetrics.auroc}
              </span>
              <span className="mono-tag" style={demoMini}>DEMO DATA</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem' }}>
              <Sliders size={14} color="#087F73" />
              <span style={{ fontWeight: 600, color: '#173C3A' }}>Threshold:</span>
              <input
                type="range"
                min="0.1"
                max="0.9"
                step="0.05"
                value={threshold}
                onChange={(e) => setThreshold(parseFloat(e.target.value))}
                style={{ width: '96px', accentColor: '#087F73' }}
              />
              <span className="mono-tag" style={{ fontWeight: 700, color: '#075B55', minWidth: '34px' }}>
                {threshold.toFixed(2)}
              </span>
            </div>
          </div>

          <svg viewBox={`0 0 ${rocSvg.W} ${rocSvg.H}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
            <defs>
              <linearGradient id="rocFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.04" />
              </linearGradient>
            </defs>

            {[0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => (
              <g key={v}>
                <line
                  x1={rocSvg.pad.left}
                  y1={rocSvg.toY(v)}
                  x2={rocSvg.W - rocSvg.pad.right}
                  y2={rocSvg.toY(v)}
                  stroke="rgba(8, 127, 115, 0.1)"
                  strokeDasharray="3 3"
                />
                <text x={rocSvg.pad.left - 8} y={rocSvg.toY(v) + 3} textAnchor="end" fontSize="9.5" fill="rgba(23,60,58,0.65)" fontFamily="var(--font-mono)">
                  {v.toFixed(1)}
                </text>
                <text x={rocSvg.toX(v)} y={rocSvg.H - rocSvg.pad.bottom + 14} textAnchor="middle" fontSize="9.5" fill="rgba(23,60,58,0.65)" fontFamily="var(--font-mono)">
                  {v.toFixed(1)}
                </text>
              </g>
            ))}

            <line x1={rocSvg.pad.left} y1={rocSvg.pad.top} x2={rocSvg.pad.left} y2={rocSvg.H - rocSvg.pad.bottom} stroke="rgba(23,60,58,0.28)" />
            <line x1={rocSvg.pad.left} y1={rocSvg.H - rocSvg.pad.bottom} x2={rocSvg.W - rocSvg.pad.right} y2={rocSvg.H - rocSvg.pad.bottom} stroke="rgba(23,60,58,0.28)" />

            {/* Random Baseline Diagonal */}
            <line
              x1={rocSvg.toX(0)}
              y1={rocSvg.toY(0)}
              x2={rocSvg.toX(1)}
              y2={rocSvg.toY(1)}
              stroke="#94A3B8"
              strokeWidth="1.6"
              strokeDasharray="5 4"
            />

            {/* ROC Area & Curve */}
            <path d={rocSvg.areaPath} fill="url(#rocFill)" />
            <path d={rocSvg.linePath} fill="none" stroke="#075B55" strokeWidth="2.8" strokeLinecap="round" />

            {/* Active Operating Point */}
            <circle cx={rocSvg.opX} cy={rocSvg.opY} r="6.5" fill="#14B8A6" stroke="#FFFFFF" strokeWidth="2" />

            <text x={14} y={rocSvg.pad.top + rocSvg.pH / 2} textAnchor="middle" fontSize="10" fill="rgba(23,60,58,0.7)" transform={`rotate(-90 14 ${rocSvg.pad.top + rocSvg.pH / 2})`}>
              True Positive Rate (Recall)
            </text>
            <text x={rocSvg.pad.left + rocSvg.pW / 2} y={rocSvg.H - 6} textAnchor="middle" fontSize="10" fill="rgba(23,60,58,0.7)">
              False Positive Rate (1 - Specificity)
            </text>
          </svg>
        </div>

        {/* Right: Model vs. Random Baseline Grouped Bar Chart */}
        <div style={{ ...CARD_STYLE, padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
            <div>
              <h3 className="font-display" style={{ fontSize: '1.12rem', fontWeight: 700, color: '#173C3A' }}>
                Model vs. Random Baseline
              </h3>
              <div style={{ fontSize: '0.78rem', color: 'rgba(23, 60, 58, 0.68)' }}>
                Paired comparison on identical held-out labels (n={EVAL_METADATA.testCount})
              </div>
            </div>
            <div style={{ display: 'flex', gap: '12px', fontSize: '0.75rem', fontWeight: 600 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#075B55' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#075B55' }} />
                Model
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#64748B' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#CBD5E1' }} />
                Random
              </span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', alignItems: 'end', height: '190px', padding: '12px 8px 0', borderBottom: '1px solid rgba(23,60,58,0.2)' }}>
            {[
              { label: 'AUROC', model: evalMetrics.auroc * 100, base: evalMetrics.baseline.auroc * 100 },
              { label: 'Recall', model: evalMetrics.recallPct, base: evalMetrics.baseline.recallPct },
              { label: 'Precision', model: evalMetrics.precisionPct, base: evalMetrics.baseline.precisionPct },
              { label: 'F1 Score', model: evalMetrics.f1Pct, base: evalMetrics.baseline.f1Pct },
            ].map((item) => (
              <div key={item.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '5px', height: '150px', width: '100%', justifyContent: 'center' }}>
                  <div
                    title={`Model: ${item.model.toFixed(1)}%`}
                    style={{
                      width: '22px',
                      height: `${Math.max(8, item.model)}%`,
                      background: '#075B55',
                      borderRadius: '6px 6px 0 0',
                      transition: 'height 0.25s ease',
                    }}
                  />
                  <div
                    title={`Random: ${item.base.toFixed(1)}%`}
                    style={{
                      width: '22px',
                      height: `${Math.max(8, item.base)}%`,
                      background: '#CBD5E1',
                      borderRadius: '6px 6px 0 0',
                    }}
                  />
                </div>
                <div className="mono-tag" style={{ fontSize: '0.72rem', fontWeight: 700, color: '#173C3A', marginTop: '6px', paddingBottom: '4px' }}>
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Temporal Holdout Validation Strategy */}
      <div style={{ ...CARD_STYLE, padding: '22px 26px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h3 className="font-display" style={{ fontSize: '1.1rem', fontWeight: 700, color: '#173C3A' }}>
              Temporal Holdout Validation Strategy
            </h3>
            <span className="mono-tag" style={demoMini}>DEMO DATA</span>
          </div>
          <span className="mono-tag" style={{ fontSize: '0.74rem', color: '#075B55', background: '#EAF5F1', padding: '4px 10px', borderRadius: '999px', fontWeight: 600 }}>
            Cutoff Check Passed: True (2021-05-01 &lt; 2021-11-01 &lt; 2022-02-10)
          </span>
        </div>

        <div className="timeline-grid" style={{ display: 'grid', gridTemplateColumns: '1fr auto 0.9fr auto 1fr', gap: '12px', alignItems: 'center' }}>
          <div style={timelineBox}>
            <div className="mono-tag" style={timelineTag}>1. TRAINING DATA (PRE-CUTOFF)</div>
            <div className="font-display" style={{ fontWeight: 700, fontSize: '1rem', color: '#173C3A' }}>
              &lt; {EVAL_METADATA.cutoffDate}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'rgba(23,60,58,0.7)' }}>
              {EVAL_METADATA.trainCount.toLocaleString()} historical sequences
            </div>
          </div>

          <span style={{ color: '#087F73', fontWeight: 800, fontSize: '1.1rem', textAlign: 'center' }}>→</span>

          <div style={{ ...timelineBox, background: '#075B55', color: '#FFFFFF', textAlign: 'center' }}>
            <div className="mono-tag" style={{ fontSize: '0.68rem', color: '#BDE5DC', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Clock size={12} /> TEMPORAL CUTOFF
            </div>
            <div className="font-display" style={{ fontWeight: 800, fontSize: '1.08rem', margin: '2px 0' }}>
              {EVAL_METADATA.cutoffDate}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#BDE5DC' }}>Strict Time Gate</div>
          </div>

          <span style={{ color: '#087F73', fontWeight: 800, fontSize: '1.1rem', textAlign: 'center' }}>→</span>

          <div style={timelineBox}>
            <div className="mono-tag" style={timelineTag}>3. HELD-OUT TEST DATA</div>
            <div className="font-display" style={{ fontWeight: 700, fontSize: '1rem', color: '#173C3A' }}>
              &ge; {EVAL_METADATA.cutoffDate}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'rgba(23,60,58,0.7)' }}>
              {EVAL_METADATA.testCount} unseen future sequences
            </div>
          </div>
        </div>
      </div>

      {/* 5. Compact Evaluation Results Table + Summary & Complete PDF Report */}
      <div
        className="eval-bottom-grid"
        style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.15fr) minmax(0, 0.85fr)', gap: '20px', alignItems: 'start' }}
      >
        {/* Left: Compact Evaluation Results Table */}
        <div style={{ ...CARD_STYLE, padding: '24px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
            <div>
              <h3 className="font-display" style={{ fontSize: '1.12rem', fontWeight: 700, color: '#173C3A' }}>
                Evaluation Results Table
              </h3>
              <div style={{ fontSize: '0.78rem', color: 'rgba(23, 60, 58, 0.68)' }}>
                Direct metric comparison at threshold {evalMetrics.threshold.toFixed(2)}
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              <span className="mono-tag" style={cmPill('#EAF5F1', '#075B55')}>TP: {evalMetrics.tp}</span>
              <span className="mono-tag" style={cmPill('#FFFBEB', '#92400E')}>FP: {evalMetrics.fp}</span>
              <span className="mono-tag" style={cmPill('#F1F5F9', '#334155')}>TN: {evalMetrics.tn}</span>
              <span className="mono-tag" style={cmPill('#FEF2F2', '#991B1B')}>FN: {evalMetrics.fn}</span>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid rgba(8, 127, 115, 0.16)', textAlign: 'left', color: 'rgba(23,60,58,0.68)', fontSize: '0.72rem' }}>
                  <th style={{ padding: '8px' }}>METRIC</th>
                  <th style={{ padding: '8px' }}>MODEL</th>
                  <th style={{ padding: '8px' }}>RANDOM</th>
                  <th style={{ padding: '8px' }}>LIFT</th>
                  <th style={{ padding: '8px' }}>INTERPRETATION</th>
                </tr>
              </thead>
              <tbody>
                <tr style={tableRow}>
                  <td style={{ padding: '11px 8px', fontWeight: 700, color: '#173C3A' }}>AUROC</td>
                  <td className="mono-tag" style={{ padding: '11px 8px', fontWeight: 700, color: '#075B55' }}>{evalMetrics.auroc.toFixed(3)}</td>
                  <td className="mono-tag" style={{ padding: '11px 8px' }}>{evalMetrics.baseline.auroc.toFixed(3)}</td>
                  <td className="mono-tag" style={{ padding: '11px 8px', fontWeight: 700, color: '#087F73' }}>+{evalMetrics.aurocLift}</td>
                  <td style={{ padding: '11px 8px', color: 'rgba(23,60,58,0.78)' }}>Strong post-cutoff separation</td>
                </tr>
                <tr style={tableRow}>
                  <td style={{ padding: '11px 8px', fontWeight: 700, color: '#173C3A' }}>Recall</td>
                  <td className="mono-tag" style={{ padding: '11px 8px', fontWeight: 700, color: '#075B55' }}>{evalMetrics.recallPct}%</td>
                  <td className="mono-tag" style={{ padding: '11px 8px' }}>{evalMetrics.baseline.recallPct}%</td>
                  <td className="mono-tag" style={{ padding: '11px 8px', fontWeight: 700, color: '#087F73' }}>
                    +{(evalMetrics.recallPct - evalMetrics.baseline.recallPct).toFixed(1)}%
                  </td>
                  <td style={{ padding: '11px 8px', color: 'rgba(23,60,58,0.78)' }}>
                    Catches {evalMetrics.tp}/{EVAL_METADATA.positivesTotal} concerning variants
                  </td>
                </tr>
                <tr style={tableRow}>
                  <td style={{ padding: '11px 8px', fontWeight: 700, color: '#173C3A' }}>Precision</td>
                  <td className="mono-tag" style={{ padding: '11px 8px', fontWeight: 700, color: '#075B55' }}>{evalMetrics.precisionPct}%</td>
                  <td className="mono-tag" style={{ padding: '11px 8px' }}>{evalMetrics.baseline.precisionPct}%</td>
                  <td className="mono-tag" style={{ padding: '11px 8px', fontWeight: 700, color: '#087F73' }}>
                    +{(evalMetrics.precisionPct - evalMetrics.baseline.precisionPct).toFixed(1)}%
                  </td>
                  <td style={{ padding: '11px 8px', color: 'rgba(23,60,58,0.78)' }}>
                    {evalMetrics.fp} false alarms across {EVAL_METADATA.negativesTotal} neutral
                  </td>
                </tr>
                <tr>
                  <td style={{ padding: '11px 8px', fontWeight: 700, color: '#173C3A' }}>F1 Score</td>
                  <td className="mono-tag" style={{ padding: '11px 8px', fontWeight: 700, color: '#075B55' }}>{evalMetrics.f1Pct}%</td>
                  <td className="mono-tag" style={{ padding: '11px 8px' }}>{evalMetrics.baseline.f1Pct}%</td>
                  <td className="mono-tag" style={{ padding: '11px 8px', fontWeight: 700, color: '#087F73' }}>
                    +{(evalMetrics.f1Pct - evalMetrics.baseline.f1Pct).toFixed(1)}%
                  </td>
                  <td style={{ padding: '11px 8px', color: 'rgba(23,60,58,0.78)' }}>Balanced recall–precision trade-off</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Concise Conclusions & Complete PDF Report Download */}
        <div style={{ display: 'grid', gap: '18px' }}>
          <div style={{ ...CARD_STYLE, padding: '22px', display: 'grid', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontWeight: 700, color: '#075B55', fontSize: '0.96rem' }}>
              <CheckCircle2 size={16} />
              <span>Model Evaluation Summary</span>
            </div>

            <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.82rem', color: '#173C3A', lineHeight: 1.6, display: 'grid', gap: '6px' }}>
              <li>
                <strong>Discrimination:</strong> AUROC <strong>0.9782</strong> outperforms random baseline (0.4890) by <strong>+0.4892</strong>.
              </li>
              <li>
                <strong>Sensitivity:</strong> Captures <strong>{evalMetrics.recallPct}%</strong> of post-cutoff concerning variants at threshold {evalMetrics.threshold.toFixed(2)}.
              </li>
              <li>
                <strong>Specificity:</strong> <strong>{evalMetrics.specificityPct}%</strong> specificity with <strong>+{ (evalMetrics.f1Pct - evalMetrics.baseline.f1Pct).toFixed(1)}%</strong> F1 lift over random guessing.
              </li>
            </ul>

            <div style={{ background: '#FFFBEB', border: '1px solid rgba(217, 119, 6, 0.25)', borderRadius: '11px', padding: '10px 12px', fontSize: '0.76rem', color: '#92400E', display: 'flex', gap: '8px', alignItems: 'flex-start', lineHeight: 1.45 }}>
              <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>MED-02 Benchmark Notice:</strong> {MED02_REPORT.note} Live FASTA predictions use your uploaded sequence via the FastAPI backend.
              </div>
            </div>
          </div>

          {/* Complete PDF Report Card */}
          <div style={{ ...CARD_STYLE, padding: '22px', background: 'linear-gradient(145deg, #075B55 0%, #087F73 100%)', color: '#FFFFFF' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span className="font-display" style={{ fontWeight: 700, fontSize: '1.04rem' }}>
                Complete Pipeline PDF Report
              </span>
              <span className="mono-tag" style={{ fontSize: '0.7rem', background: 'rgba(255,255,255,0.16)', padding: '3px 8px', borderRadius: '999px' }}>
                PDF 1.4
              </span>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'rgba(234, 245, 241, 0.88)', lineHeight: 1.5, marginBottom: '14px' }}>
              Downloads a structured PDF summarizing your FASTA sequence metrics, Organ Tropism
              scores, RK4 simulation, PDB 6VXX structure, conserved regions, and evaluation metrics.
            </p>
            <div style={{ display: 'grid', gap: '8px' }}>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="btn btn-mint"
                style={{ width: '100%', justifyContent: 'center', padding: '11px 16px', fontSize: '0.88rem', fontWeight: 700 }}
              >
                <Download size={16} />
                Download Complete PDF Report
              </button>
              <a
                href={getPdfReportUrl(analysisResult?.analysisId)}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline-light"
                style={{ width: '100%', justifyContent: 'center', padding: '9px 14px', fontSize: '0.8rem' }}
              >
                <FileText size={14} />
                Generate PDF via Backend API
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* 5.5. Complete MED-02 Model Evaluation Report (from attached PDF) */}
      <div style={{ ...CARD_STYLE, padding: '26px 28px', display: 'grid', gap: '20px' }}>
        <div style={{ borderBottom: '2px solid rgba(36, 97, 143, 0.25)', paddingBottom: '12px' }}>
          <h3 className="font-display" style={{ fontSize: '1.35rem', fontWeight: 800, color: '#1E4E79' }}>
            {MED02_REPORT.title}
          </h3>
          <div style={{ fontSize: '0.82rem', color: 'rgba(23,60,58,0.78)', marginTop: '4px' }}>
            Generated: <strong>{MED02_REPORT.generatedUtc}</strong> | Strict Temporal Cutoff:{' '}
            <strong>{MED02_REPORT.cutoffDate}</strong> | Train Rows:{' '}
            <strong>{MED02_REPORT.trainRows}</strong> | Holdout Rows:{' '}
            <strong>{MED02_REPORT.holdoutRows}</strong>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'rgba(23,60,58,0.68)', marginTop: '6px', fontStyle: 'italic' }}>
            Note: {MED02_REPORT.note}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
          {/* 1. Headline Evaluation Metrics */}
          <div>
            <h4 className="font-display" style={{ fontSize: '1rem', fontWeight: 700, color: '#1E4E79', marginBottom: '10px' }}>
              1. Headline Evaluation Metrics
            </h4>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid rgba(8,127,115,0.16)', textAlign: 'left', color: '#075B55', fontSize: '0.72rem' }}>
                    <th style={{ padding: '7px 8px' }}>Metric</th>
                    <th style={{ padding: '7px 8px' }}>Pre-Cutoff OOF</th>
                    <th style={{ padding: '7px 8px' }}>Holdout (&ge; Cutoff)</th>
                    <th style={{ padding: '7px 8px' }}>Random Baseline</th>
                  </tr>
                </thead>
                <tbody>
                  {MED02_REPORT.headlineMetrics.map((row) => (
                    <tr key={row.metric} style={tableRow}>
                      <td style={{ padding: '8px', fontWeight: 600, color: '#173C3A' }}>{row.metric}</td>
                      <td className="mono-tag" style={{ padding: '8px' }}>{row.preCutoffOof}</td>
                      <td className="mono-tag" style={{ padding: '8px', fontWeight: 700, color: '#075B55' }}>{row.holdout}</td>
                      <td className="mono-tag" style={{ padding: '8px', color: 'rgba(23,60,58,0.68)' }}>{row.randomBaseline}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. Ensemble Components & 3. Zero-Leakage Audit */}
          <div style={{ display: 'grid', gap: '18px' }}>
            <div>
              <h4 className="font-display" style={{ fontSize: '1rem', fontWeight: 700, color: '#1E4E79', marginBottom: '10px' }}>
                2. Ensemble Components &amp; Holdout AUROC
              </h4>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid rgba(8,127,115,0.16)', textAlign: 'left', color: '#075B55', fontSize: '0.72rem' }}>
                    <th style={{ padding: '7px 8px' }}>Model</th>
                    <th style={{ padding: '7px 8px' }}>Blend Weight</th>
                    <th style={{ padding: '7px 8px' }}>Holdout AUROC</th>
                  </tr>
                </thead>
                <tbody>
                  {MED02_REPORT.ensembleComponents.map((c) => (
                    <tr key={c.model} style={tableRow}>
                      <td style={{ padding: '8px', fontWeight: c.model === 'Weighted Blend' ? 800 : 600, color: '#173C3A' }}>{c.model}</td>
                      <td className="mono-tag" style={{ padding: '8px' }}>{c.blendWeight}</td>
                      <td className="mono-tag" style={{ padding: '8px', fontWeight: 700, color: '#075B55' }}>{c.holdoutAuroc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ background: '#F4FAF8', borderRadius: '14px', padding: '14px 16px', border: '1px solid rgba(8,127,115,0.16)' }}>
              <h4 className="font-display" style={{ fontSize: '0.96rem', fontWeight: 700, color: '#1E4E79', marginBottom: '6px' }}>
                3. Zero-Leakage Audit &amp; Confusion Matrix (@0.50)
              </h4>
              <div style={{ fontSize: '0.82rem', color: '#173C3A', lineHeight: 1.6 }}>
                Max train date: <strong>{MED02_REPORT.zeroLeakageAudit.maxTrainDate}</strong> | Min holdout date:{' '}
                <strong>{MED02_REPORT.zeroLeakageAudit.minHoldoutDate}</strong> | Cutoff check passed:{' '}
                <strong style={{ color: '#087F73' }}>True</strong>
                <br />
                Confusion Matrix (Holdout @ 0.50):{' '}
                <span className="mono-tag" style={{ fontWeight: 700 }}>
                  TN={MED02_REPORT.zeroLeakageAudit.confusionMatrix.TN}, FP=
                  {MED02_REPORT.zeroLeakageAudit.confusionMatrix.FP}, FN=
                  {MED02_REPORT.zeroLeakageAudit.confusionMatrix.FN}, TP=
                  {MED02_REPORT.zeroLeakageAudit.confusionMatrix.TP}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Feature Contract */}
        <div>
          <h4 className="font-display" style={{ fontSize: '1rem', fontWeight: 700, color: '#1E4E79', marginBottom: '8px' }}>
            4. Feature Contract
          </h4>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {MED02_REPORT.featureContract.map((f) => (
              <span
                key={f}
                className="mono-tag"
                style={{
                  background: '#EAF5F1',
                  color: '#075B55',
                  padding: '5px 10px',
                  borderRadius: '999px',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                }}
              >
                {f}
              </span>
            ))}
          </div>
        </div>

        {/* 5. Top 15 Holdout Threat Predictions */}
        <div>
          <h4 className="font-display" style={{ fontSize: '1rem', fontWeight: 700, color: '#1E4E79', marginBottom: '10px' }}>
            5. Top 15 Holdout Threat Predictions
          </h4>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid rgba(8,127,115,0.16)', textAlign: 'left', color: '#075B55', fontSize: '0.72rem' }}>
                  <th style={{ padding: '7px 8px' }}>pathogen</th>
                  <th style={{ padding: '7px 8px' }}>gene</th>
                  <th style={{ padding: '7px 8px' }}>pos</th>
                  <th style={{ padding: '7px 8px' }}>wt</th>
                  <th style={{ padding: '7px 8px' }}>mut</th>
                  <th style={{ padding: '7px 8px' }}>target</th>
                  <th style={{ padding: '7px 8px' }}>pred_prob</th>
                </tr>
              </thead>
              <tbody>
                {MED02_REPORT.top15HoldoutPredictions.map((row, idx) => (
                  <tr key={idx} style={tableRow}>
                    <td style={{ padding: '7px 8px', fontWeight: 600, color: '#173C3A' }}>{row.pathogen}</td>
                    <td className="mono-tag" style={{ padding: '7px 8px' }}>{row.gene}</td>
                    <td className="mono-tag" style={{ padding: '7px 8px' }}>{row.pos}</td>
                    <td className="mono-tag" style={{ padding: '7px 8px' }}>{row.wt}</td>
                    <td className="mono-tag" style={{ padding: '7px 8px', fontWeight: 700 }}>{row.mut}</td>
                    <td className="mono-tag" style={{ padding: '7px 8px' }}>
                      <span
                        style={{
                          padding: '2px 7px',
                          borderRadius: '999px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          background: row.target === 1 ? '#FEF2F2' : '#F1F5F9',
                          color: row.target === 1 ? '#991B1B' : '#475569',
                        }}
                      >
                        {row.target}
                      </span>
                    </td>
                    <td className="mono-tag" style={{ padding: '7px 8px', fontWeight: 800, color: '#075B55' }}>{row.pred_prob}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom Back Navigation */}
      <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
        <Link
          to="/modules/vulnerability-identification"
          className="btn btn-outline-light"
          style={{ padding: '12px 20px', fontSize: '0.92rem' }}
        >
          <ArrowLeft size={17} />
          <span>Back to Vulnerability Identification</span>
        </Link>
      </div>

      <style>{`
        @media (max-width: 1024px) {
          .eval-kpi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          }
          .eval-charts-grid, .eval-bottom-grid, .timeline-grid {
            grid-template-columns: 1fr !important;
          }
        }
        @media (max-width: 600px) {
          .eval-kpi-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}

const headerBadge = {
  padding: '5px 11px',
  borderRadius: '999px',
  background: 'rgba(255, 255, 255, 0.1)',
  border: '1px solid rgba(189, 229, 220, 0.25)',
  fontSize: '0.74rem',
  color: '#EAF5F1',
};

const kpiCardStyle = {
  ...CARD_STYLE,
  padding: '16px 18px',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: '12px',
};

const kpiLabel = {
  fontSize: '0.7rem',
  fontWeight: 700,
  color: 'rgba(23, 60, 58, 0.65)',
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
};

const kpiNum = {
  fontSize: '1.6rem',
  fontWeight: 800,
  color: '#173C3A',
  lineHeight: 1.2,
};

const kpiDesc = {
  fontSize: '0.74rem',
  color: 'rgba(23, 60, 58, 0.68)',
  marginTop: '2px',
};

const demoMini = {
  fontSize: '0.64rem',
  fontWeight: 700,
  padding: '2px 6px',
  borderRadius: '999px',
  background: '#EAF5F1',
  color: '#075B55',
};

const timelineBox = {
  background: '#F4FAF8',
  border: '1px solid rgba(8, 127, 115, 0.18)',
  borderRadius: '14px',
  padding: '12px 14px',
};

const timelineTag = {
  fontSize: '0.68rem',
  fontWeight: 700,
  color: '#087F73',
  marginBottom: '4px',
};

const cmPill = (bg, color) => ({
  padding: '4px 9px',
  borderRadius: '999px',
  fontSize: '0.74rem',
  fontWeight: 700,
  background: bg,
  color,
});

const tableRow = {
  borderBottom: '1px solid rgba(8, 127, 115, 0.1)',
};
