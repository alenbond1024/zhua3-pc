import dayjs from 'dayjs';
import type { ReactNode } from 'react';

/** SKU 文档字段 → 中文 */
export const SKU_FIELD_LABELS: Record<string, string> = {
  _id: 'SKU 编号',
  campus_id: '园区编号',
  name: '名称',
  service_type: '服务类型',
  service_type_desc: '服务类型说明',
  pricing_type: '定价类型',
  pricing_type_desc: '定价类型说明',
  status: '状态',
  status_desc: '状态说明',
  tags: '标签',
  remark: '备注',
  spu_id: 'SPU 编号',
  image: '图片',
  created_at: '创建时间',
  updated_at: '更新时间',
  create_time: '创建时间',
  update_time: '更新时间',
};

/** rules 数组内每条（阶梯/距离等） */
export const PRICING_TIER_LABELS: Record<string, string> = {
  price: '价格',
  min: '下限',
  max: '上限',
  free_km: '免费公里数',
  price_per_km: '每公里价格(超出免费公里数/单位元)',
};

const TIMESTAMP_KEY = /(^|_)(at|time)$|_date$|^timestamp$/i;

function isNumericTimestamp(v: unknown): boolean {
  if (typeof v === 'number' && Number.isFinite(v)) {
    return v > 1e11 || (v > 1e9 && v < 1e11);
  }
  if (typeof v === 'string' && /^\d{10,13}$/.test(v.trim())) return true;
  return false;
}

function isIsoDateString(v: unknown): boolean {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v.trim());
}

function formatToYyyymmdd(v: unknown): string {
  if (v == null) return '';
  if (isIsoDateString(v)) {
    const d = dayjs(String(v).trim());
    return d.isValid() ? d.format('YYYYMMDD') : String(v);
  }
  let ms: number;
  if (typeof v === 'number') {
    ms = v > 1e12 ? v : v * 1000;
  } else {
    const n = Number(String(v).trim());
    ms = String(v).length <= 10 ? n * 1000 : n;
  }
  if (!Number.isFinite(ms)) return String(v);
  return dayjs(ms).format('YYYYMMDD');
}

function shouldFormatAsDate(key: string, v: unknown): boolean {
  if (!TIMESTAMP_KEY.test(key)) return false;
  if (isIsoDateString(v)) return true;
  return isNumericTimestamp(v);
}

/** 金额类字段展示为「元」 */
const PRICE_KEYS = new Set(['price', 'price_per_km']);

function formatPrimitiveForDisplay(key: string, v: unknown): ReactNode {
  if (shouldFormatAsDate(key, v)) return formatToYyyymmdd(v);
  if (typeof v === 'number' && PRICE_KEYS.has(key)) {
    return `${(v / 100).toFixed(2)} 元`;
  }
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
    return String(v);
  }
  return String(v);
}

export type DescriptionItem = { key: string; value: ReactNode };

/**
 * 将扁平对象转为带中文 label 的展示项（跳过嵌套对象，数组单独处理）
 */
export function recordToLabeledItems(
  obj: Record<string, unknown> | null | undefined,
  labelMap: Record<string, string>,
  options?: { skipKeys?: Set<string> }
): DescriptionItem[] {
  if (!obj || typeof obj !== 'object') return [];
  const skip = options?.skipKeys ?? new Set(['rules']);
  const entries = Object.entries(obj).filter(([k, v]) => {
    if (skip.has(k)) return false;
    if (v === undefined || v === null) return false;
    if (typeof v === 'object') return false;
    return true;
  });
  return entries.map(([k, v]) => ({
    key: labelMap[k] ?? k,
    value: formatPrimitiveForDisplay(k, v),
  }));
}

/** 标签数组 → 单行文案 */
export function formatTagsValue(v: unknown): ReactNode {
  if (!Array.isArray(v)) return formatPrimitiveForDisplay('tags', v);
  return v.map((x) => String(x)).join('、') || '—';
}

export function skuRecordToDescriptionItems(sku: Record<string, unknown> | null | undefined): DescriptionItem[] {
  if (!sku || typeof sku !== 'object') return [];
  const base = recordToLabeledItems(sku, SKU_FIELD_LABELS, {
    skipKeys: new Set(['rules', 'tags', 'campus_id']),
  });
  if ('tags' in sku && sku.tags !== undefined && sku.tags !== null) {
    base.push({ key: SKU_FIELD_LABELS.tags ?? '标签', value: formatTagsValue(sku.tags) });
  }
  return base;
}

/**
 * 定价规则 rules[] 单档内的字段（配合外层「档位 N」标题，纵向一条一条展示）
 */
export function pricingTierFieldItems(
  tier: Record<string, unknown>,
  rulePricingType?: string
): DescriptionItem[] {
  const type = String(rulePricingType ?? '').toUpperCase();
  const keys = Object.keys(tier).filter((k) => {
    if (tier[k] === undefined || tier[k] === null) return false;
    if (type === 'FLAT' && (k === 'min' || k === 'max')) return false;
    return true;
  });
  const labelForKey = (k: string) => {
    if (type === 'WEIGHT' && k === 'min') return '下限体重（kg）';
    if (type === 'WEIGHT' && k === 'max') return '上限体重（kg）';
    if (k === 'price') return '价格';
    if (k === 'price_per_km')
      return type === 'DISTANCE'
        ? '每公里价格(超出免费公里数/单位元)'
        : (PRICING_TIER_LABELS.price_per_km ?? '每公里价格');
    return PRICING_TIER_LABELS[k] ?? k;
  };
  return keys.map((k) => ({
    key: labelForKey(k),
    value: formatPrimitiveForDisplay(k, tier[k]),
  }));
}

/** 训犬类 serviceCategoryGroup 中单条 */
export const SERVICE_CATEGORY_LABELS: Record<string, string> = {
  _id: '分类编号',
  name: '分类名称',
  code: '分类编码',
  status: '状态',
  sort: '排序',
};
