# MED-02: Predictive Pathogen Escape, Host Entry & Organ Tropism Simulator

### HackKumbh 2026 | MedTech | Software-Based Research Prototype

**Project:** MED-02 – Segfault Survivors  
**Platform:** PathoPredict  
**Domain:** Computational Virology, Bioinformatics, Microbiology & Systems Biology  
**Focus:** Pathogen immune escape prediction, host tissue tropism and organ susceptibility analysis.

---

## 1. Overview

MED-02 is a computational research platform designed to investigate how genetic variations in viral or bacterial pathogens may influence immune evasion and their potential to interact with different human organs.

The platform, presented through the **PathoPredict** web prototype, combines machine learning, biological sequence analysis and interactive visualization to provide an integrated environment for pathogen analysis.

Users can submit pathogen-related genetic sequence data in FASTA format and obtain computational predictions from two independently trained machine learning models:

1. **Pathogen Immune-Escape Prediction:** Estimates the likelihood or classification of a pathogen sequence being associated with antibody escape.
2. **Organ Tropism Prediction:** Estimates potential susceptibility or tropism across five human organ compartments:
   - Nasal region
   - Lungs
   - Liver
   - Central Nervous System (CNS)
   - Intestine

The objective is to make complex computational biology predictions more accessible through an interactive web interface, graphical outputs and organ-level visualization.

> MED-02 is a computational research prototype. Its predictions are not clinical diagnoses, experimentally confirmed infection outcomes or medical treatment recommendations.

---

## 2. Working Prototype

MED-02 has a working web-based prototype deployed on Netlify.

**Prototype name:** PathoPredict  
**Deployment platform:** Netlify  
**Interface:** Web-based interactive application

The prototype provides the initial user-facing experience for the MED-02 platform.

The project is being developed toward an integrated workflow connecting FASTA-based analysis, machine learning inference, organ-level predictions and visualization.

---

## 3. Core Machine Learning Models

MED-02 currently includes two separately trained machine learning models hosted on Hugging Face.

### Model 1: Pathogen Immune-Escape Prediction

**Hugging Face repository:** `Sohaaam/predict_virus`  
**Artifact format:** Joblib

This model is designed to analyse pathogen-related genetic sequence information and predict whether the submitted sequence is associated with antibody immune-evasion potential.

**Primary objective:**
- Analyse submitted pathogen sequence data.
- Generate an immune-escape prediction.
- Provide a computational estimate or classification for further investigation.

**Model repository:** `Sohaaam/predict_virus`

### Model 2: Organ Tropism Prediction

**Hugging Face repository:** `Sohaaam/tropimodel`  
**Model artifact:** `tropical.joblib`  
**Artifact format:** Joblib

This model is designed to estimate organ-specific tropism or susceptibility patterns from pathogen-related sequence information.

It focuses on five organ compartments:

| Organ / Compartment | Prediction |
|---|---|
| Nasal region | Predicted tropism / susceptibility |
| Lungs | Predicted tropism / susceptibility |
| Liver | Predicted tropism / susceptibility |
| CNS | Predicted tropism / susceptibility |
| Intestine | Predicted tropism / susceptibility |

The outputs can be used to construct comparative organ-risk visualizations and support further computational analysis.

**Model repository:** `Sohaaam/tropimodel`

### Model Integration

The intended analysis workflow is:

1. User submits a FASTA file.
2. The sequence is validated and processed.
3. The immune-escape model generates its prediction.
4. The organ-tropism model generates predictions for the five organ compartments.
5. The results are combined into a unified analysis dashboard.
6. Predictions are presented through charts and interactive visualizations.

The two model repositories currently store model artifacts. Live inference deployment and production integration should be treated separately from model hosting.

---

## 4. Dataset Sources

The MED-02 project uses publicly available biological datasets for model development, training, testing and evaluation.

### 4.1 Viral Escape and Evolution Benchmarks

The project uses the following resources:

- **EVEscape Open Datasets:** Viral evolutionary and immune-escape-related datasets covering SARS-CoV-2, HIV, Influenza, Lassa and Nipah.
- **Nextstrain Open Phylogenies:** Evolutionary and phylogenetic information for studying pathogen variation.
- **Bloom Lab Deep Mutational Scanning (DMS):** Experimental mutation-effect datasets useful for studying the effects of genetic and protein variations.

### 4.2 Bacterial Antimicrobial Resistance Data

The project also incorporates publicly available bacterial genomic and antimicrobial-resistance resources:

- **NCBI NDARO:** National Database of Antibiotic Resistant Organisms.
- **BV-BRC:** Bacterial and viral bioinformatics resource containing genomic and associated metadata, including antimicrobial susceptibility information.

