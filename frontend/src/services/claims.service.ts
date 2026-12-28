import { apiClient } from '../lib/axios';
import type { ClaimSubmissionFormValues } from '../schemas/claim.schema';

export type ClaimStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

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
  }
};
