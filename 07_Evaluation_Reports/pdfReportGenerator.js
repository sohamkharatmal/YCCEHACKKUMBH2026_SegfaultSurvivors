/**
 * Pure-JS PDF 1.4 Report Generator for PathoPredict.
 * Builds a valid multi-line, multi-page PDF document summarizing all pipeline
 * sections with zero external dependencies.
 */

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

  const pageIds = [];
  const pagesPlaceholderId = addObj(''); // filled later

  for (const lines of pagesLines) {
    const ops = ['BT', '/F1 10 Tf'];
    let y = 760;

    for (const item of lines) {
      if (item.type === 'title') {
        ops.push(`/F2 15 Tf 1 0 0 1 48 ${y} Tm (${escapePdfText(item.text)}) Tj`);
        y -= 20;
      } else if (item.type === 'heading') {
        y -= 6;
        ops.push(`/F2 11.5 Tf 1 0 0 1 48 ${y} Tm (${escapePdfText(item.text)}) Tj`);
        y -= 15;
      } else if (item.type === 'spacer') {
        y -= 8;
      } else {
        ops.push(`/F1 9.5 Tf 1 0 0 1 54 ${y} Tm (${escapePdfText(item.text)}) Tj`);
        y -= 13;
      }
    }
    ops.push('ET');
    const stream = ops.join('\n');
    const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesPlaceholderId} 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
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

/**
 * Generates and downloads a complete PathoPredict PDF summary report
 * across all pipeline modules.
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
  const rawLines = [];
  const pushTitle = (text) => rawLines.push({ type: 'title', text });
  const pushHeading = (text) => rawLines.push({ type: 'heading', text });
  const pushBody = (text) => {
    for (const l of wrapLine(text)) rawLines.push({ type: 'body', text: l });
  };
  const pushSpacer = () => rawLines.push({ type: 'spacer' });

  pushTitle('PathoPredict — Complete Computational Biology Analysis Report');
  pushBody(`Generated: ${new Date().toISOString().slice(0, 19).replace('T', ' ')} UTC`);
  pushBody(
    `Dataset: ${analysisResult?.datasetName || fileName || 'No user FASTA uploaded'} | Analyzed: ${
      analysisResult?.isComplete ? 'Yes' : 'Pending'
    }`
  );
  pushSpacer();

  // 1. Mutation Analysis
  pushHeading('1. Mutation Analysis (FASTA Input & Sequence Profile)');
  if (analysisResult?.isComplete) {
    pushBody(`Pathogen Context: ${analysisResult.pathogen}`);
    pushBody(
      `Sequence Length: ${analysisResult.residueSummary?.length || 0} residues | Net Charge: ${
        analysisResult.residueSummary?.netCharge ?? 'N/A'
      }`
    );
    pushBody(
      `Identified Variants (${analysisResult.mutations?.length || 0}): ${
        analysisResult.mutations?.length
          ? analysisResult.mutations.map((m) => m.code).slice(0, 10).join(', ')
          : '0 substitutions relative to reference'
      }`
    );
  } else {
    pushBody(
      fastaUploaded
        ? `FASTA file "${fileName}" loaded; run Mutation Analysis to populate sequence variants.`
        : 'No user FASTA sequence has been analyzed yet.'
    );
  }
  pushSpacer();

  // 2. Organ Tropism Mapping
  pushHeading('2. Organ Tropism Mapping (HPA/GTEx Receptor Profile)');
  if (analysisResult?.isComplete && analysisResult.organPredictions?.length) {
    for (const org of analysisResult.organPredictions) {
      pushBody(`- ${org.name}: ${org.score}% susceptibility (${org.riskLabel})`);
    }
  } else {
    pushBody('Organ susceptibility scores unavailable until Mutation Analysis completes.');
  }
  pushSpacer();

  // 3. Infection Spread Simulation
  pushHeading('3. Within-Host Infection Spread Simulation (DEMO DATA - RK4 ODE)');
  if (simSummary) {
    pushBody(
      `Peak Burden: ${simSummary.highestBurdenText} in ${simSummary.peakOrganName} at t = ${simSummary.peakTimeHours} h`
    );
    pushBody(
      `Post-Peak Reduction: ${simSummary.postPeakReductionPct}% | Method: Coupled ODE (RK4, dt = 0.25 h)`
    );
    pushBody(`Trend: ${simSummary.trendLabel}`);
  }
  pushSpacer();

  // 4. 3D Protein Visualisation
  pushHeading('4. 3D Protein Visualisation (Verified Reference: RCSB PDB 6VXX)');
  pushBody(
    'Structure: SARS-CoV-2 Spike Glycoprotein (Closed State) | Resolution: 2.80 A (Cryo-EM) | Symmetry: C3'
  );
  pushBody('Modeled Polymer: 2,916 CA residues across Chains A, B, C | Carbohydrate: 189 glycan nodes');
  pushSpacer();

  // 5. Vulnerability Identification
  pushHeading('5. Conserved Vulnerability Identification (Exploratory Candidates)');
  for (const reg of (conservedRegions || []).slice(0, 4)) {
    pushBody(
      `- ${reg.id} (${reg.domain}, aa ${reg.start}-${reg.end}): ${reg.conservationPct}% conserved | ${reg.variationPct}% variation | ${reg.status}`
    );
  }
  pushSpacer();

  // 6. Evaluation & Reports
  pushHeading('6. Model Evaluation & Temporal Holdout Summary (DEMO DATA)');
  pushBody(
    `Model: ${evalMeta.modelName} | Split: ${evalMeta.splitLabel} (Cutoff ${evalMeta.cutoffDate})`
  );
  pushBody(
    `AUROC: ${evalMetrics.auroc} (vs Random 0.550, lift +${evalMetrics.aurocLift}) | Threshold: ${evalMetrics.threshold.toFixed(
      2
    )}`
  );
  pushBody(
    `Recall: ${evalMetrics.recallPct}% | Precision: ${evalMetrics.precisionPct}% | F1 Score: ${evalMetrics.f1Pct}%`
  );
  pushBody(
    `Confusion Matrix (n=${evalMeta.testCount}): TP=${evalMetrics.tp}, FP=${evalMetrics.fp}, TN=${evalMetrics.tn}, FN=${evalMetrics.fn}`
  );
  pushSpacer();

  pushHeading('7. Conclusions & Scientific Disclaimer');
  pushBody(
    'Outputs combine verified PDB 6VXX structural coordinates and deterministic FASTA sequence calculations with DEMO DATA simulation/evaluation fixtures. Not intended for clinical diagnosis.'
  );

  // Paginate cleanly (~48 lines per page)
  const pages = [];
  const perPage = 48;
  for (let i = 0; i < rawLines.length; i += perPage) {
    pages.push(rawLines.slice(i, i + perPage));
  }

  const blob = buildPdfBlob(pages);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'PathoPredict_Complete_Analysis_Report.pdf';
  a.click();
  URL.revokeObjectURL(url);
}
