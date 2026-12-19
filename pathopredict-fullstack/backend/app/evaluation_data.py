"""MED-02 Model Evaluation Report data (exact figures from attached PDF report)
plus curated conserved vulnerability targets and reference FASTA presets.
"""

# Exact contents of MED-02 Model Evaluation Report PDF (2 pages)
MED02_EVALUATION_REPORT = {
    "title": "MED-02 Model Evaluation Report",
    "generated_utc": "2026-12-18 10:40 UTC",
    "cutoff_date": "2021-11-01",
    "train_rows": 1784,
    "holdout_rows": 376,
    "note": (
        "Confirm whether unified_mutations*.csv was loaded; if absent, metrics "
        "reflect the built-in synthetic benchmark fallback."
    ),
    "headline_metrics": [
        {
            "metric": "AUROC",
            "pre_cutoff_oof": 0.9780,
            "holdout": 0.9782,
            "random_baseline": 0.4890,
            "lower_is_better": False,
        },
        {
            "metric": "PR-AUC",
            "pre_cutoff_oof": None,
            "holdout": 0.8434,
            "random_baseline": 0.1223,
            "lower_is_better": False,
        },
        {
            "metric": "Recall@20%",
            "pre_cutoff_oof": None,
            "holdout": 1.0000,
            "random_baseline": 0.1522,
            "lower_is_better": False,
        },
        {
            "metric": "Brier Score (lower=better)",
            "pre_cutoff_oof": 0.0407,
            "holdout": 0.0430,
            "random_baseline": None,
            "lower_is_better": True,
        },
        {
            "metric": "Precision @ 0.50",
            "pre_cutoff_oof": None,
            "holdout": 0.7037,
            "random_baseline": None,
            "lower_is_better": False,
        },
        {
            "metric": "Recall @ 0.50",
            "pre_cutoff_oof": None,
            "holdout": 0.8261,
            "random_baseline": None,
            "lower_is_better": False,
        },
    ],
    "ensemble_components": [
        {"model": "LightGBM", "key": "lgb", "blend_weight": 0.45, "holdout_auroc": 0.9766},
        {"model": "HistGradientBoosting", "key": "hgb", "blend_weight": 0.35, "holdout_auroc": 0.9756},
        {"model": "LogisticRegression", "key": "lr", "blend_weight": 0.20, "holdout_auroc": 0.9751},
        {"model": "Weighted Blend", "key": "blend", "blend_weight": 1.00, "holdout_auroc": 0.9782},
    ],
    "zero_leakage_audit": {
        "max_train_date": "2021-05-01",
        "min_holdout_date": "2022-02-10",
        "cutoff_check_passed": True,
        "confusion_matrix_at_050": {
            "TN": 314,
            "FP": 16,
            "FN": 8,
            "TP": 38,
        },
    },
    "feature_contract": [
        "esm_delta_ll",
        "accessibility",
        "entropy",
        "viability",
        "evescape_proxy",
        "viability_x_escape",
        "d_hydro",
        "d_charge",
        "is_amr",
    ],
    "top_15_holdout_predictions": [
        {"pathogen": "E_coli", "gene": "gyrA", "pos": 185, "wt": "S", "mut": "W", "target": 1, "pred_prob": 0.9989},
        {"pathogen": "E_coli", "gene": "gyrA", "pos": 110, "wt": "A", "mut": "E", "target": 1, "pred_prob": 0.9943},
        {"pathogen": "S_aureus", "gene": "mecA", "pos": 70, "wt": "A", "mut": "E", "target": 1, "pred_prob": 0.9858},
        {"pathogen": "E_coli", "gene": "gyrA", "pos": 65, "wt": "S", "mut": "W", "target": 1, "pred_prob": 0.9820},
        {"pathogen": "Influenza_A", "gene": "HA", "pos": 134, "wt": "G", "mut": "Y", "target": 1, "pred_prob": 0.9773},
        {"pathogen": "E_coli", "gene": "gyrA", "pos": 160, "wt": "M", "mut": "Q", "target": 1, "pred_prob": 0.9757},
        {"pathogen": "HIV-1", "gene": "gp120", "pos": 250, "wt": "S", "mut": "T", "target": 1, "pred_prob": 0.9686},
        {"pathogen": "K_pneumoniae", "gene": "blaKPC", "pos": 135, "wt": "G", "mut": "K", "target": 1, "pred_prob": 0.9660},
        {"pathogen": "K_pneumoniae", "gene": "blaKPC", "pos": 80, "wt": "M", "mut": "Q", "target": 1, "pred_prob": 0.9632},
        {"pathogen": "K_pneumoniae", "gene": "blaKPC", "pos": 70, "wt": "A", "mut": "E", "target": 0, "pred_prob": 0.9566},
        {"pathogen": "E_coli", "gene": "gyrA", "pos": 120, "wt": "M", "mut": "Q", "target": 1, "pred_prob": 0.9545},
        {"pathogen": "K_pneumoniae", "gene": "blaKPC", "pos": 100, "wt": "M", "mut": "Q", "target": 1, "pred_prob": 0.9537},
        {"pathogen": "SARS-CoV-2", "gene": "Spike_RBD", "pos": 452, "wt": "D", "mut": "R", "target": 1, "pred_prob": 0.9500},
        {"pathogen": "Lassa", "gene": "GP", "pos": 100, "wt": "G", "mut": "N", "target": 1, "pred_prob": 0.9494},
        {"pathogen": "HIV-1", "gene": "gp120", "pos": 250, "wt": "S", "mut": "P", "target": 1, "pred_prob": 0.9492},
    ],
}

