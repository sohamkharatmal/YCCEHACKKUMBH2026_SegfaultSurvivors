# MED-02 | PathoPredict – Predictive Pathogen Escape, Host Entry & Organ Tropism Simulator.

### HackKumbh 2026 | MedTech | Software-Based Research Prototype.

**Project:** MED-02 – Segfault Survivors.  
**Platform:** PathoPredict.  
**Domain:** Computational Virology,Bioinformatics,Microbiology and SystemsBiology.

---

## 1. Project Overview

MED-02 is a computational research platform developed to investigate how genetic variations in pathogens may influence immune evasion and potential interactions with different human organs.

Presented through the **PathoPredict** web application, the platform integrates machine learning, biological sequence analysis and interactive visualisation to provide an accessible environment for computational pathogen analysis.

The application supports FASTA-based sequence submission and integrates two independently trained machine learning models:

1. **Pathogen Immune-Escape Prediction:** Estimates the potential association of pathogen sequences with antibody immune escape.
2. **Organ Tropism Prediction:** Estimates potential organ-specific tropism across five human organ compartments:
   - Nasal Region
   - Lungs
   - Liver
   - Central Nervous System (CNS)
   - Intestine

The project aims to make computational biology predictions more accessible through an interactive web interface, graphical outputs and organ-level visualisation.

---

## 2. Live Website

The PathoPredict web application is deployed on Netlify.

