/**
 * FASTA validation, real sequence metrics calculation, and end-to-end backend
 * inference API client for PathoPredict.
 *
 * Connects sequentially to BOTH Hugging Face models via the FastAPI backend:
 *   1. Sohaaam/predict_virus  (med02_ensemble.joblib)
 *   2. Sohaaam/tropimodel     (tropical.joblib — 5 organ types)
 */

const ALLOWED_EXTENSIONS = ['.fasta', '.fa', '.fna', '.faa'];

function getApiBase() {
  const custom = import.meta.env.VITE_API_BASE_URL?.trim();
  if (custom) return custom.replace(/\/+$/, '');
  return '';
}

export function getPredictEndpoint() {
  const explicit = import.meta.env.VITE_MODEL_API_URL?.trim();
  if (explicit) return explicit;
  return `${getApiBase()}/api/predict`;
}

export function getPdfReportUrl(analysisId) {
  const base = `${getApiBase()}/api/evaluation/report.pdf`;
  return analysisId ? `${base}?analysis_id=${encodeURIComponent(analysisId)}` : base;
}

/**
 * Validates that a file has a .fasta, .fa, .fna, or .faa extension.
 */
export function isValidFastaFileName(fileName = '') {
  const lower = String(fileName).trim().toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

/**
 * Parses a multi-record FASTA string into validated sequence records.
 */
export function parseMultiFasta(fastaText = '') {
  const trimmed = String(fastaText || '').trim();
  if (!trimmed) {
    throw new Error('The uploaded FASTA file is empty.');
  }

  const lines = trimmed.split(/\r?\n/);
  const records = [];
  let currentHeader = null;
  let currentSeqLines = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('>')) {
      if (currentHeader !== null) {
        const seq = currentSeqLines.join('').replace(/\s+/g, '').toUpperCase();
        if (!seq) {
          throw new Error(`FASTA record ">${currentHeader}" has an empty sequence.`);
        }
        records.push({ header: currentHeader, sequence: seq });
      }
      const headerText = line.slice(1).trim();
      if (!headerText) {
        throw new Error('Found a FASTA header line (">") with no sequence identifier.');
      }
      currentHeader = headerText;
      currentSeqLines = [];
    } else {
      if (currentHeader === null) {
        throw new Error(
          'Invalid FASTA format: sequence data appeared before a ">" header line.'
        );
      }
      if (!/^[A-Za-z*\-]+$/.test(line)) {
        throw new Error(
          `Invalid characters in sequence "${currentHeader}". Only alphabetic sequence characters are allowed.`
        );
      }
      currentSeqLines.push(line);
    }
  }

  if (currentHeader !== null) {
    const seq = currentSeqLines.join('').replace(/\s+/g, '').toUpperCase();
    if (!seq) {
      throw new Error(`FASTA record ">${currentHeader}" has an empty sequence.`);
    }
    records.push({ header: currentHeader, sequence: seq });
  }

  if (records.length === 0) {
    throw new Error('No valid FASTA records found. Ensure the file starts with a ">" header.');
  }

  return records;
}

/**
 * Calculates genuine sequence metrics from parsed FASTA records.
 */
export function calculateSequenceMetrics(records = []) {
  let totalLength = 0;
  let countA = 0;
  let countT = 0;
  let countU = 0;
  let countG = 0;
  let countC = 0;
  let countN = 0;
  let validAminoOrOther = 0;

  for (const rec of records) {
    const seq = rec.sequence || '';
    totalLength += seq.length;
    for (let i = 0; i < seq.length; i++) {
      const ch = seq[i];
      if (ch === 'A') countA++;
      else if (ch === 'T') countT++;
      else if (ch === 'U') countU++;
      else if (ch === 'G') countG++;
      else if (ch === 'C') countC++;
      else if (ch === 'N') countN++;
      else if (/[A-Z]/.test(ch)) validAminoOrOther++;
    }
  }

  const atgcTotal = countA + countT + countU + countG + countC;
  const nucleotideTotal = atgcTotal + countN;
  const isNucleotide = totalLength > 0 && nucleotideTotal / totalLength >= 0.85;
  const gcContentPct =
    isNucleotide && atgcTotal > 0
      ? Number((((countG + countC) / atgcTotal) * 100).toFixed(2))
      : null;

  const validResidueCount = nucleotideTotal + validAminoOrOther;
  const ambiguousOrOtherCount = totalLength - atgcTotal;

  return {
    recordCount: records.length,
    totalLength,
    isNucleotide,
    gcContentPct,
    composition: {
      A: countA,
      T: countT + countU,
      G: countG,
      C: countC,
    },
    validResidueCount,
    ambiguousOrOtherCount,
    validityPct:
      totalLength > 0 ? Number(((validResidueCount / totalLength) * 100).toFixed(2)) : 0,
    records: records.map((r) => ({
      header: r.header,
      length: r.sequence.length,
    })),
  };
}

