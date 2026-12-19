"""Server-side PDF 1.4 generator including the complete MED-02 Model Evaluation Report
on the final pages of the report (zero extra heavy PDF dependencies required).
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from .evaluation_data import CONSERVED_REGIONS, MED02_EVALUATION_REPORT


def _esc(text: Any) -> str:
    s = str(text if text is not None else "")
    replacements = {
        "—": "-",
        "–": "-",
        "≥": ">=",
        "≤": "<=",
        "·": "|",
        "→": "->",
        "Å": "A",
        "Δ": "d",
    }
    for k, v in replacements.items():
        s = s.replace(k, v)
    s = "".join(ch if 32 <= ord(ch) <= 126 else " " for ch in s)
    return s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def _wrap(text: str, width: int = 88) -> List[str]:
    words = str(text or "").split()
    if not words:
        return [""]
    lines: List[str] = []
    cur = words[0]
    for w in words[1:]:
        if len(cur) + 1 + len(w) <= width:
            cur += " " + w
        else:
            lines.append(cur)
            cur = w
    lines.append(cur)
    return lines


def _build_pdf_bytes(pages_ops: List[List[str]]) -> bytes:
    objects: List[bytes] = []

    def add_obj(body: bytes) -> int:
        objects.append(body)
        return len(objects)

    f_reg = add_obj(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    f_bold = add_obj(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>")
    f_mono = add_obj(b"<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>")
    pages_id = add_obj(b"")
    page_ids: List[int] = []

    for ops in pages_ops:
        stream = "\n".join(ops).encode("latin-1", errors="replace")
        content_id = add_obj(f"<< /Length {len(stream)} >>\nstream\n".encode("ascii") + stream + b"\nendstream")
        pid = add_obj(
            f"<< /Type /Page /Parent {pages_id} 0 R /MediaBox [0 0 612 792] "
            f"/Resources << /Font << /F1 {f_reg} 0 R /F2 {f_bold} 0 R /F3 {f_mono} 0 R >> >> "
            f"/Contents {content_id} 0 R >>".encode("ascii")
        )
        page_ids.append(pid)

    kids = " ".join(f"{p} 0 R" for p in page_ids)
    objects[pages_id - 1] = f"<< /Type /Pages /Kids [{kids}] /Count {len(page_ids)} >>".encode("ascii")
    catalog_id = add_obj(f"<< /Type /Catalog /Pages {pages_id} 0 R >>".encode("ascii"))

    buf = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for idx, obj in enumerate(objects, start=1):
        offsets.append(len(buf))
        buf.extend(f"{idx} 0 obj\n".encode("ascii"))
        buf.extend(obj)
        buf.extend(b"\nendobj\n")

    xref_pos = len(buf)
    buf.extend(f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode("ascii"))
    for off in offsets[1:]:
        buf.extend(f"{off:010d} 00000 n \n".encode("ascii"))
    buf.extend(
        f"trailer\n<< /Size {len(objects) + 1} /Root {catalog_id} 0 R >>\nstartxref\n{xref_pos}\n%%EOF".encode("ascii")
    )
    return bytes(buf)


def generate_complete_pdf_report(analysis: Optional[Dict[str, Any]] = None) -> bytes:
    """Build complete multi-page PDF ending with the exact MED-02 Model Evaluation Report."""
    pages: List[List[str]] = []

    def new_page() -> List[str]:
        return []

    def add_line(ops: List[str], font: str, size: float, x: float, y: float, text: str) -> None:
        ops.append(f"BT /{font} {size} Tf 1 0 0 1 {x:.1f} {y:.1f} Tm ({_esc(text)}) Tj ET")

    def add_rule(ops: List[str], x1: float, y: float, x2: float, color: str = "0.03 0.36 0.33") -> None:
        ops.append(f"{color} RG 1.2 w {x1:.1f} {y:.1f} m {x2:.1f} {y:.1f} l S 0 0 0 RG")

    # ---- PAGE 1: Pipeline Summary + Both HF Model Outputs ----
    p1 = new_page()
    y = 752.0
    add_line(p1, "F2", 18, 48, y, "PathoPredict - Complete Analysis Report")
    y -= 10
    add_rule(p1, 48, y, 564)
    y -= 18
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    add_line(p1, "F1", 9.5, 48, y, f"Generated: {now_str} | Models: Sohaaam/predict_virus + Sohaaam/tropimodel")
    y -= 24

    add_line(p1, "F2", 12, 48, y, "1. Uploaded FASTA & Model 1 Output (Sohaaam/predict_virus)")
    y -= 16
    if analysis:
        sm = analysis.get("sequence_metrics", {})
        add_line(p1, "F1", 9.5, 52, y, f"Dataset: {analysis.get('file_name')} | Pathogen: {analysis.get('pathogen')}")
        y -= 13
        add_line(p1, "F1", 9.5, 52, y, f"Records: {sm.get('recordCount')} | Length: {sm.get('totalLength')} | Type: {sm.get('sequenceType')} | Embedding Mode: {analysis.get('embedding_mode')}")
        y -= 16
        for r in analysis.get("model_1_predict_virus", {}).get("predictions", [])[:6]:
            add_line(p1, "F3", 8.2, 52, y, f"{r['header'][:34]:34s}  len={r['length']:<5d}  p={r['probability']:.4f}  {r['prediction']}")
            y -= 12
    else:
        add_line(p1, "F1", 9.5, 52, y, "No live FASTA upload attached to this standalone report export.")
        y -= 14

    y -= 10
    add_line(p1, "F2", 12, 48, y, "2. Model 2 - 5-Organ Tropism Probabilities (Sohaaam/tropimodel)")
    y -= 16
    if analysis:
        add_line(p1, "F3", 8.2, 52, y, f"{'Organ Type':20s} {'Prob %':>9s} {'Calib %':>9s} {'Thresh':>8s} {'Call':>10s}")
        y -= 12
        for o in analysis.get("model_2_tropimodel", {}).get("organs", []):
            add_line(p1, "F3", 8.2, 52, y, f"{o['name']:20s} {o['probability_pct']:8.2f}% {o['calibrated_probability_pct']:8.2f}% {o['threshold']:8.2f} {o['prediction']:>10s}")
            y -= 12
    else:
        add_line(p1, "F1", 9.5, 52, y, "Organ types: CNS/Brain (cns), Nasal Region (nasal), Lungs (lungs), Liver (liver), Intestine/Gut (intestine).")
        y -= 14

    y -= 12
    add_line(p1, "F2", 12, 48, y, "3. Reference Structure & Conserved Vulnerabilities")
    y -= 16
    add_line(p1, "F1", 9.5, 52, y, "RCSB PDB 6VXX: SARS-CoV-2 Spike Glycoprotein (Closed State, 2.80 A Cryo-EM, C3 symmetry).")
    y -= 14
    for reg in CONSERVED_REGIONS:
        add_line(p1, "F1", 9.0, 52, y, f"- {reg['id']} ({reg['domain']}, aa {reg['start']}-{reg['end']}): {reg['conservationPct']}% conserved | {reg['status']}")
        y -= 13

    y -= 14
    add_line(p1, "F2", 11, 48, y, "Scientific Disclaimer")
    y -= 14
    for ln in _wrap(
        "This report combines live predictions from Sohaaam/predict_virus and Sohaaam/tropimodel with verified "
        "PDB 6VXX structural metadata and the attached MED-02 Model Evaluation Report benchmark. Not for clinical diagnosis."
    ):
        add_line(p1, "F1", 8.8, 52, y, ln)
        y -= 12
    pages.append(p1)

    # ---- LAST PAGE 1: MED-02 Model Evaluation Report (Sections 1-3) ----
    r = MED02_EVALUATION_REPORT
    pm1 = new_page()
    y = 746.0
    add_line(pm1, "F2", 19, 48, y, r["title"])
    y -= 10
    add_rule(pm1, 48, y, 564, "0.14 0.38 0.56")
    y -= 18
    add_line(pm1, "F1", 9.2, 48, y, f"Generated: {r['generated_utc']} | Strict Temporal Cutoff: {r['cutoff_date']} | Train Rows: {r['train_rows']} | Holdout Rows: {r['holdout_rows']}")
    y -= 18
    for ln in _wrap(f"Note: {r['note']}", 92):
        add_line(pm1, "F1", 8.8, 48, y, ln)
        y -= 12
    y -= 14

    add_line(pm1, "F2", 12, 48, y, "1. Headline Evaluation Metrics")
    y -= 16
    add_line(pm1, "F2", 9.0, 50, y, f"{'Metric':28s} {'Pre-Cutoff OOF':>16s} {'Holdout (>= Cutoff)':>20s} {'Random Baseline':>16s}")
    y -= 13
    for row in r["headline_metrics"]:
        oof = f"{row['pre_cutoff_oof']:.4f}" if row["pre_cutoff_oof"] is not None else "-"
        ho = f"{row['holdout']:.4f}" if row["holdout"] is not None else "-"
        rb = f"{row['random_baseline']:.4f}" if row["random_baseline"] is not None else "-"
        add_line(pm1, "F3", 8.8, 50, y, f"{row['metric']:28s} {oof:>16s} {ho:>20s} {rb:>16s}")
        y -= 14

    y -= 18
    add_line(pm1, "F2", 12, 48, y, "2. Ensemble Components & Holdout AUROC")
    y -= 16
    add_line(pm1, "F2", 9.0, 50, y, f"{'Model':28s} {'Blend Weight':>14s} {'Holdout AUROC':>16s}")
    y -= 13
    for c in r["ensemble_components"]:
        add_line(pm1, "F3", 8.8, 50, y, f"{c['model']:28s} {c['blend_weight']:>14.2f} {c['holdout_auroc']:>16.4f}")
        y -= 14

    y -= 18
    audit = r["zero_leakage_audit"]
    cm = audit["confusion_matrix_at_050"]
    add_line(pm1, "F2", 12, 48, y, "3. Zero-Leakage Audit & Confusion Matrix (@0.50)")
    y -= 16
    add_line(pm1, "F1", 9.5, 50, y, f"Max train date: {audit['max_train_date']} | Min holdout date: {audit['min_holdout_date']} | Cutoff check passed: {audit['cutoff_check_passed']}")
    y -= 15
    add_line(pm1, "F1", 9.5, 50, y, f"Confusion Matrix (Holdout @ 0.50): TN={cm['TN']}, FP={cm['FP']}, FN={cm['FN']}, TP={cm['TP']}")
    pages.append(pm1)

    # ---- LAST PAGE 2: MED-02 Feature Contract & Top 15 Holdout Predictions ----
    pm2 = new_page()
    y = 746.0
    add_line(pm2, "F2", 12, 48, y, "4. Feature Contract")
    y -= 16
    for ln in _wrap(", ".join(r["feature_contract"]), 88):
        add_line(pm2, "F3", 9.0, 50, y, ln)
        y -= 13

    y -= 18
    add_line(pm2, "F2", 12, 48, y, "5. Top 15 Holdout Threat Predictions")
    y -= 18
    add_line(pm2, "F3", 8.3, 48, y, f"{'pathogen':15s} {'gene':11s} {'pos':>5s} {'wt':>4s} {'mut':>4s} {'target':>7s} {'pred_prob':>10s}")
    y -= 6
    add_rule(pm2, 48, y, 564, "0.6 0.7 0.7")
    y -= 13
    for row in r["top_15_holdout_predictions"]:
        add_line(
            pm2,
            "F3",
            8.3,
            48,
            y,
            f"{row['pathogen']:15s} {row['gene']:11s} {row['pos']:>5d} {row['wt']:>4s} {row['mut']:>4s} {row['target']:>7d} {row['pred_prob']:>10.4f}",
        )
        y -= 14

    y -= 24
    add_line(pm2, "F1", 8.0, 48, y, "End of PathoPredict Complete Analysis & MED-02 Evaluation Report.")
    pages.append(pm2)

    return _build_pdf_bytes(pages)
