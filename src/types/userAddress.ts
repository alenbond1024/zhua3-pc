/** admin-users getDetail 返回的地址行，含各启用园区距离（无记录为 null） */
export type CampusDistanceRow = {
  kindergarten_id: string;
  kindergarten_name: string;
  distance_km: number | null;
};

export type UserAddressWithCampusRows = Record<string, unknown> & {
  id?: string;
  campus_distance_rows?: CampusDistanceRow[];
  distance?: Array<{
    kindergarten_id?: string;
    kindergarten_name?: string;
    distance_km?: number;
    calculated_at?: unknown;
  }>;
};
