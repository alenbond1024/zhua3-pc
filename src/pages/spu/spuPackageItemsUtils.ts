export type SpuPackageItemRow = {
  sku_id: string;
  quantity: number;
  display_label?: string;
  role?: string;
};

/** 将 SKU 列表与「仅存在于当前 SPU」的 id 合并为 Select options */
export function buildSkuSelectOptions(
  list: Array<Record<string, unknown>> | undefined,
  extra: { value: string; label: string }[]
): { value: string; label: string }[] {
  const fromApi = (list || [])
    .map((row) => {
      const id = row._id != null ? String(row._id) : '';
      if (!id) return null;
      const name = row.name != null ? String(row.name) : '';
      const st = row.service_type != null ? String(row.service_type) : '';
      const code = row.code != null ? String(row.code) : '';
      const tail = id.length > 8 ? id.slice(-6) : id;
      const label = [name || code || 'SKU', st && `·${st}`, tail && `#${tail}`].filter(Boolean).join(' ');
      return { value: id, label: label || id };
    })
    .filter((x): x is { value: string; label: string } => x != null);
  const seen = new Set(fromApi.map((o) => o.value));
  const merged = [...fromApi];
  for (const e of extra) {
    if (!e.value || seen.has(e.value)) continue;
    seen.add(e.value);
    merged.push(e);
  }
  return merged;
}
