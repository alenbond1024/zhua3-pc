/**
 * Admin 云对象接口封装，与 contracts/admin-api.md 一致
 * 鉴权接口一律通过 post（自动带 token、处理 TOKEN_EXPIRED/PERMISSION_DENIED）
 */
import { post } from './api';
import type { ListResponse } from '../types/api';
import type { AdminListItem, CreateAdminParams, UpdateAdminParams } from '../types/admin';
import type {
  Campus,
  CampusCalendar,
  CampusCalendarEnums,
  CampusListEnums,
  CampusSummary,
} from '../types/campus';

// ── 全局枚举 ────────────────────────────────────────────────────
export type EnumOption = { value: string; label: string };
export type EnumMap = Record<string, EnumOption[]>;

export const enumsApi = {
  getEnums: () => post<EnumMap>('admin-enums/getEnums', {}),
};

/** 调用指定 admin 云对象方法（统一走 post，自动带 token 与错误处理） */
export async function callAdminApi<T = unknown>(
  objectName: string,
  method: string,
  params?: Record<string, unknown>
): Promise<T> {
  const path = `${objectName}/${method}`;
  return post<T>(path, params ?? {});
}

const list = <T>(cloud: string, body: Record<string, unknown>) =>
  post<ListResponse<T>>(`${cloud}/getList`, body);

// 1 日托订单（getList 参数见 ADMIN-API-REFERENCE：order_id, status, payment_status, startDate, endDate）
export const daycareOrderApi = {
  getList: (params: {
    order_id?: string;
    breedKeyword?: string;
    campus_ids?: string[];
    status?: string;
    payment_status?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    pageSize?: number;
  }) => list<unknown>('admin-daycare-order', params),
  getDetail: (params: { order_id: string }) =>
    post<{
      order: unknown;
      appointment?: unknown;
      enums?: { attendanceStatus?: { value: string; label: string }[] };
    }>('admin-daycare-order/getDetail', params),
  editAppointment: (params: {
    order_id: string;
    contact_phone?: string;
    daily_plan_updates?: Array<{
      date: string;
      date_new?: string;
      pickup_in?: { time?: string };
      pickup_out?: { time?: string };
      attendance?: { status?: string };
    }>;
  }) => post<{ ok: boolean; msg: string }>('admin-daycare-order/editAppointment', params),
  editOrder: (params: { order_id: string; pay_amount: number }) =>
    post<{ ok: boolean; msg: string; pay_amount?: number }>('admin-daycare-order/editOrder', params),
  /** 管理员扫描用户入园二维码打卡（仅 admin） */
  checkinFromQr: (params: { qr_payload: string }) =>
    post<{
      success: boolean;
      appointment_id?: string;
      dog_id?: string;
      dog_name?: string;
      checked_in_at?: number;
    }>('admin-daycare-order/checkinFromQr', params),
};

// 2 训犬订单（getList 参数同日托：order_id, status, payment_status, startDate, endDate）
export const trainingOrderApi = {
  getList: (params: {
    order_id?: string;
    campus_ids?: string[];
    status?: string;
    payment_status?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    pageSize?: number;
  }) => list<unknown>('admin-training-order', params),
  getDetail: (params: { order_id: string }) =>
    post<{ order: unknown; enums?: Record<string, Array<{ value: string; label: string }>> }>(
      'admin-training-order/getDetail',
      params
    ),
  editOrder: (params: { order_id: string; pay_amount: number }) =>
    post<{ ok: boolean; msg: string; pay_amount?: number }>('admin-training-order/editOrder', params),
  /** 维护 training.status / 时间戳、sku_updates（每项可含 records_append） */
  editTraining: (params: {
    order_id: string;
    training_status?: string;
    started_at?: number | null;
    completed_at?: number | null;
    sku_updates?: Array<{
      sku_id: string;
      status?: string;
      records_append?: Array<{
        session_index: number;
        train_date: number | string;
        content?: string;
        media_urls?: string[];
      }>;
    }>;
  }) =>
    post<{ ok: boolean; msg: string; training: unknown }>('admin-training-order/editTraining', params),
};

