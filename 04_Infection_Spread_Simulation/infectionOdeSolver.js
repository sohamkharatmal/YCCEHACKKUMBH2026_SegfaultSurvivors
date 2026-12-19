/**
 * Coupled 4-compartment within-host infection ODE model solved via 4th-order Runge-Kutta (RK4).
 * Compartments: Lung (L), Bloodstream (B), Liver (H), Kidney (K).
 * All values are computational estimates for demonstration/educational simulation.
 */

export const DEFAULT_SIMULATION_PARAMS = {
  pathogenProfile: 'SARS-CoV-2 (Demo Profile)',
  L0: 2500,
  B0: 350,
  replicationRate: 0.24,
  clearanceRate: 0.22,
  transferRate: 0.08,
  durationHours: 168,
};

export const PATHOGEN_PROFILES = [
  {
    id: 'sars-cov-2',
    label: 'SARS-CoV-2 (Demo Profile)',
    L0: 2500,
    B0: 350,
    replicationRate: 0.24,
    clearanceRate: 0.22,
    transferRate: 0.08,
    durationHours: 168,
  },
  {
    id: 'influenza-a',
    label: 'Influenza A H1N1 (Demo Profile)',
    L0: 4200,
    B0: 180,
    replicationRate: 0.28,
    clearanceRate: 0.25,
    transferRate: 0.05,
    durationHours: 168,
  },
  {
    id: 'systemic-bacteremia',
    label: 'Systemic Bacteremia (Demo Profile)',
    L0: 1200,
    B0: 1800,
    replicationRate: 0.21,
    clearanceRate: 0.19,
    transferRate: 0.13,
    durationHours: 168,
  },
];

export const COMPARTMENTS = [
  {
    id: 'L',
    name: 'Lung (L)',
    shortName: 'Lung',
    subtitle: 'Primary respiratory mucosal site',
    color: '#075B55',
    equation: 'dL/dt = r_L·L·(1 - L/K) - c_L·α(t)·L + k_BL·B - k_LB·L',
  },
  {
    id: 'B',
    name: 'Bloodstream (B)',
    shortName: 'Bloodstream',
    subtitle: 'Central systemic vascular hub',
    color: '#14B8A6',
    equation: 'dB/dt = r_B·B·(1 - B/K) - c_B·α(t)·B + Σ(k_iB·C_i - k_Bi·B)',
  },
  {
    id: 'H',
    name: 'Liver (H)',
    shortName: 'Liver',
    subtitle: 'Hepatic reticuloendothelial clearance',
    color: '#D97706',
    equation: 'dH/dt = r_H·H·(1 - H/K) - c_H·α(t)·H + k_BH·B - k_HB·H',
  },
  {
    id: 'K',
    name: 'Kidney (K)',
    shortName: 'Kidney',
    subtitle: 'Renal microvascular filtration site',
    color: '#DC2626',
    equation: 'dK/dt = r_K·K·(1 - K/K) - c_K·α(t)·K + k_BK·B - k_KB·K',
  },
];

const CARRYING_CAPACITY = 1e7;
const DT = 0.25;

/**
 * Computes scaled bidirectional vascular transfer rates (h⁻¹) from base organ transfer rate k.
 */
export function getTransferRates(k) {
  return {
    k_BL: Number((0.85 * k).toFixed(4)),
    k_LB: Number((1.05 * k).toFixed(4)),
    k_BH: Number((0.72 * k).toFixed(4)),
    k_HB: Number((0.62 * k).toFixed(4)),
    k_BK: Number((0.55 * k).toFixed(4)),
    k_KB: Number((0.58 * k).toFixed(4)),
  };
}

/**
 * Smooth adaptive immune clearance ramp α(t) over time (hours).
 */
function immuneRamp(t) {
  return 0.35 + 0.85 / (1 + Math.exp(-(t - 56) / 10));
}

function derivatives(t, state, params, rates) {
  const [L, B, H, K] = state;
  const r = params.replicationRate;
  const c = params.clearanceRate;
  const alpha = immuneRamp(t);

  const rL = r * 1.05;
  const rB = r * 0.62;
  const rH = r * 0.42;
  const rK = r * 0.38;

  const cL = c * 0.92;
  const cB = c * 1.05;
  const cH = c * 1.18;
  const cK = c * 1.15;

  const dL =
    rL * L * (1 - L / CARRYING_CAPACITY) -
    cL * alpha * L +
    rates.k_BL * B -
    rates.k_LB * L;

  const dH =
    rH * H * (1 - H / CARRYING_CAPACITY) -
    cH * alpha * H +
    rates.k_BH * B -
    rates.k_HB * H;

  const dK =
    rK * K * (1 - K / CARRYING_CAPACITY) -
    cK * alpha * K +
    rates.k_BK * B -
    rates.k_KB * K;

  const dB =
    rB * B * (1 - B / CARRYING_CAPACITY) -
    cB * alpha * B +
    (rates.k_LB * L - rates.k_BL * B) +
    (rates.k_HB * H - rates.k_BH * B) +
    (rates.k_KB * K - rates.k_BK * B);

  return [dL, dB, dH, dK];
}

