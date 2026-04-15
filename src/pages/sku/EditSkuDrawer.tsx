import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Button,
  Card,
  Divider,
  Drawer,
  Flex,
  Form,
  Input,
  InputNumber,
  Select,
  Space,
  Spin,
  Tag,
  Typography,
  message,
  theme,
} from 'antd';
import { skuApi } from '../../services/adminApi';
import { useIsMobile } from '../../hooks/useIsMobile';

type PricingRuleRow = {
  price_yuan?: number;
  free_km?: number;
  price_per_km_yuan?: number;
  min?: number;
  max?: number;
};

type PricingRuleFormBlock = {
  _id: string;
  pricing_type: string;
  pricing_type_desc?: string;
  /** 与接口 day_type 一致；服务端规则在载入时写入，新增规则可编辑 */
  day_type?: string;
  rules: PricingRuleRow[];
};

export interface SkuDetailPayload {
  sku: Record<string, unknown>;
  pricingRules: Record<string, unknown>[];
  enums?: Record<string, { value: string; label: string }[]>;
}

interface EditSkuDrawerProps {
  open: boolean;
  skuId: string | null;
  onClose: () => void;
  onSuccess?: () => void;
}

const EDITABLE_PRICING_TYPES = new Set(['FLAT', 'WEIGHT', 'DISTANCE']);
const FILTERED_PRICING_TYPES = new Set(['TIER', 'TIME']);

function emptyPricingRulesAlert(sku: Record<string, unknown>): {
  type: 'info' | 'warning';
  message: string;
  description: ReactNode;
} {
  const t = String(sku.pricing_type ?? '').toUpperCase();
  const desc = sku.pricing_type_desc != null ? String(sku.pricing_type_desc).trim() : '';
  const typeLabel = desc || t || '未标注';

  if (FILTERED_PRICING_TYPES.has(t)) {
    return {
      type: 'info',
      message: '当前无可在线编辑的定价规则',
      description:
        '按接口约定：阶梯价（TIER）、时段价（TIME）不会下发到本页，也不能通过「更新 SKU」修改。若需在此改价，请在后端将计费改为一口价、按体重或按距离等可下发类型。',
    };
  }

  if (EDITABLE_PRICING_TYPES.has(t)) {
    return {
      type: 'warning',
      message: '接口未返回任何定价规则（与 SKU 上的计费类型不一致）',
      description: (
        <>
          SKU 文档上计费类型为「{typeLabel}」（<code>{t}</code>），属于可编辑类型，但 <code>getDetail</code> 返回的{' '}
          <code>pricingRules</code> 为空数组。按约定，可改价数据应来自表 <code>sku_pricing_rule</code>（关联本{' '}
          <code>sku_id</code>，且类型为 FLAT / WEIGHT / DISTANCE）。若寄养、接送、行为调整等本应支持改价，请让后端排查：是否未写入规则、
          <code>sku_id</code> 是否一致、或 <code>getDetail</code> 查询/过滤是否有误。
        </>
      ),
    };
  }

  return {
    type: 'info',
    message: '当前无可在线编辑的定价规则',
    description: (
      <>
        <code>getDetail</code> 未返回 <code>pricingRules</code>，且 SKU 上 <code>pricing_type</code> 不是已知的 FLAT /
        WEIGHT / DISTANCE / TIER / TIME，请联系后端核对数据与接口。
      </>
    ),
  };
}

function normalizeTags(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => String(x).trim()).filter(Boolean);
}

function yuanFromFen(fen: unknown): number | undefined {
  if (fen == null || fen === '') return undefined;
  const n = Number(fen);
  if (!Number.isFinite(n)) return undefined;
  return n / 100;
}

