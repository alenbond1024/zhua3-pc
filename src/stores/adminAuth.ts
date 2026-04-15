/**
 * 后台管理员登录态 Store（持久化到 localStorage，与 FRONTEND-IMPLEMENTATION.md 一致）
 */
import { BASE } from '../services/api';
import type { AdminInfo, AdminLoginResult, AdminRefreshTokenResult, AdminRouteItem } from '../types/admin';

const KEY_ACCESS = 'admin_access_token';
const KEY_REFRESH = 'admin_refresh_token';
const KEY_INFO = 'admin_info';
const KEY_ROUTES = 'admin_routes';
const KEY_DEFAULT_PATH = 'admin_default_path';
const LOGIN_PATH = '#/login';

/** 接口 routes 为空时唯一允许的落地页（侧栏无菜单） */
export const NO_MENU_LANDING_PATH = '/no-permission';

interface AdminAuthState {
  accessToken: string;
  refreshToken: string;
  adminInfo: AdminInfo | null;
  routes: AdminRouteItem[];
  defaultPath: string;
  isLoggedIn: boolean;
  role: 'super_admin' | 'trainer' | 'staff' | null;
}

function normalizePathSeg(p: string): string {
  const x = (p.startsWith('/') ? p : `/${p}`).replace(/\/+$/, '') || '/';
  return x;
}

function pathMatchesRoutePrefix(pathname: string, menuPath: string): boolean {
  const p = normalizePathSeg(pathname);
  const b = normalizePathSeg(menuPath);
  if (p === b) return true;
  return p.startsWith(`${b}/`);
}

/**
 * 登录/恢复：defaultPath 须在 routes 内；routes 为空仅落地 NO_MENU_LANDING_PATH
 */
function resolveDefaultPath(apiOrStored: string | null | undefined, sortedRoutes: AdminRouteItem[]): string {
  let dp = (apiOrStored ?? '').trim();
  if (!dp.startsWith('/')) dp = '';
  if (dp === '/login') dp = '';

  if (sortedRoutes.length > 0) {
    if (dp && sortedRoutes.some((r) => pathMatchesRoutePrefix(dp, r.path))) {
      return normalizePathSeg(dp);
    }
    const first = sortedRoutes[0].path;
    return normalizePathSeg(first.startsWith('/') ? first : `/${first}`);
  }

  return NO_MENU_LANDING_PATH;
}

function loadFromStorage(): Partial<AdminAuthState> {
  try {
    const access = localStorage.getItem(KEY_ACCESS);
    const refresh = localStorage.getItem(KEY_REFRESH);
    const infoRaw = localStorage.getItem(KEY_INFO);
    const routesRaw = localStorage.getItem(KEY_ROUTES);
    const defaultPathStored = localStorage.getItem(KEY_DEFAULT_PATH);
    let adminInfo: AdminInfo | null = null;
    if (infoRaw) {
      const parsed = JSON.parse(infoRaw) as AdminInfo;
      // campus_ids 仅保留在会话内存，避免持久化权限范围残留。
      adminInfo = { ...parsed, campus_ids: [] };
    }
    let routes: AdminRouteItem[] = [];
    if (routesRaw) {
      const parsed = JSON.parse(routesRaw) as unknown;
      if (Array.isArray(parsed)) {
        routes = parsed.filter(
          (r): r is AdminRouteItem =>
            r && typeof r === 'object' && typeof (r as AdminRouteItem).path === 'string' && typeof (r as AdminRouteItem).title === 'string'
        );
        routes.sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999));
      }
    }
    const isLoggedIn = Boolean(access && adminInfo?.id);
    const role = adminInfo?.role ?? null;
    const defaultPath = resolveDefaultPath(defaultPathStored, routes);
    return {
      accessToken: access ?? '',
      refreshToken: refresh ?? '',
      adminInfo,
      routes,
      defaultPath,
      isLoggedIn,
      role,
    };
  } catch {
    return {};
  }
}

