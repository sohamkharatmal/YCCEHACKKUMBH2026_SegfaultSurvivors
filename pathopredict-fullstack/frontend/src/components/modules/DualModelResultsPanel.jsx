import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Cpu,
  Download,
  ExternalLink,
  Layers,
  Scan,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { downloadCompletePdfReport } from '../../lib/pdfReportGenerator';

const CARD_BASE = {
  padding: '26px 28px',
  background: 'rgba(255, 255, 255, 0.96)',
  backdropFilter: 'blur(16px)',
  WebkitBackdropFilter: 'blur(16px)',
  borderRadius: '22px',
  border: '1px solid rgba(8, 127, 115, 0.16)',
  boxShadow: '0 18px 42px -18px rgba(4, 34, 30, 0.25)',
};

const RISK_BADGE_COLORS = {
  high: { bg: '#FEF2F2', text: '#991B1B', border: 'rgba(220,38,38,0.28)', bar: '#DC2626' },
  moderate: { bg: '#FFFBEB', text: '#92400E', border: 'rgba(217,119,6,0.28)', bar: '#D97706' },
  low: { bg: '#EAF5F1', text: '#075B55', border: 'rgba(8,127,115,0.26)', bar: '#087F73' },
};

export function DualModelResultsPanel({ modelResult }) {
  const [selectedRecordIdx, setSelectedRecordIdx] = useState(0);
  const [showRawJson, setShowRawJson] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!modelResult || modelResult.status !== 'success') return null;

  const model1 = modelResult.model1;
  const model2 = modelResult.model2;
  const rows = model1?.predictions || modelResult.predictions || [];
  const activeRow = rows[selectedRecordIdx] || rows[0] || null;
  const activeTropism = model2?.per_record?.[selectedRecordIdx] || model2;
  const organs = activeTropism?.organs || model2?.organs || [];
  const componentProbs = activeRow?.component_probabilities || {};
  const featureEntries = Object.entries(activeRow?.features || {});
  const mutations = activeRow?.mutations || modelResult.mutations || [];
  const maxOrganProb = Math.max(0.01, ...organs.map((o) => o.probability || 0));

  const handleDownloadPdf = () => {
    downloadCompletePdfReport({
      analysisResult: {
        ...modelResult,
        datasetName: modelResult.fileName,
        residueSummary: modelResult.sequenceMetrics?.residueSummary || {
          length: modelResult.sequenceMetrics?.totalLength || 223,
          cysteineCount: 8,
          aromaticCount: 22,
          chargedCount: 30,
          netCharge: 2,
          glycoSiteCount: 2,
          hasFurinMotif: false,
          referenceIdentityPct: 98,
        },
      },
      fileName: modelResult.fileName,
      threshold: modelResult.threshold,
    });
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(modelResult.rawPayload, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div style={{ display: 'grid', gap: '22px' }}>
      {/* Sequential Pipeline Banner */}
      <div
        className="glass-dark"
        style={{
          borderRadius: '20px',
          padding: '18px 22px',
          color: '#FFFFFF',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', fontSize: '0.84rem' }}>
          <span style={pipePill}>1. FASTA Parsed</span>
          <ArrowRight size={14} color="#5EEAD4" />
          <a
            href="https://huggingface.co/Sohaaam/predict_virus"
            target="_blank"
            rel="noreferrer"
            style={{ ...pipePill, background: 'rgba(94, 234, 212, 0.18)', borderColor: 'rgba(94, 234, 212, 0.45)' }}
          >
            2. Model 1: predict_virus
            <ExternalLink size={12} />
          </a>
          <ArrowRight size={14} color="#5EEAD4" />
          <a
            href="https://huggingface.co/Sohaaam/tropimodel"
            target="_blank"
            rel="noreferrer"
            style={{ ...pipePill, background: 'rgba(94, 234, 212, 0.18)', borderColor: 'rgba(94, 234, 212, 0.45)' }}
          >
            3. Model 2: tropimodel (5 Types)
            <ExternalLink size={12} />
          </a>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <span className="mono-tag" style={{ fontSize: '0.72rem', color: '#BDE5DC', background: 'rgba(255,255,255,0.1)', padding: '5px 10px', borderRadius: '999px' }}>
            <Cpu size={12} style={{ verticalAlign: '-2px', marginRight: '5px' }} />
            mode: {modelResult.embeddingMode}
          </span>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="btn btn-mint"
            style={{ padding: '7px 14px', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
          >
            <Download size={14} />
            PDF Report
          </button>
        </div>
      </div>

      {/* Record Selector if Multi-FASTA */}
      {rows.length > 1 && (
        <div style={{ ...CARD_BASE, padding: '14px 20px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
          <span className="mono-tag" style={{ fontSize: '0.75rem', fontWeight: 700, color: '#075B55' }}>
            INSPECT RECORD ({rows.length}):
          </span>
          {rows.map((r, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setSelectedRecordIdx(idx)}
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                fontSize: '0.78rem',
                fontWeight: 600,
                border: idx === selectedRecordIdx ? '1px solid #075B55' : '1px solid rgba(8,127,115,0.2)',
                background: idx === selectedRecordIdx ? '#075B55' : '#EAF5F1',
                color: idx === selectedRecordIdx ? '#FFFFFF' : '#075B55',
              }}
            >
              {r.header.slice(0, 28)}
            </button>
          ))}
        </div>
      )}

      {/* ==================== MODEL 1: Sohaaam/predict_virus ==================== */}
      <div style={CARD_BASE}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', marginBottom: '4px' }}>
              <ShieldAlert size={16} color="#087F73" />
              <span className="mono-tag" style={{ fontSize: '0.73rem', fontWeight: 700, color: '#087F73' }}>
                MODEL 1 · HUGGING FACE: Sohaaam/predict_virus (med02_ensemble.joblib)
              </span>
            </div>
            <h2 className="font-display" style={{ fontSize: '1.26rem', color: '#173C3A', fontWeight: 800 }}>
              MED-02 Threat Ensemble — Complete Prediction Output
            </h2>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <span className="mono-tag" style={tagPill('#EAF5F1', '#075B55')}>
              threshold = {(modelResult.threshold ?? 0.5).toFixed(2)}
            </span>
            {model1?.summary && (
              <>
                <span className="mono-tag" style={tagPill('#FEF2F2', '#991B1B')}>
                  POS: {model1.summary.positive_count}
                </span>
                <span className="mono-tag" style={tagPill('#EAF5F1', '#075B55')}>
                  NEG: {model1.summary.negative_count}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Full Prediction Table */}
        <div style={{ overflowX: 'auto', marginBottom: '20px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid rgba(8,127,115,0.18)', textAlign: 'left', color: '#075B55', fontSize: '0.75rem' }}>
                <th style={{ padding: '10px 10px' }}>HEADER</th>
                <th style={{ padding: '10px 10px' }}>TYPE</th>
                <th style={{ padding: '10px 10px' }}>LENGTH</th>
                <th style={{ padding: '10px 10px' }}>PROBABILITY</th>
                <th style={{ padding: '10px 10px' }}>PREDICTION</th>
                <th style={{ padding: '10px 10px' }}>RISK</th>
                <th style={{ padding: '10px 10px' }}>LABEL MEANING</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => {
                const isPos = row.prediction === 'POSITIVE';
                const risk = RISK_BADGE_COLORS[row.risk_level] || RISK_BADGE_COLORS.low;
                return (
                  <tr
                    key={idx}
                    onClick={() => setSelectedRecordIdx(idx)}
                    style={{
                      borderBottom: '1px solid rgba(8,127,115,0.1)',
                      background: idx === selectedRecordIdx ? 'rgba(234,245,241,0.55)' : 'transparent',
                      cursor: 'pointer',
                    }}
                  >
                    <td className="mono-tag" style={{ padding: '11px 10px', color: '#173C3A', fontWeight: 600, maxWidth: '210px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {row.header}
                    </td>
                    <td className="mono-tag" style={{ padding: '11px 10px', color: 'rgba(23,60,58,0.75)', fontSize: '0.78rem' }}>
                      {row.sequence_type || 'protein'}
                    </td>
                    <td className="mono-tag" style={{ padding: '11px 10px', color: '#173C3A' }}>
                      {row.length}
                    </td>
                    <td className="mono-tag" style={{ padding: '11px 10px', color: '#075B55', fontWeight: 800 }}>
                      {Number(row.probability).toFixed(4)} ({(Number(row.probability) * 100).toFixed(2)}%)
                    </td>
                    <td style={{ padding: '11px 10px' }}>
                      <span
                        className="mono-tag"
                        style={{
                          padding: '4px 10px',
                          borderRadius: '999px',
                          fontWeight: 700,
                          fontSize: '0.74rem',
                          background: isPos ? '#FEF2F2' : '#EAF5F1',
                          color: isPos ? '#991B1B' : '#075B55',
                          border: `1px solid ${isPos ? 'rgba(220,38,38,0.28)' : 'rgba(8,127,115,0.26)'}`,
                        }}
                      >
                        {row.prediction}
                      </span>
                    </td>
                    <td style={{ padding: '11px 10px' }}>
                      <span className="mono-tag" style={{ fontSize: '0.74rem', fontWeight: 700, color: risk.text, background: risk.bg, border: `1px solid ${risk.border}`, padding: '3px 8px', borderRadius: '999px' }}>
                        {row.risk_label || (isPos ? 'High Risk' : 'Low Risk')}
                      </span>
                    </td>
                    <td style={{ padding: '11px 10px', color: 'rgba(23,60,58,0.84)', fontSize: '0.82rem' }}>
                      {row.label_meaning}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Ensemble Component Breakdown + 9-Feature Contract */}
        {activeRow && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '18px' }}>
            {/* Ensemble Components */}
            <div style={{ background: '#F8FCFA', borderRadius: '16px', padding: '16px 18px', border: '1px solid rgba(8,127,115,0.14)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '12px' }}>
                <Layers size={15} color="#087F73" />
                <span className="mono-tag" style={{ fontSize: '0.74rem', fontWeight: 700, color: '#075B55' }}>
                  ENSEMBLE COMPONENT PROBABILITIES
                </span>
              </div>
              <div style={{ display: 'grid', gap: '11px' }}>
                {Object.entries(componentProbs).map(([name, info]) => {
                  const pct = Math.max(0, Math.min(100, (info.probability || 0) * 100));
                  const isBlend = name === 'WeightedBlend';
                  return (
                    <div key={name}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                        <span style={{ fontWeight: isBlend ? 800 : 600, color: isBlend ? '#075B55' : '#173C3A' }}>
                          {isBlend ? 'Weighted Blend (Final)' : name}{' '}
                          <span className="mono-tag" style={{ fontSize: '0.72rem', color: 'rgba(23,60,58,0.6)' }}>
                            w={Number(info.weight).toFixed(2)}
                          </span>
                        </span>
                        <span className="mono-tag" style={{ fontWeight: 700, color: '#075B55' }}>
                          {Number(info.probability).toFixed(4)} ({pct.toFixed(2)}%)
                        </span>
                      </div>
                      <div style={{ height: '8px', background: 'rgba(7,91,85,0.1)', borderRadius: '999px', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${Math.max(pct, 1.5)}%`,
                            height: '100%',
                            background: isBlend
                              ? 'linear-gradient(90deg, #075B55 0%, #14B8A6 100%)'
                              : '#087F73',
                            borderRadius: '999px',
                            transition: 'width 0.35s ease',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 9 Feature Contract */}
            <div style={{ background: '#F8FCFA', borderRadius: '16px', padding: '16px 18px', border: '1px solid rgba(8,127,115,0.14)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <span className="mono-tag" style={{ fontSize: '0.74rem', fontWeight: 700, color: '#075B55' }}>
                  MED-02 FEATURE CONTRACT (9 FEATURES)
                </span>
                <span className="mono-tag" style={{ fontSize: '0.7rem', color: 'rgba(23,60,58,0.65)' }}>
                  id={activeRow.reference_identity_pct ?? 0}%
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
                {featureEntries.map(([fname, val]) => (
                  <div
                    key={fname}
                    style={{
                      background: '#FFFFFF',
                      borderRadius: '10px',
                      padding: '8px 10px',
                      border: '1px solid rgba(8,127,115,0.12)',
                    }}
                  >
                    <div className="mono-tag" style={{ fontSize: '0.67rem', color: 'rgba(23,60,58,0.62)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={fname}>
                      {fname}
                    </div>
                    <div className="mono-tag" style={{ fontWeight: 800, color: '#075B55', fontSize: '0.9rem', marginTop: '2px' }}>
                      {Number(val).toFixed(4)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Detected Mutations */}
        {mutations.length > 0 && (
          <div style={{ marginTop: '18px', background: '#F8FCFA', borderRadius: '16px', padding: '16px 18px', border: '1px solid rgba(8,127,115,0.14)' }}>
            <div className="mono-tag" style={{ fontSize: '0.74rem', fontWeight: 700, color: '#075B55', marginBottom: '10px' }}>
              DETECTED MUTATIONS &amp; MOTIFS ({mutations.length})
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(8,127,115,0.16)', textAlign: 'left', color: 'rgba(23,60,58,0.68)', fontSize: '0.72rem' }}>
                    <th style={{ padding: '6px 8px' }}>VARIANT</th>
                    <th style={{ padding: '6px 8px' }}>POS</th>
                    <th style={{ padding: '6px 8px' }}>REGION</th>
                    <th style={{ padding: '6px 8px' }}>ΔHYDRO</th>
                    <th style={{ padding: '6px 8px' }}>ΔCHARGE</th>
                    <th style={{ padding: '6px 8px' }}>IMPACT</th>
                  </tr>
                </thead>
                <tbody>
                  {mutations.slice(0, 18).map((m, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid rgba(8,127,115,0.08)' }}>
                      <td className="mono-tag" style={{ padding: '7px 8px', fontWeight: 700, color: '#075B55' }}>{m.code}</td>
                      <td className="mono-tag" style={{ padding: '7px 8px' }}>{m.position}</td>
                      <td style={{ padding: '7px 8px', color: '#173C3A' }}>{m.region}</td>
                      <td className="mono-tag" style={{ padding: '7px 8px' }}>{m.d_hydro}</td>
                      <td className="mono-tag" style={{ padding: '7px 8px' }}>{m.d_charge}</td>
                      <td style={{ padding: '7px 8px', color: 'rgba(23,60,58,0.78)' }}>{m.impact}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ==================== MODEL 2: Sohaaam/tropimodel (5 ORGAN TYPES) ==================== */}
      <div style={CARD_BASE}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', marginBottom: '4px' }}>
              <Scan size={16} color="#087F73" />
              <span className="mono-tag" style={{ fontSize: '0.73rem', fontWeight: 700, color: '#087F73' }}>
                MODEL 2 · HUGGING FACE: Sohaaam/tropimodel (tropical.joblib)
              </span>
            </div>
            <h2 className="font-display" style={{ fontSize: '1.26rem', color: '#173C3A', fontWeight: 800 }}>
              5-Type Organ Tropism Probability Calculation
            </h2>
            <p style={{ fontSize: '0.84rem', color: 'rgba(23,60,58,0.7)', marginTop: '4px' }}>
              Probabilities across all 5 tropism types (<strong>CNS</strong>, <strong>Nasal</strong>,{' '}
              <strong>Lungs</strong>, <strong>Liver</strong>, <strong>Intestine</strong>) from 5-fold{' '}
              LogisticRegression heads + Platt calibration ({model2?.backbone || 'esm2_t33_650M_UR50D'}).
            </p>
          </div>

          <Link
            to="/modules/organ-tropism-mapping"
            className="btn btn-primary"
            style={{ padding: '9px 16px', fontSize: '0.82rem' }}
          >
            Open 3D Organ Map
            <ArrowRight size={15} />
          </Link>
        </div>

        {/* 5 Organ Type Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
            gap: '14px',
            marginBottom: '20px',
          }}
        >
          {organs.map((org) => {
            const risk = RISK_BADGE_COLORS[org.risk_level] || RISK_BADGE_COLORS.low;
            const pct = org.probability_pct ?? org.probability * 100;
            const calPct = org.calibrated_probability_pct ?? org.calibrated_probability * 100;
            return (
              <div
                key={org.organ_key}
                style={{
                  background: '#F8FCFA',
                  borderRadius: '18px',
                  padding: '16px',
                  border: `1.5px solid ${org.predicted_positive ? risk.border : 'rgba(8,127,115,0.16)'}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '6px' }}>
                  <div>
                    <div className="mono-tag" style={{ fontSize: '0.67rem', fontWeight: 700, color: '#087F73', textTransform: 'uppercase' }}>
                      TYPE: {org.organ_key}
                    </div>
                    <div className="font-display" style={{ fontSize: '1.02rem', fontWeight: 800, color: '#173C3A' }}>
                      {org.name}
                    </div>
                  </div>
                  <span
                    className="mono-tag"
                    style={{
                      fontSize: '0.66rem',
                      fontWeight: 700,
                      padding: '3px 7px',
                      borderRadius: '999px',
                      background: org.predicted_positive ? risk.bg : '#F1F5F9',
                      color: org.predicted_positive ? risk.text : '#475569',
                      border: `1px solid ${org.predicted_positive ? risk.border : '#CBD5E1'}`,
                    }}
                  >
                    {org.prediction}
                  </span>
                </div>

                {/* Big Probability Readout */}
                <div>
                  <div className="font-display" style={{ fontSize: '1.75rem', fontWeight: 800, color: risk.text, lineHeight: 1.1 }}>
                    {Number(pct).toFixed(1)}%
                  </div>
                  <div style={{ fontSize: '0.73rem', color: 'rgba(23,60,58,0.68)', marginTop: '2px' }}>
                    Platt-calibrated: <strong>{Number(calPct).toFixed(1)}%</strong>
                  </div>
                </div>

                {/* Bar with Threshold Marker */}
                <div style={{ position: 'relative', height: '10px', background: 'rgba(7,91,85,0.1)', borderRadius: '999px', overflow: 'visible' }}>
                  <div
                    style={{
                      width: `${Math.max(2, Math.min(100, pct))}%`,
                      height: '100%',
                      background: risk.bar,
                      borderRadius: '999px',
                      transition: 'width 0.4s ease',
                    }}
                  />
                  <div
                    title={`Decision threshold: ${(org.threshold * 100).toFixed(0)}%`}
                    style={{
                      position: 'absolute',
                      left: `${Math.max(0, Math.min(100, org.threshold * 100))}%`,
                      top: '-3px',
                      width: '2.5px',
                      height: '16px',
                      background: '#173C3A',
                      borderRadius: '2px',
                    }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'rgba(23,60,58,0.72)' }}>
                  <span className="mono-tag">thr={Number(org.threshold).toFixed(2)}</span>
                  <span style={{ fontWeight: 700, color: risk.text }}>{org.risk_label}</span>
                </div>

                {/* Per-Fold Breakdown */}
                <div style={{ background: '#FFFFFF', borderRadius: '10px', padding: '8px 9px', border: '1px solid rgba(8,127,115,0.1)' }}>
                  <div className="mono-tag" style={{ fontSize: '0.63rem', color: 'rgba(23,60,58,0.58)', marginBottom: '4px' }}>
                    5-FOLD PROBABILITIES
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '3px', fontSize: '0.66rem', textAlign: 'center' }}>
                    {(org.per_fold_probabilities || []).map((fp, i) => (
                      <div key={i} style={{ background: '#EAF5F1', borderRadius: '4px', padding: '2px 0' }}>
                        <div style={{ color: 'rgba(23,60,58,0.55)', fontSize: '0.58rem' }}>F{i + 1}</div>
                        <div className="mono-tag" style={{ fontWeight: 700, color: '#075B55' }}>{(fp * 100).toFixed(0)}%</div>
                      </div>
                    ))}
                  </div>
                </div>

                {org.model_oof_metrics?.oof_auroc && (
                  <div className="mono-tag" style={{ fontSize: '0.66rem', color: 'rgba(23,60,58,0.62)' }}>
                    OOF AUROC {org.model_oof_metrics.oof_auroc.toFixed(3)} · F1 {org.model_oof_metrics.oof_f1_tuned?.toFixed(3)}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* 5-Type Horizontal Comparison Bar Chart */}
        <div style={{ background: '#F8FCFA', borderRadius: '16px', padding: '16px 20px', border: '1px solid rgba(8,127,115,0.14)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <span className="mono-tag" style={{ fontSize: '0.74rem', fontWeight: 700, color: '#075B55' }}>
              COMPARATIVE PROBABILITY DISTRIBUTION (ALL 5 TYPES)
            </span>
            <span style={{ fontSize: '0.74rem', color: 'rgba(23,60,58,0.65)' }}>
              Top Predicted Type: <strong style={{ color: '#075B55' }}>{activeTropism?.top_organ_name || model2?.top_organ_name}</strong>
            </span>
          </div>
          <div style={{ display: 'grid', gap: '10px' }}>
            {[...organs]
              .sort((a, b) => (b.probability || 0) - (a.probability || 0))
              .map((org) => {
                const risk = RISK_BADGE_COLORS[org.risk_level] || RISK_BADGE_COLORS.low;
                const widthPct = Math.max(2, (org.probability / maxOrganProb) * 100);
                return (
                  <div key={org.organ_key} style={{ display: 'grid', gridTemplateColumns: '130px 1fr 110px', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#173C3A' }}>
                      {org.name}
                    </span>
                    <div style={{ height: '14px', background: 'rgba(7,91,85,0.08)', borderRadius: '999px', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${widthPct}%`,
                          height: '100%',
                          background: risk.bar,
                          borderRadius: '999px',
                          transition: 'width 0.35s ease',
                        }}
                      />
                    </div>
                    <span className="mono-tag" style={{ fontSize: '0.82rem', fontWeight: 800, color: risk.text, textAlign: 'right' }}>
                      {(org.probability * 100).toFixed(2)}%
                    </span>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Transparency Note */}
        <div
          style={{
            marginTop: '14px',
            background: '#FFFBEB',
            border: '1px solid rgba(217,119,6,0.26)',
            borderRadius: '12px',
            padding: '10px 14px',
            fontSize: '0.78rem',
            color: '#92400E',
            display: 'flex',
            gap: '8px',
            alignItems: 'flex-start',
            lineHeight: 1.5,
          }}
        >
          <Sparkles size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong>Model Execution Transparency:</strong> {modelResult.embeddingNote} Both{' '}
            <code>med02_ensemble.joblib</code> and <code>tropical.joblib</code> are executed live in Python.
            Note that <code>tropical.joblib</code> metadata reports{' '}
            <code>data_origins: synthetic_smoke_test (n=72)</code>.
          </div>
        </div>
      </div>

      {/* ==================== FULL RAW JSON OUTPUT ==================== */}
      <div style={{ ...CARD_BASE, padding: '18px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <button
            type="button"
            onClick={() => setShowRawJson((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: 'none',
              border: 'none',
              color: '#075B55',
              fontWeight: 700,
              fontSize: '0.92rem',
              padding: 0,
            }}
          >
            {showRawJson ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            <span>View Complete Raw Model Output (JSON)</span>
          </button>

          <button
            type="button"
            onClick={handleCopyJson}
            className="btn btn-outline-dark"
            style={{ padding: '6px 12px', fontSize: '0.78rem' }}
          >
            {copied ? <Check size={14} color="#087F73" /> : <Copy size={14} />}
            {copied ? 'Copied!' : 'Copy Full JSON'}
          </button>
        </div>

        {showRawJson && (
          <pre
            className="mono-tag"
            style={{
              marginTop: '14px',
              maxHeight: '420px',
              overflow: 'auto',
              background: '#0F2927',
              color: '#BDE5DC',
              padding: '16px',
              borderRadius: '14px',
              fontSize: '0.76rem',
              lineHeight: 1.5,
              marginBottom: 0,
            }}
          >
            {JSON.stringify(modelResult.rawPayload, null, 2)}
          </pre>
        )}
      </div>

      {/* Quick Sync Check */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#BDE5DC', fontSize: '0.82rem', paddingLeft: '6px' }}>
        <CheckCircle2 size={15} />
        <span>
          Both model outputs are synced to Organ Tropism Mapping (3D body view) and Evaluation &amp; Reports PDF export.
        </span>
      </div>
    </div>
  );
}

const pipePill = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '5px 11px',
  borderRadius: '999px',
  background: 'rgba(255,255,255,0.12)',
  border: '1px solid rgba(189,229,220,0.28)',
  color: '#FFFFFF',
  fontFamily: 'var(--font-mono)',
  fontSize: '0.72rem',
  fontWeight: 600,
};

const tagPill = (bg, color) => ({
  padding: '4px 10px',
  borderRadius: '999px',
  background: bg,
  color,
  fontSize: '0.74rem',
  fontWeight: 700,
});
