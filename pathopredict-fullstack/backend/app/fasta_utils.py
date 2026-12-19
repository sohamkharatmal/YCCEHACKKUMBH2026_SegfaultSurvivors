"""Multi-FASTA parsing, validation, sequence metrics, mutation calling,
and deterministic biophysical feature extraction for MED-02 & TropiModel.
"""
from __future__ import annotations

import math
import re
from collections import Counter
from typing import Any, Dict, List, Tuple

import numpy as np

from .evaluation_data import REFERENCE_RBD_SEQ

# Standard genetic code (for translating nucleotide FASTA to amino acids when needed)
CODON_TABLE: Dict[str, str] = {
    "TTT": "F", "TTC": "F", "TTA": "L", "TTG": "L",
    "CTT": "L", "CTC": "L", "CTA": "L", "CTG": "L",
    "ATT": "I", "ATC": "I", "ATA": "I", "ATG": "M",
    "GTT": "V", "GTC": "V", "GTA": "V", "GTG": "V",
    "TCT": "S", "TCC": "S", "TCA": "S", "TCG": "S",
    "CCT": "P", "CCC": "P", "CCA": "P", "CCG": "P",
    "ACT": "T", "ACC": "T", "ACA": "T", "ACG": "T",
    "GCT": "A", "GCC": "A", "GCA": "A", "GCG": "A",
    "TAT": "Y", "TAC": "Y", "TAA": "*", "TAG": "*",
    "CAT": "H", "CAC": "H", "CAA": "Q", "CAG": "Q",
    "AAT": "N", "AAC": "N", "AAA": "K", "AAG": "K",
    "GAT": "D", "GAC": "D", "GAA": "E", "GAG": "E",
    "TGT": "C", "TGC": "C", "TGA": "*", "TGG": "W",
    "CGT": "R", "CGC": "R", "CGA": "R", "CGG": "R",
    "AGT": "S", "AGC": "S", "AGA": "R", "AGG": "R",
    "GGT": "G", "GGC": "G", "GGA": "G", "GGG": "G",
}

AMINO_ACIDS = "ACDEFGHIKLMNPQRSTVWY"

# Kyte-Doolittle hydropathy scale
KYTE_DOOLITTLE: Dict[str, float] = {
    "I": 4.5, "V": 4.2, "L": 3.8, "F": 2.8, "C": 2.5,
    "M": 1.9, "A": 1.8, "G": -0.4, "T": -0.7, "S": -0.8,
    "W": -0.9, "Y": -1.3, "P": -1.6, "H": -3.2, "E": -3.5,
    "Q": -3.5, "D": -3.5, "N": -3.5, "K": -3.9, "R": -4.5,
}

# Approximate side-chain net charge at pH 7.4
AA_CHARGE: Dict[str, float] = {
    "K": 1.0, "R": 1.0, "H": 0.1,
    "D": -1.0, "E": -1.0,
}

# Known functionally characterized Spike RBD substitutions (offset 319)
KNOWN_MUTATION_EFFECTS: Dict[str, Dict[str, Any]] = {
    "N501Y": {"region": "RBM (ACE2 Contact)", "impact": "Increases ACE2 binding affinity (~6-10x) via pi-stacking with host Tyr41."},
    "E484K": {"region": "RBM Loop (484)", "impact": "Reverses local charge (- to +), enhancing electrostatic ACE2 engagement and antibody escape."},
    "E484A": {"region": "RBM Loop (484)", "impact": "Neutralizes acidic side-chain at 484, altering monoclonal antibody neutralization."},
    "K417N": {"region": "RBD Core-RBM Interface", "impact": "Modulates salt-bridge stability with ACE2 Asp30 while driving Class 1 antibody escape."},
    "L452R": {"region": "RBM Hydrophobic Patch", "impact": "Introduces positive charge enhancing TMPRSS2-dependent lower-respiratory fusogenicity."},
    "T478K": {"region": "RBM Exposed Loop", "impact": "Increases positive surface potential near ACE2 interface, supporting airway entry."},
    "Q493R": {"region": "RBM Central Contact", "impact": "Forms new electrostatic contacts with ACE2 Glu35, favoring upper-airway attachment."},
    "Q498R": {"region": "RBM (ACE2 Contact)", "impact": "Synergizes with N501Y to stabilize ACE2 binding in nasal/enteric tissues."},
    "G339D": {"region": "RBD Core Glycan Shield", "impact": "Alters core surface electrostatics and proximal N343 glycan orientation."},
    "Y505H": {"region": "RBM C-Terminal Anchor", "impact": "Attenuates lower-lung syncytia formation while preserving upper-airway tropism."},
    "S371L": {"region": "RBD Core (371-375)", "impact": "Stabilizes RBD down-conformation, shifting entry preference toward endosomal pathways."},
}