// 3 会员订单（getList 参数同日托：order_id, status, payment_status, startDate, endDate）
export const membershipOrderApi = {
  getList: (params: {
    order_id?: string;
    campus_ids?: string[];
    status?: string;
    payment_status?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    pageSize?: number;
  }) => list<unknown>('admin-membership-order', params),
  getDetail: (params: { order_id: string }) =>
    post<{ order: unknown }>('admin-membership-order/getDetail', params),
  editOrder: (params: { order_id: string; pay_amount: number }) =>
    post<{ ok: boolean; msg: string; pay_amount?: number }>('admin-membership-order/editOrder', params),
  /** 编辑会员订单到期时间（只能往后改），valid_to 为时间戳毫秒或 YYYY-MM-DD */
  editExpiry: (params: { order_id: string; valid_to: number | string }) =>
    post<{ ok: boolean; msg: string; member_LimitAt?: number }>('admin-membership-order/editExpiry', params),
};

// 4 接送日历
export type PickupCalendarUpdateBookingParams = {
  _id: string;
  time: string;
  address_snapshot: { detail?: string; contact_phone?: string };
  remark?: string;
};

export const pickupCalendarApi = {
  getList: (params: {
    startDate?: string;
    endDate?: string;
    dogNameKeyword?: string;
    page?: number;
    pageSize?: number;
  }) =>
    list<unknown>('admin-pickup-calendar', params),
  updateBooking: (params: PickupCalendarUpdateBookingParams) =>
    post<{ ok?: boolean; msg?: string }>('admin-pickup-calendar/updateBooking', params as Record<string, unknown>),
};

// 4.5 预约日历（日托日历模式用）
export const appointmentApi = {
  getCalendar: (params: { startDate?: string; endDate?: string; appointment_status?: string }) =>
    post<{
      startDate: string;
      endDate: string;
      dates: string[];
      byDate: Record<string, string[]>;
      list: unknown[];
      total: number;
      enums?: { appointmentStatus?: { value: string; label: string }[] };
    }>('admin-appointment/getCalendar', params),
};

// 5 SKU（getList 参数：campus_id?, name?, category?, service_type?）
export const skuApi = {
  getList: (params: {
    campus_id?: string;
    name?: string;
    category?: string;
    service_type?: string;
    page?: number;
    pageSize?: number;
  }) => list<unknown>('admin-sku', params),
  getDetail: (params: { sku_id: string }) =>
    post<{
      sku: unknown;
      pricingRules: unknown[];
      serviceCategoryGroup?: unknown;
      enums?: Record<string, { value: string; label: string }[]>;
    }>('admin-sku/getDetail', params),
  updateSku: (params: {
    sku_id: string;
    sku?: { name?: string; status?: 0 | 1; tags?: string[]; remark?: string };
    pricing_rule_updates?: Array<
      | { rule_id: string; rules: Record<string, unknown>[] }
      | { pricing_type: string; day_type?: string; rules: Record<string, unknown>[] }
    >;
  }) =>
    post<{
      ok?: boolean;
      msg?: string;
      sku: unknown;
      pricingRules: unknown[];
      serviceCategoryGroup?: unknown;
      enums?: Record<string, { value: string; label: string }[]>;
    }>('admin-sku/updateSku', params as Record<string, unknown>),
};

