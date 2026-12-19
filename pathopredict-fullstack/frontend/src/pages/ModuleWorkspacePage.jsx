import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Play,
  Info,
  CheckCircle2,
  Dna,
  Scan,
  Activity,
  Box,
  ShieldCheck,
  UploadCloud,
  FileText,
  AlertCircle,
  Loader2,
  ServerOff,
  FileBarChart,
  History,
  Sliders,
} from 'lucide-react';
import { PLATFORM_MODULES } from '../data/platformData';
import { useAnalysis } from '../context/AnalysisContext';
import { FASTA_PRESETS, parseFastaText } from '../lib/tropismPipeline';
import {
  isValidFastaFileName,
  parseMultiFasta,
  calculateSequenceMetrics,
  runTrainedModelInference,
  fetchBackendHealth,
  fetchAnalysisHistory,
  fetchAnalysisById,
} from '../lib/modelInference';
import { Canvas3DWrapper } from '../components/three/Canvas3DWrapper';
import { ProteinStructureScene } from '../components/three/ProteinStructureScene';
import { MutationBackgroundScene } from '../components/three/MutationBackgroundScene';
import { TropismBackgroundScene } from '../components/three/TropismBackgroundScene';
import { HeroFallbackSVG } from '../components/three/HeroFallbackSVG';
import { OrganTropismMapView } from '../components/modules/OrganTropismMapView';
import { InfectionSpreadSimulationView } from '../components/modules/InfectionSpreadSimulationView';
import { ProteinVisualisationView } from '../components/modules/ProteinVisualisationView';
import { VulnerabilityIdentificationView } from '../components/modules/VulnerabilityIdentificationView';
import { EvaluationReportsView } from '../components/modules/EvaluationReportsView';
import { DualModelResultsPanel } from '../components/modules/DualModelResultsPanel';

const moduleIcons = {
  Dna,
  Scan,
  Activity,
  Box,
  ShieldCheck,
  FileBarChart,
};

