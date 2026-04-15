import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Tag } from 'antd';
import dayjs from 'dayjs';
import { couponApi } from '../../services/adminApi';
import { DetailPageShell, objectToDescriptionBlockItems } from '../../components/DetailPageShell';
import { DescriptionBlock } from '../../components/DescriptionBlock';

const reservationLabelMap: Record<string, string> = {
  _id: '优惠券ID',
  user_id: '用户ID',
  dog_id: '狗狗ID',
  order_id: '来源订单ID',
  serviceType: '服务类型',
  rule_type: '规则类型编码',
  rule_type_desc: '使用规则',
  start_date: '发放日期',
  end_date: '到期日期',
  status: '状态编码',
  status_desc: '状态',
  created_at: '创建时间',
  updated_at: '更新时间',
};

const entitlementLabelMap: Record<string, string> = {
  _id: '权益ID',
  entitlement_id: '权益ID',
  reservation_id: '优惠券ID',
  service_type: '权益类型',
  serviceType: '权益类型',
  display_label: '权益名称',
  status: '状态编码',
  status_desc: '状态',
  valid_from_ts: '生效时间戳',
  valid_to_ts: '到期时间戳',
  valid_from: '生效时间',
  valid_to: '到期时间',
  source: '来源',
  source_ref_type: '来源类型',
  source_ref_id: '来源ID',
  linked_key: '关联键',
  rule_type: '规则类型编码',
  rule_type_desc: '规则类型',
  note: '备注',
  remark: '备注',
  createdAt: '创建时间',
  updatedAt: '更新时间',
  created_at: '创建时间',
  updated_at: '更新时间',
};

function mapItems(
  obj: Record<string, unknown> | undefined,
  labelMap: Record<string, string>
): { key: string; value: React.ReactNode }[] {
  return objectToDescriptionBlockItems(obj).map((item) => {
    const canonicalKey = normalizeCanonicalKey(item.key);
    return {
      key: labelMap[item.key] ?? item.key,
      value: decorateValue(canonicalKey, item.value),
    };
  });
}

function mapEntitlementItems(obj: Record<string, unknown>): { key: string; value: ReactNode }[] {
  const canonicalMap: Record<string, string> = {
    entitlement_id: 'entitlement_id',
    _id: 'entitlement_id',
    service_type: 'service_type',
    serviceType: 'service_type',
    display_label: 'display_label',
    status_desc: 'status_desc',
    status: 'status',
    valid_from: 'valid_from',
    valid_to: 'valid_to',
    created_at: 'created_at',
    updated_at: 'updated_at',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    source: 'source',
    source_ref_type: 'source_ref_type',
    source_ref_id: 'source_ref_id',
    linked_key: 'linked_key',
    rule_type: 'rule_type',
    rule_type_desc: 'rule_type_desc',
    note: 'note',
    remark: 'remark',
  };

  const preferredOrder = [
    'entitlement_id',
    'reservation_id',
    'service_type',
    'display_label',
    'status_desc',
    'status',
    'valid_from',
    'valid_to',
    'source',
    'source_ref_type',
    'source_ref_id',
    'linked_key',
    'rule_type_desc',
    'rule_type',
    'note',
    'remark',
    'created_at',
    'updated_at',
  ];

  const source = objectToDescriptionBlockItems(obj).filter((item) => item.key in entitlementLabelMap);
  const grouped = new Map<string, { rawKey: string; value: ReactNode; order: number }>();
  source.forEach((item, idx) => {
    const canonical = canonicalMap[item.key] ?? item.key;
    const order = preferredOrder.indexOf(canonical);
    const prev = grouped.get(canonical);
    const next = { rawKey: item.key, value: item.value, order: order === -1 ? 999 + idx : order };
    if (!prev || next.order < prev.order) grouped.set(canonical, next);
  });

  return [...grouped.entries()]
    .sort((a, b) => a[1].order - b[1].order)
    .map(([, item]) => ({
      key: entitlementLabelMap[item.rawKey] ?? item.rawKey,
      value: decorateValue(normalizeCanonicalKey(item.rawKey), item.value),
    }));
}