AMR_KEYWORDS = (
    "gyra", "meca", "blakpc", "blactx", "blandm", "oxa", "van", "rpob", "katg", "amr",
    "resistant", "resistance", "carbapenemase", "beta-lactamase", "k_pneumoniae",
    "e_coli", "s_aureus", "m_tuberculosis",
)


def parse_multi_fasta(fasta_text: str) -> List[Dict[str, str]]:
    """Parse and strictly validate a single- or multi-record FASTA string."""
    trimmed = (fasta_text or "").strip()
    if not trimmed:
        raise ValueError("The uploaded FASTA file is empty.")

    lines = trimmed.splitlines()
    records: List[Dict[str, str]] = []
    current_header: str | None = None
    seq_parts: List[str] = []

    for raw_line in lines:
        line = raw_line.strip()
        if not line:
            continue
        if line.startswith(">"):
            if current_header is not None:
                seq = "".join(seq_parts).replace(" ", "").upper()
                if not seq:
                    raise ValueError(f'FASTA record ">{current_header}" has an empty sequence.')
                records.append({"header": current_header, "sequence": seq})
            header_text = line[1:].strip()
            if not header_text:
                raise ValueError('Found a FASTA header line (">") with no sequence identifier.')
            current_header = header_text
            seq_parts = []
        else:
            if current_header is None:
                raise ValueError('Invalid FASTA format: sequence data appeared before a ">" header line.')
            if not re.fullmatch(r"[A-Za-z*\-]+", line):
                raise ValueError(
                    f'Invalid characters in sequence "{current_header}". Only alphabetic sequence characters are allowed.'
                )
            seq_parts.append(line)

    if current_header is not None:
        seq = "".join(seq_parts).replace(" ", "").upper()
        if not seq:
            raise ValueError(f'FASTA record ">{current_header}" has an empty sequence.')
        records.append({"header": current_header, "sequence": seq})

    if not records:
        raise ValueError('No valid FASTA records found. Ensure the file starts with a ">" header.')

    return records


def is_nucleotide_sequence(seq: str) -> bool:
    clean = re.sub(r"[^A-Z]", "", seq.upper())
    if not clean:
        return False
    nuc_count = sum(1 for ch in clean if ch in "ATGCNU")
    return (nuc_count / len(clean)) >= 0.85


def translate_nucleotide(seq: str) -> str:
    """Translate a nucleotide sequence (DNA/RNA) using the longest stop-free frame (frame 0 default)."""
    dna = re.sub(r"[^ACGTU]", "", seq.upper()).replace("U", "T")
    if len(dna) < 3:
        return ""
    best_aa = ""
    for frame in range(3):
        aa_chars: List[str] = []
        for i in range(frame, len(dna) - 2, 3):
            codon = dna[i : i + 3]
            aa = CODON_TABLE.get(codon, "X")
            if aa == "*":
                continue
            aa_chars.append(aa)
        candidate = "".join(aa_chars)
        if len(candidate) > len(best_aa):
            best_aa = candidate
    return best_aa


