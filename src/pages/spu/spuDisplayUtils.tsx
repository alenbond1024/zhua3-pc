import dayjs from 'dayjs';
import type { ReactNode } from 'react';
import { formatTagsValue, type DescriptionItem } from '../sku/skuDisplayUtils';

/** SPU 顶层字段 → 中文 */
export const SPU_FIELD_LABELS: Record<string, string> = {
  _id: 'SPU 编号',
  code: '编码',
  name: '名称',
  subtitle: '副标题',
  description: '描述',
  status: '状态',
  amount: '金额',
  serviceType: '服务类型',
  serviceType_desc: '服务类型说明',
  purchase_rule_type_desc: '购买规则说明',
  rule_type: '规则类型',
  duration: '持续天数',
  created_at: '创建时间',
  updated_at: '更新时间',
  tags: '标签',
};

const MEMBER_LEVEL_LABELS: Record<string, string> = {
  GOLD_PAW: '金爪',
};

const PURCHASE_RULE_TYPE_LABELS: Record<string, string> = {
  PUBLIC: '公开',
  MEMBER_ONLY: '仅会员',
};

const VALIDITY_TYPE_LABELS: Record<string, string> = {
  RELATIVE_DAYS: '相对天数',
  RELATIVE: '相对有效期',
};

const SKU_LINE_LABELS: Record<string, string> = {
  sku_id: 'SKU 编号',
  role: '角色',
  quantity: '数量',
  display_label: '展示文案',
};

const BASE_ORDER = [
  'code',
  'name',
  'subtitle',
  'description',
  'status',
  'amount',
  'serviceType',
  'serviceType_desc',
  'purchase_rule_type_desc',
  'rule_type',
  'duration',
  'tags',
  'created_at',
  'updated_at',
  '_id',
] as const;

function formatMemberLevel(v: unknown): string {
  if (v == null || v === '') return '';
  const s = String(v);
  return MEMBER_LEVEL_LABELS[s] ?? s;
}

export function formatSpuDateTime(v: unknown): string {
  if (v == null) return '—';
  const n = typeof v === 'number' ? v : Number(String(v).trim());
  if (!Number.isFinite(n)) return '—';
  const ms = n > 1e12 ? n : n * 1000;
  return dayjs(ms).format('YYYY-MM-DD HH:mm');
}

/** 列表「体重范围」列（kg） */
export function formatWeightRangeForList(record: Record<string, unknown>): string {
  const wr = record.weightRange as Record<string, unknown> | undefined;
  if (!wr || typeof wr !== 'object') return '—';
  const min = wr.min;
  const max = wr.max;
  if (min == null && max == null) return '—';
  const a = min != null && min !== '' ? String(min) : '—';
  const b = max != null && max !== '' ? String(max) : '—';
  return `${a} ~ ${b}`;
}

/** 列表「购买规则」列 */
export function formatPurchaseRuleForList(record: Record<string, unknown>): string {
  const desc = record.purchase_rule_type_desc;
  const pr = record.purchase_rule as Record<string, unknown> | undefined;
  const typeRaw = pr?.type != null ? String(pr.type) : '';
  const memberLevel = pr?.member_level;

  let base: string;
  if (typeof desc === 'string' && desc.trim()) {
    base = desc.trim();
  } else if (typeRaw === 'PUBLIC') {
    base = '公开';
  } else if (typeRaw === 'MEMBER_ONLY') {
    base = '仅会员';
  } else if (typeRaw) {
    base = typeRaw;
  } else {
    base = '—';
  }

  if (memberLevel != null && String(memberLevel) !== '') {
    const ml = formatMemberLevel(memberLevel);
    if (ml && !base.includes(ml)) {
      base = `${base}（${ml}）`;
    }
  }
  return base;
}

function formatBenefitSummary(v: unknown): ReactNode {
  if (v == null) return '—';
  if (Array.isArray(v)) {
    if (v.length === 0) return '—';
    const lines = v.map((item) => {
      if (typeof item === 'string') return item;
      if (item && typeof item === 'object') {
        const o = item as Record<string, unknown>;
        const label = o.label != null ? String(o.label) : '';
        const detail = o.detail != null ? String(o.detail) : '';
        const typ = o.type != null ? String(o.type) : '';
        const parts = [typ && `类型：${typ}`, label, detail].filter(Boolean);
        return parts.join(' · ') || JSON.stringify(o);
      }
      return String(item);
    });
    return <span style={{ whiteSpace: 'pre-wrap' }}>{lines.join('\n')}</span>;
  }
  return String(v);
}