/** 工作日 / 节假日等：优先接口 desc，再用 enums.dayType，最后回退原始值 */
function resolveDayTypeLabel(
  pr: Record<string, unknown>,
  enumOptions?: { value: string | number; label: string }[]
): string {
  const desc = pr.day_type_desc;
  if (desc != null && String(desc).trim() !== '') return String(desc).trim();
  const raw = pr.day_type;
  if (raw === undefined || raw === null || raw === '') return '';
  const key = String(raw).trim();
  if (!key) return '';
  if (Array.isArray(enumOptions) && enumOptions.length > 0) {
    const upper = key.toUpperCase();
    const hit = enumOptions.find(
      (o) => String(o.value) === key || String(o.value).toUpperCase() === upper
    );
    if (hit?.label) return hit.label;
  }
  return key;
}

function cloneForSnapshot<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

function isNewPricingRuleBlock(block: PricingRuleFormBlock | undefined): boolean {
  return !!block && String(block._id ?? '').startsWith('__new__');
}

function formatDayTypeForDisplay(
  dayType: unknown,
  enumOptions?: { value: string | number; label: string }[]
): string {
  if (dayType == null || dayType === '') return '';
  return resolveDayTypeLabel({ day_type: dayType, day_type_desc: undefined }, enumOptions) || String(dayType);
}

function normalizedDayType(block: PricingRuleFormBlock | undefined): string {
  const d = block?.day_type != null ? String(block.day_type).trim().toUpperCase() : 'WORKDAY';
  return d === 'HOLIDAY' ? 'HOLIDAY' : 'WORKDAY';
}

function validatePricingBlocksForSubmit(blocks: PricingRuleFormBlock[]): string | null {
  for (let bi = 0; bi < blocks.length; bi++) {
    const b = blocks[bi];
    if (isNewPricingRuleBlock(b)) {
      return `当前页面不支持新增定价规则，请刷新后重试`;
    }
    const type = String(b.pricing_type ?? '').toUpperCase();
    const label = `规则 ${bi + 1}`;
    if (type === 'WEIGHT') {
      for (let i = 0; i < b.rules.length; i++) {
        const r = b.rules[i];
        if (!Number.isFinite(Number(r?.min)) || !Number.isFinite(Number(r?.max)))
          return `${label} · 第 ${i + 1} 档：请填写体重下限与上限`;
        if (Number(r!.min) < 0 || Number(r!.max) < 0)
          return `${label} · 第 ${i + 1} 档：体重区间须为非负数`;
        if (Number(r!.min) >= Number(r!.max))
          return `${label} · 第 ${i + 1} 档：体重下限须小于上限`;
        if (r?.price_yuan == null || !Number.isFinite(Number(r.price_yuan)) || Number(r.price_yuan) < 0)
          return `${label} · 第 ${i + 1} 档：请填写有效价格`;
      }
    }
  }
  return null;
}

const { Text } = Typography;

type TierKind = 'distance' | 'flat' | 'weight';

const TIER_KIND_LABEL: Record<TierKind, string> = {
  distance: '按距离',
  flat: '一口价',
  weight: '按体重',
};

const PRICING_TYPE_TAG_LABEL: Record<string, string> = {
  FLAT: '一口价',
  WEIGHT: '按体重',
  DISTANCE: '按距离',
};

function duplicatePricingRuleKeyError(blocks: PricingRuleFormBlock[]): string | null {
  const seen = new Set<string>();
  for (const b of blocks) {
    const t = String(b.pricing_type ?? '').toUpperCase();
    const k = `${t}|${normalizedDayType(b)}`;
    if (seen.has(k)) {
      const dayLabel = normalizedDayType(b) === 'HOLIDAY' ? '节假日' : '工作日';
      return `「${PRICING_TYPE_TAG_LABEL[t] ?? t}」+「${dayLabel}」组合已存在，请勿重复；若要改价请编辑已有规则。`;
    }
    seen.add(k);
  }
  return null;
}