These resources support the broader research direction of understanding pathogen variation and antimicrobial resistance.

### 4.3 Human Organ and Receptor Expression Data

For host-organ and tissue-level analysis, the project uses:

- **Human Protein Atlas (HPA):** Human protein and tissue-expression information.
- **GTEx Portal:** Human tissue-specific gene-expression datasets.

These resources provide biological context for investigating host receptor expression and organ-specific susceptibility.

### Dataset Usage

The listed datasets form the project's biological data foundation and are used across its model-development and evaluation activities.

Dataset-specific preprocessing, training splits, evaluation protocols and performance metrics should be documented alongside the corresponding model experiments.

---

## 5. Project Architecture

MED-02 is designed as a modular platform combining a web interface, machine learning models and biological data-processing components.

### High-Level Workflow

```text
                 USER
                   |
                   v
          PathoPredict Web App
                   |
                   v
             FASTA Upload
                   |
                   v
          Sequence Validation
                   |
          +--------+--------+
          |                 |
          v                 v
   ML Model 1          ML Model 2
 Immune-Escape        Organ Tropism
   Prediction          Prediction
          |                 |
          v                 v
   Escape Result      Five-Organ Results
          |                 |
          +--------+--------+
                   |
                   v
          Unified Analysis
                   |
          +--------+---------+
          |        |         |
          v        v         v
       Results   Charts   3D Visuals
          |        |         |
          +--------+---------+
                   |
                   v
          Analysis Dashboard
```

### Main Components

| Component | Technology / Resource | Purpose |
|---|---|---|
| Web Interface | HTML, CSS, JavaScript | User interaction and result presentation |
| Model 1 | Joblib model on Hugging Face | Immune-escape prediction |
| Model 2 | Joblib model on Hugging Face | Organ-tropism prediction |
| Sequence Input | FASTA | Biological sequence submission |
| Biological Processing | Biopython | Sequence parsing and processing |
| Machine Learning | Python, scikit-learn | Model development and prediction |
| Scientific Computing | NumPy, SciPy | Numerical and scientific computation |
| Data Analysis | Pandas | Dataset processing |
| Visualization | JavaScript visualization libraries | Graphs and interactive results |
| Deployment | Netlify | Web prototype hosting |
| Model Hosting | Hugging Face | Model artifact storage |

---

## 6. Functional Modules

The MED-02 project is organized into modular components.

| Module | Name | Purpose |
|---|---|---|
| 00 | App Core | Main application structure and shared functionality |
| 01 | Home Page | Project introduction and user navigation |
| 02 | Mutation Analysis | Mutation-related sequence analysis |
| 03 | Organ Tropism Mapping | Organ-specific prediction and mapping |
| 04 | Infection Spread Simulation | Computational modelling of within-host spread |
| 05 | 3D Protein Visualisation | Interactive protein visualization |
| 06 | Vulnerability Identification | Identification of potential biological vulnerability sites |
| 07 | Evaluation Reports | Presentation of model evaluation and analysis reports |

These modules provide the organizational structure for the platform. Their individual implementation and integration status may vary.

---

## 7. Interactive Visualization

A major goal of MED-02 is to transform numerical model predictions into understandable visual information.

### 7.1 Human Organ Visualization

The platform is designed around a five-organ visualization system.

The five compartments are:

- Nose
- Lungs
- Liver
- CNS
- Intestine

The intended interactive experience includes:

- A human-body visualization.
- Selection or hovering over individual organ regions.
- Display of the corresponding predicted organ-tropism score.
- Comparative visualization of organ-level predictions.

### 7.2 Graphical Analysis

Model outputs can be represented through graphical summaries, including:

- Organ-wise prediction comparisons.
- Comparative susceptibility charts.
- Immune-escape prediction indicators.
- Result summaries for individual analyses.

The objective is to make model outputs easier to interpret and compare.

### 7.3 Protein Visualization

The broader MED-02 roadmap includes interactive protein visualization using 3Dmol.js.

This is intended to support the exploration of mutation locations and protein-level structural context.

---

## 8. Research and Development Roadmap

MED-02 is designed to grow beyond its current two-model prototype.

The following capabilities represent the broader research and development direction.

### 8.1 Mutation and Immune-Escape Analysis

Investigate how pathogen mutations may influence immune recognition and antibody escape.

Potential research components include:

- Protein sequence analysis.
- Evolutionary conservation.
- Mutation-effect assessment.
- Structural accessibility.
- Mutation-level risk ranking.

### 8.2 Host-Receptor and Tissue-Tropism Mapping

Explore the relationship between pathogen variation and human tissue receptor-expression patterns.

