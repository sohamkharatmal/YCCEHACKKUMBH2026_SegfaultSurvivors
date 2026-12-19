/**
 * FASTA validation, real sequence metrics calculation, and trained-model
 * inference API client for PathoPredict Mutation Analysis.
 *
 * Zero simulated predictions or fabricated metrics.
 */

const ALLOWED_EXTENSIONS = ['.fasta', '.fa'];

/**
 * Validates that a file has a .fasta or .fa extension.
 */
export function isValidFastaFileName(fileName = '') {
  const lower = String(fileName).trim().toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

/**
 * Parses a multi-record FASTA string into validated sequence records.
 * Throws an Error with a user-facing message if the FASTA format is invalid.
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
 * Calls the configured trained-model inference endpoint with the uploaded FASTA file.
 * Never fabricates or simulates predictions if the backend/model is unavailable.
 */
export async function runTrainedModelInference({ file, fastaText, fileName }) {
  const endpoint = import.meta.env.VITE_MODEL_API_URL?.trim();

  if (!endpoint) {
    return {
      status: 'unavailable',
      missingDependency:
        'Trained model inference endpoint (VITE_MODEL_API_URL) is not configured, and no trained model weights or Python inference backend are present in this frontend repository.',
      predictions: [],
    };
  }

  try {
    const formData = new FormData();
    if (file instanceof File) {
      formData.append('file', file, file.name);
    } else {
      const blob = new Blob([fastaText], { type: 'text/plain' });
      formData.append('file', blob, fileName || 'uploaded_sample.fasta');
    }

    const response = await fetch(endpoint, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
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
          'Model inference response did not match the expected array schema ({ header, length, probability, prediction, label_meaning }).',
        predictions: [],
      };
    }

    return {
      status: 'success',
      threshold: typeof payload?.threshold === 'number' ? payload.threshold : 0.5,
      predictions: rows.map((row) => ({
        header: String(row.header ?? ''),
        length: Number(row.length ?? 0),
        probability: Number(row.probability ?? 0),
        prediction: String(row.prediction ?? '').toUpperCase(),
        label_meaning: String(row.label_meaning ?? ''),
      })),
    };
  } catch (err) {
    return {
      status: 'unavailable',
      missingDependency: `Unable to reach trained model inference endpoint (${endpoint}): ${
        err?.message || 'Network connection failed'
      }.`,
      predictions: [],
    };
  }
}
