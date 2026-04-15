/**
 * 统一 fetch 封装：POST JSON、base URL、errCode/errMsg 转错误态，供 TanStack Query 使用
 * 鉴权：自动带 Authorization: Bearer token；TOKEN_EXPIRED 时静默刷新并重试一次
 * 云函数错误：兼容 errOrigin/errDetail 内嵌 JSON 的 message；管理员令牌失效时 notification + 登出
 */
import { notification } from 'antd';
import { getAccessToken, doRefreshToken, getCampusScopeIds, logout } from '../stores/adminAuth';

/** 正式运营台域名：页面在此域名下请求生产网关 */
const PLATFORM_ADMIN_HOST = 'platform.zhua3.net';

/** 与线上一致的生产网关 */
const PRODUCTION_ADMIN_API_BASE = 'https://env-00jy62kupm3i.dev-hz.cloudbasefunction.cn';

/** 非正式线上域名默认联调网关 */
const NON_PLATFORM_ADMIN_API_BASE = 'https://env-00jy62rgvyqp.api-hz.cloudbasefunction.cn';

/**
 * 测试 Cloud 环境（rgvyqp）的 dev-hz 网关：本地开发、以及静态托管域名里带该 env id 时走这里
 *（例如 env-00jy62rgvyqp-static.normal.cloudstatic.cn）
 */
const TEST_ENV_DEV_ADMIN_API_BASE = 'https://env-00jy62rgvyqp.dev-hz.cloudbasefunction.cn';

/** 生产环境 id 出现在 hostname 中时（如 *.kupm3i*.cloudstatic.cn），优先对接生产网关，避免测试构建变量写死生产却仍指向测试 */
const PROD_ENV_HOST_MARKER = '00jy62kupm3i';

/** 测试环境 id 出现在 hostname 中时，强制对接测试网关（覆盖构建期 VITE_ADMIN_API_BASE 误设为生产） */
const TEST_ENV_HOST_MARKER = '00jy62rgvyqp';

function isLocalDevHost(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
}

function resolveAdminApiBase(): string {
  if (typeof window !== 'undefined') {
    const h = window.location.hostname;
    if (h === PLATFORM_ADMIN_HOST) {
      return PRODUCTION_ADMIN_API_BASE;
    }
    if (h.includes(TEST_ENV_HOST_MARKER)) {
      return TEST_ENV_DEV_ADMIN_API_BASE;
    }
    if (h.includes(PROD_ENV_HOST_MARKER)) {
      return PRODUCTION_ADMIN_API_BASE;
    }
  }

  const fromEnv = (import.meta.env.VITE_ADMIN_API_BASE as string | undefined)?.trim();
  if (fromEnv) return fromEnv;

  if (typeof window !== 'undefined') {
    if (isLocalDevHost(window.location.hostname)) {
      return TEST_ENV_DEV_ADMIN_API_BASE;
    }
    return NON_PLATFORM_ADMIN_API_BASE;
  }
  // 构建期 / 无 window（如部分测试环境）：与历史默认一致
  return PRODUCTION_ADMIN_API_BASE;
}

const resolvedBase = resolveAdminApiBase();
export const BASE = resolvedBase;

let devBaseLogged = false;
if (import.meta.env.DEV && typeof window !== 'undefined') {
  const fromEnv = (import.meta.env.VITE_ADMIN_API_BASE as string | undefined)?.trim();
  const h = window.location.hostname;
  if (fromEnv && fromEnv !== PRODUCTION_ADMIN_API_BASE && !h.includes(TEST_ENV_HOST_MARKER) && !h.includes(PROD_ENV_HOST_MARKER)) {
    if (!devBaseLogged) {
      devBaseLogged = true;
      console.info('[admin-api] VITE_ADMIN_API_BASE 覆盖:', fromEnv);
    }
  } else if (h.includes(TEST_ENV_HOST_MARKER) && resolvedBase === TEST_ENV_DEV_ADMIN_API_BASE) {
    if (!devBaseLogged) {
      devBaseLogged = true;
      console.info('[admin-api] 当前 hostname 含测试 env，使用 dev-hz 测试网关:', resolvedBase);
    }
  } else if (!fromEnv && isLocalDevHost(h) && resolvedBase === TEST_ENV_DEV_ADMIN_API_BASE) {
    if (!devBaseLogged) {
      devBaseLogged = true;
      console.info('[admin-api] 当前本地开发域名，使用 dev-hz 网关:', resolvedBase);
    }
  } else if (!fromEnv && h !== PLATFORM_ADMIN_HOST && resolvedBase === NON_PLATFORM_ADMIN_API_BASE) {
    if (!devBaseLogged) {
      devBaseLogged = true;
      console.info('[admin-api] 当前非正式域名，使用联调网关:', resolvedBase);
    }
  }
}

export interface ApiError {
  errCode: string;
  errMsg: string;
  redirectTo?: string;
  /** 云函数嵌套错误 JSON 字符串，优先解析其中的 message */
  errOrigin?: string;
  errDetail?: string;
}

/** 去掉 error: 前缀与 stack 栈信息，便于展示 */
function normalizeInnerCloudMessage(raw: string): string {
  let s = raw.replace(/^error:\s*/i, '').trim();
  const stackIdx = s.search(/\.\s*stack\s*:/i);
  if (stackIdx >= 0) s = s.slice(0, stackIdx).trim();
  const nl = s.indexOf('\n');
  if (nl >= 0) s = s.slice(0, nl).trim();
  return s || raw;
}

