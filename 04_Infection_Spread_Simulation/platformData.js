export const NAV_LINKS = [
  { label: 'Home', href: '/#home', sectionId: 'home' },
  { label: 'About', href: '/#about', sectionId: 'about' },
  { label: 'Platform', href: '/#platform', sectionId: 'platform' },
  { label: 'How It Works', href: '/#how-it-works', sectionId: 'how-it-works' },
  { label: 'Research', href: '/#research', sectionId: 'research' },
  { label: 'Contact', href: '/#contact', sectionId: 'contact' },
];

export const ABOUT_HIGHLIGHTS = [
  {
    id: 'sequence-analysis',
    title: 'Genetic Sequence Analysis',
    description:
      'Inspect nucleotide and amino-acid FASTA sequences to identify substitutions, structural motifs, and domain boundaries.',
    icon: 'Dna',
  },
  {
    id: 'organ-susceptibility',
    title: 'Organ Susceptibility Exploration',
    description:
      'Examine how surface protein conformations relate to host receptor expression across anatomical organ systems.',
    icon: 'Scan',
  },
  {
    id: 'research-visualisation',
    title: 'Biological Research Visualisation',
    description:
      'Interact with 3D molecular structures, pathogen morphology, and computational kinetic models in one workspace.',
    icon: 'Microscope',
  },
];

export const PLATFORM_MODULES = [
  {
    slug: 'mutation-analysis',
    title: 'Mutation Analysis',
    tag: 'SEQUENCE & VARIANT',
    icon: 'Dna',
    description:
      'Parse FASTA nucleotide or protein sequences to highlight residue substitutions, cysteine bridges, and domain-level shifts.',
    capabilities: [
      'FASTA sequence composition & residue breakdown',
      'Functional domain locus annotation',
      'Comparative reference alignment overview',
    ],
  },
  {
    slug: 'organ-tropism-mapping',
    title: 'Organ Tropism Mapping',
    tag: 'HOST-TISSUE',
    icon: 'Scan',
    description:
      'Explore receptor expression profiles and predicted tissue affinity across respiratory, neural, hepatic, and enteric systems.',
    capabilities: [
      'Interactive 3D anatomical organ explorer',
      'Receptor-binding pathway inspection',
      'Organ-level susceptibility profiling',
    ],
  },
  {
    slug: 'infection-spread-simulation',
    title: 'Infection Spread Simulation',
    tag: 'KINETIC MODEL',
    icon: 'Activity',
    description:
      'Simulate illustrative host-pathogen compartmental kinetics under configurable replication and immune-response parameters.',
    capabilities: [
      'Adjustable viral replication & clearance rates',
      'Real-time compartmental trajectory plotting',
      'Exploratory progression comparison',
    ],
  },
  {
    slug: '3d-protein-visualisation',
    title: '3D Protein Visualisation',
    tag: 'STRUCTURAL 3D',
    icon: 'Box',
    description:
      'Inspect 3D protein folding ribbons, receptor-binding interfaces, and highlighted mutation hotspots in an interactive viewport.',
    capabilities: [
      '360-degree interactive 3D molecular canvas',
      'Highlighted receptor-binding domain pockets',
      'Conformation & residue hotspot focus',
    ],
  },
  {
    slug: 'vulnerability-identification',
    title: 'Vulnerability Identification',
    tag: 'TARGET DISCOVERY',
    icon: 'ShieldCheck',
    description:
      'Evaluate evolutionarily conserved regions across pathogen lineages to support targetable epitope and therapeutic research.',
    capabilities: [
      'Low-entropy conserved region profiling',
      'Surface accessibility & motif screening',
      'Candidate target summary export',
    ],
  },
  {
    slug: 'evaluation-reports',
    title: 'Evaluation & Reports',
    tag: 'VALIDATION & PDF',
    icon: 'FileBarChart',
    description:
      'Temporal holdout validation, paired random-baseline comparison, and reproducible PDF analysis reporting.',
    capabilities: [
      'Interactive ROC curve & threshold tuning',
      'Model vs. random-baseline comparison',
      'Complete FASTA pipeline PDF report export',
    ],
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Upload Genetic Sequence',
    description:
      'Provide a viral or bacterial FASTA sequence or load a built-in reference template to initialise the workspace.',
    icon: 'UploadCloud',
  },
  {
    step: '02',
    title: 'Analyse Mutations',
    description:
      'Scan sequence composition, identify key amino-acid substitutions, and map changes to structural protein domains.',
    icon: 'GitCompare',
  },
  {
    step: '03',
    title: 'Explore Organ Mapping',
    description:
      'Inspect host receptor interactions and explore organ-level susceptibility across biological systems.',
    icon: 'HeartPulse',
  },
  {
    step: '04',
    title: 'Visualise Results',
    description:
      'Examine interactive 3D protein structures, kinetic trajectories, and conserved target regions in one view.',
    icon: 'Eye',
  },
];