function purchaseRuleDetailItems(pr: Record<string, unknown> | undefined): DescriptionItem[] {
  if (!pr || typeof pr !== 'object') return [];
  const items: DescriptionItem[] = [];
  if (pr.type != null) {
    const t = String(pr.type);
    items.push({
      key: '规则类型',
      value: PURCHASE_RULE_TYPE_LABELS[t] ?? t,
    });
  }
  if (pr.member_level != null && String(pr.member_level) !== '') {
    items.push({
      key: '会员等级',
      value: formatMemberLevel(pr.member_level),
    });
  }
  return items;
}

function validityDetailItems(v: Record<string, unknown> | undefined): DescriptionItem[] {
  if (!v || typeof v !== 'object') return [];
  const items: DescriptionItem[] = [];
  if (v.type != null) {
    const t = String(v.type);
    items.push({
      key: '有效期类型',
      value: VALIDITY_TYPE_LABELS[t] ?? t,
    });
  }
  if (v.days != null) {
    items.push({ key: '有效天数', value: String(v.days) });
  }
  if (v.description != null && String(v.description).trim() !== '') {
    items.push({ key: '说明', value: String(v.description) });
  }
  return items;
}

function skusToText(skus: unknown): ReactNode {
  if (!Array.isArray(skus) || skus.length === 0) return '—';
  return (
    <>
      {skus.map((row, i) => {
        if (!row || typeof row !== 'object') return null;
        const o = row as Record<string, unknown>;
        const parts = Object.entries(o)
          .filter(([, val]) => val !== undefined && val !== null)
          .map(([k, val]) => `${SKU_LINE_LABELS[k] ?? k}：${String(val)}`);
        return (
          <div key={i} style={{ marginBottom: i < skus.length - 1 ? 8 : 0 }}>
            {parts.join('；')}
          </div>
        );
      })}
    </>
  );
}

function formatScalarValue(key: string, v: unknown): ReactNode {
  if (key === 'created_at' || key === 'updated_at') return formatSpuDateTime(v);
  if (key === 'tags') return formatTagsValue(v);
  if (key === 'amount') {
    if (v == null || v === '') return '—';
    const n = Number(v);
    if (Number.isNaN(n)) return String(v);
    return `${(n / 100).toFixed(2)} 元`;
  }
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return String(v);
  return String(v);
}

function spuBaseItems(spu: Record<string, unknown>): DescriptionItem[] {
  const skip = new Set([
    'purchase_rule',
    'validity',
    'skus',
    'benefit_summary',
    'weightRange',
    'tags',
  ]);
  const keys = Object.keys(spu).filter((k) => {
    if (skip.has(k)) return false;
    const v = spu[k];
    if (v === undefined || v === null) return false;
    if (typeof v === 'object') return false;
    return true;
  });
  const ordered = [
    ...BASE_ORDER.filter((k) => keys.includes(k)),
    ...keys.filter((k) => !BASE_ORDER.includes(k as (typeof BASE_ORDER)[number])),
  ];
  const items: DescriptionItem[] = ordered.map((k) => ({
    key: SPU_FIELD_LABELS[k] ?? k,
    value: formatScalarValue(k, spu[k]),
  }));
  if (spu.tags !== undefined && spu.tags !== null) {
    items.push({ key: '标签', value: formatTagsValue(spu.tags) });
  }
  return items;
}

/**
 * SPU 详情：中文标签 + 嵌套块
 */
export function spuToDescriptionSections(spu: Record<string, unknown>): {
  base: DescriptionItem[];
  purchaseRule: DescriptionItem[];
  validity: DescriptionItem[];
  skus: DescriptionItem[];
  benefitSummary: DescriptionItem[];
} {
  const base = spuBaseItems(spu);

  const wr = spu.weightRange as Record<string, unknown> | undefined;
  if (wr && typeof wr === 'object') {
    const min = wr.min;
    const max = wr.max;
    if (min != null || max != null) {
      base.push({
        key: '体重范围（kg）',
        value: `${min ?? '—'} ~ ${max ?? '—'}`,
      });
    }
  }

  const purchaseRule = purchaseRuleDetailItems(
    spu.purchase_rule as Record<string, unknown> | undefined
  );

  const validity = validityDetailItems(spu.validity as Record<string, unknown> | undefined);

  const skus: DescriptionItem[] = [{ key: 'SKU 组成', value: skusToText(spu.skus) }];

  const benefitSummary: DescriptionItem[] = [
    { key: '权益摘要', value: formatBenefitSummary(spu.benefit_summary) },
  ];

  return { base, purchaseRule, validity, skus, benefitSummary };
}