**Live Application:** [Open PathoPredict](https://yccehackkumbh2026-segfaultsurvivors.netlify.app/)

Users can access the deployed application directly through the link above and explore its available functionalities.

---

## 3. Official Machine Learning Model Repositories

The project integrates two machine learning models hosted on Hugging Face.

Both repositories are publicly accessible for direct inspection and verification.

### Model 1 – Pathogen Immune-Escape Prediction

**Official Hugging Face Repository:** [Sohaaam/predict_virus](https://huggingface.co/Sohaaam/predict_virus)

This model is designed to analyse pathogen-related genetic sequence information and estimate potential antibody immune-evasion characteristics.

**Key objectives:**
- Analyse pathogen-related sequence information.
- Generate immune-escape predictions.
- Provide computational estimates for further investigation.

### Model 2 – Organ Tropism Prediction

**Official Hugging Face Repository:** [Sohaaam/tropimodel](https://huggingface.co/Sohaaam/tropimodel)

This model estimates potential organ-specific tropism and susceptibility patterns.

It focuses on five human organ compartments:

| Organ | Prediction Focus |
|---|---|
| Nasal Region | Predicted tropism |
| Lungs | Predicted tropism |
| Liver | Predicted tropism |
| CNS | Predicted tropism |
| Intestine | Predicted tropism |

### Model Integration Workflow

The intended integrated workflow is:

1. User submits a FASTA sequence.
2. The sequence undergoes validation and preprocessing.
3. Model 1 generates an immune-escape prediction.
4. Model 2 generates organ-tropism predictions.
5. The outputs are combined for analysis.
6. Results are presented through the application dashboard and visualisations.

**Note:** The Hugging Face repositories provide the model artifacts. Model hosting and live application inference are separate components of the deployment architecture.

---

## 4. Website Screenshots

The following section is reserved for screenshots of the deployed PathoPredict application.

### 4.1 Application Interface

<!-- ADD SCREENSHOT 1 HERE -->
<img width="1276" height="653" alt="image" src="https://github.com/user-attachments/assets/73346797-9a17-487a-b39f-8cef5e617168" />

### 4.2 Prediction and Organ Tropism Model

<!-- ADD SCREENSHOT 2 HERE -->
<img width="1276" height="653" alt="image" src="https://github.com/user-attachments/assets/8389e3da-4887-4e84-8b80-942ad6d52798" />

---

## 5. Core Functionalities

The MED-02 platform is organised around the following functional areas:

- **FASTA Sequence Analysis:** Submission and processing of pathogen-related sequence information.
- **Mutation Analysis:** Exploration of mutation-related sequence characteristics.
- **Immune-Escape Prediction:** Computational estimation of potential antibody immune escape.
- **Organ Tropism Mapping:** Organ-specific prediction across five human organ compartments.
- **Infection Spread Simulation:** Computational modelling of pathogen dynamics across organ compartments.
- **3D Protein Visualisation:** Interactive exploration of protein structures.
- **Vulnerability Identification:** Investigation of potentially important biological regions.
- **Evaluation Reports:** Presentation of model evaluation information and analytical results.

The availability and implementation status of individual modules may vary.

---

## 6. Technology Stack

### Frontend
- React
- Vite
- JavaScript
- HTML5
- CSS3

### Backend
- Python
- FastAPI
- Uvicorn
- SQLite

### Machine Learning and Bioinformatics
- scikit-learn
- Joblib
- Biopython
- ESM2 (optional research pipeline integration)

### Scientific Computing
- NumPy
- Pandas
- SciPy

### Visualisation
- JavaScript visualisation libraries
- 3Dmol.js
- Interactive 3D human-organ visualisation

### Hosting and Version Control
- Netlify – Web application deployment
- Hugging Face – Machine learning model hosting
- GitHub – Source-code management and collaboration

---

## 7. Repository Structure

The current repository contains the integrated full-stack application under `pathopredict-fullstack/`.

```text
YCCEHACKKUMBH2026_SegfaultSurvivors/
│
├── pathopredict-fullstack/
│   │
│   ├── backend/
│   │   ├── app/
│   │   │   ├── main.py
│   │   │   ├── config.py
│   │   │   ├── ml_pipeline.py
│   │   │   ├── fasta_utils.py
│   │   │   ├── evaluation_data.py
│   │   │   ├── pdf_generator.py
│   │   │   ├── simulation.py
│   │   │   └── database.py
│   │   │
│   │   ├── models/
│   │   │   ├── med02_ensemble.joblib
│   │   │   ├── tropical.joblib
│   │   │   └── MED02_Model_Evaluation.docx
│   │   │
│   │   ├── requirements.txt
│   │   └── .env.example
│   │
│   ├── frontend/
│   │   ├── public/
│   │   │   └── models/
│   │   │
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   └── modules/
│   │   │   ├── context/
│   │   │   ├── lib/
│   │   │   └── pages/
│   │   │
│   │   ├── vite.config.js
│   │   └── package.json
│   │
│   ├── run.sh
│   └── README.md
│
├── .gitignore
├── netlify.toml
└── README.md
```

---

## 8. Installation and Local Development

Follow the instructions below to fork, clone and run the project locally.

### Prerequisites

Ensure that the following tools are installed:

- Git
- Python 3.10 or later
- Node.js and npm
- A code editor such as Visual Studio Code

### Step 1: Fork the Repository

Visit the official GitHub repository:

[MED-02 – Segfault Survivors](https://github.com/sohamkharatmal/YCCEHACKKUMBH2026_SegfaultSurvivors)

Click the **Fork** button in the upper-right corner to create your own copy of the repository.

### Step 2: Clone the Repository

Open your terminal and execute:

```bash
git clone https://github.com/sohamkharatmal/YCCEHACKKUMBH2026_SegfaultSurvivors.git
```

Navigate into the cloned repository:

```bash
cd YCCEHACKKUMBH2026_SegfaultSurvivors
```

### Step 3: Navigate to the Full-Stack Application

```bash
cd pathopredict-fullstack
```

### Step 4: Configure the Backend

Create and activate a Python virtual environment.

**Windows:**

```bash
python -m venv .venv
.venv\Scripts\activate
```

**Linux / macOS:**

```bash
python3 -m venv .venv
source .venv/bin/activate
```

Install the backend dependencies:

```bash
cd backend
pip install -r requirements.txt
```

Start the FastAPI backend:

```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

The backend API will be available at:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

### Step 5: Configure the Frontend

Open a second terminal.

Navigate to the frontend directory:

```bash
cd YCCEHACKKUMBH2026_SegfaultSurvivors/pathopredict-fullstack/frontend
```

Install the required dependencies:

```bash
npm install
```

Start the frontend development server:

```bash
npm run dev
```

The frontend will generally be accessible at:

```text
http://localhost:5173
```

### Step 6: Run Using the Integrated Launcher

Alternatively, the project provides a launcher for starting the frontend and backend together.

From the `pathopredict-fullstack` directory, execute:

**Linux / macOS:**

```bash
chmod +x run.sh
./run.sh
```

The launcher is intended to start both development services.

**Important:** Follow the environment and dependency requirements in the respective configuration files if additional setup is required.

---

## 9. Backend API Endpoints and Database Planning

The proposed Supabase and PostgreSQL database will manage FASTA uploads, analysis results, and generated reports.

The FastAPI backend provides the following endpoints:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Backend and model status |
| GET | `/api/models/info` | Model metadata and information |
| POST | `/api/predict` | FASTA upload and integrated prediction |
| POST | `/api/analyze-fasta` | FASTA analysis using JSON input |
| POST | `/api/predict-mutation` | Mutation-related prediction |
| POST | `/api/predict-tropism` | Organ-tropism prediction |
| GET | `/api/evaluation` | Model evaluation information |
| GET | `/api/evaluation/report.pdf` | PDF evaluation report |
| POST | `/api/simulate` | Five-organ computational simulation |
| GET | `/api/presets` | Reference FASTA presets |
| GET | `/api/vulnerabilities` | Conserved target-region information |
| GET | `/api/history` | Saved analysis history |
| GET | `/api/history/{id}` | Retrieve an individual analysis |
| DELETE | `/api/history/{id}` | Delete a saved analysis |

---

## 10. Team

**Team Name:** Segfault Survivors  
**Event:** HackKumbh 2026  
**Project:** MED-02 – PathoPredict

The project is developed collaboratively by the following team members.

### Team Leader

**Soham Kharatmal**

- **Role:** Team Leader
- **GitHub:** [sohamkharatmal](https://github.com/sohamkharatmal)
- **LinkedIn:** [Soham Kharatmal](https://www.linkedin.com/in/sohamkharatmal/)
- **College:** Veermata Jijabai Technological Institute(VJTI), Mumbai.

### Team Members

**1. Aayush Dubey**

- **GitHub:** [aadubey1606](https://github.com/aadubey1606)
- **LinkedIn:** [Aayush Dubey](https://www.linkedin.com/in/aayush-dubey-b49b88389/)
- **College:** Veermata Jijabai Technological Institute(VJTI), Mumbai.

**2. Bhargavi Hiwale**

- **GitHub:** [bhargavi07-cell](https://github.com/bhargavi07-cell)
- **LinkedIn:** [Bhargavi Hiwale](https://www.linkedin.com/in/bhargavi-hiwale-4340593a8/)
- **College:** Veermata Jijabai Technological Institute(VJTI), Mumbai.
  
**3. Aastha Salwe**

- **GitHub:** [salweaastha](https://github.com/salweaastha)
- **LinkedIn:** [Aastha Salwe](https://www.linkedin.com/in/aasthasalwe/)
- **College:** Veermata Jijabai Technological Institute(VJTI), Mumbai.

---

## 11. Acknowledgements

We acknowledge the researchers, scientific institutions and open-source communities whose publicly available datasets, tools and resources support the development of this project.

These include:

- EVEscape
- Nextstrain
- Bloom Lab
- NCBI NDARO
- BV-BRC
- Human Protein Atlas
- GTEx Portal
- Hugging Face
- GitHub

Their contributions to open scientific research and computational biology provide valuable resources for this project.

---

## 12. Disclaimer

MED-02 – PathoPredict is a software-based prototype developed as part of HackKumbh 2026 for educational, academic and research-oriented purposes.

The platform is intended to demonstrate the application of machine learning, computational biology and interactive visualisation techniques in the study of pathogen-related biological characteristics.

All predictions and outputs generated by the platform are computational estimates and must not be interpreted as experimentally confirmed biological findings, clinical diagnoses or medical advice.

The application is not intended for clinical decision-making, medical treatment recommendations or real-world pathogen risk assessment. Independent scientific validation, laboratory investigation and expert evaluation are necessary before drawing any biological or clinical conclusions.

The project is presented strictly as an educational and experimental research initiative.

---

**Developed by Team Segfault Survivors | HackKumbh 2026**

**Project MED-02 – PathoPredict**
### Future Improvements
The project can be enhanced with improved documentation and a more user-friendly interface.
### Project Status
This project is an educational prototype developed during HackKumbh 2026.
