import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Form, Input, Space } from 'antd';
import { spuApi } from '../../services/adminApi';
import { EditSpuDrawer } from './EditSpuDrawer';
import { ListPageShell } from '../../components/ListPageShell';
import { FilterBar } from '../../components/FilterBar';
import { TableIdCell, TABLE_COL_WIDTH } from '../../components/TableIdCell';
import { cellEllipsis } from '../../components/TableCellEllipsis';
import { PayAmountCell } from '../../components/PayAmountCell';
import type { ColumnsType } from 'antd/es/table';
import { formatPurchaseRuleForList, formatSpuDateTime, formatWeightRangeForList } from './spuDisplayUtils';
import { CreateSpuDrawer } from './CreateSpuDrawer';

interface AppliedFilters {
  name?: string;
}

export default function SpuList() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [applied, setApplied] = useState<AppliedFilters>({});
  const [searchTrigger, setSearchTrigger] = useState(0);
  const [editSpuId, setEditSpuId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['spu', 'list', page, pageSize, applied, searchTrigger],
    queryFn: () =>
      spuApi.getList({
        page,
        pageSize,
        name: applied.name?.trim() || undefined,
      }),
  });

  const columns: ColumnsType<Record<string, unknown>> = [
    {
      title: 'SPU ID',
      dataIndex: '_id',
      key: '_id',
      width: TABLE_COL_WIDTH,
      render: (_, record) => <TableIdCell value={record._id} />,
    },
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      width: TABLE_COL_WIDTH,
      render: (v) => cellEllipsis(v),
    },
    {
      title: '金额',
      key: 'amount',
      width: 112,
      align: 'right',
      render: (_, record) => <PayAmountCell value={record.amount} />,
    },
    {
      title: '购买规则',
      key: 'purchase_rule',
      width: 140,
      render: (_, record) => cellEllipsis(formatPurchaseRuleForList(record)),
    },
    {
      title: '体重范围(kg)',
      key: 'weightRange',
      width: 120,
      render: (_, record) => cellEllipsis(formatWeightRangeForList(record)),
    },
    {
      title: '创建时间',
      key: 'created_at',
      width: 168,
      render: (_, record) => formatSpuDateTime(record.created_at),
    },
    {
      title: '更新时间',
      key: 'updated_at',
      width: 168,
      render: (_, record) => formatSpuDateTime(record.updated_at),
    },
  ];

  const renderMobileCard = (record: Record<string, unknown>, actions?: ReactNode) => (
    <Card size="small" style={{ borderRadius: 8 }} styles={{ body: { padding: '10px 12px' } }}>
      <div style={{ fontWeight: 600, marginBottom: 6, wordBreak: 'break-all' }}>
        {String(record.name ?? '—')}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <PayAmountCell value={record.amount} />
      </div>
      <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.55)', marginBottom: 4 }}>
        {formatPurchaseRuleForList(record)} · 体重 {formatWeightRangeForList(record)}
      </div>
      <div style={{ fontSize: 11, color: 'rgba(0,0,0,0.35)' }}>
        创建 {formatSpuDateTime(record.created_at)} · 更新 {formatSpuDateTime(record.updated_at)}
      </div>
      {actions ? (
        <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 6, display: 'flex', gap: 4 }}>{actions}</div>
      ) : null}
    </Card>
  );

  return (
    <>
    <ListPageShell
      title="SPU"
      loading={isLoading}
      error={error instanceof Error ? error : null}
      data={data}
      page={page}
      pageSize={pageSize}
      onPageChange={(p, ps) => {
        setPage(p);
        setPageSize(ps ?? 20);
      }}
      columns={columns}
      actionColumnWidth={220}
      renderActions={(record) => {
        const rid = record._id != null ? String(record._id) : '';
        if (!rid) return null;
        return (
          <Space size="small">
            <Button type="link" size="small" style={{ padding: 0 }} onClick={() => setEditSpuId(rid)}>
              编辑
            </Button>
            <Link to={`/spu/${rid}`}>
              <Button type="link" size="small" style={{ padding: 0 }}>
                查看
              </Button>
            </Link>
          </Space>
        );
      }}
      renderMobileCard={renderMobileCard}
      extraFilters={
        <FilterBar
          initialValues={{ name: '' }}
          resetValues={{ name: '' }}
          loading={isLoading}
          onSearch={(values) => {
            setApplied({ name: values.name as string });
            setPage(1);
            setSearchTrigger((t) => t + 1);
          }}
          onReset={() => {
            setApplied({});
            setPage(1);
            setSearchTrigger((t) => t + 1);
          }}
          extraActions={(
            <Button type="primary" style={{ background: '#fa8c16', borderColor: '#fa8c16' }} onClick={() => setCreateOpen(true)}>
              新建 SPU
            </Button>
          )}
        >
          <Form.Item name="name" label="名称">
            <Input placeholder="可选" allowClear style={{ width: 200 }} />
          </Form.Item>
        </FilterBar>
      }
    />
    <EditSpuDrawer open={!!editSpuId} spuId={editSpuId} onClose={() => setEditSpuId(null)} />
    <CreateSpuDrawer
      open={createOpen}
      onClose={() => setCreateOpen(false)}
      onSuccess={() => setSearchTrigger((t) => t + 1)}
    />
    </>
  );
}
