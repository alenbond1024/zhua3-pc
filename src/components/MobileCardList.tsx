import { Spin, Alert, Empty, Pagination } from 'antd';

export interface MobileCardListProps<T> {
  data: T[];
  loading: boolean;
  error?: Error | null;
  rowKey: (record: T) => string;
  /** 渲染单张卡片，第二参数 actions 为操作节点（编辑/查看/改价等） */
  renderCard: (record: T, actions?: React.ReactNode) => React.ReactNode;
  /** 每条记录的操作节点，与 ListPageShell 的 renderActions 对应 */
  renderActions?: (record: T) => React.ReactNode;
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number, pageSize?: number) => void;
}

/**
 * 通用移动端卡片列表组件。
 * 在移动端替代 Table，以纵向卡片 + 简化分页的形式展示列表数据。
 * 泛型设计，可直接复用于所有订单类页面。
 */
export function MobileCardList<T extends Record<string, unknown>>({
  data,
  loading,
  error,
  rowKey,
  renderCard,
  renderActions,
  page,
  pageSize,
  total,
  onPageChange,
}: MobileCardListProps<T>) {
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '48px 0' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (error) {
    return <Alert type="error" message="加载失败" description={error.message} showIcon />;
  }

  if (!data.length) {
    return <Empty description="暂无数据" style={{ padding: '32px 0' }} />;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {data.map((record) => (
        <div key={rowKey(record)}>
          {renderCard(record, renderActions?.(record))}
        </div>
      ))}
      <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 8 }}>
        <Pagination
          current={page}
          pageSize={pageSize}
          total={total}
          simple
          onChange={(p) => onPageChange(p, pageSize)}
          showTotal={(t) => `共 ${t} 条`}
          size="small"
        />
      </div>
    </div>
  );
}
