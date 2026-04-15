/** 表格单元格：固定省略，hover 通过 title 显示全文 */
export function cellEllipsis(value: unknown) {
  const str = value != null ? String(value) : '—';
  return (
    <span
      style={{
        display: 'block',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }}
      title={str}
    >
      {str}
    </span>
  );
}