/** 外层规则序号 1、2… 内层 1.1、1.2…，与常见「编号层级」表单一致 */
function PricingTierShell({
  ruleOrder,
  tierIndex,
  tierTotal,
  tierKind,
  token,
  children,
}: {
  ruleOrder: number;
  tierIndex: number;
  tierTotal: number;
  tierKind: TierKind;
  token: ReturnType<typeof theme.useToken>['token'];
  children: ReactNode;
}) {
  const code = `${ruleOrder}.${tierIndex + 1}`;
  return (
    <div
      style={{
        padding: '14px 16px',
        borderRadius: token.borderRadiusLG,
        background: token.colorFillQuaternary,
        border: `1px solid ${token.colorBorderSecondary}`,
        marginBottom: tierIndex < tierTotal - 1 ? 12 : 0,
      }}
    >
      <Flex justify="space-between" align="center" wrap="wrap" gap={8} style={{ marginBottom: 14 }}>
        <Flex align="center" gap={10}>
          <Text
            strong
            style={{
              fontSize: 15,
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '-0.02em',
            }}
          >
            {code}
          </Text>
          <Tag color="default" variant="outlined" style={{ margin: 0 }}>
            {TIER_KIND_LABEL[tierKind]}
          </Tag>
        </Flex>
        {tierTotal > 1 ? (
          <Text type="secondary" style={{ fontSize: 12 }}>
            本规则内第 {tierIndex + 1} / {tierTotal} 档
          </Text>
        ) : null}
      </Flex>
      {children}
    </div>
  );
}

function yuanText(v: unknown): string {
  if (v == null || v === '') return '—';
  const n = Number(v);
  if (!Number.isFinite(n)) return '—';
  return `¥${n.toFixed(2)}`;
}

function tierSummaryLines(block: PricingRuleFormBlock | undefined, type: string, ruleOrder: number): string[] {
  const rules = block?.rules;
  if (!Array.isArray(rules) || rules.length === 0) return ['暂无计价档位'];
  const t = type.toUpperCase();
  return rules.map((row, i) => {
    const code = `${ruleOrder}.${i + 1}`;
    const price = yuanText(row?.price_yuan);
    if (t === 'FLAT') return `${code} · 一口价 · ${price}`;
    if (t === 'WEIGHT') {
      const lo = row?.min != null && Number.isFinite(Number(row.min)) ? String(row.min) : '—';
      const hi = row?.max != null && Number.isFinite(Number(row.max)) ? String(row.max) : '—';
      return `${code} · 按体重 · ${lo}–${hi} kg · ${price}`;
    }
    if (t === 'DISTANCE') {
      const fk = row?.free_km != null && Number.isFinite(Number(row.free_km)) ? `${row.free_km} km` : '—';
      const pk = yuanText(row?.price_per_km_yuan);
      return `${code} · 按距离 · 免费 ${fk} · 每公里 ${pk}`;
    }
    return `${code} · ${price}`;
  });
}

type EditSkuFormInst = ReturnType<typeof Form.useForm>[0];

