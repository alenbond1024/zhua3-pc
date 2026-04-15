/**
 * 后台可配置页面（与路由 path、登录接口 routes[].title/sort_order 对齐，用于管理员「可访问页面」多选）
 */
import type { AdminRouteItem } from '../types/admin';

/** 与后端 RBAC 菜单一致；未在下发列表中的历史 path 可排在后面以便兼容旧数据 */
export const ADMIN_MENU_REGISTRY: AdminRouteItem[] = [
  { path: '/daycare-order', title: '日托&套餐订单', sort_order: 10 },
  { path: '/training-order', title: '训犬订单', sort_order: 12 },
  { path: '/membership-order', title: '会员订单', sort_order: 14 },
  /** 第四项侧栏：在「接送日历」之上（sort_order 介于 14 与 16） */
  { path: '/dogs', title: '狗狗档案', sort_order: 15 },
  { path: '/pickup-calendar', title: '接送日历', sort_order: 16 },
  { path: '/sku', title: 'SKU', sort_order: 18 },
  { path: '/spu', title: 'SPU', sort_order: 20 },
  { path: '/coupon', title: '优惠券管理', sort_order: 22 },
  { path: '/good-vote', title: '好物精选投票', sort_order: 22.5 },
  { path: '/campus-life', title: '园区动态', sort_order: 23 },
  { path: '/dog-daily-record', title: '狗狗每日记录', sort_order: 24 },
  { path: '/users', title: '用户管理', sort_order: 25 },
  { path: '/campus', title: '园区管理', sort_order: 26 },
  { path: '/admins', title: '后台账号管理', sort_order: 28 },
];

export const ADMIN_MENU_SELECT_OPTIONS = ADMIN_MENU_REGISTRY.map((r) => ({
  value: r.path,
  label: r.title,
}));

/** 多选搜索：匹配菜单名称或 path 片段（便于输入 /sku、daycare 等） */
export function adminMenuSelectFilterOption(
  input: string,
  option?: { label?: unknown; value?: string | number }
): boolean {
  const q = input.trim().toLowerCase();
  if (!q) return true;
  const label = String(option?.label ?? '');
  const value = String(option?.value ?? '');
  return label.toLowerCase().includes(q) || value.toLowerCase().includes(q);
}

/** 按 path 列表还原为带 sort_order 的 routes（提交接口用） */
export function pathsToRouteItems(paths: string[]): AdminRouteItem[] {
  const set = new Set(paths);
  return ADMIN_MENU_REGISTRY.filter((r) => set.has(r.path)).map((r) => ({
    path: r.path,
    title: r.title,
    sort_order: r.sort_order,
  }));
}