# Reference SARS-CoV-2 Spike RBD (residues 319-541, Wuhan-Hu-1)
REFERENCE_RBD_SEQ = (
    "NITNLCPFGEVFNATRFASVYAWNRKRISNCVADYSVLYNSASFSTFKCYGVSPTKLNDLCFTNVYADSFVIRGDEVRQI"
    "APGQTGKIADYNYKLPDDFTGCVIAWNSNNLDSKVGGNYNYLYRLFRKSNLKPFERDISTEIYQAGSTPCNGVEGFNCYF"
    "PLQSYGFQPTNGVGYQPYRVVVLSFELLHAPATVCGPKKSTNLVKNKCVNF"
)

FASTA_PRESETS = [
    {
        "id": "wuhan-rbd",
        "label": "SARS-CoV-2 Wuhan-Hu-1 RBD (Reference)",
        "datasetName": "SARS2_Wuhan_Hu1_RBD.fasta",
        "pathogen": "SARS-CoV-2 (Ancestral Lineage A)",
        "fasta": f">SARS2_Wuhan_Hu1_RBD | Spike_319_541\n{REFERENCE_RBD_SEQ}",
    },
    {
        "id": "omicron-ba1-rbd",
        "label": "SARS-CoV-2 Omicron BA.1 RBD",
        "datasetName": "SARS2_Omicron_BA1_RBD.fasta",
        "pathogen": "SARS-CoV-2 (Omicron BA.1 / B.1.1.529)",
        "fasta": (
            ">SARS2_Omicron_BA1_RBD | Spike_319_541\n"
            "NITNLCPFDEVFNATRFASVYAWNRKRISNCVADYSVLYNLAPFFTFKCYGVSPTKLNDLCFTNVYADSFVIRGDEVRQI"
            "APGQTGNIADYNYKLPDDFTGCVIAWNSNKLDSKVSGNYNYLYRLFRKSNLKPFERDISTEIYQAGNKPCNGVAGFNCYF"
            "PLRSYSFRPTYGVGHQPYRVVVLSFELLHAPATVCGPKKSTNLVKNKCVNF"
        ),
    },
    {
        "id": "delta-rbd",
        "label": "SARS-CoV-2 Delta B.1.617.2 RBD",
        "datasetName": "SARS2_Delta_B16172_RBD.fasta",
        "pathogen": "SARS-CoV-2 (Delta / B.1.617.2)",
        "fasta": (
            ">SARS2_Delta_B16172_RBD | Spike_319_541\n"
            "NITNLCPFGEVFNATRFASVYAWNRKRISNCVADYSVLYNSASFSTFKCYGVSPTKLNDLCFTNVYADSFVIRGDEVRQI"
            "APGQTGKIADYNYKLPDDFTGCVIAWNSNNLDSKVGGNYNYRYRLFRKSNLKPFERDISTEIYQAGSKPCNGVEGFNCYF"
            "PLQSYGFQPTNGVGYQPYRVVVLSFELLHAPATVCGPKKSTNLVKNKCVNF"
        ),
    },
    {
        "id": "neuro-enteric-variant",
        "label": "Furin-Enhanced Neuro/Enteric Variant",
        "datasetName": "Patho_NeuroEnteric_RBD_Furin.fasta",
        "pathogen": "SARS-CoV-2 (Recombinant / High-Affinity RBD + Furin)",
        "fasta": (
            ">Patho_NeuroEnteric_RBD_Furin | Spike_RBD_PRRAR\n"
            "NITNLCPFGEVFNATRFASVYAWNRKRISNCVADYSVLYNSASFSTFKCYGVSPTKLNDLCFTNVYADSFVIRGDEVRQI"
            "APGQTGNIADYNYKLPDDFTGCVIAWNSNNLDSKVGGNYNYRYRLFRKSNLKPFERDISTEIYQAGSTPCNGVKGFNCYF"
            "PLQSYGFQPTYGVGYQPYRVVVLSFELLHAPATVCGPKKSTNLVKNKCVNFPRRAR"
        ),
    },
]

CONSERVED_REGIONS = [
    {
        "id": "CR-S2-FP",
        "domain": "S2 Fusion Peptide (FP)",
        "start": 816,
        "end": 855,
        "conservationPct": 96.8,
        "variationPct": 3.2,
        "status": "High Priority Target",
    },
    {
        "id": "CR-S2-SH",
        "domain": "S2 Stem Helix (SH)",
        "start": 1140,
        "end": 1165,
        "conservationPct": 95.4,
        "variationPct": 4.6,
        "status": "Broadly Conserved",
    },
    {
        "id": "CR-RBD-CORE",
        "domain": "RBD Cryptic Core (CR3022)",
        "start": 369,
        "end": 392,
        "conservationPct": 92.1,
        "variationPct": 7.9,
        "status": "Exploratory Epitope",
    },
    {
        "id": "CR-S2-HR2",
        "domain": "Heptad Repeat 2 (HR2)",
        "start": 1168,
        "end": 1208,
        "conservationPct": 94.2,
        "variationPct": 5.8,
        "status": "Conserved Entry Anchor",
    },
]
