import React, { createContext, useContext, useState, useCallback } from 'react';
import { FASTA_PRESETS, runMutationAndTropismAnalysis } from '../lib/tropismPipeline';

const AnalysisContext = createContext(null);

export function AnalysisProvider({ children }) {
  const [fastaText, setFastaText] = useState(FASTA_PRESETS[0].fasta);
  const [fileName, setFileName] = useState(FASTA_PRESETS[0].datasetName);
  const [fastaUploaded, setFastaUploaded] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [selectedOrganId, setSelectedOrganId] = useState('nasal');

  const updateFastaInput = useCallback((nextFasta, nextFileName = '') => {
    setFastaText(nextFasta);
    if (nextFileName) {
      setFileName(nextFileName);
      setFastaUploaded(true);
    }
    // Invalidate previous analysis when sequence input changes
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
        // Default select the highest-susceptibility organ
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

  const resetAnalysis = useCallback(() => {
    setFastaText(FASTA_PRESETS[0].fasta);
    setFileName(FASTA_PRESETS[0].datasetName);
    setFastaUploaded(false);
    setAnalysisResult(null);
    setSelectedOrganId('nasal');
  }, []);

  return (
    <AnalysisContext.Provider
      value={{
        fastaText,
        fileName,
        fastaUploaded,
        analysisResult,
        selectedOrganId,
        setSelectedOrganId,
        updateFastaInput,
        runAnalysis,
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
