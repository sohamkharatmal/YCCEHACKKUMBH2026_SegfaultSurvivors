# PathoPredict — Integrated Full-Stack Platform (Frontend + FastAPI Backend + Hugging Face ML Models)

Complete end-to-end codebase integrating the PathoPredict React/Vite frontend with a FastAPI backend serving **both** Hugging Face models sequentially on uploaded FASTA files, plus the full **MED-02 Model Evaluation Report** rendered on the website and appended to the final pages of the exported PDF report.

## Linked Hugging Face Models (Sequential Pipeline)

1. **Model 1 — Threat Ensemble:** [`Sohaaam/predict_virus`](https://huggingface.co/Sohaaam/predict_virus) (`backend/models/med02_ensemble.joblib`)
   - Weighted blend of `LightGBM` (0.45), `HistGradientBoosting` (0.35), and `LogisticRegression` (0.20)
   - Feature contract (9 features): `esm_delta_ll`, `accessibility`, `entropy`, `viability`, `evescape_proxy`, `viability_x_escape`, `d_hydro`, `d_charge`, `is_amr`
   - Outputs per-record probability, binary prediction, risk level, `label_meaning`, individual ensemble component probabilities, all 9 computed features, and detected mutations
2. **Model 2 — 5-Type Organ Tropism Classifier:** [`Sohaaam/tropimodel`](https://huggingface.co/Sohaaam/tropimodel) (`backend/models/tropical.joblib`)
   - 5-fold `LogisticRegression` heads + Platt calibrators across **all 5 organ types**:
     - `cns` (**CNS / Brain**)
     - `nasal` (**Nasal Region**)
     - `lungs` (**Lungs**)
     - `liver` (**Liver**)
     - `intestine` (**Intestine / Gut**)
   - Outputs raw 5-fold mean probability, Platt-calibrated probability, all 5 fold probabilities (`F1..F5`), decision threshold, `POSITIVE`/`NEGATIVE` call, risk tier, and OOF metadata
   - Syncs automatically into **Organ Tropism Mapping** (interactive 3D human body view)

> **Execution mode note:** By default (`USE_ESM2=0`), the backend feeds deterministic biophysical sequence features (9-feature contract + 1280-dim descriptor) directly into the real deserialized `.joblib` model weights for fast CPU execution with no 2.6 GB transformer download. To use live `facebook/esm2_t33_650M_UR50D` layer-33 embeddings, install `torch` + `transformers` and set `USE_ESM2=1`. Also note that `tropical.joblib` metadata reports `data_origins: synthetic_smoke_test (n=72)`.

---

## Project Structure

```text
pathopredict-fullstack/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI REST API + CORS + optional SPA static serve
│   │   ├── config.py            # Paths, HF model repos, organ metadata, env vars
│   │   ├── ml_pipeline.py       # Loads & runs predict_virus -> tropimodel sequentially
│   │   ├── fasta_utils.py       # Multi-FASTA validation, DNA→AA translation, features, 1280-d descriptor
│   │   ├── evaluation_data.py   # Exact MED-02 Model Evaluation Report + presets + conserved regions
│   │   ├── pdf_generator.py     # Server-side PDF generator ending with MED-02 report pages
│   │   ├── simulation.py        # 5-organ coupled RK4 ODE infection spread solver
│   │   └── database.py          # SQLite persistence for analysis history
│   ├── models/
│   │   ├── med02_ensemble.joblib
│   │   ├── tropical.joblib
│   │   └── MED02_Model_Evaluation.docx
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── public/models/           # HuBMAP .glb organs + RCSB PDB 6vxx_structure.json
│   ├── src/
│   │   ├── components/modules/
│   │   │   ├── DualModelResultsPanel.jsx   # Full Model 1 + 5-type Model 2 + Raw JSON UI
│   │   │   ├── EvaluationReportsView.jsx   # Interactive ROC + full MED-02 Report tables
│   │   │   ├── OrganTropismMapView.jsx     # 3D body map synced to Model 2 outputs
│   │   │   └── ...
│   │   ├── context/AnalysisContext.jsx
│   │   ├── lib/
│   │   │   ├── modelInference.js           # Backend API client
│   │   │   ├── evaluationData.js           # Exact MED-02 report metrics
│   │   │   └── pdfReportGenerator.js       # Client PDF export ending with MED-02 pages
│   │   └── pages/ModuleWorkspacePage.jsx
│   ├── vite.config.js           # Proxies /api -> http://127.0.0.1:8000
│   └── package.json
├── run.sh                       # One-command dev launcher (backend + frontend)
└── README.md
```

---

## Quick Start

### Option 1: One command (backend + frontend together)
```bash
cd pathopredict-fullstack
chmod +x run.sh
./run.sh
```
- **Frontend:** http://localhost:5173
- **Backend API & Swagger Docs:** http://127.0.0.1:8000/docs

### Option 2: Manual setup
**Backend:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
*(Important: `scikit-learn==1.6.1` is pinned to match the serialized Hugging Face `.joblib` artifacts.)*

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

---

## Backend API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Status of both loaded HF models & embedding mode |
| `GET` | `/api/models/info` | Metadata, feature contract, thresholds & embedded metrics |
| `POST` | `/api/predict` | Multipart FASTA upload → runs Model 1 → Model 2 sequentially & saves to SQLite |
| `POST` | `/api/analyze-fasta` | JSON `{ fasta_text, file_name, threshold }` variant of `/api/predict` |
| `POST` | `/api/predict-mutation` | Direct 9-feature tabular scoring via `med02_ensemble.joblib` |
| `POST` | `/api/predict-tropism` | Direct 1280-dim embedding scoring via `tropical.joblib` |
| `GET` | `/api/evaluation` | Full MED-02 Model Evaluation Report + live model metadata |
| `GET` | `/api/evaluation/report.pdf` | Downloads PDF report (optional `?analysis_id=...`) ending with MED-02 pages |
| `POST` | `/api/simulate` | Coupled 5-organ RK4 ODE infection spread simulation |
| `GET` | `/api/presets` | Reference FASTA presets |
| `GET` | `/api/vulnerabilities` | Conserved target regions |
| `GET` | `/api/history` | List persisted analyses from SQLite |
| `GET` | `/api/history/{id}` | Retrieve full saved analysis payload |
| `DELETE` | `/api/history/{id}` | Delete saved analysis record |

---

## MED-02 Evaluation Report (Included on Last Pages of PDF)

Both the **Evaluation & Reports** webpage and the final 2 pages of the exported PDF include the complete report:
- **Headline Metrics:** AUROC `0.9782` (OOF `0.9780`, Random `0.4890`), PR-AUC `0.8434`, Recall@20% `1.0000`, Brier `0.0430`, Precision@0.50 `0.7037`, Recall@0.50 `0.8261`
- **Ensemble Components:** LightGBM `0.45` (`0.9766`), HistGradientBoosting `0.35` (`0.9756`), LogisticRegression `0.20` (`0.9751`), Weighted Blend `1.00` (`0.9782`)
- **Zero-Leakage Audit:** Max train `2021-05-01`, Min holdout `2022-02-10`, Cutoff check passed `True`
- **Confusion Matrix (@0.50):** `TN=314, FP=16, FN=8, TP=38`
- **Feature Contract:** All 9 features
- **Top 15 Holdout Threat Predictions:** All 15 rows from the report
