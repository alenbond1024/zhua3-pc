/** 价格：后端为分，展示为元并带单位 */
export function PayAmountCell({ value }: { value?: unknown }) {
  if (value == null || value === '') return <>—</>;
  const n = Number(value);
  if (Number.isNaN(n)) return <>{String(value)}</>;
  const yuan = (n / 100).toFixed(2);
  return <>{yuan} 元</>;
}