// 6 SPU（getList 参数：name?, category?, serviceType?）
export const spuApi = {
  getList: (params: {
    name?: string;
    category?: string;
    serviceType?: string;
    page?: number;
    pageSize?: number;
  }) => list<unknown>('admin-spu', params),
  getDetail: (params: { spu_id: string }) =>
    post<{ spu: unknown; enums?: Record<string, unknown> }>('admin-spu/getDetail', params),
  editSpu: (params: {
    spu_id: string;
    name?: string;
    subtitle?: string;
    description?: string;
    amount?: number;
    purchase_rule_type?: 'PUBLIC' | 'MEMBER_ONLY' | 'NEW_USER_ONLY';
    status?: 0 | 1;
    weight_range_min?: number | null;
    weight_range_max?: number | null;
    package_items?: Array<{
      sku_id: string;
      quantity: number;
      display_label?: string;
      role?: string;
    }>;
    validity_days?: number;
    /** 预约规则类型：CONTINUOUS 连续使用；COUNT 或空 = 单次按次 */
    rule_type?: 'CONTINUOUS' | 'COUNT' | '' | null;
    /** rule_type=CONTINUOUS 时的连续天数 */
    duration?: number | null;
  }) =>
    post<{ ok: boolean; msg?: string; spu: unknown; enums?: Record<string, unknown> }>(
      'admin-spu/editSpu',
      params as Record<string, unknown>
    ),
  createSpu: (params: {
    name: string;
    amount: number;
    purchase_rule_type: 'PUBLIC' | 'MEMBER_ONLY' | 'NEW_USER_ONLY';
    status: 0 | 1;
    subtitle?: string;
    description?: string;
    weight_range_min?: number;
    weight_range_max?: number;
    skus?: unknown[];
    package_items?: Array<{
      sku_id: string;
      quantity: number;
      display_label?: string;
      role?: string;
    }>;
    validity_days?: number;
    /** 预约规则类型：CONTINUOUS 连续使用；COUNT 或空 = 单次按次 */
    rule_type?: 'CONTINUOUS' | 'COUNT' | '' | null;
    /** rule_type=CONTINUOUS 时的连续天数 */
    duration?: number;
  }) =>
    post<{ ok: boolean; spu_id?: string; spu?: unknown; enums?: Record<string, unknown> }>(
      'admin-spu/createSpu',
      params as Record<string, unknown>
    ),
};

/** 狗狗档案（admin-dogs） */
export const dogApi = {
  getList: (params: {
    name?: string;
    user_id?: string;
    mobile?: string;
    page?: number;
    pageSize?: number;
  }) => list<Record<string, unknown>>('admin-dogs', params),
  getDetail: (params: { dog_id: string }) =>
    post<{ dog: Record<string, unknown> }>('admin-dogs/getDetail', params),
  create: (params: Record<string, unknown>) =>
    post<{ ok: boolean; dog_id?: string }>('admin-dogs/create', params),
  update: (params: Record<string, unknown>) => post<{ ok: boolean }>('admin-dogs/update', params),
  remove: (params: { dog_id: string }) => post<{ ok: boolean }>('admin-dogs/remove', params),
  /** 与小程序 pets 目录一致的上传 */
  uploadPetAsset: (params: { file_name: string; file_base64: string }) =>
    post<{
      file_url: string;
      file_url_https: string;
      file_name?: string;
      folder_tag?: string;
    }>('admin-dogs/uploadPetAsset', params as Record<string, unknown>),
};

// 7 园区
export const campusApi = {
  getList: (params: { page?: number; pageSize?: number }) => list<Campus>('admin-campus', params),
  getDetail: (params: { campus_id: string }) =>
    post<{ campus: Campus; enums?: CampusListEnums }>('admin-campus/getDetail', params),
  getCalendar: (params: { campus_id?: string; startDate?: string; endDate?: string }) =>
    post<{
      list: CampusCalendar[];
      total: number;
      campus?: CampusSummary;
      enums?: CampusCalendarEnums;
    }>('admin-campus/getCalendar', params),
  createCampus: (params: {
    name: string;
    address: string;
    phone: string;
    status: 0 | 1;
    pick_time_rules: Array<Record<string, unknown>>;
    latitude?: string;
    longitude?: string;
  }) => post<{ campus: Campus; enums?: CampusListEnums }>('admin-campus/createCampus', params),
  updateCampus: (params: {
    campus_id: string;
    name?: string;
    address?: string;
    phone?: string;
    status?: 0 | 1;
    latitude?: string;
    longitude?: string;
  }) => post<{ campus: Campus }>('admin-campus/updateCampus', params),
  upsertCalendarDay: (params: {
    campus_id: string;
    date: string;
    status: string;
    type: string;
    reason?: string | null;
    allow_types?: string[] | null;
  }) => post<{ item: CampusCalendar }>('admin-campus/upsertCalendarDay', params),
  /** 二选一：`_id`；或 `campus_id` + `date`（YYYY-MM-DD） */
  deleteCalendarDay: (params: { _id?: string; campus_id?: string; date?: string }) =>
    post<{ ok: boolean; deleted_id?: string }>('admin-campus/deleteCalendarDay', params),
  getCampusLifeList: (params: { page?: number; pageSize?: number }) =>
    list<unknown>('admin-campus', { ...params, scope: 'campusLife' }),
  publishCampusLife: (params: {
    campus_id: string;
    title: string;
    content: string;
    assets?: Array<{ file_url: string; file_name?: string; folder_tag: 'campuslife' }>;
  }) => post<{ ok: boolean; post_id: string }>('admin-campus/publishCampusLife', params),
  updateCampusLife: (params: {
    post_id: string;
    campus_id?: string;
    title: string;
    content: string;
    assets?: Array<{ file_url: string; file_name?: string; folder_tag: 'campuslife' }>;
  }) => post<{ ok: boolean; post_id: string }>('admin-campus/updateCampusLife', params),
  uploadCampusLifeAsset: (params: {
    file_name: string;
    file_base64: string;
  }) =>
    post<{ file_url: string; file_name: string; folder_tag: 'campuslife' }>(
      'admin-campus/uploadCampusLifeAsset',
      params
    ),
};

