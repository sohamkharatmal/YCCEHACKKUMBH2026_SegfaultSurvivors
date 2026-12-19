import React, { createContext, useContext, useState, useCallback } from 'react';
import { FASTA_PRESETS, runMutationAndTropismAnalysis } from '../lib/tropismPipeline';

const AnalysisContext = createContext(null);

export function AnalysisProvider({ children }) {
  const [fastaText, setFastaText] = useState(FASTA_PRESETS[0].fasta);
  const [fileName, setFileName] = useState(FASTA_PRESETS[0].datasetName);
  const [fastaUploaded, setFastaUploaded] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [mlResult, setMlResult] = useState(null);
  const [selectedOrganId, setSelectedOrganId] = useState('nasal');

  const updateFastaInput = useCallback((nextFasta, nextFileName = '') => {
    setFastaText(nextFasta);
    if (nextFileName) {
      setFileName(nextFileName);
      setFastaUploaded(true);
    }
    setAnalysisResult(null);
  }, []);

  const runAnalysis = useCallback(
    (overrideFasta, overrideFileName) => {
      const targetFasta = overrideFasta ?? fastaText;
      const targetName = overrideFileName ?? fileName;
      const result = runMutationAndTropismAnalysis({
        fastaText: targetFasta,
        fileName: targetName,
      });
      if (result.isComplete) {
        setFastaUploaded(true);
        setAnalysisResult(result);
        const topOrgan = [...result.organPredictions].sort((a, b) => b.score - a.score)[0];
        if (topOrgan) {
          setSelectedOrganId(topOrgan.id);
        }
      } else {
        setAnalysisResult(result);
      }
      return result;
    },
    [fastaText, fileName]
  );

  /**
   * Syncs real outputs from BOTH Hugging Face backend models (predict_virus + tropimodel)
   * across Mutation Analysis, Organ Tropism Mapping, and Evaluation/PDF Reports.
   */
  const applyBackendMlResult = useCallback((inference, uploadedFasta, uploadedName) => {
    if (!inference || inference.status !== 'success') return;
    setMlResult(inference);
    setFastaUploaded(true);
    if (uploadedFasta) setFastaText(uploadedFasta);
    if (uploadedName) setFileName(uploadedName);

    const sm = inference.sequenceMetrics;
    const rs = sm?.residueSummary || {};
    const organPredictions = Array.isArray(inference.organPredictions)
      ? inference.organPredictions
      : [];

    setAnalysisResult((prev) => ({
      ...(prev || {}),
      isComplete: true,
      source: 'huggingface_backend',
      timestamp: new Date().toISOString(),
      analysisId: inference.analysisId,
      datasetName: inference.fileName || uploadedName || prev?.datasetName || 'uploaded.fasta',
      rawHeader: inference.predictions?.[0]?.header || prev?.rawHeader || 'Uploaded FASTA',
      pathogen: inference.pathogen || prev?.pathogen || 'Pathogen Sequence',
      fastaText: uploadedFasta || prev?.fastaText || '',
      embeddingMode: inference.embeddingMode,
      residueSummary: {
        length: rs.length ?? prev?.residueSummary?.length ?? sm?.totalLength ?? 0,
        cysteineCount: rs.cysteineCount ?? prev?.residueSummary?.cysteineCount ?? 0,
        aromaticCount: rs.aromaticCount ?? prev?.residueSummary?.aromaticCount ?? 0,
        chargedCount: rs.chargedCount ?? prev?.residueSummary?.chargedCount ?? 0,
        netCharge: rs.netCharge ?? prev?.residueSummary?.netCharge ?? 0,
        glycoSiteCount: rs.glycoSiteCount ?? prev?.residueSummary?.glycoSiteCount ?? 0,
        hasFurinMotif: Boolean(rs.hasFurinMotif ?? prev?.residueSummary?.hasFurinMotif),
        referenceIdentityPct:
          inference.predictions?.[0]?.reference_identity_pct ??
          prev?.residueSummary?.referenceIdentityPct ??
          0,
      },
      mutations:
        inference.mutations && inference.mutations.length >= 0
          ? inference.mutations
          : prev?.mutations || [],
      organPredictions:
        organPredictions.length > 0 ? organPredictions : prev?.organPredictions || [],
      model1: inference.model1,
      model2: inference.model2,
    }));

    if (organPredictions.length > 0) {
      const top = [...organPredictions].sort((a, b) => (b.probability ?? 0) - (a.probability ?? 0))[0];
      if (top?.id) setSelectedOrganId(top.id);
    }
  }, []);

  const resetAnalysis = useCallback(() => {
    setFastaText(FASTA_PRESETS[0].fasta);
    setFileName(FASTA_PRESETS[0].datasetName);
    setFastaUploaded(false);
    setAnalysisResult(null);
    setMlResult(null);
    setSelectedOrganId('nasal');
  }, []);

  return (
    <AnalysisContext.Provider
      value={{
        fastaText,
        fileName,
        fastaUploaded,
        analysisResult,
        mlResult,
        setMlResult,
        selectedOrganId,
        setSelectedOrganId,
        updateFastaInput,
        runAnalysis,
        applyBackendMlResult,
        resetAnalysis,
      }}
    >
      {children}
    </AnalysisContext.Provider>
  );
}

export function useAnalysis() {
  const ctx = useContext(AnalysisContext);
  if (!ctx) {
    throw new Error('useAnalysis must be used within an AnalysisProvider');
  }
  return ctx;
}