function persist(
  accessToken: string,
  refreshToken: string,
  adminInfo: AdminInfo | null,
  routes: AdminRouteItem[],
  defaultPath: string
) {
  const infoForStorage = adminInfo ? { ...adminInfo, campus_ids: [] } : null;
  if (accessToken) localStorage.setItem(KEY_ACCESS, accessToken);
  else localStorage.removeItem(KEY_ACCESS);
  if (refreshToken) localStorage.setItem(KEY_REFRESH, refreshToken);
  else localStorage.removeItem(KEY_REFRESH);
  if (infoForStorage) localStorage.setItem(KEY_INFO, JSON.stringify(infoForStorage));
  else localStorage.removeItem(KEY_INFO);
  if (routes.length > 0) localStorage.setItem(KEY_ROUTES, JSON.stringify(routes));
  else localStorage.removeItem(KEY_ROUTES);
  localStorage.setItem(KEY_DEFAULT_PATH, defaultPath);
}

function clearStorage() {
  localStorage.removeItem(KEY_ACCESS);
  localStorage.removeItem(KEY_REFRESH);
  localStorage.removeItem(KEY_INFO);
  localStorage.removeItem(KEY_ROUTES);
  localStorage.removeItem(KEY_DEFAULT_PATH);
}

const initialState: AdminAuthState = {
  accessToken: '',
  refreshToken: '',
  adminInfo: null,
  routes: [],
  defaultPath: NO_MENU_LANDING_PATH,
  isLoggedIn: false,
  role: null,
};

/**
 * 是否可访问：严格以接口下发的 routes 为准（前缀匹配子路径）；routes 为空仅允许 NO_MENU_LANDING_PATH
 */
export function canAccessPath(pathname: string): boolean {
  const p = normalizePathSeg(pathname.startsWith('/') ? pathname : `/${pathname}`);
  if (p === '/' || p === '') return true;
  const landing = normalizePathSeg(NO_MENU_LANDING_PATH);
  if (state.routes.length === 0) {
    return p === landing;
  }
  if (p === landing) return false;
  return state.routes.some((r) => pathMatchesRoutePrefix(pathname, r.path));
}

/** 首个可访问路由；无 routes 时为 NO_MENU_LANDING_PATH */
export function getFirstAccessiblePath(): string {
  const sorted = [...state.routes].sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999));
  if (sorted.length > 0) {
    const path = sorted[0].path;
    return path.startsWith('/') ? path : `/${path}`;
  }
  return NO_MENU_LANDING_PATH;
}

/** 登录后落地页 / 根路径重定向 */
export function getDefaultNavigatePath(): string {
  if (state.routes.length === 0) {
    return NO_MENU_LANDING_PATH;
  }
  const dp = state.defaultPath && state.defaultPath !== '/login' ? state.defaultPath : '';
  if (dp && canAccessPath(dp)) return normalizePathSeg(dp);
  return getFirstAccessiblePath();
}

let state: AdminAuthState = { ...initialState, ...loadFromStorage() };
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

/**
 * 始终以 localStorage 为准并回写内存，避免 DevTools/多标签改 token 后仍用旧 state
 */
function syncAccessTokenFromStorage(): string {
  try {
    const fromStore = localStorage.getItem(KEY_ACCESS) ?? '';
    if (fromStore !== state.accessToken) {
      state = {
        ...state,
        accessToken: fromStore,
        isLoggedIn: Boolean(fromStore && state.adminInfo?.id),
      };
      notify();
    }
    return fromStore;
  } catch {
    return state.accessToken;
  }
}

export function getAccessToken(): string {
  return syncAccessTokenFromStorage();
}

export function getCampusScopeIds(): string[] {
  const ids = state.adminInfo?.campus_ids;
  return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string' && id.trim() !== '') : [];
}

export function getAdminAuthState(): Readonly<AdminAuthState> {
  syncAccessTokenFromStorage();
  return state;
}