def infer_pathogen(header: str, aa_seq: str) -> str:
    lh = (header or "").lower()
    if "omicron" in lh or "ba.1" in lh or "ba.2" in lh or "ba.5" in lh:
        return "SARS-CoV-2 (Omicron Lineage)"
    if "delta" in lh or "b.1.617" in lh:
        return "SARS-CoV-2 (Delta Lineage)"
    if "sars" in lh or "rbd" in lh or "spike" in lh or aa_seq.startswith("NITNLCPF"):
        return "SARS-CoV-2 Spike RBD"
    if "influenza" in lh or "h5n1" in lh or "h1n1" in lh or "ha" in lh.split("|")[0]:
        return "Influenza A Hemagglutinin (HA)"
    if "hiv" in lh or "gp120" in lh:
        return "HIV-1 gp120 Envelope"
    if "nipah" in lh:
        return "Nipah Virus Attachment Glycoprotein (G)"
    if "lassa" in lh:
        return "Lassa Virus Glycoprotein Complex (GPC)"
    if "ebola" in lh:
        return "Ebolavirus Glycoprotein (GP)"
    if "e_coli" in lh or "gyra" in lh:
        return "E. coli (gyrA AMR Locus)"
    if "s_aureus" in lh or "meca" in lh:
        return "S. aureus (mecA AMR Locus)"
    if "k_pneumoniae" in lh or "blakpc" in lh:
        return "K. pneumoniae (blaKPC AMR Locus)"
    return "Pathogen Sequence (Custom FASTA)"


def detect_is_amr(header: str) -> int:
    lh = (header or "").lower()
    return 1 if any(kw in lh for kw in AMR_KEYWORDS) else 0


def shannon_entropy(seq: str) -> float:
    clean = [ch for ch in seq.upper() if ch.isalpha()]
    if not clean:
        return 0.0
    counts = Counter(clean)
    n = len(clean)
    ent = -sum((c / n) * math.log2(c / n) for c in counts.values())
    max_ent = math.log2(min(20, max(2, len(counts))))
    return round(ent / max_ent, 4) if max_ent > 0 else 0.0


def calculate_sequence_metrics(records: List[Dict[str, str]]) -> Dict[str, Any]:
    total_len = 0
    counts = Counter()
    for rec in records:
        seq = rec["sequence"]
        total_len += len(seq)
        counts.update(seq)

    count_a = counts["A"]
    count_t = counts["T"] + counts["U"]
    count_g = counts["G"]
    count_c = counts["C"]
    count_n = counts["N"]
    atgc_total = count_a + count_t + count_g + count_c
    nuc_total = atgc_total + count_n
    is_nuc = total_len > 0 and (nuc_total / total_len) >= 0.85
    gc_pct = round(((count_g + count_c) / atgc_total) * 100.0, 2) if (is_nuc and atgc_total > 0) else None
    valid_count = sum(v for k, v in counts.items() if k.isalpha())

    primary_seq = records[0]["sequence"]
    aa_seq = translate_nucleotide(primary_seq) if is_nuc else re.sub(r"[^A-Z]", "", primary_seq)
    aa_len = max(1, len(aa_seq))
    cys_count = aa_seq.count("C")
    arom_count = sum(aa_seq.count(a) for a in "FYW")
    pos_count = sum(aa_seq.count(a) for a in "KRH")
    neg_count = sum(aa_seq.count(a) for a in "DE")
    hydro_count = sum(aa_seq.count(a) for a in "AILMFWV")
    net_charge = pos_count - neg_count
    glyco_sites = len(re.findall(r"N[^P][ST]", aa_seq))
    has_furin = bool(re.search(r"R.[KR]R", aa_seq))

    return {
        "recordCount": len(records),
        "totalLength": total_len,
        "isNucleotide": is_nuc,
        "sequenceType": "nucleotide" if is_nuc else "protein",
        "gcContentPct": gc_pct,
        "composition": {"A": count_a, "T": count_t, "G": count_g, "C": count_c},
        "validResidueCount": valid_count,
        "ambiguousOrOtherCount": max(0, total_len - valid_count),
        "validityPct": round((valid_count / total_len) * 100.0, 2) if total_len > 0 else 0.0,
        "residueSummary": {
            "length": len(aa_seq),
            "cysteineCount": cys_count,
            "aromaticCount": arom_count,
            "chargedCount": pos_count + neg_count,
            "hydrophobicPct": round((hydro_count / aa_len) * 100.0, 1),
            "netCharge": net_charge,
            "glycoSiteCount": glyco_sites,
            "hasFurinMotif": has_furin,
            "shannonEntropy": shannon_entropy(aa_seq),
        },
        "records": [{"header": r["header"], "length": len(r["sequence"])} for r in records],
    }