function parseMessageFromErrOrigin(errOrigin: string | undefined): string | null {
  if (!errOrigin || typeof errOrigin !== 'string') return null;
  try {
    const o = JSON.parse(errOrigin) as { message?: string };
    if (o?.message && typeof o.message === 'string') {
      return normalizeInnerCloudMessage(o.message);
    }
  } catch {
    /* ignore */
  }
  return null;
}

function parseMessageFromErrDetail(errDetail: string | undefined): string | null {
  if (!errDetail || typeof errDetail !== 'string') return null;
  const marker = 'Please Check Function Code: ';
  const i = errDetail.indexOf(marker);
  if (i >= 0) {
    const jsonPart = errDetail.slice(i + marker.length).trim();
    try {
      const o = JSON.parse(jsonPart) as { message?: string };
      if (o?.message && typeof o.message === 'string') {
        return normalizeInnerCloudMessage(o.message);
      }
    } catch {
      /* ignore */
    }
  }
  const brace = errDetail.indexOf('{"code"');
  if (brace >= 0) {
    try {
      const o = JSON.parse(errDetail.slice(brace)) as { message?: string };
      if (o?.message && typeof o.message === 'string') {
        return normalizeInnerCloudMessage(o.message);
      }
    } catch {
      /* ignore */
    }
  }
  return null;
}

/**
 * 解析可展示错误文案：优先 errOrigin.message，其次 errDetail 内嵌 JSON，最后 errMsg
 */
export function resolveCloudApiErrorMessage(data: ApiError): string {
  const fromOrigin = parseMessageFromErrOrigin(data.errOrigin);
  if (fromOrigin) return fromOrigin;
  const fromDetail = parseMessageFromErrDetail(data.errDetail);
  if (fromDetail) return fromDetail;
  return data.errMsg ?? data.errCode ?? '请求失败';
}

function isAdminSessionInvalidMessage(text: string): boolean {
  if (!text) return false;
  if (text.includes('无效的管理员令牌')) return true;
  if (text.includes('管理员令牌') && text.includes('重新登录')) return true;
  return false;
}

/** 管理员令牌在云函数侧失效时抛出，便于 mutation onError 中跳过重复的 message.error */
export const ADMIN_SESSION_INVALID_ERROR_NAME = 'AdminSessionInvalid';

function shouldInjectCampusScope(path: string): boolean {
  if (!path.startsWith('admin-')) return false;
  return !(
    path.startsWith('admin-auth/login') ||
    path.startsWith('admin-auth/refreshToken') ||
    path.startsWith('admin-auth/logout')
  );
}

async function throwResolvedApiError(data: ApiError): Promise<never> {
  const display = resolveCloudApiErrorMessage(data);
  if (isAdminSessionInvalidMessage(display)) {
    notification.warning({
      key: 'admin-session-invalid',
      message: '登录已过期',
      description: display,
      duration: 4.5,
    });
    await logout();
    const err = new Error(display);
    err.name = ADMIN_SESSION_INVALID_ERROR_NAME;
    throw err;
  }
  throw new Error(display);
}

async function postImpl<T = unknown>(
  path: string,
  body: Record<string, unknown>,
  isRetry = false
): Promise<T> {
  const url = `${BASE.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
  const token = getAccessToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
    headers['x-token'] = token;
  }
  const payload = token ? ({ ...body, _token: token } as Record<string, unknown>) : { ...body };
  if (shouldInjectCampusScope(path) && payload.campus_ids == null) {
    const campusIds = getCampusScopeIds();
    if (campusIds.length > 0) {
      payload.campus_ids = campusIds;
    }
  }

  const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(payload) });
  const data = (await res.json().catch(() => ({}))) as T & ApiError & { redirectTo?: string };
  const errCode = data && typeof data === 'object' && 'errCode' in data ? String((data as ApiError).errCode) : '';

  if (errCode === 'TOKEN_EXPIRED' && !isRetry) {
    const ok = await doRefreshToken();
    if (ok) return postImpl<T>(path, body, true);
  }
  if (errCode === 'TOKEN_MISSING' || errCode === 'TOKEN_INVALID') {
    await logout();
    throw new Error((data as ApiError).errMsg ?? errCode);
  }
  if (errCode === 'PERMISSION_DENIED') {
    const redirectTo = (data as ApiError & { redirectTo?: string }).redirectTo;
    if (redirectTo) {
      const normalized = redirectTo.replace(/^#/, '').replace(/^\/*/, '');
      if (normalized === 'login') {
        await logout();
      } else {
        const p = redirectTo.startsWith('/') ? redirectTo : '/' + normalized;
        window.location.hash = '#' + p;
      }
    }
    throw new Error((data as ApiError).errMsg ?? '权限不足');
  }

  if (!res.ok) {
    const payload: ApiError = {
      ...(data as ApiError),
      errCode: String((data as ApiError).errCode ?? 'HTTP_ERROR'),
      errMsg: (data as ApiError).errMsg ?? `请求失败: ${res.status}`,
    };
    return throwResolvedApiError(payload);
  }
  if (data && typeof data === 'object' && 'errCode' in data && errCode && errCode !== '0') {
    return throwResolvedApiError(data as ApiError);
  }
  return data as T;
}

export async function post<T = unknown>(
  path: string,
  body: Record<string, unknown>
): Promise<T> {
  return postImpl<T>(path, body);
}
