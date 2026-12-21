/**
 * Pure-JS PDF 1.4 Report Generator for PathoPredict.
 * Includes live Model 1 (predict_virus) + Model 2 (tropimodel 5-organ probabilities)
 * outputs AND appends the COMPLETE MED-02 Model Evaluation Report on the final pages.
 */
import { MED02_REPORT } from './evaluationData';

function escapePdfText(str) {
  return String(str || '')
    .replace(/[^\x20-\x7E]/g, (ch) => {
      if (ch === '—' || ch === '–') return '-';
      if (ch === '≥') return '>=';
      if (ch === '≤') return '<=';
      if (ch === '·') return '|';
      if (ch === 'Å') return 'A';
      if (ch === 'Δ') return 'd';
      if (ch === '→') return '->';
      return ' ';
    })
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapLine(text, maxChars = 84) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ` ${w}`;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}

function buildPdfBlob(pagesLines) {
  const objects = [];
  const addObj = (body) => {
    objects.push(body);
    return objects.length;
  };

  const fontRegularId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
  const fontMonoId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>');

  const pageIds = [];
  const pagesPlaceholderId = addObj('');

  for (const lines of pagesLines) {
    const ops = ['BT', '/F1 10 Tf'];
    let y = 758;

    for (const item of lines) {
      if (item.type === 'title') {
        ops.push(`/F2 15 Tf 1 0 0 1 48 ${y} Tm (${escapePdfText(item.text)}) Tj`);
        y -= 18;
      } else if (item.type === 'rule') {
        ops.push(`ET`);
        ops.push(`0.14 0.38 0.56 RG 1.2 w 48 ${y + 6} m 564 ${y + 6} l S 0 0 0 RG`);
        ops.push(`BT`);
        y -= 10;
      } else if (item.type === 'heading') {
        y -= 6;
        ops.push(`/F2 11.5 Tf 1 0 0 1 48 ${y} Tm (${escapePdfText(item.text)}) Tj`);
        y -= 15;
      } else if (item.type === 'mono') {
        ops.push(`/F3 8.2 Tf 1 0 0 1 50 ${y} Tm (${escapePdfText(item.text)}) Tj`);
        y -= 12.5;
      } else if (item.type === 'spacer') {
        y -= 8;
      } else {
        ops.push(`/F1 9.2 Tf 1 0 0 1 50 ${y} Tm (${escapePdfText(item.text)}) Tj`);
        y -= 13;
      }
    }
    ops.push('ET');
    const stream = ops.join('\n');
    const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesPlaceholderId} 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R /F3 ${fontMonoId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objects[pagesPlaceholderId - 1] = `<< /Type /Pages /Kids [${pageIds
    .map((id) => `${id} 0 R`)
    .join(' ')}] /Count ${pageIds.length} >>`;

  const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesPlaceholderId} 0 R >>`);

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

function padRight(str, len) {
  return String(str ?? '').padEnd(len, ' ');
}

function padLeft(str, len) {
  return String(str ?? '').padStart(len, ' ');
}

/**
 * Generates and downloads a complete PathoPredict PDF summary report
 * with the exact MED-02 Model Evaluation Report on the final pages.
 */
export function downloadCompletePdfReport({
  analysisResult,
  fileName,
  fastaUploaded,
  evalMetrics,
  evalMeta,
  simSummary,
  conservedRegions,
}) {
  // ---- Page 1: Pipeline Summary + Live Model 1 & Model 2 Outputs ----
  const p1 = [];
  const push = (arr, type, text = '') => arr.push({ type, text });
  const pushWrap = (arr, text, max = 88) => {
    for (const l of wrapLine(text, max)) arr.push({ type: 'body', text: l });
  };

  push(p1, 'title', 'PathoPredict - Complete Computational Biology Analysis Report');
  push(p1, 'rule');
  push(p1, 'body', `Generated: ${new Date().toISOString().slice(0, 19).replace('T', ' ')} UTC`);
  push(
    p1,
    'body',
    `Dataset: ${analysisResult?.datasetName || fileName || 'No user FASTA uploaded'} | Analyzed: ${
      analysisResult?.isComplete ? 'Yes' : 'Pending'
    } | Source: ${analysisResult?.source || 'local'}`
  );
  push(p1, 'spacer');

  // 1. Mutation Analysis & Model 1
  push(p1, 'heading', '1. Mutation Analysis & Model 1 (Sohaaam/predict_virus)');
  if (analysisResult?.isComplete) {
    push(p1, 'body', `Pathogen Context: ${analysisResult.pathogen}`);
    push(
      p1,
      'body',
      `Sequence Length: ${analysisResult.residueSummary?.length || 0} residues | Net Charge: ${
        analysisResult.residueSummary?.netCharge ?? 'N/A'
      } | Mutations: ${analysisResult.mutations?.length || 0}`
    );
    const m1Preds = analysisResult.model1?.predictions || [];
    if (m1Preds.length) {
      push(p1, 'mono', `${padRight('Header', 30)} ${padLeft('Len', 6)} ${padLeft('Prob', 9)}  Prediction`);
      for (const r of m1Preds.slice(0, 6)) {
        push(
          p1,
          'mono',
          `${padRight(String(r.header).slice(0, 30), 30)} ${padLeft(r.length, 6)} ${padLeft(
            Number(r.probability).toFixed(4),
            9
          )}  ${r.prediction}`
        );
      }
    }
  } else {
    pushWrap(
      p1,
      fastaUploaded
        ? `FASTA file "${fileName}" loaded; run Mutation Analysis to populate sequence variants and ML predictions.`
        : 'No user FASTA sequence has been analyzed yet.'
    );
  }
  push(p1, 'spacer');

  // 2. Organ Tropism Mapping (5 types from Model 2)
  push(p1, 'heading', '2. Organ Tropism Mapping - 5 Types (Sohaaam/tropimodel)');
  if (analysisResult?.isComplete && analysisResult.organPredictions?.length) {
    push(
      p1,
      'mono',
      `${padRight('Organ Type', 22)} ${padLeft('Prob %', 9)} ${padLeft('Calib %', 9)} ${padLeft('Thresh', 8)}  Risk / Call`
    );
    for (const org of analysisResult.organPredictions) {
      const pPct = org.probabilityPct ?? org.score;
      const cPct = org.calibratedProbabilityPct ?? '-';
      const thr = org.threshold != null ? Number(org.threshold).toFixed(2) : '-';
      push(
        p1,
        'mono',
        `${padRight(org.name, 22)} ${padLeft(`${Number(pPct).toFixed(1)}%`, 9)} ${padLeft(
          cPct === '-' ? '-' : `${Number(cPct).toFixed(1)}%`,
          9
        )} ${padLeft(thr, 8)}  ${org.riskLabel} ${org.prediction ? `(${org.prediction})` : ''}`
      );
    }
  } else {
    push(p1, 'body', '5 organ types: CNS/Brain, Nasal Region, Lungs, Liver, Intestine/Gut.');
  }
  push(p1, 'spacer');

  // 3. Infection Spread Simulation
  push(p1, 'heading', '3. Within-Host Infection Spread Simulation (RK4 ODE)');
  if (simSummary) {
    push(
      p1,
      'body',
      `Peak Burden: ${simSummary.highestBurdenText} in ${simSummary.peakOrganName} at t = ${simSummary.peakTimeHours} h`
    );
    push(
      p1,
      'body',
      `Post-Peak Reduction: ${simSummary.postPeakReductionPct}% | Method: Coupled ODE (RK4, dt = 0.25 h)`
    );
  }
  push(p1, 'spacer');

  // 4. 3D Protein Visualisation
  push(p1, 'heading', '4. 3D Protein Visualisation (RCSB PDB 6VXX)');
  push(p1, 'body', 'Structure: SARS-CoV-2 Spike Glycoprotein (Closed State) | 2.80 A Cryo-EM | C3 Symmetry');
  push(p1, 'body', 'Modeled Polymer: 2,916 CA residues (Chains A, B, C) | 189 glycan nodes');
  push(p1, 'spacer');

  // 5. Vulnerabilities
  push(p1, 'heading', '5. Conserved Vulnerability Identification');
  for (const reg of (conservedRegions || []).slice(0, 4)) {
    push(
      p1,
      'body',
      `- ${reg.id} (${reg.domain}, aa ${reg.start}-${reg.end}): ${reg.conservationPct}% conserved | ${reg.status}`
    );
  }
  push(p1, 'spacer');

  // 6. Active Threshold Snapshot
  push(p1, 'heading', '6. Interactive Evaluation Summary');
  push(
    p1,
    'body',
    `Model: ${evalMeta.modelName} | AUROC: ${evalMetrics.auroc} (vs Random ${evalMetrics.baseline.auroc}) | Threshold: ${evalMetrics.threshold.toFixed(2)}`
  );
  push(
    p1,
    'body',
    `TP=${evalMetrics.tp}, FP=${evalMetrics.fp}, TN=${evalMetrics.tn}, FN=${evalMetrics.fn} | Recall=${evalMetrics.recallPct}% | Precision=${evalMetrics.precisionPct}%`
  );
  push(p1, 'spacer');
  pushWrap(
    p1,
    'Report Summary: Integrates Hugging Face model inference (predict_virus & tropimodel), PDB 6VXX coordinates, and the MED-02 Model Evaluation Report on the following pages.'
  );

  // ---- Final Page A: MED-02 Model Evaluation Report (Sections 1-3) ----
  const pMed1 = [];
  push(pMed1, 'title', MED02_REPORT.title);
  push(pMed1, 'rule');
  pushWrap(
    pMed1,
    `Generated: ${MED02_REPORT.generatedUtc} | Strict Temporal Cutoff: ${MED02_REPORT.cutoffDate} | Train Rows: ${MED02_REPORT.trainRows} | Holdout Rows: ${MED02_REPORT.holdoutRows}`,
    90
  );
  push(pMed1, 'spacer');
  pushWrap(pMed1, `Note: ${MED02_REPORT.note}`, 90);
  push(pMed1, 'spacer');

  push(pMed1, 'heading', '1. Headline Evaluation Metrics');
  push(
    pMed1,
    'mono',
    `${padRight('Metric', 28)} ${padLeft('Pre-Cutoff OOF', 16)} ${padLeft('Holdout (>=Cutoff)', 20)} ${padLeft('Random Baseline', 16)}`
  );
  for (const row of MED02_REPORT.headlineMetrics) {
    push(
      pMed1,
      'mono',
      `${padRight(row.metric, 28)} ${padLeft(row.preCutoffOof, 16)} ${padLeft(row.holdout, 20)} ${padLeft(row.randomBaseline, 16)}`
    );
  }
  push(pMed1, 'spacer');

  push(pMed1, 'heading', '2. Ensemble Components & Holdout AUROC');
  push(pMed1, 'mono', `${padRight('Model', 28)} ${padLeft('Blend Weight', 14)} ${padLeft('Holdout AUROC', 16)}`);
  for (const c of MED02_REPORT.ensembleComponents) {
    push(
      pMed1,
      'mono',
      `${padRight(c.model, 28)} ${padLeft(c.blendWeight, 14)} ${padLeft(c.holdoutAuroc, 16)}`
    );
  }
  push(pMed1, 'spacer');

  const audit = MED02_REPORT.zeroLeakageAudit;
  const cm = audit.confusionMatrix;
  push(pMed1, 'heading', '3. Zero-Leakage Audit & Confusion Matrix (@0.50)');
  push(
    pMed1,
    'body',
    `Max train date: ${audit.maxTrainDate} | Min holdout date: ${audit.minHoldoutDate} | Cutoff check passed: ${
      audit.cutoffCheckPassed ? 'True' : 'False'
    }`
  );
  push(
    pMed1,
    'body',
    `Confusion Matrix (Holdout @ 0.50): TN=${cm.TN}, FP=${cm.FP}, FN=${cm.FN}, TP=${cm.TP}`
  );

  // ---- Final Page B (LAST PAGE): MED-02 Feature Contract & Top 15 Holdout Threat Predictions ----
  const pMed2 = [];
  push(pMed2, 'heading', '4. Feature Contract');
  pushWrap(pMed2, MED02_REPORT.featureContract.join(', '), 88);
  push(pMed2, 'spacer');

  push(pMed2, 'heading', '5. Top 15 Holdout Threat Predictions');
  push(
    pMed2,
    'mono',
    `${padRight('pathogen', 15)} ${padRight('gene', 11)} ${padLeft('pos', 5)} ${padLeft('wt', 4)} ${padLeft('mut', 4)} ${padLeft('target', 7)} ${padLeft('pred_prob', 10)}`
  );
  push(pMed2, 'rule');
  for (const row of MED02_REPORT.top15HoldoutPredictions) {
    push(
      pMed2,
      'mono',
      `${padRight(row.pathogen, 15)} ${padRight(row.gene, 11)} ${padLeft(row.pos, 5)} ${padLeft(row.wt, 4)} ${padLeft(row.mut, 4)} ${padLeft(row.target, 7)} ${padLeft(row.pred_prob, 10)}`
    );
  }
  push(pMed2, 'spacer');
  push(pMed2, 'body', 'End of PathoPredict Complete Analysis & MED-02 Model Evaluation Report.');

  const blob = buildPdfBlob([p1, pMed1, pMed2]);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'PathoPredict_Complete_Analysis_Report.pdf';
  a.click();
  URL.revokeObjectURL(url);
}

export const generateAndDownloadPdfReport = downloadCompletePdfReport;