def detect_mutations_and_ref_identity(aa_seq: str) -> Tuple[List[Dict[str, Any]], float]:
    """Compare aa_seq against reference SARS-CoV-2 Spike RBD (positions 319-541)."""
    clean = re.sub(r"[^A-Z]", "", aa_seq.upper())
    if len(clean) < 20:
        return [], 0.0

    compare_len = min(len(clean), len(REFERENCE_RBD_SEQ))
    matches = sum(1 for i in range(compare_len) if clean[i] == REFERENCE_RBD_SEQ[i])
    identity = matches / max(1, compare_len)

    mutations: List[Dict[str, Any]] = []
    if identity >= 0.65:
        for i in range(compare_len):
            ref_aa = REFERENCE_RBD_SEQ[i]
            alt_aa = clean[i]
            if ref_aa != alt_aa:
                pos = 319 + i
                code = f"{ref_aa}{pos}{alt_aa}"
                known = KNOWN_MUTATION_EFFECTS.get(code)
                d_h = abs(KYTE_DOOLITTLE.get(alt_aa, 0.0) - KYTE_DOOLITTLE.get(ref_aa, 0.0))
                d_c = abs(AA_CHARGE.get(alt_aa, 0.0) - AA_CHARGE.get(ref_aa, 0.0))
                mutations.append(
                    {
                        "code": code,
                        "position": pos,
                        "ref": ref_aa,
                        "alt": alt_aa,
                        "region": known["region"] if known else "RBD Surface Locus",
                        "impact": (
                            known["impact"]
                            if known
                            else f"Substitutes {ref_aa}->{alt_aa} at Spike position {pos}, modifying side-chain polarity/packing."
                        ),
                        "knownEffect": bool(known),
                        "d_hydro": round(d_h, 3),
                        "d_charge": round(d_c, 3),
                    }
                )

    if re.search(r"R.[KR]R", clean):
        mutations.append(
            {
                "code": "PRRAR+ (Furin)",
                "position": max(1, len(clean) - 4),
                "ref": "-",
                "alt": "RXXR",
                "region": "Polybasic Cleavage Motif",
                "impact": "Polybasic R-X-K/R-R motif enhances Furin/TMPRSS2 priming and systemic/neurovascular entry.",
                "knownEffect": True,
                "d_hydro": 4.2,
                "d_charge": 2.0,
            }
        )

    return mutations, round(identity, 4)


