/** 枚举项（列表接口 enums 内） */
export interface EnumOption {
  value: string;
  label: string;
}

/** 列表接口通用返回（支持后端返回 enums） */
export interface ListResponse<T> {
  list: T[];
  total: number;
  enums?: Record<string, EnumOption[]>;
}

/** 接口错误（与 api.ts 一致） */
export interface ApiError {
  errCode: string;
  errMsg: string;
  /** 云函数嵌套错误 JSON 字符串（可选） */
  errOrigin?: string;
  errDetail?: string;
}

/** 通用分页参数 */
export interface ListParams {
  page?: number;
  pageSize?: number;
}

/** 带日期范围的分页参数 */
export interface DateRangeListParams extends ListParams {
  startDate?: string;
  endDate?: string;
}

// 实体类型按后端实际返回使用，此处仅做占位与列表列展示用
export interface Order {
  _id?: string;
  order_type?: string;
  created_at?: string;
  [key: string]: unknown;
}

export interface PickupSlotBooking {
  _id?: string;
  date?: string;
  [key: string]: unknown;
}

export interface Sku {
  _id?: string;
  name?: string;
  campus_id?: string;
  [key: string]: unknown;
}

export interface Spu {
  _id?: string;
  name?: string;
  [key: string]: unknown;
}

export interface Campus {
  _id?: string;
  name?: string;
  [key: string]: unknown;
}

export interface CampusCalendar {
  [key: string]: unknown;
}

export interface Reservation {
  _id?: string;
  created_at?: string;
  owner_name?: string;
  owner_phone?: string;
  [key: string]: unknown;
}

export interface User {
  _id?: string;
  nickname?: string;
  mobile?: string;
  [key: string]: unknown;
}

export * from './admin';
