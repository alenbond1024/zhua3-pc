export interface DogDailyRecordStatusLog {
  record_id: string;
  operator_admin_id: string | null;
  operator_admin_username?: string | null;
  from_status: string;
  to_status: string;
  change_items?: Array<{
    field: string;
    field_label?: string;
    from: string;
    to: string;
  }>;
  changed_at: number;
  [key: string]: unknown;
}

export type DogCareModuleType = 'default' | 'custom';

export interface DogCareModuleItem {
  module_name: string;
  module_type: DogCareModuleType;
  checked: boolean;
}

export interface DogDailyRecord {
  _id: string;
  record_date: string;
  dog_id?: string;
  manual_dog_name?: string;
  source_type: 'appointment' | 'manual';
  modules: DogCareModuleItem[];
  last_edited_by?: string;
  last_edited_at?: number;
}