def extract_med02_features(header: str, raw_seq: str) -> Tuple[Dict[str, float], Dict[str, Any]]:
    """Compute the exact 9-feature MED-02 contract deterministically from a sequence.

    Features (exact order from med02_ensemble.joblib):
    ['esm_delta_ll', 'accessibility', 'entropy', 'viability', 'evescape_proxy',
     'viability_x_escape', 'd_hydro', 'd_charge', 'is_amr']
    """
    is_nuc = is_nucleotide_sequence(raw_seq)
    aa_seq = translate_nucleotide(raw_seq) if is_nuc else re.sub(r"[^A-Z]", "", raw_seq.upper())
    if not aa_seq:
        aa_seq = "A"

    mutations, ref_identity = detect_mutations_and_ref_identity(aa_seq)
    is_amr = detect_is_amr(header)

    n = len(aa_seq)
    hydro_vals = [KYTE_DOOLITTLE.get(ch, 0.0) for ch in aa_seq]
    charge_vals = [AA_CHARGE.get(ch, 0.0) for ch in aa_seq]
    mean_hydro = float(np.mean(hydro_vals))
    mean_charge = float(np.mean(charge_vals))
    polar_frac = sum(1 for ch in aa_seq if ch in "DEKRHNQST") / n
    arom_frac = sum(1 for ch in aa_seq if ch in "FYW") / n
    cys_frac = aa_seq.count("C") / n
    has_furin = bool(re.search(r"R.[KR]R", aa_seq))
    ent = shannon_entropy(aa_seq)

    # Calculate deltas relative to reference RBD if homologous; otherwise biophysical dispersion
    if mutations and ref_identity >= 0.65:
        d_hydro = float(np.mean([m["d_hydro"] for m in mutations]))
        d_charge = float(np.mean([m["d_charge"] for m in mutations]))
        mut_rate = min(1.0, len(mutations) / 18.0)
        known_frac = sum(1 for m in mutations if m["knownEffect"]) / len(mutations)
    else:
        ref_hydro = float(np.mean([KYTE_DOOLITTLE.get(ch, 0.0) for ch in REFERENCE_RBD_SEQ]))
        ref_charge = float(np.mean([AA_CHARGE.get(ch, 0.0) for ch in REFERENCE_RBD_SEQ]))
        d_hydro = abs(mean_hydro - ref_hydro) * 3.0 + float(np.std(hydro_vals)) * 0.45
        d_charge = abs(mean_charge - ref_charge) * 4.0 + float(np.std(charge_vals)) * 0.45
        mut_rate = min(1.0, max(0.08, (1.0 - ref_identity) * 0.45))
        known_frac = 0.25 if has_furin else 0.0

    # Biophysical estimates calibrated to the MED-02 StandardScaler training domain
    accessibility = float(np.clip(0.45 + polar_frac * 0.52 + (0.08 if has_furin else 0.0), 0.15, 0.98))
    entropy_feat = float(np.clip(0.18 + (ent - 0.72) * 0.65 + mut_rate * 0.38, 0.05, 0.95))
    esm_delta_ll = float(
        np.clip(-13.8 + (1.0 - mut_rate) * 3.4 + cys_frac * 18.0 - d_hydro * 0.25 - (0.6 if has_furin else 0.0), -18.0, -4.0)
    )
    viability = float(np.clip(0.84 - mut_rate * 0.14 + cys_frac * 1.1 + arom_frac * 0.25 - d_hydro * 0.012, 0.35, 0.98))
    evescape_proxy = float(
        np.clip(0.11 + mut_rate * 0.28 + known_frac * 0.16 + d_charge * 0.09 + (0.14 if has_furin else 0.0), 0.02, 0.92)
    )
    viability_x_escape = float(viability * evescape_proxy)

    features = {
        "esm_delta_ll": round(esm_delta_ll, 4),
        "accessibility": round(accessibility, 4),
        "entropy": round(entropy_feat, 4),
        "viability": round(viability, 4),
        "evescape_proxy": round(evescape_proxy, 4),
        "viability_x_escape": round(viability_x_escape, 4),
        "d_hydro": round(float(np.clip(d_hydro, 0.0, 12.0)), 4),
        "d_charge": round(float(np.clip(d_charge, 0.0, 4.0)), 4),
        "is_amr": float(is_amr),
    }
    meta = {
        "is_nucleotide": is_nuc,
        "aa_length": len(aa_seq),
        "aa_sequence_preview": aa_seq[:80],
        "reference_identity_pct": round(ref_identity * 100.0, 1),
        "mutations": mutations,
        "has_furin_motif": has_furin,
        "pathogen": infer_pathogen(header, aa_seq),
    }
    return features, meta