function normalizeCanonicalKey(rawKey: string): string {
  const map: Record<string, string> = {
    _id: 'entitlement_id',
    serviceType: 'service_type',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  };
  return map[rawKey] ?? rawKey;
}

function formatDateTime(value: ReactNode): ReactNode {
  const text = String(value ?? '').trim();
  if (!text) return value;
  if (/^\d{10,13}$/.test(text)) {
    const ts = text.length === 10 ? Number(text) * 1000 : Number(text);
    const d = dayjs(ts);
    return d.isValid() ? d.format('YYYY-MM-DD HH:mm:ss') : value;
  }
  const d = dayjs(text);
  return d.isValid() ? d.format('YYYY-MM-DD HH:mm:ss') : value;
}

function isDateTimeKey(key: string): boolean {
  return (
    key.includes('date') ||
    key.includes('_at') ||
    key.endsWith('_from') ||
    key.endsWith('_to') ||
    key.endsWith('from') ||
    key.endsWith('to')
  );
}

function renderStatusTag(value: ReactNode): ReactNode {
  const text = String(value ?? '').trim();
  const upper = text.toUpperCase();
  let color: string = 'default';
  if (upper.includes('ACTIVE') || text.includes('有效')) color = 'success';
  else if (upper.includes('EXPIRED') || text.includes('过期')) color = 'gold';
  else if (upper.includes('USED') || text.includes('已使用')) color = 'blue';
  else if (upper.includes('CANCEL') || text.includes('取消')) color = 'red';
  else if (upper === '0') color = 'success';
  else if (upper === '1') color = 'gold';
  return <Tag color={color}>{text || '-'}</Tag>;
}

function decorateValue(canonicalKey: string, value: ReactNode): ReactNode {
  if (canonicalKey === 'status' || canonicalKey === 'status_desc') return renderStatusTag(value);
  if (canonicalKey === 'remark' || canonicalKey === 'note') {
    const text = String(value ?? '').trim();
    return text ? <Tag color="orange">{text}</Tag> : '-';
  }
  if (isDateTimeKey(canonicalKey)) return formatDateTime(value);
  return value;
}

function entitlementTitle(entitlement: Record<string, unknown>, index: number): string {
  const displayLabel = String(entitlement.display_label ?? '').trim();
  const remark = String(entitlement.remark ?? entitlement.note ?? '').trim();
  if (displayLabel && remark) return `权益 ${index + 1}：${displayLabel}（${remark}）`;
  if (displayLabel) return `权益 ${index + 1}：${displayLabel}`;
  if (remark) return `权益 ${index + 1}：${remark}`;
  return `权益 ${index + 1}`;
}

export default function CouponDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, error } = useQuery({
    queryKey: ['coupon', 'detail', id],
    queryFn: () => couponApi.getDetail({ reservation_id: id! }),
    enabled: !!id,
  });

  const entitlements = Array.isArray(data?.entitlements) ? data.entitlements as Record<string, unknown>[] : [];

  return (
    <DetailPageShell
      title="优惠券/预约详情"
      backPath="/coupon"
      backLabel="优惠券列表"
      loading={isLoading}
      error={error instanceof Error ? error : null}
    >
      {data ? (
        <>
          <DescriptionBlock
            title="预约"
            items={mapItems(data.reservation as Record<string, unknown>, reservationLabelMap)}
            column={1}
            style={{ marginBottom: entitlements.length > 0 ? 12 : 0 }}
          />
          {entitlements.length > 0 ? (
            <div style={{ marginTop: 12 }}>
              <h4 style={{ marginBottom: 12 }}>权益</h4>
              {entitlements.map((r, i) => (
                <DescriptionBlock
                  key={i}
                  title={entitlementTitle(r, i)}
                  items={mapEntitlementItems(r)}
                  column={2}
                  size="small"
                  style={{ marginBottom: i < entitlements.length - 1 ? 8 : 0 }}
                />
              ))}
            </div>
          ) : null}
        </>
      ) : null}
    </DetailPageShell>
  );
}