/**
 * Temporal holdout evaluation fixture & deterministic ROC / threshold metrics.
 * Clearly labeled as DEMO DATA for reproducible model validation & baseline comparison.
 */

export const EVAL_METADATA = {
  modelName: 'PathoEscape-Net · v1.2 (Demo Fixture)',
  splitLabel: 'Post-Cutoff Mutation Holdout (DEMO)',
  date: '2026-12-18',
  cutoffDate: '2021-11-01',
  trainCount: 1640,
  testCount: 420,
  positivesTotal: 105,
  negativesTotal: 315,
  auroc: 0.867,
  baselineAuroc: 0.55,
};

// Deterministic ROC curve points [fpr, tpr, threshold]
export const ROC_CURVE_POINTS = [
  [0.0, 0.0, 0.99],
  [0.01, 0.19, 0.9],
  [0.03, 0.34, 0.85],
  [0.06, 0.48, 0.8],
  [0.09, 0.59, 0.75],
  [0.12, 0.66, 0.7],
  [0.15, 0.71, 0.65],
  [0.18, 0.74, 0.6],
  [0.2, 0.76, 0.55],
  [0.21, 0.781, 0.5], // TP=82, FP=66, TN=249, FN=23 -> Recall 78.1%, Prec 55.4%, F1 64.8%
  [0.25, 0.82, 0.45],
  [0.31, 0.85, 0.4],
  [0.39, 0.88, 0.35],
  [0.48, 0.91, 0.3],
  [0.58, 0.93, 0.25],
  [0.7, 0.95, 0.2],
  [0.82, 0.97, 0.15],
  [0.92, 0.99, 0.1],
  [1.0, 1.0, 0.0],
];

/**
 * Computes confusion matrix & metrics at the given classification threshold.
 */
export function evaluateAtThreshold(threshold = 0.5) {
  const P = EVAL_METADATA.positivesTotal;
  const N = EVAL_METADATA.negativesTotal;

  // Find closest ROC point to threshold
  let closest = ROC_CURVE_POINTS[0];
  let minDiff = Infinity;
  for (const pt of ROC_CURVE_POINTS) {
    const diff = Math.abs(pt[2] - threshold);
    if (diff < minDiff) {
      minDiff = diff;
      closest = pt;
    }
  }

  const [fpr, tpr] = closest;
  const tp = Math.round(tpr * P);
  const fn = P - tp;
  const fp = Math.round(fpr * N);
  const tn = N - fp;

  const recall = P > 0 ? tp / P : 0;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const specificity = N > 0 ? tn / N : 0;

  // Paired random-baseline at same operating rate
  const baselineRecall = 0.552;
  const baselinePrecision = 0.29;
  const baselineF1 = 0.38;

  return {
    threshold: Number(threshold.toFixed(2)),
    fpr,
    tpr,
    tp,
    fp,
    tn,
    fn,
    recallPct: Number((recall * 100).toFixed(1)),
    precisionPct: Number((precision * 100).toFixed(1)),
    f1Pct: Number((f1 * 100).toFixed(1)),
    specificityPct: Number((specificity * 100).toFixed(1)),
    auroc: EVAL_METADATA.auroc,
    aurocLift: Number((EVAL_METADATA.auroc - EVAL_METADATA.baselineAuroc).toFixed(3)),
    aurocLiftPct: Number(
      (((EVAL_METADATA.auroc - EVAL_METADATA.baselineAuroc) / EVAL_METADATA.baselineAuroc) * 100).toFixed(1)
    ),
    baseline: {
      auroc: EVAL_METADATA.baselineAuroc,
      recallPct: Number((baselineRecall * 100).toFixed(1)),
      precisionPct: Number((baselinePrecision * 100).toFixed(1)),
      f1Pct: Number((baselineF1 * 100).toFixed(1)),
    },
  };
}