function MutationSceneFallback() {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      <svg
        viewBox="0 0 1440 820"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
        style={{ width: '100%', height: '100%', opacity: 0.35 }}
      >
        <circle cx="1140" cy="300" r="110" stroke="#BDE5DC" strokeOpacity="0.35" strokeWidth="2" />
        <circle cx="260" cy="560" r="85" stroke="#5EEAD4" strokeOpacity="0.3" strokeDasharray="6 8" strokeWidth="2" />
        <path
          d="M980 180C1060 280 1200 220 1240 360C1280 500 1120 560 1190 680"
          stroke="#5EEAD4"
          strokeOpacity="0.45"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export function ModuleWorkspacePage() {
  const { moduleId } = useParams();
  const activeModule =
    PLATFORM_MODULES.find((m) => m.slug === moduleId) || PLATFORM_MODULES[0];

  const {
    fastaText,
    fileName,
    analysisResult,
    mlResult,
    updateFastaInput,
    runAnalysis,
    applyBackendMlResult,
    resetAnalysis,
  } = useAnalysis();

  const fileInputRef = useRef(null);
  const [uploadError, setUploadError] = useState('');

  // Mutation Analysis dedicated state
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploadedFastaText, setUploadedFastaText] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadedRecordCount, setUploadedRecordCount] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [sequenceMetrics, setSequenceMetrics] = useState(null);
  const [modelResult, setModelResult] = useState(mlResult);
  const [threatThreshold, setThreatThreshold] = useState(0.5);
  const [backendStatus, setBackendStatus] = useState({ status: 'checking', models_loaded: {} });
  const [recentHistory, setRecentHistory] = useState([]);

  useEffect(() => {
    let mounted = true;
    fetchBackendHealth().then((health) => {
      if (mounted) setBackendStatus(health);
    });
    fetchAnalysisHistory(6).then((items) => {
      if (mounted) setRecentHistory(items);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (mlResult && !modelResult) {
      setModelResult(mlResult);
      if (mlResult.sequenceMetrics) setSequenceMetrics(mlResult.sequenceMetrics);
    }
  }, [mlResult, modelResult]);

  // Kinetic simulation parameters for Infection Spread Simulation
  const [replicationRate, setReplicationRate] = useState(1.4);
  const [clearanceRate, setClearanceRate] = useState(0.75);

  const residueSummary = useMemo(() => {
    const parsed = parseFastaText(fastaText, fileName);
    const clean = parsed.cleanSeq;
    return {
      header: parsed.rawHeader || 'Unlabeled Sequence',
      datasetName: parsed.datasetName,
      pathogen: parsed.pathogen,
      length: clean.length,
      cysteineCount: (clean.match(/C/g) || []).length,
      aromaticCount: (clean.match(/[FYW]/g) || []).length,
      chargedCount: (clean.match(/[DEKRH]/g) || []).length,
    };
  }, [fastaText, fileName]);

  const processUploadedFastaFile = (file) => {
    if (!file) return;
    setUploadError('');
    setSequenceMetrics(null);
    setModelResult(null);

    if (!isValidFastaFileName(file.name)) {
      setUploadedFile(null);
      setUploadedFastaText('');
      setUploadedFileName('');
      setUploadedRecordCount(0);
      setUploadError('Invalid file type. Please upload a .fasta or .fa file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || '');
      try {
        const records = parseMultiFasta(text);
        setUploadedFile(file);
        setUploadedFastaText(text);
        setUploadedFileName(file.name);
        setUploadedRecordCount(records.length);
      } catch (err) {
        setUploadedFile(null);
        setUploadedFastaText('');
        setUploadedFileName('');
        setUploadedRecordCount(0);
        setUploadError(err?.message || 'Invalid FASTA file format.');
      }
    };
    reader.onerror = () => {
      setUploadError('Unable to read the selected file.');
    };
    reader.readAsText(file);
  };

  const handleMutationFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) processUploadedFastaFile(file);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) processUploadedFastaFile(file);
  };

  const handleRunMutationAnalysis = async () => {
    if (!uploadedFastaText || !uploadedFileName) {
      setUploadError('Please upload a valid .fasta or .fa file before running analysis.');
      return;
    }

    setUploadError('');
    setIsAnalyzing(true);
    setModelResult(null);

    try {
      const records = parseMultiFasta(uploadedFastaText);
      const metrics = calculateSequenceMetrics(records);
      setSequenceMetrics(metrics);

      // Baseline local update first (fallback if backend is offline)
      updateFastaInput(uploadedFastaText, uploadedFileName);
      runAnalysis(uploadedFastaText, uploadedFileName);

      // Call the REAL sequential HF backend (Model 1: predict_virus -> Model 2: tropimodel)
      const inference = await runTrainedModelInference({
        file: uploadedFile,
        fastaText: uploadedFastaText,
        fileName: uploadedFileName,
        threshold: threatThreshold,
      });
      setModelResult(inference);

      if (inference.status === 'success') {
        applyBackendMlResult(inference, uploadedFastaText, uploadedFileName);
        if (inference.sequenceMetrics) {
          setSequenceMetrics(inference.sequenceMetrics);
        }
        fetchAnalysisHistory(6).then((items) => setRecentHistory(items));
      }
    } catch (err) {
      setUploadError(err?.message || 'Failed to parse FASTA sequence.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLoadPresetSample = (preset) => {
    setUploadError('');
    setSequenceMetrics(null);
    setModelResult(null);
    try {
      const records = parseMultiFasta(preset.fasta);
      setUploadedFile(null);
      setUploadedFastaText(preset.fasta);
      setUploadedFileName(preset.datasetName);
      setUploadedRecordCount(records.length);
    } catch (err) {
      setUploadError(err?.message || 'Could not load preset FASTA.');
    }
  };

  const handleLoadHistoryItem = async (itemId) => {
    try {
      setUploadError('');
      const rec = await fetchAnalysisById(itemId);
      const payload = rec?.payload;
      if (!payload) return;
      const wrapped = {
        status: 'success',
        analysisId: payload.analysis_id || itemId,
        fileName: payload.file_name,
        pathogen: payload.pathogen,
        threshold: payload.threshold ?? 0.5,
        embeddingMode: payload.embedding_mode || 'biophysical_surrogate',
        embeddingNote: payload.embedding_note || '',
        sequenceMetrics: payload.sequence_metrics || null,
        mutations: payload.mutations || [],
        predictions: payload.results || [],
        model1: payload.model_1_predict_virus || null,
        model2: payload.model_2_tropimodel || null,
        organPredictions: payload.organ_predictions || [],
        rawPayload: payload,
      };
      setUploadedFileName(payload.file_name);
      setModelResult(wrapped);
      if (payload.sequence_metrics) setSequenceMetrics(payload.sequence_metrics);
      applyBackendMlResult(wrapped, '', payload.file_name);
    } catch (err) {
      setUploadError(err?.message || 'Failed to load saved analysis.');
    }
  };

  // Legacy handler for other modules (3D Protein Visualisation, Vulnerability Identification, etc.)
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || '');
      if (!text.trim()) {
        setUploadError('The uploaded FASTA file appears to be empty.');
        return;
      }
      updateFastaInput(text, file.name);
    };
    reader.onerror = () => {
      setUploadError('Unable to read the selected file.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleRunAnalysis = () => {
    setUploadError('');
    const res = runAnalysis();
    if (res && !res.isComplete && res.error) {
      setUploadError(res.error);
    }
  };

  const kineticPoints = useMemo(() => {
    const points = [];
    let load = 12;
    for (let day = 0; day <= 14; day++) {
      const x = 30 + (day / 14) * 340;
      const y = 160 - Math.min(130, Math.max(8, load * 1.15));
      points.push(`${x},${y.toFixed(1)}`);
      const growth = load * (replicationRate - clearanceRate) * 0.35;
      load = Math.max(4, Math.min(110, load + growth - day * 1.4));
    }
    return points.join(' ');
  }, [replicationRate, clearanceRate]);

  const ActiveIcon = moduleIcons[activeModule.icon] || Dna;
  const isTropismPage = activeModule.slug === 'organ-tropism-mapping';
  const isMutationPage = activeModule.slug === 'mutation-analysis';
  const isSimulationPage = activeModule.slug === 'infection-spread-simulation';
  const isProteinPage = activeModule.slug === '3d-protein-visualisation';
  const isVulnerabilityPage = activeModule.slug === 'vulnerability-identification';
  const isEvaluationPage = activeModule.slug === 'evaluation-reports';
  const hasImmersiveBg =
    isMutationPage ||
    isTropismPage ||
    isSimulationPage ||
    isProteinPage ||
    isVulnerabilityPage ||
    isEvaluationPage;
  const analyzed = Boolean(analysisResult?.isComplete);

  return (
    <main
      style={{
        position: 'relative',
        overflow: 'hidden',
        minHeight: 'calc(100vh - 74px)',
        background: hasImmersiveBg
          ? 'radial-gradient(circle at 75% 35%, rgba(8, 127, 115, 0.52) 0%, #075B55 62%, #05443F 100%)'
          : 'linear-gradient(180deg, #075B55 0%, #087F73 250px, #EAF5F1 250px, #EAF5F1 100%)',
        padding: '36px 0 84px',
      }}
    >
      {/* Full-Section Immersive 3D Biological Environment for Mutation Analysis & Organ Tropism Mapping */}
      {hasImmersiveBg && (
        <>
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 0,
              pointerEvents: 'none',
            }}
          >
            <Canvas3DWrapper
              camera={{ position: [0, 0, 7.4], fov: 44 }}
              fallback={<MutationSceneFallback />}
              style={{ width: '100%', height: '100%', pointerEvents: 'none' }}
            >
              {isTropismPage ? <TropismBackgroundScene /> : <MutationBackgroundScene />}
            </Canvas3DWrapper>
          </div>
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 1,
              pointerEvents: 'none',
              background:
                'radial-gradient(ellipse 64% 75% at 32% 55%, rgba(5, 68, 63, 0.48) 0%, rgba(5, 68, 63, 0.16) 60%, transparent 100%)',
            }}
          />
        </>
      )}

      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        <div style={{ marginBottom: '22px' }}>
          <Link
            to="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              color: '#BDE5DC',
              fontSize: '0.92rem',
              fontWeight: 500,
            }}
          >
            <ArrowLeft size={16} />
            Back to Homepage
          </Link>
        </div>

        {/* Workspace Header */}
        <div
          className="glass-dark"
          style={{
            borderRadius: '24px',
            padding: '28px 32px',
            color: '#FFFFFF',
            marginBottom: '24px',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '20px',
          }}
        >
          <div style={{ maxWidth: '720px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <ActiveIcon size={18} color="#BDE5DC" />
              <span className="mono-tag" style={{ color: '#BDE5DC', fontWeight: 600 }}>
                {activeModule.tag}
              </span>
            </div>
            <h1 className="font-display" style={{ fontSize: 'clamp(1.65rem, 3vw, 2.3rem)', fontWeight: 700 }}>
              {activeModule.title}
            </h1>
            <p style={{ color: 'rgba(234, 245, 241, 0.86)', marginTop: '8px', fontSize: '0.98rem', lineHeight: 1.6 }}>
              {activeModule.description}
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 16px',
              borderRadius: '14px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(189, 229, 220, 0.25)',
              fontSize: '0.84rem',
              color: '#EAF5F1',
            }}
          >
            <Info size={16} color="#BDE5DC" />
            <span>
              {isMutationPage
                ? uploadedFileName
                  ? `Uploaded: ${uploadedFileName}`
                  : 'Awaiting User FASTA Upload'
                : analyzed
                  ? `Active Dataset: ${analysisResult.datasetName}`
                  : 'HPA/GTEx & Sequence Pipeline'}
            </span>
          </div>
        </div>

        {/* Module Switcher Tabs */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'nowrap',
            overflowX: 'auto',
            gap: '8px',
            marginBottom: '28px',
            paddingBottom: '4px',
          }}
        >
          {PLATFORM_MODULES.map((mod) => {
            const isCurrent = mod.slug === activeModule.slug;
            return (
              <Link
                key={mod.slug}
                to={`/modules/${mod.slug}`}
                style={{
                  padding: '9px 14px',
                  borderRadius: '999px',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  background: isCurrent
                    ? hasImmersiveBg
                      ? '#BDE5DC'
                      : '#075B55'
                    : '#FFFFFF',
                  color: isCurrent
                    ? hasImmersiveBg
                      ? '#075B55'
                      : '#FFFFFF'
                    : '#173C3A',
                  border: isCurrent
                    ? hasImmersiveBg
                      ? '1px solid #BDE5DC'
                      : '1px solid #075B55'
                    : '1px solid rgba(8, 127, 115, 0.2)',
                  boxShadow: isCurrent ? '0 8px 20px rgba(7, 91, 85, 0.22)' : 'none',
                  transition: 'all 0.2s ease',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                }}
              >
                <span>{mod.title}</span>
                {mod.slug === 'organ-tropism-mapping' && analyzed && (
                  <CheckCircle2 size={14} color={isCurrent ? '#075B55' : '#087F73'} />
                )}
              </Link>
            );
          })}
        </div>

        {/* Dedicated Mutation Analysis Workspace (Upload + Metrics + BOTH HF Models Output) */}
        {isMutationPage ? (
          <div className="mutation-layout" style={{ display: 'grid', gap: '24px', maxWidth: '1160px' }}>
            {/* FASTA Upload Card */}
            <div
              className="card-elevated"
              style={{
                padding: '28px',
                background: 'rgba(255, 255, 255, 0.95)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '8px' }}>
                <div>
                  <h2 className="font-display" style={{ fontSize: '1.28rem', color: '#173C3A', marginBottom: '4px' }}>
                    Upload FASTA Sequence
                  </h2>
                  <p style={{ fontSize: '0.9rem', color: 'rgba(23, 60, 58, 0.72)' }}>
                    Upload a <code>.fasta</code> or <code>.fa</code> file to run both Hugging Face models sequentially:{' '}
                    <strong>1. predict_virus</strong> &rarr; <strong>2. tropimodel (5 organ types)</strong>.
                  </p>
                </div>

                {/* Live Backend Model Status Pill */}
                <span
                  className="mono-tag"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    padding: '6px 12px',
                    borderRadius: '999px',
                    fontSize: '0.73rem',
                    fontWeight: 700,
                    background:
                      backendStatus.status === 'ok'
                        ? '#EAF5F1'
                        : backendStatus.status === 'checking'
                          ? '#F1F5F9'
                          : '#FEF2F2',
                    color:
                      backendStatus.status === 'ok'
                        ? '#075B55'
                        : backendStatus.status === 'checking'
                          ? '#475569'
                          : '#991B1B',
                    border: `1px solid ${
                      backendStatus.status === 'ok' ? 'rgba(8,127,115,0.28)' : 'rgba(220,38,38,0.25)'
                    }`,
                  }}
                >
                  <span
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background:
                        backendStatus.status === 'ok'
                          ? '#10B981'
                          : backendStatus.status === 'checking'
                            ? '#94A3B8'
                            : '#DC2626',
                    }}
                  />
                  {backendStatus.status === 'ok'
                    ? 'Both HF Models Online'
                    : backendStatus.status === 'checking'
                      ? 'Checking Backend...'
                      : 'Backend Offline'}
                </span>
              </div>

              {/* Quick Sample FASTA Presets */}
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', margin: '14px 0 16px' }}>
                <span className="mono-tag" style={{ fontSize: '0.72rem', fontWeight: 700, color: '#087F73' }}>
                  QUICK SAMPLES:
                </span>
                {FASTA_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleLoadPresetSample(preset)}
                    style={{
                      padding: '5px 11px',
                      borderRadius: '999px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      border: '1px solid rgba(8,127,115,0.24)',
                      background: uploadedFileName === preset.datasetName ? '#075B55' : '#F8FCFA',
                      color: uploadedFileName === preset.datasetName ? '#FFFFFF' : '#075B55',
                    }}
                  >
                    {preset.label.replace('SARS-CoV-2 ', '')}
                  </button>
                ))}
              </div>

              {/* Drag-and-Drop Zone */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".fasta,.fa,.fna,.faa"
                onChange={handleMutationFileChange}
                style={{ display: 'none' }}
              />
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                style={{
                  border: `2px dashed ${isDragging ? '#087F73' : 'rgba(8, 127, 115, 0.34)'}`,
                  background: isDragging ? '#EAF5F1' : '#F8FCFA',
                  borderRadius: '18px',
                  padding: '28px 20px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  marginBottom: '16px',
                }}
              >
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '14px',
                    background: '#EAF5F1',
                    color: '#087F73',
                    display: 'inline-grid',
                    placeItems: 'center',
                    marginBottom: '12px',
                  }}
                >
                  <UploadCloud size={24} />
                </div>
                <div className="font-display" style={{ fontWeight: 700, color: '#173C3A', fontSize: '1rem', marginBottom: '4px' }}>
                  Drag &amp; drop your FASTA file here
                </div>
                <div style={{ fontSize: '0.84rem', color: 'rgba(23, 60, 58, 0.65)', marginBottom: '14px' }}>
                  Supports <strong>.fasta</strong> and <strong>.fa</strong> files
                </div>
                <button
                  type="button"
                  className="btn btn-outline-dark"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  style={{ padding: '9px 16px', fontSize: '0.86rem' }}
                >
                  <UploadCloud size={16} />
                  Upload FASTA File
                </button>
              </div>

              {/* Uploaded File & Status */}
              {uploadedFileName && (
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    background: '#EAF5F1',
                    color: '#075B55',
                    padding: '10px 14px',
                    borderRadius: '12px',
                    fontSize: '0.86rem',
                    fontWeight: 600,
                    marginBottom: '16px',
                    border: '1px solid rgba(8, 127, 115, 0.22)',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <FileText size={16} />
                    <span>{uploadedFileName}</span>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#087F73', fontSize: '0.82rem' }}>
                    <CheckCircle2 size={15} />
                    Valid FASTA · {uploadedRecordCount} sequence{uploadedRecordCount === 1 ? '' : 's'} ready
                  </span>
                </div>
              )}

              {uploadError && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    color: '#991B1B',
                    background: '#FEF2F2',
                    border: '1px solid rgba(220, 38, 38, 0.25)',
                    borderRadius: '10px',
                    padding: '10px 12px',
                    fontSize: '0.84rem',
                    marginBottom: '16px',
                  }}
                >
                  <AlertCircle size={16} />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* Threshold Control + Submit */}
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '14px', padding: '10px 14px', background: '#F8FCFA', borderRadius: '12px', border: '1px solid rgba(8,127,115,0.14)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#173C3A', fontWeight: 600 }}>
                  <Sliders size={15} color="#087F73" />
                  <span>Model 1 Threat Threshold:</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="range"
                    min="0.1"
                    max="0.9"
                    step="0.05"
                    value={threatThreshold}
                    onChange={(e) => setThreatThreshold(parseFloat(e.target.value))}
                    style={{ width: '140px', accentColor: '#087F73' }}
                  />
                  <span className="mono-tag" style={{ fontWeight: 800, color: '#075B55', minWidth: '40px', textAlign: 'right' }}>
                    {threatThreshold.toFixed(2)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary"
                disabled={!uploadedFileName || isAnalyzing}
                onClick={handleRunMutationAnalysis}
                style={{
                  width: '100%',
                  justifyContent: 'center',
                  padding: '13px 20px',
                  fontSize: '0.96rem',
                  opacity: !uploadedFileName || isAnalyzing ? 0.65 : 1,
                  cursor: !uploadedFileName || isAnalyzing ? 'not-allowed' : 'pointer',
                }}
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
                    Running Model 1 (predict_virus) &amp; Model 2 (tropimodel)...
                  </>
                ) : (
                  <>
                    <Play size={17} />
                    Run Full Dual-Model Analysis
                  </>
                )}
              </button>
            </div>

            {/* Sequence Metrics (Calculated from actual uploaded data) */}
            {sequenceMetrics && (
              <div
                className="card-elevated"
                style={{
                  padding: '26px 28px',
                  background: 'rgba(255, 255, 255, 0.94)',
                  backdropFilter: 'blur(16px)',
                  WebkitBackdropFilter: 'blur(16px)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
                  <h2 className="font-display" style={{ fontSize: '1.18rem', color: '#173C3A' }}>
                    Sequence Metrics
                  </h2>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#087F73', fontSize: '0.84rem', fontWeight: 600 }}>
                    <CheckCircle2 size={16} />
                    Calculated from Uploaded FASTA
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: '12px', marginBottom: '14px' }}>
                  <div style={{ background: '#EAF5F1', padding: '12px 14px', borderRadius: '12px' }}>
                    <div style={{ color: 'rgba(23, 60, 58, 0.68)', fontSize: '0.78rem' }}>Sequence Length</div>
                    <div className="font-display" style={{ fontWeight: 700, color: '#075B55', fontSize: '1.15rem' }}>
                      {sequenceMetrics.totalLength} {sequenceMetrics.isNucleotide ? 'nt' : 'residues'}
                    </div>
                  </div>
                  <div style={{ background: '#EAF5F1', padding: '12px 14px', borderRadius: '12px' }}>
                    <div style={{ color: 'rgba(23, 60, 58, 0.68)', fontSize: '0.78rem' }}>GC Content</div>
                    <div className="font-display" style={{ fontWeight: 700, color: '#075B55', fontSize: '1.15rem' }}>
                      {sequenceMetrics.gcContentPct !== null ? `${sequenceMetrics.gcContentPct}%` : 'N/A (Non-nucleotide)'}
                    </div>
                  </div>
                  <div style={{ background: '#EAF5F1', padding: '12px 14px', borderRadius: '12px' }}>
                    <div style={{ color: 'rgba(23, 60, 58, 0.68)', fontSize: '0.78rem' }}>FASTA Records</div>
                    <div className="font-display" style={{ fontWeight: 700, color: '#075B55', fontSize: '1.15rem' }}>
                      {sequenceMetrics.recordCount}
                    </div>
                  </div>
                  <div style={{ background: '#EAF5F1', padding: '12px 14px', borderRadius: '12px' }}>
                    <div style={{ color: 'rgba(23, 60, 58, 0.68)', fontSize: '0.78rem' }}>Valid Sequence</div>
                    <div className="font-display" style={{ fontWeight: 700, color: '#075B55', fontSize: '1.15rem' }}>
                      {sequenceMetrics.validityPct}% ({sequenceMetrics.validResidueCount})
                    </div>
                  </div>
                </div>

                {/* Nucleotide Composition (A, T, G, C) */}
                <div style={{ background: '#F8FCFA', border: '1px solid rgba(8, 127, 115, 0.14)', borderRadius: '12px', padding: '12px 14px' }}>
                  <div className="mono-tag" style={{ fontSize: '0.74rem', color: '#087F73', fontWeight: 600, marginBottom: '8px' }}>
                    NUCLEOTIDE COMPOSITION (A / T / G / C)
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', fontSize: '0.86rem' }}>
                    {['A', 'T', 'G', 'C'].map((base) => {
                      const count = sequenceMetrics.composition[base];
                      const pct =
                        sequenceMetrics.totalLength > 0
                          ? ((count / sequenceMetrics.totalLength) * 100).toFixed(1)
                          : '0.0';
                      return (
                        <div key={base} style={{ background: '#FFFFFF', padding: '8px 10px', borderRadius: '8px', border: '1px solid rgba(8, 127, 115, 0.1)' }}>
                          <span className="mono-tag" style={{ fontWeight: 700, color: '#075B55' }}>{base}:</span>{' '}
                          <span style={{ color: '#173C3A', fontWeight: 600 }}>{count}</span>{' '}
                          <span style={{ color: 'rgba(23, 60, 58, 0.6)', fontSize: '0.78rem' }}>({pct}%)</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Complete Dual-Model Prediction Output (Model 1 + Model 2 All 5 Types) */}
            {modelResult && (
              modelResult.status === 'success' ? (
                <DualModelResultsPanel modelResult={modelResult} />
              ) : (
                <div
                  className="card-elevated"
                  style={{
                    padding: '24px 26px',
                    background: 'rgba(255, 255, 255, 0.96)',
                  }}
                >
                  <div
                    style={{
                      background: '#FFFBEB',
                      border: '1px solid rgba(217, 119, 6, 0.28)',
                      borderRadius: '14px',
                      padding: '16px 18px',
                      color: '#92400E',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '12px',
                    }}
                  >
                    <ServerOff size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div style={{ fontSize: '0.88rem', lineHeight: 1.55 }}>
                      <div className="font-display" style={{ fontWeight: 700, marginBottom: '4px' }}>
                        Trained Model Inference Unavailable
                      </div>
                      <p style={{ marginBottom: '6px' }}>{modelResult.missingDependency}</p>
                      <p style={{ fontSize: '0.8rem', opacity: 0.88 }}>
                        Run <code>./run.sh</code> from the project root to start the FastAPI backend
                        serving both Hugging Face models on port 8000.
                      </p>
                    </div>
                  </div>
                </div>
              )
            )}

            {/* Recent Persisted Analyses (SQLite Backend History) */}
            {recentHistory.length > 0 && (
              <div
                className="card-elevated"
                style={{
                  padding: '22px 26px',
                  background: 'rgba(255, 255, 255, 0.94)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                  <History size={16} color="#087F73" />
                  <h3 className="font-display" style={{ fontSize: '1.05rem', color: '#173C3A', fontWeight: 700 }}>
                    Recent Saved Analyses
                  </h3>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '10px' }}>
                  {recentHistory.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleLoadHistoryItem(item.id)}
                      style={{
                        textAlign: 'left',
                        background: '#F8FCFA',
                        border: '1px solid rgba(8,127,115,0.16)',
                        borderRadius: '12px',
                        padding: '10px 12px',
                      }}
                    >
                      <div className="mono-tag" style={{ fontSize: '0.76rem', fontWeight: 700, color: '#075B55', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.file_name}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'rgba(23,60,58,0.72)', marginTop: '3px' }}>
                        M1: <strong>{(Number(item.top_threat_probability || 0) * 100).toFixed(2)}%</strong> · Top organ: <strong>{item.top_organ}</strong>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : isTropismPage ? (
          <OrganTropismMapView />
        ) : isSimulationPage ? (
          <InfectionSpreadSimulationView />
        ) : isProteinPage ? (
          <ProteinVisualisationView />
        ) : isVulnerabilityPage ? (
          <VulnerabilityIdentificationView />
        ) : isEvaluationPage ? (
          <EvaluationReportsView />
        ) : (
          /* Main Two-Column Workspace Grid for other modules */
          <div
            className="workspace-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.15fr)',
              gap: '24px',
              alignItems: 'start',
            }}
          >
            {/* Left Panel: FASTA Upload, Presets & Sequence Metrics */}
            <div className="card-elevated" style={{ padding: '28px', background: '#FFFFFF' }}>
              <h2 className="font-display" style={{ fontSize: '1.22rem', color: '#173C3A', marginBottom: '8px' }}>
                FASTA Upload &amp; Mutation Input
              </h2>
              <p style={{ fontSize: '0.9rem', color: 'rgba(23, 60, 58, 0.7)', marginBottom: '16px' }}>
                Upload a pathogen FASTA file, select a benchmark variant, or paste a sequence to run
                mutation analysis and unlock Organ Tropism Mapping.
              </p>

              {/* File Upload Button + Presets */}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '10px',
                  alignItems: 'center',
                  marginBottom: '14px',
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".fasta,.fa,.fna,.faa,.txt"
                  onChange={handleFileUpload}
                  style={{ display: 'none' }}
                />
                <button
                  type="button"
                  className="btn btn-outline-dark"
                  onClick={() => fileInputRef.current?.click()}
                  style={{ padding: '9px 14px', fontSize: '0.84rem' }}
                >
                  <UploadCloud size={16} />
                  Upload FASTA File
                </button>

                <select
                  aria-label="Load Reference Variant Preset"
                  onChange={(e) => {
                    const preset = FASTA_PRESETS.find((p) => p.id === e.target.value);
                    if (preset) {
                      setUploadError('');
                      updateFastaInput(preset.fasta, preset.datasetName);
                    }
                  }}
                  value={
                    FASTA_PRESETS.find((p) => p.datasetName === fileName)?.id || ''
                  }
                  className="input-field"
                  style={{
                    flex: 1,
                    minWidth: '200px',
                    padding: '9px 12px',
                    fontSize: '0.84rem',
                  }}
                >
                  <option value="" disabled>
                    Load Benchmark Variant Preset...
                  </option>
                  {FASTA_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>

              {fileName && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    background: '#EAF5F1',
                    color: '#075B55',
                    padding: '5px 12px',
                    borderRadius: '999px',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    marginBottom: '12px',
                    border: '1px solid rgba(8, 127, 115, 0.2)',
                  }}
                >
                  <FileText size={14} />
                  <span>{fileName}</span>
                </div>
              )}

              <label
                htmlFor="fasta-input"
                className="mono-tag"
                style={{ display: 'block', color: '#087F73', fontWeight: 600, marginBottom: '6px' }}
              >
                FASTA SEQUENCE
              </label>
              <textarea
                id="fasta-input"
                rows={6}
                value={fastaText}
                onChange={(e) => {
                  setUploadError('');
                  updateFastaInput(e.target.value, fileName || 'Custom_FASTA_Input.fasta');
                }}
                className="input-field"
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.82rem',
                  lineHeight: 1.55,
                  resize: 'vertical',
                  marginBottom: '14px',
                }}
              />

              {uploadError && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    color: '#991B1B',
                    background: '#FEF2F2',
                    border: '1px solid rgba(220, 38, 38, 0.25)',
                    borderRadius: '10px',
                    padding: '10px 12px',
                    fontSize: '0.84rem',
                    marginBottom: '14px',
                  }}
                >
                  <AlertCircle size={16} />
                  <span>{uploadError}</span>
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '22px' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleRunAnalysis}
                >
                  <Play size={16} />
                  Run Mutation Analysis
                </button>
                <button
                  type="button"
                  className="btn btn-outline-dark"
                  onClick={() => {
                    setUploadError('');
                    resetAnalysis();
                  }}
                >
                  Reset Reference
                </button>
              </div>

              {/* Residue Summary */}
              <div
                style={{
                  background: '#EAF5F1',
                  borderRadius: '16px',
                  padding: '18px',
                  border: '1px solid rgba(8, 127, 115, 0.16)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <span className="font-display" style={{ fontWeight: 700, color: '#173C3A', fontSize: '0.98rem' }}>
                    Sequence Metrics
                  </span>
                  {analyzed && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#087F73', fontSize: '0.82rem', fontWeight: 600 }}>
                      <CheckCircle2 size={15} />
                      Analysis Complete
                    </span>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', fontSize: '0.86rem' }}>
                  <div style={{ background: '#FFFFFF', padding: '10px 12px', borderRadius: '10px' }}>
                    <div style={{ color: 'rgba(23, 60, 58, 0.65)', fontSize: '0.78rem' }}>Sequence Length</div>
                    <div className="font-display" style={{ fontWeight: 700, color: '#075B55', fontSize: '1.08rem' }}>
                      {residueSummary.length} aa
                    </div>
                  </div>
                  <div style={{ background: '#FFFFFF', padding: '10px 12px', borderRadius: '10px' }}>
                    <div style={{ color: 'rgba(23, 60, 58, 0.65)', fontSize: '0.78rem' }}>Cysteine Bridges (C)</div>
                    <div className="font-display" style={{ fontWeight: 700, color: '#075B55', fontSize: '1.08rem' }}>
                      {residueSummary.cysteineCount}
                    </div>
                  </div>
                  <div style={{ background: '#FFFFFF', padding: '10px 12px', borderRadius: '10px' }}>
                    <div style={{ color: 'rgba(23, 60, 58, 0.65)', fontSize: '0.78rem' }}>Aromatic (F, Y, W)</div>
                    <div className="font-display" style={{ fontWeight: 700, color: '#075B55', fontSize: '1.08rem' }}>
                      {residueSummary.aromaticCount}
                    </div>
                  </div>
                  <div style={{ background: '#FFFFFF', padding: '10px 12px', borderRadius: '10px' }}>
                    <div style={{ color: 'rgba(23, 60, 58, 0.65)', fontSize: '0.78rem' }}>Charged Residues</div>
                    <div className="font-display" style={{ fontWeight: 700, color: '#075B55', fontSize: '1.08rem' }}>
                      {residueSummary.chargedCount}
                    </div>
                  </div>
                </div>
              </div>

              {/* Next Step Callout after Mutation Analysis */}
              {analyzed && (
                <div
                  style={{
                    marginTop: '18px',
                    background: '#075B55',
                    color: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '16px 18px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                  }}
                >
                  <div>
                    <div className="font-display" style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                      Organ Tropism Predictions Ready
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#BDE5DC' }}>
                      {analysisResult.mutations.length} variant(s) mapped onto 5 host organ receptor profiles.
                    </div>
                  </div>
                  <Link
                    to="/modules/organ-tropism-mapping"
                    className="btn btn-mint"
                    style={{ padding: '9px 15px', fontSize: '0.84rem' }}
                  >
                    Open Organ Tropism Map
                    <ArrowRight size={15} />
                  </Link>
                </div>
              )}
            </div>

            {/* Right Panel: Module-Specific Output */}
            <div className="card-elevated" style={{ padding: '28px', background: '#FFFFFF' }}>
              {activeModule.slug === 'infection-spread-simulation' ? (
                <>
                  <h2 className="font-display" style={{ fontSize: '1.22rem', color: '#173C3A', marginBottom: '6px' }}>
                    Compartmental Kinetic Simulation (Illustrative)
                  </h2>
                  <p style={{ fontSize: '0.88rem', color: 'rgba(23, 60, 58, 0.7)', marginBottom: '18px' }}>
                    Adjust hypothetical replication and host clearance parameters to observe relative
                    trajectory shape over a 14-day window.
                  </p>

                  <div
                    style={{
                      background: '#075B55',
                      borderRadius: '20px',
                      padding: '22px',
                      marginBottom: '18px',
                    }}
                  >
                    <svg viewBox="0 0 400 185" style={{ width: '100%', height: 'auto' }}>
                      <line x1="30" y1="20" x2="30" y2="160" stroke="rgba(189,229,220,0.35)" strokeWidth="1.5" />
                      <line x1="30" y1="160" x2="375" y2="160" stroke="rgba(189,229,220,0.35)" strokeWidth="1.5" />
                      <polyline
                        fill="none"
                        stroke="#BDE5DC"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={kineticPoints}
                      />
                      <text x="32" y="175" fill="#BDE5DC" fontSize="10">Day 0</text>
                      <text x="342" y="175" fill="#BDE5DC" fontSize="10">Day 14</text>
                    </svg>
                  </div>

                  <div style={{ display: 'grid', gap: '14px' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', fontWeight: 600, color: '#173C3A', marginBottom: '4px' }}>
                        <span>Relative Replication Factor</span>
                        <span>{replicationRate.toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        min="0.8"
                        max="2.2"
                        step="0.05"
                        value={replicationRate}
                        onChange={(e) => setReplicationRate(parseFloat(e.target.value))}
                        style={{ width: '100%', accentColor: '#087F73' }}
                      />
                    </div>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', fontWeight: 600, color: '#173C3A', marginBottom: '4px' }}>
                        <span>Immune Clearance Factor</span>
                        <span>{clearanceRate.toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        min="0.4"
                        max="1.6"
                        step="0.05"
                        value={clearanceRate}
                        onChange={(e) => setClearanceRate(parseFloat(e.target.value))}
                        style={{ width: '100%', accentColor: '#087F73' }}
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="font-display" style={{ fontSize: '1.22rem', color: '#173C3A', marginBottom: '6px' }}>
                    3D Protein Structure &amp; Domain Viewport
                  </h2>
                  <p style={{ fontSize: '0.88rem', color: 'rgba(23, 60, 58, 0.7)', marginBottom: '16px' }}>
                    Drag to rotate the 3D glycoprotein fold and inspect highlighted receptor-binding
                    and conserved domain regions.
                  </p>
                  <div
                    style={{
                      height: '400px',
                      borderRadius: '20px',
                      background: 'radial-gradient(circle at 50% 45%, #087F73 0%, #075B55 100%)',
                      overflow: 'hidden',
                    }}
                  >
                    <Canvas3DWrapper camera={{ position: [0, 0.2, 4.4], fov: 42 }} fallback={<HeroFallbackSVG />}>
                      <ProteinStructureScene />
                    </Canvas3DWrapper>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @media (max-width: 960px) {
          .workspace-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </main>
  );
}