function SkuEditPricingRuleCard({
  field,
  form,
  ruleOrder,
  prRaw,
  dayTypeEnum,
  token,
  expanded,
  onToggle,
}: {
  field: { key: React.Key; name: number };
  form: EditSkuFormInst;
  ruleOrder: number;
  prRaw: Record<string, unknown> | undefined;
  dayTypeEnum?: { value: string | number; label: string }[];
  token: ReturnType<typeof theme.useToken>['token'];
  expanded: boolean;
  onToggle: () => void;
}) {
  const block = Form.useWatch(['pricingRuleForms', field.name], form) as PricingRuleFormBlock | undefined;
  const type = String(block?.pricing_type ?? '').toUpperCase();
  const title =
    block?.pricing_type_desc || block?.pricing_type || `计费方式 · 规则 ${ruleOrder}`;
  const dayTypeText =
    formatDayTypeForDisplay(block?.day_type, dayTypeEnum) ||
    (prRaw && typeof prRaw === 'object'
      ? resolveDayTypeLabel(prRaw as Record<string, unknown>, dayTypeEnum)
      : '');

  const lines = useMemo(() => tierSummaryLines(block, type, ruleOrder), [block, type, ruleOrder]);

  const cardTitle = (
    <Flex align="center" gap={12} style={{ width: '100%', flexWrap: 'wrap' }}>
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: token.borderRadiusLG,
          background: token.colorPrimaryBg,
          border: `1px solid ${token.colorPrimaryBorder}`,
          color: token.colorPrimary,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 700,
          fontSize: 16,
          fontVariantNumeric: 'tabular-nums',
          flexShrink: 0,
        }}
      >
        {ruleOrder}
      </div>
      <Text strong style={{ fontSize: 15 }}>
        规则 {ruleOrder}
      </Text>
    </Flex>
  );

  return (
    <Card
      size="small"
      title={cardTitle}
      styles={{
        header: {
          padding: '16px 20px',
          minHeight: 'auto',
        },
        body: { padding: '16px 20px' },
      }}
      style={{
        borderRadius: token.borderRadiusLG,
        borderColor: token.colorBorderSecondary,
      }}
    >
      <Form.Item name={[field.name, '_id']} hidden>
        <Input />
      </Form.Item>

      <>
        <Form.Item name={[field.name, 'pricing_type']} hidden>
          <Input />
        </Form.Item>
        <Form.Item name={[field.name, 'pricing_type_desc']} hidden>
          <Input />
        </Form.Item>
        <Form.Item name={[field.name, 'day_type']} hidden>
          <Input />
        </Form.Item>
      </>

      {/* 概览与表单分区切换显示，但表单字段必须始终挂载，否则收起后 Ant Design 会卸载字段导致保存无改动、不调接口 */}
      <div
        style={{
          display: expanded ? 'none' : 'block',
          padding: 14,
          borderRadius: token.borderRadiusLG,
          background: token.colorFillQuaternary,
          border: `1px solid ${token.colorBorderSecondary}`,
        }}
      >
        <Flex justify="space-between" align="flex-start" gap={12} style={{ marginBottom: 10 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            当前概览
          </Text>
          <Button type="link" size="small" onClick={onToggle} style={{ padding: 0, height: 'auto', flexShrink: 0 }}>
            编辑
          </Button>
        </Flex>
        <Space direction="vertical" size={8} style={{ width: '100%' }}>
          <div style={{ fontSize: 13 }}>
            <Text type="secondary">说明 </Text>
            <Text>{title}</Text>
          </div>
          <div style={{ fontSize: 13 }}>
            <Text type="secondary">计费方式 </Text>
            <Text>{type ? PRICING_TYPE_TAG_LABEL[type] ?? type : '—'}</Text>
          </div>
          <div style={{ fontSize: 13 }}>
            <Text type="secondary">日期类型 </Text>
            <Text>{dayTypeText || '—'}</Text>
          </div>
          <Divider style={{ margin: '10px 0' }} dashed />
          {lines.map((line, i) => (
            <div key={i} style={{ fontSize: 13, lineHeight: 1.55, paddingLeft: 2 }}>
              {line}
            </div>
          ))}
        </Space>
      </div>

      <div style={{ display: expanded ? 'block' : 'none' }}>
        <Flex justify="space-between" align="center" wrap="wrap" gap={8} style={{ marginBottom: 14 }}>
          <Text type="secondary" style={{ fontSize: 13 }}>
            编辑规则
          </Text>
          <Button size="small" onClick={onToggle}>
            收起
          </Button>
        </Flex>
        <div
          style={{
            marginBottom: 14,
            padding: '10px 12px',
            borderRadius: token.borderRadiusLG,
            background: token.colorFillQuaternary,
            border: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          <Space direction="vertical" size={6} style={{ width: '100%' }}>
            <div style={{ fontSize: 13 }}>
              <Text type="secondary">计费方式 </Text>
              <Text>{type ? PRICING_TYPE_TAG_LABEL[type] ?? type : '—'}</Text>
            </div>
            <div style={{ fontSize: 13 }}>
              <Text type="secondary">日期类型 </Text>
              <Text>{dayTypeText || '—'}</Text>
            </div>
            <Text type="secondary" style={{ fontSize: 12, lineHeight: 1.5 }}>
              以上两项由接口固定，保存时不会修改；若需更换请在后端调整。
            </Text>
          </Space>
        </div>
        <div
          style={{
            paddingLeft: 14,
            marginLeft: 4,
            borderLeft: `3px solid ${token.colorPrimary}`,
          }}
        >
          {type === 'DISTANCE' ? (
            <Form.List name={[field.name, 'rules']}>
              {(innerFields) => (
                <div>
                  {innerFields.map((inner, idx) => (
                    <PricingTierShell
                      key={inner.key}
                      ruleOrder={ruleOrder}
                      tierIndex={idx}
                      tierTotal={innerFields.length}
                      tierKind="distance"
                      token={token}
                    >
                      <Form.Item name={[inner.name, 'free_km']} label="免费公里数">
                        <InputNumber min={0} step={0.1} style={{ width: '100%', maxWidth: 280 }} />
                      </Form.Item>
                      <Form.Item
                        name={[inner.name, 'price_per_km_yuan']}
                        label="每公里价格(超出免费公里数/单位元)"
                      >
                        <InputNumber min={0} step={0.01} style={{ width: '100%', maxWidth: 280 }} />
                      </Form.Item>
                      {/* 按距离计费不在此编辑基础价；隐藏挂载以保留接口值，避免收起/展开丢字段 */}
                      <Form.Item name={[inner.name, 'price_yuan']} hidden>
                        <InputNumber />
                      </Form.Item>
                    </PricingTierShell>
                  ))}
                </div>
              )}
            </Form.List>
          ) : type === 'FLAT' ? (
            <Form.List name={[field.name, 'rules']}>
              {(innerFields) => (
                <div>
                  {innerFields.map((inner, idx) => (
                    <PricingTierShell
                      key={inner.key}
                      ruleOrder={ruleOrder}
                      tierIndex={idx}
                      tierTotal={innerFields.length}
                      tierKind="flat"
                      token={token}
                    >
                      <Form.Item
                        {...inner}
                        name={[inner.name, 'price_yuan']}
                        label="价格（元）"
                        style={{ marginBottom: 0 }}
                      >
                        <InputNumber min={0} step={0.01} style={{ width: '100%', maxWidth: 280 }} />
                      </Form.Item>
                    </PricingTierShell>
                  ))}
                </div>
              )}
            </Form.List>
          ) : (
            <Form.List name={[field.name, 'rules']}>
              {(innerFields) => (
                <div>
                  {innerFields.map((inner, idx) => (
                    <PricingTierShell
                      key={inner.key}
                      ruleOrder={ruleOrder}
                      tierIndex={idx}
                      tierTotal={innerFields.length}
                      tierKind="weight"
                      token={token}
                    >
                      <Form.Item name={[inner.name, 'min']} label="下限体重（kg）">
                        <InputNumber min={0} step={0.1} style={{ width: '100%', maxWidth: 280 }} />
                      </Form.Item>
                      <Form.Item name={[inner.name, 'max']} label="上限体重（kg）">
                        <InputNumber min={0} step={0.1} style={{ width: '100%', maxWidth: 280 }} />
                      </Form.Item>
                      <Form.Item name={[inner.name, 'price_yuan']} label="价格（元）">
                        <InputNumber min={0} step={0.01} style={{ width: '100%', maxWidth: 280 }} />
                      </Form.Item>
                    </PricingTierShell>
                  ))}
                </div>
              )}
            </Form.List>
          )}
        </div>
      </div>
    </Card>
  );
}

type PricingRuleUpdatePayload =
  | { rule_id: string; rules: Record<string, unknown>[] }
  | { pricing_type: string; day_type?: string; rules: Record<string, unknown>[] };

function buildExistingRulePatchItem(
  orig: Record<string, unknown>,
  block: PricingRuleFormBlock
): { rule_id: string; rules: Record<string, unknown>[] } | null {
  const ruleId = String(orig._id ?? orig.rule_id ?? block._id ?? '');
  if (!ruleId || ruleId.startsWith('__new__')) return null;
  const type = String(orig.pricing_type ?? block.pricing_type ?? '').toUpperCase();
  const origRules = Array.isArray(orig.rules) ? (orig.rules as Record<string, unknown>[]) : [];
  const rules = origRules.map((o, ri) => {
    const row = block.rules[ri];
    const patch: Record<string, unknown> = {};
    if (type === 'FLAT') {
      if (row?.price_yuan != null && Number.isFinite(Number(row.price_yuan))) {
        const fen = Math.round(Number(row.price_yuan) * 100);
        if (fen !== Number(o.price)) patch.price = fen;
      }
      return patch;
    }
    if (type === 'WEIGHT') {
      if (row?.min != null && Number.isFinite(Number(row.min))) {
        const m = Number(row.min);
        if (m !== Number(o.min)) patch.min = m;
      }
      if (row?.max != null && Number.isFinite(Number(row.max))) {
        const m = Number(row.max);
        if (m !== Number(o.max)) patch.max = m;
      }
      if (row?.price_yuan != null && Number.isFinite(Number(row.price_yuan))) {
        const fen = Math.round(Number(row.price_yuan) * 100);
        if (fen !== Number(o.price)) patch.price = fen;
      }
      return patch;
    }
    if (type === 'DISTANCE') {
      if (row?.free_km != null && Number.isFinite(Number(row.free_km))) {
        const fk = Number(row.free_km);
        if (fk !== Number(o.free_km)) patch.free_km = fk;
      }
      if (row?.price_per_km_yuan != null && Number.isFinite(Number(row.price_per_km_yuan))) {
        const fen = Math.round(Number(row.price_per_km_yuan) * 100);
        if (fen !== Number(o.price_per_km)) patch.price_per_km = fen;
      }
      return patch;
    }
    return patch;
  });
  if (rules.some((r) => Object.keys(r).length > 0)) {
    return { rule_id: ruleId, rules };
  }
  return null;
}

function buildAllPricingRuleUpdates(
  originals: Record<string, unknown>[],
  blocks: PricingRuleFormBlock[]
): PricingRuleUpdatePayload[] {
  const origById = new Map<string, Record<string, unknown>>();
  for (const o of originals) {
    const id = String(o._id ?? o.rule_id ?? '');
    if (id) origById.set(id, o);
  }

  const patches: PricingRuleUpdatePayload[] = [];

  for (const block of blocks) {
    if (isNewPricingRuleBlock(block)) continue;
    const oid = String(block._id ?? '');
    const orig = origById.get(oid);
    if (!orig) continue;
    const item = buildExistingRulePatchItem(orig, block);
    if (item) patches.push(item);
  }
  return patches;
}

export function EditSkuDrawer({ open, skuId, onClose, onSuccess }: EditSkuDrawerProps) {
  const { token } = theme.useToken();
  const [form] = Form.useForm();
  const [expandedRuleIndexes, setExpandedRuleIndexes] = useState<Set<number>>(() => new Set());
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const snapshotRef = useRef<{
    name: string;
    status: number;
    tags: string[];
    remark: string;
    pricingRules: Record<string, unknown>[];
  } | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['sku', 'detail', skuId, 'edit'],
    queryFn: () => skuApi.getDetail({ sku_id: skuId! }),
    enabled: open && !!skuId,
  });

  const detail = data as SkuDetailPayload | undefined;
  const sku = (detail?.sku ?? null) as Record<string, unknown> | null;
  const pricingRules = useMemo(() => {
    const d = data as SkuDetailPayload | undefined;
    return Array.isArray(d?.pricingRules) ? (d.pricingRules as Record<string, unknown>[]) : [];
  }, [data]);

  const statusOptions = useMemo(() => {
    const d = data as SkuDetailPayload | undefined;
    const fromEnums = d?.enums?.skuStatus;
    if (Array.isArray(fromEnums) && fromEnums.length > 0) {
      return fromEnums.map((o) => ({
        value: Number(o.value),
        label: o.label || String(o.value),
      }));
    }
    return [
      { value: 1, label: '启用' },
      { value: 0, label: '停用' },
    ];
  }, [data]);

  const dayTypeEnum = useMemo(() => {
    const d = data as SkuDetailPayload | undefined;
    const fromEnums = d?.enums?.dayType;
    if (!Array.isArray(fromEnums) || fromEnums.length === 0) return undefined;
    return fromEnums.map((o) => ({
      value: o.value,
      label: o.label || String(o.value),
    }));
  }, [data]);

  const skuServiceTypeUpper = String(sku?.pricing_type ?? '').toUpperCase();
  const canManagePricingRules = !!sku && !FILTERED_PRICING_TYPES.has(skuServiceTypeUpper);

  useEffect(() => {
    if (!open || !sku) return;
    const name = String(sku.name ?? '');
    const status = Number(sku.status ?? 0);
    const tags = normalizeTags(sku.tags);
    const remark = String(sku.remark ?? '');
    const blocks: PricingRuleFormBlock[] = pricingRules.map((pr) => {
      const type = String(pr.pricing_type ?? '').toUpperCase();
      const rawRules = Array.isArray(pr.rules) ? (pr.rules as Record<string, unknown>[]) : [];
      const rules: PricingRuleRow[] = rawRules.map((r) => {
        const row: PricingRuleRow = {
          min: r.min != null ? Number(r.min) : undefined,
          max: r.max != null ? Number(r.max) : undefined,
        };
        if (type === 'DISTANCE') {
          row.free_km = r.free_km != null ? Number(r.free_km) : undefined;
          row.price_per_km_yuan = yuanFromFen(r.price_per_km);
          row.price_yuan = yuanFromFen(r.price);
        } else {
          row.price_yuan = yuanFromFen(r.price);
        }
        return row;
      });
      const dt = pr.day_type;
      const day_type =
        dt != null && String(dt).trim() !== '' ? String(dt).toUpperCase() : 'WORKDAY';
      return {
        _id: String(pr._id ?? pr.rule_id ?? ''),
        pricing_type: String(pr.pricing_type ?? ''),
        pricing_type_desc: pr.pricing_type_desc != null ? String(pr.pricing_type_desc) : undefined,
        day_type,
        rules,
      };
    });
    snapshotRef.current = {
      name,
      status,
      tags,
      remark,
      pricingRules: cloneForSnapshot(pricingRules),
    };
    form.setFieldsValue({
      name,
      status,
      tags,
      remark,
      pricingRuleForms: blocks,
    });
  }, [open, sku, pricingRules, form]);

  useEffect(() => {
    if (open) setExpandedRuleIndexes(new Set());
  }, [open, skuId]);

  const mutation = useMutation({
    mutationFn: (body: {
      sku_id: string;
      sku?: Record<string, unknown>;
      pricing_rule_updates?: PricingRuleUpdatePayload[];
    }) => skuApi.updateSku(body),
    onSuccess: (_res, vars) => {
      message.success('更新成功');
      queryClient.invalidateQueries({ queryKey: ['sku', 'list'] });
      queryClient.invalidateQueries({ queryKey: ['sku', 'detail', vars.sku_id] });
      onSuccess?.();
      onClose();
    },
    onError: (e: Error) => {
      message.error(e.message || '更新失败');
    },
  });

  const handleFinish = (values: {
    name: string;
    status: number;
    tags?: string[];
    remark?: string;
    pricingRuleForms: PricingRuleFormBlock[];
  }) => {
    if (!skuId) return;
    const snap = snapshotRef.current;
    const skuPatch: Record<string, unknown> = {};
    const nameTrim = String(values.name ?? '').trim();
    if (!nameTrim) {
      message.error('名称不能为空');
      return;
    }
    if (!snap || nameTrim !== snap.name) skuPatch.name = nameTrim;
    if (!snap || Number(values.status) !== snap.status) skuPatch.status = Number(values.status);
    const newTags = normalizeTags(values.tags);
    if (!snap || JSON.stringify([...newTags].sort()) !== JSON.stringify([...snap.tags].sort())) {
      skuPatch.tags = newTags;
    }
    const remark = String(values.remark ?? '');
    if (!snap || remark !== snap.remark) skuPatch.remark = remark;

    const blocks = values.pricingRuleForms ?? [];
    const dupMsg = duplicatePricingRuleKeyError(blocks);
    if (dupMsg) {
      message.error(dupMsg);
      return;
    }
    const vMsg = validatePricingBlocksForSubmit(blocks);
    if (vMsg) {
      message.error(vMsg);
      return;
    }

    const originals = snap?.pricingRules ?? pricingRules;
    const pricing_rule_updates = buildAllPricingRuleUpdates(originals, blocks);

    if (Object.keys(skuPatch).length === 0 && pricing_rule_updates.length === 0) {
      message.info('没有修改');
      return;
    }

    const body: {
      sku_id: string;
      sku?: Record<string, unknown>;
      pricing_rule_updates?: PricingRuleUpdatePayload[];
    } = { sku_id: skuId };
    if (Object.keys(skuPatch).length > 0) body.sku = skuPatch;
    if (pricing_rule_updates.length > 0) body.pricing_rule_updates = pricing_rule_updates;

    mutation.mutate(body);
  };

  return (
    <Drawer
      title="编辑 SKU"
      open={open}
      onClose={onClose}
      width={isMobile ? '100%' : 640}
      destroyOnClose
      extra={
        <Space>
          <Button onClick={onClose}>取消</Button>
          <Button type="primary" loading={mutation.isPending} onClick={() => form.submit()}>
            保存
          </Button>
        </Space>
      }
    >
      {isLoading ? (
        <Spin />
      ) : error ? (
        <Alert type="error" message={(error as Error).message} />
      ) : (
        <Form form={form} layout="vertical" onFinish={handleFinish}>
          {sku && pricingRules.length === 0 ? (
            <Alert {...emptyPricingRulesAlert(sku)} showIcon style={{ marginBottom: 16 }} />
          ) : null}
          {sku && pricingRules.length === 0 && EDITABLE_PRICING_TYPES.has(skuServiceTypeUpper) ? (
            <Text type="secondary" style={{ display: 'block', marginBottom: 12, fontSize: 13 }}>
              当前无已下发的定价规则，仅可修改上方 SKU 基本信息；定价规则需在后端配置后再到此改价。
            </Text>
          ) : null}

          <Divider titlePlacement="left" plain style={{ marginTop: 0 }}>
            <Text strong>基本信息</Text>
          </Divider>
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="名称" allowClear />
          </Form.Item>
          <Form.Item name="status" label="状态" rules={[{ required: true }]}>
            <Select options={statusOptions} />
          </Form.Item>
          <Form.Item name="tags" label="标签">
            <Select mode="tags" placeholder="输入后回车添加" tokenSeparators={[',']} />
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={3} placeholder="可空" allowClear />
          </Form.Item>

          {canManagePricingRules ? (
            <Form.List name="pricingRuleForms">
              {(fields) => (
                <>
                  <Divider titlePlacement="left" plain>
                    <Text strong>定价规则</Text>
                  </Divider>
                  <Text type="secondary" style={{ display: 'block', marginBottom: 16, fontSize: 13, lineHeight: 1.6 }}>
                    仅支持修改接口已下发的规则；卡片默认只读概览，点右上角「编辑」改价/区间，「收起」回到概览。修改须点击抽屉右上角「保存」才会提交。
                  </Text>
                  <Flex vertical gap={16}>
                    {fields.map((field) => {
                      const ruleOrder = Number(field.name) + 1;
                      const idx = field.name as number;
                      const prRaw = pricingRules[idx];
                      return (
                        <SkuEditPricingRuleCard
                          key={field.key}
                          field={field}
                          form={form}
                          ruleOrder={ruleOrder}
                          prRaw={prRaw && typeof prRaw === 'object' ? (prRaw as Record<string, unknown>) : undefined}
                          dayTypeEnum={dayTypeEnum}
                          token={token}
                          expanded={expandedRuleIndexes.has(idx)}
                          onToggle={() => {
                            setExpandedRuleIndexes((prev) => {
                              const next = new Set(prev);
                              if (next.has(idx)) next.delete(idx);
                              else next.add(idx);
                              return next;
                            });
                          }}
                        />
                      );
                    })}
                  </Flex>
                </>
              )}
            </Form.List>
          ) : null}
        </Form>
      )}
    </Drawer>
  );
}
