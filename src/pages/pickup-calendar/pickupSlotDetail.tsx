import { type ReactNode } from 'react';
import { Space, Tag } from 'antd';
import dayjs from 'dayjs';
import { DescriptionBlock } from '../../components/DescriptionBlock';

function formatTs(v: unknown): string {
  if (v == null) return '—';
  const ts = typeof v === 'number' ? v : Number(v);
  return Number.isNaN(ts) ? String(v) : dayjs(ts).format('YYYY-MM-DD HH:mm:ss');
}

function genderText(g: unknown): string {
  if (g === 1) return '公';
  if (g === 2) return '母';
  return g != null && String(g) !== '' ? String(g) : '—';
}

function snapshotString(v: unknown): string {
  if (v == null) return '—';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

function buildMainItems(record: Record<string, unknown>): { key: string; value: ReactNode }[] {
  const typeRaw = record.type as string | undefined;
  const typeDesc =
    (record.type_desc as string | undefined) ??
    (typeRaw === 'pickout' ? '送回' : typeRaw === 'pickup' ? '接园' : undefined);
  const typeNode =
    typeRaw === 'pickout' ? (
      <Tag color="cyan">{typeDesc ?? '送回'}</Tag>
    ) : typeRaw === 'pickup' ? (
      <Tag color="blue">{typeDesc ?? '接园'}</Tag>
    ) : (
      <Tag>{typeDesc ?? typeRaw ?? '—'}</Tag>
    );
  return [
    { key: '记录ID', value: snapshotString(record._id) },
    { key: '预约ID', value: snapshotString(record.appointment_id) },
    { key: '日期', value: snapshotString(record.date) },
    { key: '时间', value: snapshotString(record.time ?? record.slot_time ?? record.time_slot) },
    { key: '类型代码', value: snapshotString(record.type) },
    { key: '类型', value: typeNode },
    { key: '预约状态代码', value: snapshotString(record.appointment_status) },
    { key: '预约状态', value: snapshotString(record.appointment_status_desc) },
    { key: '后台备注', value: snapshotString(record.remark) },
    { key: '创建时间', value: formatTs(record.created_at) },
  ];
}

const ADDR_LABELS: Record<string, string> = {
  source: '来源',
  province: '省',
  city: '市',
  district: '区',
  street: '街道',
  detail: '详细地址',
  latitude: '纬度',
  longitude: '经度',
  building: '楼栋',
  unit: '单元',
  door: '门牌',
  remark: '地址备注',
  contact_name: '联系人',
  contact_phone: '联系人电话',
  address_display: '地址展示',
  contact_display: '联系人展示',
};

const DOG_LABELS: Record<string, string> = {
  _id: '狗狗ID',
  name: '名称',
  breed: '品种',
  gender: '性别',
  main_image: '主图URL',
  current_weight: '当前体重(kg)',
  birthday: '生日',
};

const OWNER_LABELS: Record<string, string> = {
  _id: '用户ID',
  nickname: '昵称',
  avatar: '头像URL',
  phone: '账号电话',
  contact_phone: '联系电话',
};

/** 列表/日历卡片：优先 address_display，否则拼接 detail + 楼栋/单元/门牌（非空才拼） */
export function formatPickupAddressLine(
  addr?: {
    address_display?: string;
    detail?: string;
    building?: string;
    unit?: string;
    door?: string;
  } | null
): string {
  if (!addr) return '—';
  const disp = addr.address_display?.trim();
  if (disp) return disp;
  const parts: string[] = [];
  const d = addr.detail?.trim();
  if (d) parts.push(d);
  const b = addr.building?.trim();
  if (b) parts.push(b);
  const u = addr.unit?.trim();
  if (u) parts.push(u);
  const dr = addr.door?.trim();
  if (dr) parts.push(dr);
  return parts.length > 0 ? parts.join(' ') : '—';
}

function labeledSnapshotItems(
  obj: Record<string, unknown> | undefined,
  labelMap: Record<string, string>,
  omitEmptyStrings?: boolean,
  omitKeys?: string[]
) {
  if (!obj) return [{ key: '（无）', value: '—' }];
  const omitKeySet = new Set(omitKeys ?? []);
  const entries = Object.entries(obj).filter(([k, v]) => {
    if (omitKeySet.has(k)) return false;
    if (!omitEmptyStrings) return true;
    if (v === '' || v === null || v === undefined) return false;
    return true;
  });
  if (entries.length === 0) return [{ key: '（无）', value: '—' }];
  return entries.map(([k, v]) => ({
    key: labelMap[k] ?? k,
    value:
      k === 'gender' && (typeof v === 'number' || typeof v === 'string')
        ? genderText(v)
        : snapshotString(v),
  }));
}

/** 接送时段完整详情（列表 Drawer / 日历 Modal 共用） */
export function PickupSlotDetailPanel({ record }: { record: Record<string, unknown> }) {
  const addr = record.address_snapshot as Record<string, unknown> | undefined;
  const dog = record.dog_snapshot as Record<string, unknown> | undefined;
  const owner = record.owner_snapshot as Record<string, unknown> | undefined;

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      <DescriptionBlock title="基础信息" items={buildMainItems(record)} column={1} size="small" />
      <DescriptionBlock
        title="地址快照"
        items={labeledSnapshotItems(addr, ADDR_LABELS, true, ['contact_phone'])}
        column={1}
        size="small"
      />
      <DescriptionBlock
        title="狗狗快照"
        items={labeledSnapshotItems(dog, DOG_LABELS)}
        column={1}
        size="small"
      />
      <DescriptionBlock
        title="主人快照"
        items={labeledSnapshotItems(owner, OWNER_LABELS)}
        column={1}
        size="small"
      />
    </Space>
  );
}