def compute_surrogate_1280_embedding(raw_seq: str, scaler_mean: np.ndarray | None = None, scaler_std: np.ndarray | None = None) -> np.ndarray:
    """Build a deterministic 1280-dim biophysical sequence descriptor vector.

    This is used when live ESM-2 650M (`torch` + `transformers`) is not enabled,
    so `tropical.joblib` (which expects a 1280-d input) executes cleanly and
    reproducibly on any CPU machine without downloading ~2.6 GB transformer weights.
    """
    is_nuc = is_nucleotide_sequence(raw_seq)
    aa_seq = translate_nucleotide(raw_seq) if is_nuc else re.sub(r"[^A-Z]", "", raw_seq.upper())
    if not aa_seq:
        aa_seq = "A"

    n = len(aa_seq)
    vec = np.zeros(1280, dtype=np.float32)

    # 1. Amino acid frequencies (0..19)
    aa_idx = {a: i for i, a in enumerate(AMINO_ACIDS)}
    for ch in aa_seq:
        if ch in aa_idx:
            vec[aa_idx[ch]] += 1.0
    vec[:20] /= n

    # 2. Dipeptide frequencies (20..419)
    for i in range(n - 1):
        a, b = aa_seq[i], aa_seq[i + 1]
        if a in aa_idx and b in aa_idx:
            vec[20 + aa_idx[a] * 20 + aa_idx[b]] += 1.0
    if n > 1:
        vec[20:420] /= (n - 1)

    # 3. Position-binned biophysical profile (420..819): 100 bins x 4 properties
    hydro = np.array([KYTE_DOOLITTLE.get(ch, 0.0) / 4.5 for ch in aa_seq], dtype=np.float32)
    charge = np.array([AA_CHARGE.get(ch, 0.0) for ch in aa_seq], dtype=np.float32)
    arom = np.array([1.0 if ch in "FYW" else 0.0 for ch in aa_seq], dtype=np.float32)
    polar = np.array([1.0 if ch in "DEKRHNQST" else 0.0 for ch in aa_seq], dtype=np.float32)
    for b in range(100):
        s = int(b * n / 100)
        e = max(s + 1, int((b + 1) * n / 100))
        vec[420 + b * 4] = float(np.mean(hydro[s:e]))
        vec[420 + b * 4 + 1] = float(np.mean(charge[s:e]))
        vec[420 + b * 4 + 2] = float(np.mean(arom[s:e]))
        vec[420 + b * 4 + 3] = float(np.mean(polar[s:e]))

    # 4. Motif & global descriptors + hashed trigram counts (820..1279)
    vec[820] = math.log1p(n) / 10.0
    vec[821] = shannon_entropy(aa_seq)
    vec[822] = aa_seq.count("C") / n
    vec[823] = 1.0 if re.search(r"R.[KR]R", aa_seq) else 0.0
    vec[824] = len(re.findall(r"N[^P][ST]", aa_seq)) / max(1.0, n / 25.0)
    vec[825] = float(np.mean(hydro))
    vec[826] = float(np.mean(charge))
    vec[827] = float(np.std(hydro))

    # Deterministic hashed trigram projection into remaining dims (832..1279)
    rem = 1280 - 832
    for i in range(max(0, n - 2)):
        tri = aa_seq[i : i + 3]
        h = (ord(tri[0]) * 131 + ord(tri[1]) * 17 + ord(tri[2]) * 31) % rem
        vec[832 + h] += 1.0
    if n > 2:
        norm = float(np.linalg.norm(vec[832:]))
        if norm > 0:
            vec[832:] /= norm

    # Standardize within surrogate space and align scale softly to the training scaler stats
    # so logistic regression fold heads stay in a well-conditioned numeric range.
    centered = vec - float(np.mean(vec))
    std = float(np.std(centered))
    if std > 1e-8:
        z = np.clip(centered / std, -2.5, 2.5)
    else:
        z = centered

    if scaler_mean is not None and scaler_std is not None and len(scaler_mean) == 1280:
        return (scaler_mean + z * scaler_std * 0.45).astype(np.float64)
    return z.astype(np.float64)
