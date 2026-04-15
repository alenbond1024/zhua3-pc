export type ReservationServiceType = 'DAYCARE' | 'BOARDING' | 'PICKUP';
export type ReservationGrantMode = 'CONTINUOUS' | 'COUNT';

export interface AdminIssueCouponParams {
  title: string;
  quota_items: Array<{ service_type: ReservationServiceType; count: number }>;
  sku_quantities: Record<string, number>;
  grant_mode: ReservationGrantMode;
  user_id: string;
  dog_id?: string;
}