export function subscribeAdminAuth(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

async function request<T>(
  path: string,
  body: Record<string, unknown>,
  token?: string
): Promise<{ data?: T; errCode?: string; errMsg?: string; redirectTo?: string }> {
  const url = `${BASE.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as {
    data?: T;
    errCode?: string;
    errMsg?: string;
    redirectTo?: string;
  };
  return {
    data: data.data,
    errCode: data.errCode,
    errMsg: data.errMsg,
    redirectTo: data.redirectTo,
  };
}

/**
 * 登录：调用 admin-auth.login，写入 token 与 adminInfo 并持久化
 */
export async function login(params: { username: string; password: string }): Promise<void> {
  const result = await request<AdminLoginResult>('admin-auth/login', {
    username: params.username,
    password: params.password,
  });
  if (result.errCode != null && String(result.errCode) !== '0') {
    throw new Error(result.errMsg ?? String(result.errCode));
  }
  const data = result.data;
  if (!data?.accessToken || !data.adminInfo) {
    throw new Error('登录返回数据异常');
  }
  const routes = Array.isArray(data.routes) ? data.routes : [];
  const sortedRoutes = [...routes].sort(
    (a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999)
  );
  const defaultPath = resolveDefaultPath(data.defaultPath, sortedRoutes);
  state = {
    accessToken: data.accessToken,
    refreshToken: data.refreshToken ?? '',
    adminInfo: data.adminInfo,
    routes: sortedRoutes,
    defaultPath,
    isLoggedIn: true,
    role: data.adminInfo.role,
  };
  persist(state.accessToken, state.refreshToken, state.adminInfo, state.routes, state.defaultPath);
  notify();
}

/**
 * 退出：调用 admin-auth.logout，清空本地并跳转登录页
 */
export async function logout(): Promise<void> {
  const token = getAccessToken();
  if (token) {
    try {
      await request('admin-auth/logout', {}, token);
    } catch {
      // 忽略网络错误，本地仍清空
    }
  }
  state = { ...initialState };
  clearStorage();
  notify();
  window.location.hash = LOGIN_PATH;
}

/**
 * 用 refresh 换新 access，失败则清空并跳转登录
 */
export async function doRefreshToken(): Promise<boolean> {
  const refresh = state.refreshToken;
  if (!refresh) {
    state = { ...initialState };
    clearStorage();
    notify();
    window.location.hash = LOGIN_PATH;
    return false;
  }
  const result = await request<AdminRefreshTokenResult>('admin-auth/refreshToken', {
    refreshToken: refresh,
  });
  if (result.errCode != null && String(result.errCode) !== '0') {
    state = { ...initialState };
    clearStorage();
    notify();
    window.location.hash = LOGIN_PATH;
    return false;
  }
  const data = result.data;
  if (!data?.accessToken) {
    state = { ...initialState };
    clearStorage();
    notify();
    window.location.hash = LOGIN_PATH;
    return false;
  }
  state = {
    ...state,
    accessToken: data.accessToken,
    adminInfo: data.adminInfo
      ? { ...data.adminInfo, campus_ids: Array.isArray(data.adminInfo.campus_ids) ? data.adminInfo.campus_ids : [] }
      : state.adminInfo,
  };
  persist(state.accessToken, state.refreshToken, state.adminInfo, state.routes, state.defaultPath);
  notify();
  return true;
}

export const adminAuthStore = {
  get accessToken() {
    return syncAccessTokenFromStorage();
  },
  get refreshToken() {
    return state.refreshToken;
  },
  get adminInfo() {
    return state.adminInfo;
  },
  get routes() {
    return state.routes;
  },
  get defaultPath() {
    return state.defaultPath;
  },
  get isLoggedIn() {
    return state.isLoggedIn;
  },
  get role() {
    return state.role;
  },
  login,
  logout,
  doRefreshToken,
  getAccessToken,
  getAdminAuthState,
  getDefaultNavigatePath,
  getFirstAccessiblePath,
  canAccessPath,
  subscribeAdminAuth,
};
