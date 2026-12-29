import { apiClient } from '../lib/axios';
import type { ClaimSubmissionFormValues } from '../schemas/claim.schema';
import type { VerdictType } from './analysis.service';

export type ClaimStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export type ClaimHistoryOrdering =
  | '-created_at'
  | 'created_at'
  | '-credibility_score'
  | 'credibility_score'
  | '-status'
  | 'status';

export interface ClaimHistoryParams {
  page?: number;
  page_size?: number;
  ordering?: ClaimHistoryOrdering;
  search?: string;
  status?: ClaimStatus;
  verdict?: VerdictType;
}

export interface ClaimHistoryItem {
  id: string;
  claim_text: string;
  status: ClaimStatus;
  verdict: VerdictType | null;
  credibility_score: number | null;
  created_at: string;
}

export interface ClaimHistoryResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: ClaimHistoryItem[];
}

export interface ClaimData {
  id: string;
  claim_text: string;
  status: ClaimStatus;
  created_at: string;
}

export interface ClaimSubmitSuccessResponse {
  success: boolean;
  message: string;
  data: ClaimData;
}

export interface ClaimDetailData {
  id: string;
  claim_text: string;
  status: ClaimStatus;
  created_at: string;
  updated_at: string;
  analysis_available: boolean;
}

export interface ClaimDetailSuccessResponse {
  success: boolean;
  message: string;
  data: ClaimDetailData;
}

export const claimsService = {
  async submitClaim(payload: ClaimSubmissionFormValues): Promise<ClaimSubmitSuccessResponse> {
    const response = await apiClient.post<ClaimSubmitSuccessResponse>('/claims', payload);
    return response.data;
  },

  async getClaimDetail(claimId: string): Promise<ClaimDetailSuccessResponse> {
    const response = await apiClient.get<ClaimDetailSuccessResponse>(
      `/claims/${encodeURIComponent(claimId)}`
    );
    return response.data;
  },

  async getClaimHistory(params: ClaimHistoryParams = {}): Promise<ClaimHistoryResponse> {
    const queryParams: Record<string, string | number> = {};
    if (params.page !== undefined) queryParams.page = params.page;
    if (params.page_size !== undefined) queryParams.page_size = params.page_size;
    if (params.ordering) queryParams.ordering = params.ordering;
    if (params.search && params.search.trim().length > 0) {
      queryParams.search = params.search.trim();
    }
    if (params.status) queryParams.status = params.status;
    if (params.verdict) queryParams.verdict = params.verdict;

    const response = await apiClient.get<ClaimHistoryResponse>('/claims/history', {
      params: queryParams
    });
    return response.data;
  }
};
