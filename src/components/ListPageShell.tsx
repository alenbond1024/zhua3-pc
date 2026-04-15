import { Link } from 'react-router-dom';
import { Table, Pagination, Alert, Space, Typography, Button } from 'antd';
import type { TableProps } from 'antd';
import dayjs from 'dayjs';
import { useIsMobile } from '../hooks/useIsMobile';
import { MobileCardList } from './MobileCardList';
import { ResponsiveDateRangePicker } from './ResponsiveDateRangePicker';
const { Title } = Typography;

interface ListPageShellProps<T> {
  title: string;
  loading: boolean;
  error: Error | null;
  data: { list: T[] | unknown[]; total: number } | undefined;
  page: number;
  pageSize: number;
  onPageChange: (page: number, pageSize: number) => void;
  columns: TableProps<T>['columns'];
  dateRange?: { start: string; end: string } | null;
  onDateChange?: (start: string | undefined, end: string | undefined) => void;
  extraFilters?: React.ReactNode;
  rowKey?: string;
  getDetailPath?: (record: T) => string;
  /** 自定义操作列，优先级高于 getDetailPath 的默认「查看」链接 */
  renderActions?: (record: T) => React.ReactNode;
  /** 操作列宽度（px），默认 180 */
  actionColumnWidth?: number;
  /**
   * 移动端卡片渲染函数。提供后，移动端自动切换为 MobileCardList 而非 Table。
   * 第二参数 actions 为当前行的操作节点（与桌面端操作列内容一致）。
   */
  renderMobileCard?: (record: T, actions?: React.ReactNode) => React.ReactNode;
  /** 桌面端表格纵向最大高度，避免内外双滚动冲突 */
  tableMaxHeight?: number;
  /** 自定义空状态文案 */
  emptyText?: string;
  /** 右上角额外操作按钮区域 */
  headerActions?: React.ReactNode;
}

export function ListPageShell<T extends Record<string, unknown>>({
  title,
  loading,
  error,
  data,
  page,
  pageSize,
  onPageChange,
  columns,
  dateRange,
  onDateChange,
  extraFilters,
  rowKey = '_id',
  getDetailPath,
  renderActions,
  renderMobileCard,
  actionColumnWidth = 180,
  tableMaxHeight = 520,
  emptyText = '暂无数据',
  headerActions,
}: ListPageShellProps<T>) {
  const isMobile = useIsMobile();
  const list = (data?.list ?? []) as T[];
  const total = data?.total ?? 0;
  const hasAction = renderActions ?? getDetailPath;

  const getActionNode = (record: T): React.ReactNode => {
    if (renderActions) return renderActions(record);
    const id = record[rowKey];
    if (id == null) return null;
    if (getDetailPath)
      return (
        <Link to={getDetailPath(record)}>
          <Button type="link" size="small" style={{ padding: 0 }}>查看</Button>
        </Link>
      );
    return null;
  };

  const cols = hasAction
    ? [
        ...(columns ?? []),
        {
          title: '操作',
          key: 'action',
          width: actionColumnWidth,
          fixed: 'right' as const,
          render: (_: unknown, record: T) => getActionNode(record),
        },
      ]
    : columns;

  const headerNode = (
    <>
      {title && <Title level={4} style={{ margin: 0 }}>{title}</Title>}
      {headerActions}
      {dateRange && onDateChange && (
        <Space align="start" wrap>
          <span>日期范围：</span>
          <ResponsiveDateRangePicker
            value={
              dateRange.start && dateRange.end
                ? [dayjs(dateRange.start), dayjs(dateRange.end)]
                : null
            }
            onChange={(dates) => {
              if (!dates || !dates[0] || !dates[1]) {
                onDateChange(undefined, undefined);
                return;
              }
              onDateChange(dates[0]?.format('YYYY-MM-DD'), dates[1]?.format('YYYY-MM-DD'));
            }}
            style={{ width: isMobile ? '100%' : undefined }}
          />
        </Space>
      )}
      {extraFilters}
      {error && (
        <Alert type="error" message="加载失败" description={error.message} showIcon />
      )}
    </>
  );

  if (isMobile && renderMobileCard) {
    return (
      <Space direction="vertical" style={{ width: '100%' }} size="small">
        {headerNode}
        <MobileCardList<T>
          data={list}
          loading={loading}
          error={error}
          rowKey={(r) => String(r[rowKey] ?? Math.random())}
          renderCard={renderMobileCard}
          renderActions={hasAction ? getActionNode : undefined}
          page={page}
          pageSize={pageSize}
          total={total}
          onPageChange={(p, ps) => onPageChange(p, ps ?? pageSize)}
        />
      </Space>
    );
  }

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      {headerNode}
      <div style={{ overflowX: 'auto' }}>
        <Table<T>
          loading={loading}
          dataSource={list}
          columns={cols}
          rowKey={(r) => String(r[rowKey] ?? Math.random())}
          pagination={false}
          locale={{ emptyText }}
          scroll={{ x: 'max-content', y: tableMaxHeight }}
        />
      </div>
      <Pagination
        current={page}
        pageSize={pageSize}
        total={total}
        showSizeChanger
        showTotal={(t) => `共 ${t} 条`}
        onChange={onPageChange}
      />
    </Space>
  );
}
