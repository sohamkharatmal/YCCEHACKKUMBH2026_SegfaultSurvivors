"""RK4 ODE solver for within-host infection spread simulation (mirrors frontend solver)."""
from typing import Any, Dict, List

DEFAULT_PARAMS = {
    "beta": 0.42,
    "replication": 1.40,
    "clearance": 0.75,
    "migration": 0.14,
    "duration_hours": 168.0,
    "dt": 0.25,
}

COMPARTMENTS = [
    {"id": "nasal", "name": "Nasal Region (N)", "color": "#087F73"},
    {"id": "lungs", "name": "Lungs (L)", "color": "#075B55"},
    {"id": "gut", "name": "Gut / Intestine (G)", "color": "#14B8A6"},
    {"id": "brain", "name": "CNS / Brain (B)", "color": "#D97706"},
    {"id": "liver", "name": "Liver (H)", "color": "#0F766E"},
]


def run_ode_simulation(params: Dict[str, float] | None = None, organ_weights: Dict[str, float] | None = None) -> Dict[str, Any]:
    p = {**DEFAULT_PARAMS, **(params or {})}
    weights = {
        "nasal": 1.0,
        "lungs": 0.9,
        "gut": 0.72,
        "brain": 0.35,
        "liver": 0.42,
        **(organ_weights or {}),
    }

    dt = max(0.05, min(1.0, float(p["dt"])))
    duration = max(24.0, min(336.0, float(p["duration_hours"])))
    steps = int(duration / dt)

    r = float(p["replication"]) * 0.085
    c = float(p["clearance"]) * 0.055
    m = float(p["migration"]) * 0.045
    cap = 1.0e8

    # Initial viral loads (copies/mL)
    state = [1200.0, 220.0, 60.0, 15.0, 25.0]
    ids = ["nasal", "lungs", "gut", "brain", "liver"]

    def deriv(y: List[float], t: float) -> List[float]:
        n, l, g, b, h = y
        immune = 1.0 + 0.018 * t + (t / 72.0) ** 1.4
        eff_c = c * immune
        total = max(1.0, sum(y))
        sat = max(0.0, 1.0 - total / cap)

        dn = (r * weights["nasal"] * sat - eff_c - m * 1.1) * n
        dl = (r * weights["lungs"] * sat - eff_c * 0.92) * l + m * 0.72 * n - m * 0.4 * l
        dg = (r * weights["gut"] * sat - eff_c * 0.95) * g + m * 0.25 * n + m * 0.16 * l
        db = (r * weights["brain"] * sat - eff_c * 1.05) * b + m * 0.11 * l
        dh = (r * weights["liver"] * sat - eff_c * 1.02) * h + m * 0.16 * l + m * 0.12 * g
        return [dn, dl, dg, db, dh]

    timeline: List[Dict[str, float]] = []
    peak_burden = 0.0
    peak_organ = "lungs"
    peak_time = 0.0

    for step in range(steps + 1):
        t = step * dt
        if step % max(1, int(4.0 / dt)) == 0:
            row = {"hour": round(t, 2)}
            for oid, val in zip(ids, state):
                row[oid] = round(max(0.0, val), 2)
                if val > peak_burden:
                    peak_burden = val
                    peak_organ = oid
                    peak_time = t
            timeline.append(row)

        k1 = deriv(state, t)
        k2 = deriv([y + 0.5 * dt * d for y, d in zip(state, k1)], t + 0.5 * dt)
        k3 = deriv([y + 0.5 * dt * d for y, d in zip(state, k2)], t + 0.5 * dt)
        k4 = deriv([y + dt * d for y, d in zip(state, k3)], t + dt)
        state = [
            max(0.0, y + (dt / 6.0) * (a + 2 * b + 2 * c_ + d))
            for y, a, b, c_, d in zip(state, k1, k2, k3, k4)
        ]

    final_total = sum(state)
    peak_total = max((sum(row[oid] for oid in ids) for row in timeline), default=1.0)
    reduction_pct = round(max(0.0, min(100.0, (1.0 - final_total / max(1.0, peak_total)) * 100.0)), 1)

    return {
        "method": f"Coupled 5-Organ ODE (RK4, dt={dt} h)",
        "data_type": "DEMO DATA (kinetic simulation)",
        "params": p,
        "organ_weights": weights,
        "compartments": COMPARTMENTS,
        "summary": {
            "peak_burden": round(peak_burden, 2),
            "peak_organ_id": peak_organ,
            "peak_time_hours": round(peak_time, 1),
            "post_peak_reduction_pct": reduction_pct,
        },
        "timeline": timeline,
    }
