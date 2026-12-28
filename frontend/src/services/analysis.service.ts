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
  }
};
