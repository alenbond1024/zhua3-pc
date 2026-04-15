import { couponApi } from './adminApi';

export const adminIssueService = {
  issueMembership: (params: {
    user_id: string;
    dog_id: string;
    start_date?: string;
    end_date?: string;
    issue_count?: number;
    /** 非4张时，每张券的生效日与截止日（YYYY-MM-DD）。长度须等于 issue_count */
    issue_effective_dates?: Array<{ valid_from: string; valid_to: string }>;
  }) =>
    couponApi.issueFromAdmin({ issue_type: 'GOLDEN_CLAW_MEMBERSHIP', ...params }),
  issueCoupon: (params: {
    user_id: string;
    dog_id?: string;
    title: string;
    quota_items: Array<{ service_type: 'DAYCARE' | 'BOARDING' | 'PICKUP'; count: number }>;
    sku_quantities: Record<string, number>;
    grant_mode: 'CONTINUOUS' | 'COUNT';
  }) => couponApi.issueFromAdmin({ issue_type: 'COUPON', ...params }),
  getIssueTargets: (params: { mobile?: string; user_id?: string }) => couponApi.getIssueTargets(params),
};

