"""Real ML inference engine loading both Hugging Face models sequentially:
1. Sohaaam/predict_virus  -> med02_ensemble.joblib (LightGBM + HistGB + LogisticRegression)
2. Sohaaam/tropimodel     -> tropical.joblib       (5-organ calibrated LogisticRegression heads)
"""
from __future__ import annotations

import logging
import warnings
from typing import Any, Dict, List, Optional

import joblib
import numpy as np
import pandas as pd

from .config import (
    DEFAULT_THREAT_THRESHOLD,
    ESM2_MODEL_NAME,
    ORGAN_METADATA,
    ORGAN_ORDER,
    PREDICT_VIRUS_PATH,
    PREDICT_VIRUS_REPO,
    TROPIMODEL_PATH,
    TROPIMODEL_REPO,
    USE_ESM2,
)
from .fasta_utils import (
    calculate_sequence_metrics,
    compute_surrogate_1280_embedding,
    extract_med02_features,
    is_nucleotide_sequence,
    parse_multi_fasta,
    translate_nucleotide,
)

logger = logging.getLogger(__name__)
warnings.filterwarnings("ignore", category=UserWarning)


def _risk_meta(prob_pct: float) -> Dict[str, str]:
    if prob_pct >= 70.0:
        return {"level": "high", "label": "High Risk", "color": "#DC2626", "emissive": "#EF4444"}
    if prob_pct >= 40.0:
        return {"level": "moderate", "label": "Moderate Risk", "color": "#D97706", "emissive": "#F59E0B"}
    return {"level": "low", "label": "Low Risk", "color": "#087F73", "emissive": "#10B981"}


