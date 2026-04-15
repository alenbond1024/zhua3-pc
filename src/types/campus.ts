import type { EnumOption } from './api';

/** 园区启用状态：0 禁用 / 1 启用 */
export type CampusStatusNum = 0 | 1;

export interface Campus {
  _id: string;
  name?: string;
  address?: string;
  phone?: string;
  status?: CampusStatusNum;
  status_desc?: string;
  latitude?: string;
  longitude?: string;
  pick_time_rules?: Array<Record<string, unknown>>;
  created_at?: string | number;
  update_time?: string | number;
  [key: string]: unknown;
}

export interface CampusSummary {
  _id: string;
  name?: string;
  status?: CampusStatusNum;
  status_desc?: string;
  address?: string;
  phone?: string;
  [key: string]: unknown;
}

export type CampusCalendarDayStatus = 'OPEN' | 'LIMITED' | 'CLOSED';

export type CampusCalendarDayType = 'WORKDAY' | 'HOLIDAY' | 'SPECIAL';

export interface CampusCalendar {
  _id?: string;
  campus_id?: string;
  date?: string;
  status?: CampusCalendarDayStatus;
  type?: CampusCalendarDayType;
  reason?: string | null;
  allow_types?: string[] | null;
  status_desc?: string;
  type_desc?: string;
  [key: string]: unknown;
}

export interface CampusListEnums {
  commonStatus?: EnumOption[];
  [key: string]: EnumOption[] | undefined;
}

export interface CampusCalendarEnums {
  calendarStatus?: EnumOption[];
  calendarType?: EnumOption[];
  allowTypes?: EnumOption[];
  /** 后端可能使用 snake_case 键名 */
  [key: string]: EnumOption[] | undefined;
}