Potential integrations include Human Protein Atlas and GTEx expression profiles.

### 8.3 Within-Host Organ Spread Simulation

Develop a five-compartment mathematical model representing pathogen dynamics across different organ environments.

The proposed numerical modelling approach uses coupled ordinary differential equations and `scipy.integrate.solve_ivp`.

### 8.4 Vulnerability Identification

Investigate conserved and mutation-constrained pathogen regions that may be useful for future research into durable vaccine targets and therapeutic strategies.

### 8.5 Model Evaluation

Develop reproducible evaluation procedures covering:

- Training and testing performance.
- Independent validation.
- Class-specific performance.
- AUROC and Recall, where appropriate.
- Temporal holdout evaluation.
- Comparison against baseline models.

These evaluations should be reported using actual experimental results rather than assumed performance values.

---

## 9. Technology Stack

### Machine Learning and Bioinformatics

- Python
- Joblib
- scikit-learn
- fair-esm / ESM2 (for the broader research pipeline)
- Biopython

### Scientific Computing

- NumPy
- Pandas
- SciPy
- `scipy.integrate.solve_ivp`

### Visualization

- JavaScript
- 3Dmol.js
- Interactive human-body visualization
- Graphical data visualization

### Hosting and Deployment

- Netlify – Web prototype deployment.
- Hugging Face – Machine learning model artifact hosting.
- GitHub – Source-code management and collaboration.

---

## 10. Installation and Local Development

Clone the repository:

```bash
git clone https://github.com/sohamkharatmal/YCCEHACKKUMBH2026_SegfaultSurvivors.git

cd YCCEHACKKUMBH2026_SegfaultSurvivors
```

Install Python dependencies for the model and scientific-computing components:

```bash
pip install numpy pandas scipy scikit-learn biopython joblib matplotlib requests
```

For the broader ESM2-based research pipeline:

```bash
pip install fair-esm
```

The web prototype and individual modules may have additional dependencies. Install them according to their respective project configuration files.

---

## 11. Repository Structure

```text
YCCEHACKKUMBH2026_SegfaultSurvivors/
│
├── 00_App_Core/
│
├── 01_Home_Page/
│
├── 02_Mutation_Analysis/
│
├── 03_Organ_Tropism_Mapping/
│
├── 04_Infection_Spread_Simulation/
│
├── 05_3D_Protein_Visualisation/
│
├── 06_Vulnerability_Identification/
│
├── 07_Evaluation_Reports/
│
├── Nagpur Hackthon/
│
├── Page 7/
│
├── page7/
│
├── homepage/
│
├── page2.html
│
└── README.md
```

The repository is organized into functional modules to support collaborative development and future integration.

---

## 12. Research Scope and Limitations

MED-02 is a software-based computational research project.

It does not perform wet-lab experiments, directly measure viral infectivity, or establish clinical outcomes.

Important limitations include:

- Machine learning predictions depend on the quality and representativeness of training data.
- Predicted immune escape does not establish experimentally confirmed antibody resistance.
- Predicted organ tropism does not prove that a pathogen can infect or damage a particular organ.
- Dataset biases and differences between experimental conditions may affect model performance.
- Model outputs require independent validation before any biological or clinical interpretation.
- The platform is not intended to provide clinical prescribing or treatment recommendations.

---

## 13. Future Improvements

Planned development priorities include:

1. Integrating both Hugging Face models into a unified backend inference pipeline.
2. Completing reliable FASTA validation and sequence-processing workflows.
3. Connecting model outputs to the interactive results dashboard.
4. Improving five-organ visualization and graphical reporting.
5. Integrating protein-level structural visualization.
6. Developing the mathematical within-host spread simulation.
7. Establishing reproducible evaluation reports and validation benchmarks.
8. Improving deployment, performance and application reliability.

---

## 14. Team

**Team Name:** Segfault Survivors  
**Event:** HackKumbh 2026

MED-02 is developed collaboratively by the Segfault Survivors team.

---

## 15. Acknowledgements and Data Resources

We acknowledge the researchers and organizations that make the following open scientific resources available:

- EVEscape
- Nextstrain
- Bloom Lab
- NCBI NDARO
- BV-BRC
- Human Protein Atlas
- GTEx Portal
- Hugging Face

Their datasets and tools support research in pathogen evolution, immune escape, antimicrobial resistance and human tissue biology.

---

## 16. Disclaimer

MED-02 is an experimental computational research prototype developed for educational, scientific and research purposes.

All model predictions are computational estimates and should not be interpreted as confirmed biological findings, clinical diagnoses, or medical advice.

The platform is intended to support further investigation and research, not replace laboratory validation, clinical assessment or expert scientific review.