// 8 优惠券（getList 参数：reservation_id?, name?, startDate?, endDate?）
export const couponApi = {
  getList: (params: {
    reservation_id?: string;
    name?: string;
    expiringInDays?: number;
    startDate?: string;
    endDate?: string;
    page?: number;
    pageSize?: number;
  }) => list<unknown>('admin-coupon', params),
  getDetail: (params: { reservation_id: string }) =>
    post<{
      reservation: unknown;
      entitlements: unknown[];
      entitlementLogs: unknown[];
    }>('admin-coupon/getDetail', params),
  editCoupon: (params: {
    reservation_id: string;
    status?: 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'USED';
    end_date?: string;
    entitlement_ops?: Array<{
      action: 'ADD' | 'REMOVE' | 'CONSUME';
      service_type?: 'DAYCARE' | 'BOARDING' | 'PICKUP';
      count?: number;
      display_label?: string;
      remark?: string;
      entitlement_id?: string;
      reason?: string;
    }>;
  }) =>
    post<{
      success: boolean;
      reservation_id: string;
      updated_fields?: string[];
      quotas?: Array<{
        service_type: string;
        display_label?: string;
        total_count: number;
        used_count: number;
      }>;
    }>('admin-coupon/editCoupon', params as Record<string, unknown>),
  issueFromAdmin: (params: {
    issue_type: 'GOLDEN_CLAW_MEMBERSHIP' | 'RESERVATION' | 'COUPON';
    user_id: string;
    dog_id?: string;
    start_date?: string;
    end_date?: string;
    issue_count?: number;
    /** 非4张时，每张券的生效日与截止日（YYYY-MM-DD），长度须等于 issue_count */
    issue_effective_dates?: Array<{ valid_from: string; valid_to: string }>;
    title?: string;
    service_type?: 'DAYCARE' | 'BOARDING' | 'PICKUP';
    quota_items?: Array<{ service_type: 'DAYCARE' | 'BOARDING' | 'PICKUP'; count: number }>;
    sku_quantities?: Record<string, number>;
    grant_mode?: 'CONTINUOUS' | 'COUNT';
  }) =>
    post<{ success: boolean; order_id: string }>('admin-coupon/issueFromAdmin', params as Record<string, unknown>),
  getIssueTargets: (params: { mobile?: string; user_id?: string }) =>
    post<{ user: unknown; dogs: unknown[] }>('admin-coupon/getIssueTargets', params as Record<string, unknown>),
};

