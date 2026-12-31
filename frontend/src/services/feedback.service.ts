import { apiClient } from '../lib/axios';

export type FeedbackType = 'HELPFUL' | 'NOT_HELPFUL';

export interface FeedbackRecord {
  id: number;
  claim_id: string;
  feedback_type: FeedbackType;
  submitted_at: string;
}

export interface FeedbackSubmitRequest {
  claim_id: string;
  feedback_type: FeedbackType;
}

export interface FeedbackSubmitResponse {
  success: boolean;
  message: string;
  data: FeedbackRecord;
}

export interface FeedbackListResponse {
  success: boolean;
  message: string;
  data: FeedbackRecord[];
}

export const feedbackService = {
  async getFeedbackForClaim(claimId: string): Promise<FeedbackListResponse> {
    const response = await apiClient.get<FeedbackListResponse>('/feedback', {
      params: { claim_id: claimId }
    });
    return response.data;
  },

  async submitFeedback(payload: FeedbackSubmitRequest): Promise<FeedbackSubmitResponse> {
    const response = await apiClient.post<FeedbackSubmitResponse>('/feedback', payload);
    return response.data;
  }
};