/**
 * Checks FastAPI backend & loaded Hugging Face model status.
 */
export async function fetchBackendHealth() {
  try {
    const res = await fetch(`${getApiBase()}/api/health`);
    if (!res.ok) return { status: 'error', models_loaded: {} };
    return await res.json();
  } catch {
    return { status: 'offline', models_loaded: {} };
  }
}

/**
 * Fetches recent analysis history stored in SQLite backend.
 */
export async function fetchAnalysisHistory(limit = 10) {
  try {
    const res = await fetch(`${getApiBase()}/api/history?limit=${limit}`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.analyses) ? data.analyses : [];
  } catch {
    return [];
  }
}

/**
 * Fetches a full past analysis payload by ID.
 */
export async function fetchAnalysisById(analysisId) {
  const res = await fetch(`${getApiBase()}/api/history/${encodeURIComponent(analysisId)}`);
  if (!res.ok) throw new Error('Could not load saved analysis record.');
  return await res.json();
}

/**
 * Fetches live evaluation report data from backend.
 */
export async function fetchEvaluationReport() {
  try {
    const res = await fetch(`${getApiBase()}/api/evaluation`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * Calls the backend sequential ML pipeline with the uploaded FASTA file:
 *   Model 1: Sohaaam/predict_virus (med02_ensemble.joblib)
 *   Model 2: Sohaaam/tropimodel (tropical.joblib — 5 organ types)
 */
export async function runTrainedModelInference({ file, fastaText, fileName, threshold = 0.5 }) {
  const endpoint = getPredictEndpoint();

  try {
    const formData = new FormData();
    if (file instanceof File) {
      formData.append('file', file, file.name);
    } else {
      const blob = new Blob([fastaText], { type: 'text/plain' });
      formData.append('file', blob, fileName || 'uploaded_sample.fasta');
    }
    formData.append('threshold', String(threshold));

    const response = await fetch(endpoint, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      let detail = '';
      try {
        const errJson = await response.json();
        detail = errJson?.detail || JSON.stringify(errJson);
      } catch {
        detail = await response.text().catch(() => '');
      }
      return {
        status: 'error',
        missingDependency: `Model inference server returned HTTP ${response.status}${detail ? `: ${detail}` : ''}`,
        predictions: [],
      };
    }

    const payload = await response.json();
    const rows = Array.isArray(payload) ? payload : payload?.results;

    if (!Array.isArray(rows)) {
      return {
        status: 'error',
        missingDependency:
          'Model inference response did not match the expected array schema.',
        predictions: [],
      };
    }

    return {
      status: 'success',
      analysisId: payload?.analysis_id || null,
      fileName: payload?.file_name || fileName || '',
      pathogen: payload?.pathogen || 'Pathogen Sequence',
      threshold: typeof payload?.threshold === 'number' ? payload.threshold : threshold,
      embeddingMode: payload?.embedding_mode || 'biophysical_surrogate',
      embeddingNote: payload?.embedding_note || '',
      sequenceMetrics: payload?.sequence_metrics || null,
      mutations: Array.isArray(payload?.mutations) ? payload.mutations : [],
      predictions: rows,
      model1: payload?.model_1_predict_virus || null,
      model2: payload?.model_2_tropimodel || null,
      organPredictions: Array.isArray(payload?.organ_predictions)
        ? payload.organ_predictions
        : [],
      rawPayload: payload,
    };
  } catch (err) {
    return {
      status: 'unavailable',
      missingDependency: `Unable to reach trained model inference backend (${endpoint}): ${
        err?.message || 'Network connection failed'
      }. Start the FastAPI server on port 8000 with \`./run.sh\` or \`uvicorn app.main:app --port 8000\`.`,
      predictions: [],
    };
  }
}
