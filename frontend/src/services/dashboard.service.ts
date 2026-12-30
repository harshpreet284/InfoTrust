import { apiClient } from '../lib/axios';
import type { VerdictType } from './analysis.service';
import type { ClaimStatus } from './claims.service';

export interface DashboardRecentClaim {
  claim_id: string;
  claim_text: string;
  analysis_status: ClaimStatus;
  verdict: VerdictType | null;
  credibility_score: number | null;
  created_at: string;
}

export interface DashboardSummaryData {
  total_claims: number;
  completed_analyses: number;
  processing_analyses: number;
  pending_analyses: number;
  failed_analyses: number;
  average_credibility_score: number | null;
  recent_claims: DashboardRecentClaim[];
}

export interface DashboardSummaryResponse {
  success: boolean;
  message: string;
  data: DashboardSummaryData;
}

export interface DashboardTrendsParams {
  date_from?: string;
  date_to?: string;
}

export interface DashboardTrendPoint {
  date: string;
  average_score: number;
  count: number;
}

export interface DashboardTrendsResponse {
  success: boolean;
  message: string;
  data: DashboardTrendPoint[];
}

export interface DashboardActivityParams {
  limit?: number;
}

export interface DashboardActivityItem {
  type: string;
  target: string | null;
  timestamp: string;
}

export interface DashboardActivityResponse {
  success: boolean;
  message: string;
  data: DashboardActivityItem[];
}

export const dashboardService = {
  async getDashboardSummary(): Promise<DashboardSummaryResponse> {
    const response = await apiClient.get<DashboardSummaryResponse>('/dashboard');
    return response.data;
  },

  async getDashboardTrends(params: DashboardTrendsParams = {}): Promise<DashboardTrendsResponse> {
    const queryParams: Record<string, string> = {};
    if (params.date_from) queryParams.date_from = params.date_from;
    if (params.date_to) queryParams.date_to = params.date_to;

    const response = await apiClient.get<DashboardTrendsResponse>('/dashboard/trends', {
      params: queryParams
    });
    return response.data;
  },

  async getDashboardActivity(
    params: DashboardActivityParams = {}
  ): Promise<DashboardActivityResponse> {
    const queryParams: Record<string, number> = {};
    if (params.limit !== undefined) queryParams.limit = params.limit;

    const response = await apiClient.get<DashboardActivityResponse>('/dashboard/activity', {
      params: queryParams
    });
    return response.data;
  }
};
