/**
 * 后台 RBAC 相关类型（与 FRONTEND-IMPLEMENTATION.md / 022-admin-rbac-auth 一致）
 */

export type AdminRole = 'super_admin' | 'trainer' | 'staff';

export interface AdminInfo {
  id: string;
  username: string;
  name: string;
  role: AdminRole;
  campus_ids: string[];
}

export interface AdminLoginParams {
  username: string;
  password: string;
}

/** 登录返回的菜单项（来自 admin_routes，按 sort_order 排序） */
export interface AdminRouteItem {
  path: string;
  title: string;
  sort_order?: number;
}

export interface AdminLoginResult {
  accessToken: string;
  refreshToken: string;
  expireAt: number;
  adminInfo: AdminInfo;
  /** 侧栏菜单 */
  routes?: AdminRouteItem[];
  /** 默认首页（sort_order 最小的一条 path） */
  defaultPath?: string;
}

export interface AdminRefreshTokenResult {
  accessToken: string;
  expireAt: number;
  /** 部分后端实现可能在 refresh 时回传最新 adminInfo（含 campus_ids） */
  adminInfo?: AdminInfo;
  routes?: AdminRouteItem[];
  defaultPath?: string;
}

export interface AdminApiError {
  errCode: string;
  errMsg: string;
  redirectTo?: string;
}

// 账号管理（超管）
export interface CreateAdminParams {
  username: string;
  password: string;
  name: string;
  role: AdminRole;
  campus_ids?: string[];
  /** 不传则后端按角色默认；传空数组表示无任何菜单 */
  routes?: AdminRouteItem[];
}

/** 与云对象 admin-auth updateAdmin 一致：id、status(0 正常 / 1 禁用) */
export interface UpdateAdminParams {
  id: string;
  name?: string;
  password?: string;
  role?: AdminRole;
  campus_ids?: string[];
  status?: 0 | 1;
  routes?: AdminRouteItem[];
}

export interface AdminListItem {
  _id: string;
  username: string;
  name: string;
  role: AdminRole;
  campus_ids?: string[];
  /** 后端 status：0 正常，1 禁用 */
  status?: number;
  /** 兼容旧字段 */
  disabled?: boolean;
  created_at?: string;
  /** 可访问路由（列表接口返回） */
  routes?: AdminRouteItem[];
}
