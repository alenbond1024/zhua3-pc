import type { EnumOption } from '../../types/api';

/** 列表「服务类型」展示文案：优先接口 desc / enums */
export function resolveServiceTypeLabel(
  record: Record<string, unknown>,
  enumOptions?: EnumOption[]
): string {
  const desc = record.service_type_desc;
  if (desc != null && String(desc).trim() !== '') return String(desc);
  const st = String(record.service_type ?? '').toUpperCase();
  const fromEnum = enumOptions?.find((o) => String(o.value).toUpperCase() === st);
  if (fromEnum?.label) return fromEnum.label;
  const map: Record<string, string> = {
    DAYCARE: '日托',
    BOARDING: '寄养',
    PICKUP: '接送',
    BEHAVIORAL_ADJUSTMENT: '行为调整',
    MEMBER: '会员',
  };
  return map[st] ?? st;
}

export function serviceTypeTagColor(serviceType: string): string {
  const m: Record<string, string> = {
    DAYCARE: 'blue',
    BOARDING: 'purple',
    PICKUP: 'cyan',
    BEHAVIORAL_ADJUSTMENT: 'orange',
    MEMBER: 'gold',
  };
  return m[serviceType.toUpperCase()] ?? 'default';
}

/** 收费模式（列表列） */
export function listChargingModeText(record: Record<string, unknown>): string {
  const d = record.pricing_type_desc;
  if (d != null && String(d).trim() !== '') return String(d);
  const p = String(record.pricing_type ?? '').toUpperCase();
  const map: Record<string, string> = {
    FLAT: '一口价',
    WEIGHT: '按体重',
    DISTANCE: '按距离',
    TIER: '阶梯价',
    TIME: '时段价',
  };
  return map[p] ?? (p || '—');
}