/** 好物精选投票 good_vote_issue / good_vote_item（admin-good-vote） */
export const goodVoteAdminApi = {
  getList: (params: { page?: number; pageSize?: number; status?: number }) =>
    callAdminApi<{ list: Record<string, unknown>[]; total: number }>(
      'admin-good-vote',
      'getList',
      params as Record<string, unknown>
    ),
  getIssueDetail: (params: { issue_id: string }) =>
    callAdminApi<{ issue: Record<string, unknown>; item_count: number }>(
      'admin-good-vote',
      'getIssueDetail',
      params as Record<string, unknown>
    ),
  createIssue: (params: Record<string, unknown>) =>
    callAdminApi<{ ok: boolean; _id: string }>('admin-good-vote', 'createIssue', params),
  updateIssue: (params: Record<string, unknown>) =>
    callAdminApi<{ ok: boolean }>('admin-good-vote', 'updateIssue', params),
  removeIssue: (params: { _id: string }) =>
    callAdminApi<{ ok: boolean }>('admin-good-vote', 'removeIssue', params as Record<string, unknown>),
  listItems: (params: { issue_id: string }) =>
    callAdminApi<{ list: Record<string, unknown>[] }>('admin-good-vote', 'listItems', params as Record<string, unknown>),
  createItem: (params: Record<string, unknown>) =>
    callAdminApi<{ ok: boolean; _id: string }>('admin-good-vote', 'createItem', params),
  updateItem: (params: Record<string, unknown>) =>
    callAdminApi<{ ok: boolean }>('admin-good-vote', 'updateItem', params),
  removeItem: (params: { _id: string }) =>
    callAdminApi<{ ok: boolean }>('admin-good-vote', 'removeItem', params as Record<string, unknown>),
  uploadGoodVoteAsset: (params: { file_name: string; file_base64: string }) =>
    callAdminApi<{
      file_url: string;
      file_url_https?: string;
      file_name: string;
      folder_tag: string;
    }>('admin-good-vote', 'uploadGoodVoteAsset', params as Record<string, unknown>),
};

// 9 C 端用户（admin-users，super_admin / staff）
export const usersApi = {
  getList: (params: { nickname?: string; phone?: string; page?: number; pageSize?: number }) =>
    list<unknown>('admin-users', params),
  getDetail: (params: { user_id: string }) =>
    post<{ user: unknown; enums?: Record<string, Array<{ value: string; label: string }>> }>(
      'admin-users/getDetail',
      params
    ),
  editUser: (params: {
    user_id: string;
    avatar?: string;
    nickname?: string;
    phone?: string;
    address_updates?: Array<{
      id: string;
      name?: string;
      remark?: string;
      distance_km?: number;
      /** 覆盖该地址下各园区距离（与小程序 address.distance 结构一致） */
      distance?: Array<{
        kindergarten_id: string;
        kindergarten_name?: string;
        distance_km: number;
        calculated_at?: string | Date;
      }>;
    }>;
  }) => post<{ success: boolean; user_id: string }>('admin-users/editUser', params as Record<string, unknown>),
};

function unwrapListResponse<T>(raw: unknown): ListResponse<T> {
  if (!raw || typeof raw !== 'object') return { list: [], total: 0 };
  const o = raw as Record<string, unknown>;
  if (Array.isArray(o.list)) return { list: o.list as T[], total: Number(o.total) || 0 };
  const d = o.data as Record<string, unknown> | undefined;
  if (d && Array.isArray(d.list)) return { list: d.list as T[], total: Number(d.total) || 0 };
  return { list: [], total: 0 };
}

/** 管理员账号（admin-auth，仅 super_admin）— 与 FRONTEND-IMPLEMENTATION.md 一致 */
export const adminAccountApi = {
  listAdmins: async (params: { page?: number; pageSize?: number; username?: string }) => {
    const raw = await post<unknown>('admin-auth/listAdmins', {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      ...(params.username?.trim() ? { username: params.username.trim() } : {}),
    });
    return unwrapListResponse<AdminListItem>(raw);
  },
  createAdmin: (params: CreateAdminParams) =>
    post<unknown>('admin-auth/createAdmin', { ...params } as Record<string, unknown>),
  updateAdmin: (params: UpdateAdminParams) =>
    post<unknown>('admin-auth/updateAdmin', { ...params } as Record<string, unknown>),
};