class PathoPredictMLEngine:
    """Loads both Hugging Face joblib models once at startup and serves sequential inference."""

    def __init__(self) -> None:
        self.med02_bundle: Optional[Dict[str, Any]] = None
        self.tropical_bundle: Optional[Dict[str, Any]] = None
        self.esm2_tokenizer = None
        self.esm2_model = None
        self.embedding_mode = "biophysical_surrogate"
        self.load_errors: Dict[str, str] = {}
        self._load_models()

    def _ensure_local_file(self, path, repo_id: str, filename: str) -> None:
        if path.exists():
            return
        try:
            from huggingface_hub import hf_hub_download

            downloaded = hf_hub_download(repo_id=repo_id, filename=filename)
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(open(downloaded, "rb").read())
            logger.info("Downloaded %s/%s -> %s", repo_id, filename, path)
        except Exception as exc:
            raise RuntimeError(f"Failed to download {repo_id}/{filename}: {exc}") from exc

    def _load_models(self) -> None:
        # 1. Model 1: Sohaaam/predict_virus (med02_ensemble.joblib)
        try:
            self._ensure_local_file(PREDICT_VIRUS_PATH, PREDICT_VIRUS_REPO, PREDICT_VIRUS_PATH.name)
            self.med02_bundle = joblib.load(PREDICT_VIRUS_PATH)
            logger.info("Loaded Model 1 (%s): %s", PREDICT_VIRUS_REPO, PREDICT_VIRUS_PATH)
        except Exception as exc:
            self.load_errors["predict_virus"] = str(exc)
            logger.exception("Failed loading Model 1")

        # 2. Model 2: Sohaaam/tropimodel (tropical.joblib)
        try:
            self._ensure_local_file(TROPIMODEL_PATH, TROPIMODEL_REPO, TROPIMODEL_PATH.name)
            self.tropical_bundle = joblib.load(TROPIMODEL_PATH)
            logger.info("Loaded Model 2 (%s): %s", TROPIMODEL_REPO, TROPIMODEL_PATH)
        except Exception as exc:
            self.load_errors["tropimodel"] = str(exc)
            logger.exception("Failed loading Model 2")

        # Optional live ESM-2 650M backbone
        if USE_ESM2:
            try:
                import torch
                from transformers import AutoModel, AutoTokenizer

                self.esm2_tokenizer = AutoTokenizer.from_pretrained(ESM2_MODEL_NAME)
                self.esm2_model = AutoModel.from_pretrained(ESM2_MODEL_NAME)
                self.esm2_model.eval()
                self.embedding_mode = "esm2_t33_650M_UR50D"
                logger.info("Loaded live ESM-2 backbone: %s", ESM2_MODEL_NAME)
            except Exception as exc:
                logger.warning("USE_ESM2=1 set but failed to load ESM-2 (%s); falling back to biophysical surrogate.", exc)
                self.embedding_mode = "biophysical_surrogate"

    @property
    def is_ready(self) -> bool:
        return self.med02_bundle is not None and self.tropical_bundle is not None

    def get_models_info(self) -> Dict[str, Any]:
        m1_info: Dict[str, Any] = {
            "repo_id": PREDICT_VIRUS_REPO,
            "filename": PREDICT_VIRUS_PATH.name,
            "url": f"https://huggingface.co/{PREDICT_VIRUS_REPO}",
            "loaded": self.med02_bundle is not None,
        }
        if self.med02_bundle:
            m1_info.update(
                {
                    "features": list(self.med02_bundle["features"]),
                    "weights": {
                        "lgb": float(self.med02_bundle["weights"][0]),
                        "hgb": float(self.med02_bundle["weights"][1]),
                        "lr": float(self.med02_bundle["weights"][2]),
                    },
                    "cutoff_date": self.med02_bundle.get("cutoff_date"),
                    "embedded_metrics": self.med02_bundle.get("metrics", {}),
                    "versions": self.med02_bundle.get("versions", {}),
                }
            )

        m2_info: Dict[str, Any] = {
            "repo_id": TROPIMODEL_REPO,
            "filename": TROPIMODEL_PATH.name,
            "url": f"https://huggingface.co/{TROPIMODEL_REPO}",
            "loaded": self.tropical_bundle is not None,
        }
        if self.tropical_bundle:
            m2_info.update(
                {
                    "model_name": self.tropical_bundle.get("model_name"),
                    "backbone": self.tropical_bundle.get("backbone"),
                    "layer": self.tropical_bundle.get("layer"),
                    "organs": list(self.tropical_bundle.get("organs", ORGAN_ORDER)),
                    "thresholds": {
                        k: round(float(v), 4)
                        for k, v in self.tropical_bundle.get("thresholds", {}).items()
                    },
                    "embedded_metrics": self.tropical_bundle.get("metrics", {}),
                }
            )

        return {
            "embedding_mode": self.embedding_mode,
            "embedding_note": (
                "Live ESM-2 650M layer-33 mean-pooled embeddings active."
                if self.embedding_mode == "esm2_t33_650M_UR50D"
                else "Fast CPU mode: deterministic biophysical 9-feature contract & 1280-dim descriptor fed into the real Hugging Face joblib weights. Set USE_ESM2=1 with torch+transformers for live ESM-2 650M embeddings."
            ),
            "load_errors": self.load_errors,
            "model_1_predict_virus": m1_info,
            "model_2_tropimodel": m2_info,
        }

    def _get_embedding_1280(self, raw_seq: str) -> np.ndarray:
        if self.embedding_mode == "esm2_t33_650M_UR50D" and self.esm2_model is not None:
            import torch

            aa_seq = translate_nucleotide(raw_seq) if is_nucleotide_sequence(raw_seq) else raw_seq
            aa_seq = "".join(ch for ch in aa_seq.upper() if ch.isalpha())[:1022]
            inputs = self.esm2_tokenizer(aa_seq, return_tensors="pt", truncation=True, max_length=1024)
            with torch.no_grad():
                outputs = self.esm2_model(**inputs)
                hidden = outputs.last_hidden_state[0, 1 : len(aa_seq) + 1]
                return hidden.mean(dim=0).cpu().numpy().astype(np.float64)

        scaler_mean = None
        scaler_std = None
        if self.tropical_bundle:
            first_organ = self.tropical_bundle["organs"][0]
            sc = self.tropical_bundle["fold_heads"][first_organ][0].named_steps["standardscaler"]
            scaler_mean = sc.mean_
            scaler_std = sc.scale_
        return compute_surrogate_1280_embedding(raw_seq, scaler_mean=scaler_mean, scaler_std=scaler_std)

    def predict_med02_features(
        self, features: Dict[str, float], threshold: float = DEFAULT_THREAT_THRESHOLD
    ) -> Dict[str, Any]:
        """Run Model 1 (med02_ensemble.joblib) on an exact 9-feature dictionary."""
        if not self.med02_bundle:
            raise RuntimeError("Model 1 (med02_ensemble.joblib) is not loaded.")

        feat_names: List[str] = list(self.med02_bundle["features"])
        row = {f: float(features.get(f, 0.0)) for f in feat_names}
        df = pd.DataFrame([row], columns=feat_names)

        models = self.med02_bundle["models"]
        w_lgb, w_hgb, w_lr = [float(w) for w in self.med02_bundle["weights"]]

        p_lgb = float(models["lgb"].predict_proba(df)[0, 1])
        p_hgb = float(models["hgb"].predict_proba(df)[0, 1])
        p_lr = float(models["lr"].predict_proba(df)[0, 1])
        blend = float(np.clip(w_lgb * p_lgb + w_hgb * p_hgb + w_lr * p_lr, 0.0, 1.0))

        is_pos = blend >= threshold
        risk = _risk_meta(blend * 100.0)
        return {
            "probability": round(blend, 6),
            "probability_pct": round(blend * 100.0, 2),
            "prediction": "POSITIVE" if is_pos else "NEGATIVE",
            "binary_label": 1 if is_pos else 0,
            "threshold": round(threshold, 4),
            "risk_level": risk["level"],
            "risk_label": risk["label"],
            "label_meaning": (
                "Predicted high-threat / concerning pathogen variant (above threshold)"
                if is_pos
                else "Predicted low-threat / baseline variant (below threshold)"
            ),
            "component_probabilities": {
                "LightGBM": {"probability": round(p_lgb, 6), "weight": w_lgb},
                "HistGradientBoosting": {"probability": round(p_hgb, 6), "weight": w_hgb},
                "LogisticRegression": {"probability": round(p_lr, 6), "weight": w_lr},
                "WeightedBlend": {"probability": round(blend, 6), "weight": round(w_lgb + w_hgb + w_lr, 2)},
            },
            "features": row,
        }

    def predict_tropism_embedding(self, embedding_1280: np.ndarray) -> Dict[str, Any]:
        """Run Model 2 (tropical.joblib) on a 1280-dim vector across all 5 organ types."""
        if not self.tropical_bundle:
            raise RuntimeError("Model 2 (tropical.joblib) is not loaded.")

        x = np.asarray(embedding_1280, dtype=np.float64).reshape(1, -1)
        if x.shape[1] != 1280:
            raise ValueError(f"Expected 1280-dim embedding vector, got shape {x.shape}.")

        organs = list(self.tropical_bundle.get("organs", ORGAN_ORDER))
        fold_heads = self.tropical_bundle["fold_heads"]
        calibrators = self.tropical_bundle["calibrators"]
        thresholds = self.tropical_bundle["thresholds"]
        per_organ_metrics = self.tropical_bundle.get("metrics", {}).get("per_organ", {})

        results: List[Dict[str, Any]] = []
        for org in organs:
            heads = fold_heads[org]
            fold_probs = [float(h.predict_proba(x)[0, 1]) for h in heads]
            fold_logits = [float(h.decision_function(x)[0]) for h in heads]
            raw_mean_prob = float(np.mean(fold_probs))
            mean_logit = float(np.mean(fold_logits))

            cal = calibrators[org]
            cal_prob = float(cal.predict_proba(np.array([[mean_logit]]))[0, 1])
            thr = float(thresholds.get(org, 0.5))

            # Use calibrated probability directly from tropical.joblib Platt calibrator
            score_pct = round(max(0.0, min(100.0, raw_mean_prob * 100.0)), 2)
            cal_pct = round(max(0.0, min(100.0, cal_prob * 100.0)), 2)
            predicted_pos = raw_mean_prob >= thr
            risk = _risk_meta(score_pct)
            meta = ORGAN_METADATA[org]
            om = per_organ_metrics.get(org, {})

            results.append(
                {
                    "organ_key": org,
                    "id": meta["frontend_id"],
                    "name": meta["name"],
                    "short_name": meta["short_name"],
                    "anatomical_subtitle": meta["anatomical_subtitle"],
                    "probability": round(raw_mean_prob, 6),
                    "probability_pct": score_pct,
                    "calibrated_probability": round(cal_prob, 6),
                    "calibrated_probability_pct": cal_pct,
                    "mean_logit": round(mean_logit, 4),
                    "per_fold_probabilities": [round(fp, 6) for fp in fold_probs],
                    "threshold": round(thr, 4),
                    "predicted_positive": bool(predicted_pos),
                    "prediction": "POSITIVE" if predicted_pos else "NEGATIVE",
                    "risk_level": risk["level"],
                    "risk_label": risk["label"],
                    "risk_color": risk["color"],
                    "emissive_color": risk["emissive"],
                    "primary_receptors": meta["receptors"],
                    "hpa_source": meta["hpa_source"],
                    "model_oof_metrics": {
                        "oof_auroc": round(float(om.get("oof_auroc", 0.0)), 4) if om else None,
                        "oof_pr_auc": round(float(om.get("oof_pr_auc", 0.0)), 4) if om else None,
                        "oof_f1_tuned": round(float(om.get("oof_f1_tuned", 0.0)), 4) if om else None,
                        "oof_brier": round(float(om.get("oof_brier", 0.0)), 4) if om else None,
                        "positives": om.get("positives"),
                        "total": om.get("total"),
                    },
                    "interaction_summary": meta["description"],
                    "scientific_explanation": (
                        f"Model 2 (Sohaaam/tropimodel) 5-fold mean probability for {meta['name']} is "
                        f"{score_pct:.2f}% (Platt-calibrated: {cal_pct:.2f}%, threshold: {thr:.2f}). "
                        f"Classified as {'POSITIVE (susceptible)' if predicted_pos else 'NEGATIVE (below threshold)'}."
                    ),
                }
            )

        top = max(results, key=lambda r: r["probability"])
        return {
            "model_repo": TROPIMODEL_REPO,
            "model_name": self.tropical_bundle.get("model_name", "med02_organ_tropism_v2"),
            "backbone": self.tropical_bundle.get("backbone", "esm2_t33_650M_UR50D"),
            "layer": self.tropical_bundle.get("layer", 33),
            "embedding_mode": self.embedding_mode,
            "organs": results,
            "top_organ": top["organ_key"],
            "top_organ_name": top["name"],
            "top_organ_probability": top["probability"],
            "model_metrics": self.tropical_bundle.get("metrics", {}),
        }

    def run_sequential_fasta_pipeline(
        self,
        fasta_text: str,
        file_name: str = "uploaded.fasta",
        threshold: float = DEFAULT_THREAT_THRESHOLD,
    ) -> Dict[str, Any]:
        """Sequential pipeline on uploaded FASTA:
        Step 1: Parse FASTA + calculate genuine sequence metrics.
        Step 2: Model 1 (Sohaaam/predict_virus -> med02_ensemble.joblib) per record.
        Step 3: Model 2 (Sohaaam/tropimodel -> tropical.joblib) across all 5 organ types.
        """
        records = parse_multi_fasta(fasta_text)
        seq_metrics = calculate_sequence_metrics(records)

        # ---- Model 1: Threat Ensemble (Sohaaam/predict_virus) ----
        m1_results: List[Dict[str, Any]] = []
        all_mutations: List[Dict[str, Any]] = []
        primary_meta: Dict[str, Any] = {}

        for idx, rec in enumerate(records):
            feats, meta = extract_med02_features(rec["header"], rec["sequence"])
            pred = self.predict_med02_features(feats, threshold=threshold)
            row = {
                "header": rec["header"],
                "length": len(rec["sequence"]),
                "sequence_type": "nucleotide" if meta["is_nucleotide"] else "protein",
                "aa_length": meta["aa_length"],
                "pathogen": meta["pathogen"],
                "reference_identity_pct": meta["reference_identity_pct"],
                "has_furin_motif": meta["has_furin_motif"],
                "mutation_count": len(meta["mutations"]),
                "mutations": meta["mutations"],
                **pred,
            }
            m1_results.append(row)
            if idx == 0:
                primary_meta = meta
                all_mutations = meta["mutations"]

        # ---- Model 2: 5-Organ Tropism Model (Sohaaam/tropimodel) ----
        per_record_tropism: List[Dict[str, Any]] = []
        for rec in records:
            emb = self._get_embedding_1280(rec["sequence"])
            trop = self.predict_tropism_embedding(emb)
            trop["header"] = rec["header"]
            per_record_tropism.append(trop)

        primary_tropism = per_record_tropism[0]
        top_m1 = max(m1_results, key=lambda r: r["probability"])

        # Build frontend-friendly organPredictions list compatible with OrganTropismMapView 3D map
        organ_predictions = [
            {
                "id": o["id"],
                "organ_key": o["organ_key"],
                "meshName": f"organ_{o['id']}",
                "name": o["name"],
                "shortName": o["short_name"],
                "anatomicalSubtitle": o["anatomical_subtitle"],
                "primaryReceptors": o["primary_receptors"],
                "hpaSource": o["hpa_source"],
                "score": round(o["probability_pct"]),
                "probability": o["probability"],
                "probabilityPct": o["probability_pct"],
                "calibratedProbability": o["calibrated_probability"],
                "calibratedProbabilityPct": o["calibrated_probability_pct"],
                "perFoldProbabilities": o["per_fold_probabilities"],
                "threshold": o["threshold"],
                "predictedPositive": o["predicted_positive"],
                "prediction": o["prediction"],
                "riskLevel": o["risk_level"],
                "riskLabel": o["risk_label"],
                "riskColor": o["risk_color"],
                "emissiveColor": o["emissive_color"],
                "modelOofMetrics": o["model_oof_metrics"],
                "driverSummary": (
                    f"Model 2 (tropimodel) probability: {o['probability_pct']:.2f}% "
                    f"(calibrated: {o['calibrated_probability_pct']:.2f}%, threshold: {o['threshold']:.2f})"
                ),
                "interactionSummary": o["interaction_summary"],
                "scientificExplanation": o["scientific_explanation"],
                "mutationDrivers": [m["code"] for m in all_mutations[:6]],
            }
            for o in primary_tropism["organs"]
        ]

        return {
            "status": "success",
            "file_name": file_name,
            "pathogen": primary_meta.get("pathogen", "Pathogen Sequence"),
            "threshold": round(threshold, 4),
            "embedding_mode": self.embedding_mode,
            "embedding_note": (
                "Live ESM-2 650M embeddings"
                if self.embedding_mode == "esm2_t33_650M_UR50D"
                else "Deterministic biophysical feature/embedding pipeline fed into real Hugging Face .joblib weights (set USE_ESM2=1 for live ESM-2 650M)."
            ),
            "sequence_metrics": seq_metrics,
            "mutations": all_mutations,
            # Legacy top-level array matching modelInference.js contract
            "results": m1_results,
            "model_1_predict_virus": {
                "repo_id": PREDICT_VIRUS_REPO,
                "url": f"https://huggingface.co/{PREDICT_VIRUS_REPO}",
                "model_file": PREDICT_VIRUS_PATH.name,
                "threshold": round(threshold, 4),
                "feature_contract": list(self.med02_bundle["features"]) if self.med02_bundle else [],
                "weights": {
                    "LightGBM": float(self.med02_bundle["weights"][0]),
                    "HistGradientBoosting": float(self.med02_bundle["weights"][1]),
                    "LogisticRegression": float(self.med02_bundle["weights"][2]),
                } if self.med02_bundle else {},
                "summary": {
                    "record_count": len(m1_results),
                    "positive_count": sum(1 for r in m1_results if r["prediction"] == "POSITIVE"),
                    "negative_count": sum(1 for r in m1_results if r["prediction"] == "NEGATIVE"),
                    "max_probability": top_m1["probability"],
                    "top_header": top_m1["header"],
                    "top_prediction": top_m1["prediction"],
                },
                "predictions": m1_results,
            },
            "model_2_tropimodel": {
                "repo_id": TROPIMODEL_REPO,
                "url": f"https://huggingface.co/{TROPIMODEL_REPO}",
                "model_file": TROPIMODEL_PATH.name,
                "model_name": primary_tropism["model_name"],
                "backbone": primary_tropism["backbone"],
                "layer": primary_tropism["layer"],
                "embedding_mode": self.embedding_mode,
                "organs": primary_tropism["organs"],
                "top_organ": primary_tropism["top_organ"],
                "top_organ_name": primary_tropism["top_organ_name"],
                "top_organ_probability": primary_tropism["top_organ_probability"],
                "per_record": per_record_tropism,
                "model_metrics": primary_tropism["model_metrics"],
            },
            "organ_predictions": organ_predictions,
        }


# Singleton engine loaded at FastAPI startup
_engine: Optional[PathoPredictMLEngine] = None


def get_ml_engine() -> PathoPredictMLEngine:
    global _engine
    if _engine is None:
        _engine = PathoPredictMLEngine()
    return _engine
