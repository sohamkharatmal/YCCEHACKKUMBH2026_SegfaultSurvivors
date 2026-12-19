"""Configuration for PathoPredict FastAPI backend."""
from pathlib import Path
import os

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent
MODELS_DIR = Path(os.getenv("MODELS_DIR", BACKEND_DIR / "models"))
DATA_DIR = Path(os.getenv("DATA_DIR", BACKEND_DIR / "data"))
DATA_DIR.mkdir(parents=True, exist_ok=True)

DB_PATH = Path(os.getenv("DB_PATH", DATA_DIR / "pathopredict.db"))

# Hugging Face repositories (downloaded locally to backend/models/)
PREDICT_VIRUS_REPO = "Sohaaam/predict_virus"
PREDICT_VIRUS_FILENAME = "med02_ensemble.joblib"
PREDICT_VIRUS_PATH = MODELS_DIR / PREDICT_VIRUS_FILENAME

TROPIMODEL_REPO = "Sohaaam/tropimodel"
TROPIMODEL_FILENAME = "tropical.joblib"
TROPIMODEL_PATH = MODELS_DIR / TROPIMODEL_FILENAME

# Optional: set USE_ESM2=1 (and install torch + transformers) for live ESM-2 650M embeddings
USE_ESM2 = os.getenv("USE_ESM2", "0").strip().lower() in ("1", "true", "yes")
ESM2_MODEL_NAME = os.getenv("ESM2_MODEL_NAME", "facebook/esm2_t33_650M_UR50D")

# Default classification threshold for Model 1 (MED-02 threat ensemble)
DEFAULT_THREAT_THRESHOLD = float(os.getenv("THREAT_THRESHOLD", "0.50"))

# Mapping from tropical.joblib organ keys to PathoPredict frontend organ IDs and display metadata
ORGAN_METADATA = {
    "cns": {
        "frontend_id": "brain",
        "name": "CNS / Brain",
        "short_name": "CNS",
        "anatomical_subtitle": "Central Nervous System & Blood-Brain Barrier Interface",
        "receptors": [
            {"name": "NRP1", "expression": "High (Olfactory Bulb & Endothelium)", "normalized": 0.74},
            {"name": "BSG (CD147)", "expression": "Moderate-High (BBB Endothelium)", "normalized": 0.66},
            {"name": "ACE2", "expression": "Low-Moderate (Neurovascular Unit)", "normalized": 0.31},
        ],
        "hpa_source": "HPA Brain Atlas & GTEx Cortex/Olfactory",
        "description": "Neurovascular and olfactory bulb tropism probability from Model 2 (tropimodel).",
    },
    "nasal": {
        "frontend_id": "nasal",
        "name": "Nasal Region",
        "short_name": "Nasal",
        "anatomical_subtitle": "Nasal Mucosa & Upper Respiratory Epithelium",
        "receptors": [
            {"name": "ACE2", "expression": "High (Ciliated Epithelium)", "normalized": 0.86},
            {"name": "TMPRSS2", "expression": "High (Goblet & Basal Cells)", "normalized": 0.82},
            {"name": "ST6GAL1 (a2,6-SA)", "expression": "High (Upper Airway)", "normalized": 0.78},
        ],
        "hpa_source": "HPA Respiratory Epithelium / Nasopharynx Consensus",
        "description": "Upper-airway mucosal entry tropism probability from Model 2 (tropimodel).",
    },
    "lungs": {
        "frontend_id": "lungs",
        "name": "Lungs",
        "short_name": "Lungs",
        "anatomical_subtitle": "Lower Respiratory Tract & Alveolar Type II Pneumocytes",
        "receptors": [
            {"name": "ACE2", "expression": "Moderate-High (AT2 Pneumocytes)", "normalized": 0.72},
            {"name": "TMPRSS2", "expression": "High (Bronchial & Alveolar)", "normalized": 0.84},
            {"name": "NRP1", "expression": "Moderate-High (Pulmonary Endothelium)", "normalized": 0.68},
        ],
        "hpa_source": "GTEx Lung & HPA Alveolar Epithelium",
        "description": "Lower respiratory parenchymal tropism probability from Model 2 (tropimodel).",
    },
    "liver": {
        "frontend_id": "liver",
        "name": "Liver",
        "short_name": "Liver",
        "anatomical_subtitle": "Hepatic Parenchyma & Biliary Cholangiocytes",
        "receptors": [
            {"name": "ASGR1", "expression": "Very High (Hepatocytes)", "normalized": 0.91},
            {"name": "ACE2", "expression": "Low-Moderate (Cholangiocytes)", "normalized": 0.34},
            {"name": "LDLR / HSPG", "expression": "Moderate (Sinusoidal Endothelium)", "normalized": 0.58},
        ],
        "hpa_source": "HPA Liver / Cholangiocyte & GTEx Hepatic",
        "description": "Hepatic and biliary cholangiocyte tropism probability from Model 2 (tropimodel).",
    },
    "intestine": {
        "frontend_id": "gut",
        "name": "Intestine / Gut",
        "short_name": "Intestine",
        "anatomical_subtitle": "Gastrointestinal Tract & Enterocyte Brush Border",
        "receptors": [
            {"name": "ACE2", "expression": "Very High (Small Intestine Enterocytes)", "normalized": 0.94},
            {"name": "TMPRSS2", "expression": "High (Colonic & Ileal Mucosa)", "normalized": 0.79},
            {"name": "ANPEP", "expression": "High (Enterocyte Microvilli)", "normalized": 0.85},
        ],
        "hpa_source": "HPA Small Intestine / Colon & GTEx GI",
        "description": "Enterocyte and gastrointestinal mucosal tropism probability from Model 2 (tropimodel).",
    },
}

# Ordered list of the 5 tropism model types
ORGAN_ORDER = ["cns", "nasal", "lungs", "liver", "intestine"]

# CORS allowed origins
CORS_ORIGINS = [
    o.strip()
    for o in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://localhost:3000,http://localhost:8000",
    ).split(",")
    if o.strip()
]

FRONTEND_DIST = PROJECT_ROOT / "frontend" / "dist"