function rk4Step(t, y, dt, params, rates) {
  const k1 = derivatives(t, y, params, rates);
  const y2 = y.map((v, i) => Math.max(0, v + 0.5 * dt * k1[i]));
  const k2 = derivatives(t + 0.5 * dt, y2, params, rates);
  const y3 = y.map((v, i) => Math.max(0, v + 0.5 * dt * k2[i]));
  const k3 = derivatives(t + 0.5 * dt, y3, params, rates);
  const y4 = y.map((v, i) => Math.max(0, v + dt * k3[i]));
  const k4 = derivatives(t + dt, y4, params, rates);

  return y.map((v, i) =>
    Math.max(0, v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]))
  );
}

/**
 * Integrates the 4-compartment ODE system from t = 0 to durationHours using RK4 (Δt = 0.25 h).
 * Samples every 1 hour for clean chart rendering and CSV export.
 */
export function runInfectionSimulation(params = DEFAULT_SIMULATION_PARAMS) {
  const duration = Math.max(24, Math.min(336, Number(params.durationHours) || 168));
  const rates = getTransferRates(params.transferRate);
  const steps = Math.round(duration / DT);

  let state = [
    Math.max(0, Number(params.L0) || 0),
    Math.max(0, Number(params.B0) || 0),
    0,
    0,
  ];

  const series = [];
  const peaks = {
    L: { value: state[0], time: 0 },
    B: { value: state[1], time: 0 },
    H: { value: state[2], time: 0 },
    K: { value: state[3], time: 0 },
  };

  for (let step = 0; step <= steps; step++) {
    const t = Number((step * DT).toFixed(2));
    const [L, B, H, K] = state;

    if (L > peaks.L.value) peaks.L = { value: L, time: t };
    if (B > peaks.B.value) peaks.B = { value: B, time: t };
    if (H > peaks.H.value) peaks.H = { value: H, time: t };
    if (K > peaks.K.value) peaks.K = { value: K, time: t };

    // Record hourly points (every 4 steps of 0.25h)
    if (step % 4 === 0) {
      series.push({
        t: Math.round(t),
        L,
        B,
        H,
        K,
      });
    }

    if (step < steps) {
      state = rk4Step(t, state, DT, params, rates);
    }
  }

  const finalPoint = series[series.length - 1];
  const peakEntries = Object.entries(peaks).sort((a, b) => b[1].value - a[1].value);
  const [peakOrganId, peakOrganMeta] = peakEntries[0];

  const postPeakReduction =
    peakOrganMeta.value > 0
      ? Math.max(0, ((peakOrganMeta.value - finalPoint[peakOrganId]) / peakOrganMeta.value) * 100)
      : 0;

  let trendLabel = 'Balanced low-level persistence';
  if (postPeakReduction >= 50) {
    trendLabel = 'Sharp early expansion followed by strong immune clearance';
  } else if (postPeakReduction >= 15) {
    trendLabel = 'Moderate expansion with gradual immune attenuation';
  } else if (finalPoint[peakOrganId] >= peakOrganMeta.value * 0.9) {
    trendLabel = 'Sustained pathogen expansion with delayed clearance';
  }

  return {
    params: { ...params, durationHours: duration },
    rates,
    dt: DT,
    series,
    peaks,
    summary: {
      highestBurden: peakOrganMeta.value,
      peakOrganId,
      peakTimeHours: Math.round(peakOrganMeta.time),
      postPeakReductionPct: Number(postPeakReduction.toFixed(1)),
      trendLabel,
    },
  };
}

/**
 * Formats pathogen copy numbers cleanly (e.g. 1.70e5, 53.6k, 350).
 */
export function formatLoad(val) {
  const num = Number(val) || 0;
  if (num >= 1e5) return num.toExponential(2).replace('+', '');
  if (num >= 1e3) return `${(num / 1e3).toFixed(1)}k`;
  return `${Math.round(num)}`;
}

/**
 * Determines compartment status (Rising, Peak, Declining, Baseline) at a given series index.
 */
export function getCompartmentStatus(series, index, key) {
  if (!series || series.length === 0) return 'Ready';
  const cur = series[index]?.[key] ?? 0;
  const prev = index > 0 ? series[index - 1]?.[key] ?? cur : cur;
  if (cur < 1) return 'Baseline';
  const diff = cur - prev;
  if (Math.abs(diff) <= Math.max(1, cur * 0.005)) return 'Peak';
  return diff > 0 ? 'Rising' : 'Declining';
}

/**
 * Generates a downloadable CSV string with Time, L, H, K, B and simulation parameters.
 */
export function buildSimulationCsv(simResult) {
  const { params, series } = simResult;
  const headerLines = [
    `# PathoPredict Within-Host Infection Simulation (DEMO DATA - Computational Estimate)`,
    `# Pathogen Profile,${params.pathogenProfile}`,
    `# Initial Lung Load (L0),${params.L0} copies/mL`,
    `# Initial Bloodstream Load (B0),${params.B0} copies/mL`,
    `# Replication Rate (r),${params.replicationRate} h^-1`,
    `# Immune Clearance Rate (c),${params.clearanceRate} h^-1`,
    `# Organ Transfer Rate (k),${params.transferRate} h^-1`,
    `# Duration,${params.durationHours} hours`,
    `Time_hours,Lung_L,Bloodstream_B,Liver_H,Kidney_K`,
  ];

  const rows = series.map(
    (pt) =>
      `${pt.t},${pt.L.toFixed(2)},${pt.B.toFixed(2)},${pt.H.toFixed(2)},${pt.K.toFixed(2)}`
  );

  return [...headerLines, ...rows].join('\n');
}
