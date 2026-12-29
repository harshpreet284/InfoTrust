import { apiClient } from '../lib/axios';
import type { ClaimStatus } from './claims.service';

export type VerdictType = 'CREDIBLE' | 'UNCERTAIN' | 'MISINFORMATION';

export interface AnalysisStatusData {
  claim_id: string;
  status: ClaimStatus;
  error_code: string | null;
  error_message: string | null;
  retryable: boolean | null;
}

export interface AnalysisStatusResponse {
  success: boolean;
  message: string;
  data: AnalysisStatusData;
}

export interface AnalysisSummaryData {
  claim_id: string;
  analysis_status: 'COMPLETED';
  verdict: VerdictType | null;
  credibility_score: number | null;
  created_at: string;
}

export interface AnalysisSummaryResponse {
  success: boolean;
  message: string;
  data: AnalysisSummaryData;
}

export interface ScoreBreakdownData {
  classification_model: number | null;
  fact_check: number | null;
  narrative: number | null;
  rule_engine: number | null;
}

export interface AnalysisExplanationData {
  verdict: VerdictType | null;
  credibility_score: number | null;
  score_breakdown: ScoreBreakdownData;
  reasoning: string[];
}

export interface AnalysisExplanationResponse {
  success: boolean;
  message: string;
  data: AnalysisExplanationData;
}

export interface FactCheckSource {
  publisher: string;
  rating: string;
  url: string;
  review_date: string | null;
}

export interface FactCheckEvidenceData {
  matches_found: number | null;
  summary: string | null;
  sources: FactCheckSource[];
}

export interface FactCheckEvidenceResponse {
  success: boolean;
  message: string;
  data: FactCheckEvidenceData;
}

export const analysisService = {
  async getAnalysisStatus(claimId: string): Promise<AnalysisStatusResponse> {
    const response = await apiClient.get<AnalysisStatusResponse>(
      `/analysis/${encodeURIComponent(claimId)}/status`
    );
    return response.data;
  },

  async getAnalysisSummary(claimId: string): Promise<AnalysisSummaryResponse> {
    const response = await apiClient.get<AnalysisSummaryResponse>(
      `/analysis/${encodeURIComponent(claimId)}`
    );
    return response.data;
  },

  async getAnalysisExplanation(claimId: string): Promise<AnalysisExplanationResponse> {
    const response = await apiClient.get<AnalysisExplanationResponse>(
      `/analysis/${encodeURIComponent(claimId)}/explanation`
    );
    return response.data;
  },

  async getAnalysisFactCheck(claimId: string): Promise<FactCheckEvidenceResponse> {
    const response = await apiClient.get<FactCheckEvidenceResponse>(
      `/analysis/${encodeURIComponent(claimId)}/fact-check`
    );
    return response.data;
  }
};