export const RESEARCH_AREAS = [
  {
    id: 'pathogen-evolution',
    title: 'Pathogen Evolution',
    tag: 'GENOMIC DRIFT',
    description:
      'Investigate how sequential substitutions accumulate across viral and bacterial genomes, shaping lineage divergence and structural stability over time.',
    focus: 'Sequence Entropy & Lineage Tracking',
    icon: 'GitBranch',
  },
  {
    id: 'host-pathogen-interactions',
    title: 'Host-Pathogen Interactions',
    tag: 'RECEPTOR BIOLOGY',
    description:
      'Study molecular recognition between pathogen surface proteins and host cellular receptors to understand tissue tropism and entry mechanisms.',
    focus: 'Surface Affinity & Tissue Tropism',
    icon: 'Network',
  },
  {
    id: 'vaccine-drug-targets',
    title: 'Vaccine and Drug Target Research',
    tag: 'CONSERVED EPITOPES',
    description:
      'Identify structurally constrained, low-variability regions across pathogen proteins that serve as candidates for further experimental target validation.',
    focus: 'Conserved Domain Identification',
    icon: 'Shield',
  },
];

export const SCIENTIFIC_ORGANS = [
  {
    id: 'nasal',
    name: 'Nasal Region',
    receptor: 'ACE2 / TMPRSS2 / α2,6-SA',
    color: '#087F73',
    mutationFocus: 'RBM Electrostatic Contact (484–501)',
    summary:
      'Primary upper-airway mucosal entry site with dense ciliated epithelial ACE2 and TMPRSS2 co-expression.',
  },
  {
    id: 'lungs',
    name: 'Lungs',
    receptor: 'ACE2 / TMPRSS2 / NRP1 Axis',
    color: '#087F73',
    mutationFocus: 'RBD Loop & Fusion Priming (452–501)',
    summary:
      'Lower respiratory tract and alveolar type II pneumocytes mediating deep parenchymal infection.',
  },
  {
    id: 'gut',
    name: 'Gut',
    receptor: 'Enterocyte ACE2 / ANPEP',
    color: '#5EEAD4',
    mutationFocus: 'Disulfide Core & Enteric Stability',
    summary:
      'High enterocyte brush-border receptor density makes the gastrointestinal tract a key mucosal site.',
  },
  {
    id: 'brain',
    name: 'Brain',
    receptor: 'NRP1 / BSG / Neurovascular ACE2',
    color: '#BDE5DC',
    mutationFocus: 'Polybasic Furin Cleavage Motif',
    summary:
      'Neurovascular and olfactory bulb interface studied for endothelial crossing and neuro-inflammatory pathways.',
  },
  {
    id: 'liver',
    name: 'Liver',
    receptor: 'Hepatocyte ASGR1 / Cholangiocyte ACE2',
    color: '#34D399',
    mutationFocus: 'N-Glycan Shield & Lectin Binding',
    summary:
      'Biliary cholangiocyte and hepatocyte lectin receptor expression studied in systemic dissemination models.',
  },
];
