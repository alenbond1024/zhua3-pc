import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Form, Input, Select, Space, Tag } from 'antd';
import dayjs from 'dayjs';
import { couponApi } from '../../services/adminApi';
import { ListPageShell } from '../../components/ListPageShell';
import { FilterBar } from '../../components/FilterBar';
import { TableIdCell, TABLE_COL_WIDTH } from '../../components/TableIdCell';
import { cellEllipsis } from '../../components/TableCellEllipsis';
import type { ColumnsType } from 'antd/es/table';
import { EditCouponDrawer } from './EditCouponDrawer';
import IssueDrawer from './IssueDrawer';

interface AppliedFilters {
  reservation_id?: string;
  expiringInDays?: number;
}

export default function CouponList() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [applied, setApplied] = useState<AppliedFilters>({});
  const [searchTrigger, setSearchTrigger] = useState(0);
  const [editId, setEditId] = useState<string | null>(null);
  const [issueOpen, setIssueOpen] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['coupon', 'list', page, pageSize, applied, searchTrigger],
    queryFn: () =>
      couponApi.getList({
        page,
        pageSize,
        reservation_id: applied.reservation_id?.trim() || undefined,
        expiringInDays: applied.expiringInDays,
      }),
  });

  const renderCouponStatus = (record: Record<string, unknown>) => {
    const status = String(record.status ?? '').toUpperCase();
    const statusDesc = String(record.status_desc ?? record.status ?? '—');
    if (!status || statusDesc === '—') return '—';
    const colorMap: Record<string, string> = {
      ACTIVE: 'green',
      EXPIRED: 'red',
      CANCELLED: 'default',
      USED: 'orange',
      COMPLETED: 'blue',
    };
    return <Tag color={colorMap[status] ?? 'default'}>{statusDesc}</Tag>;
  };

  const renderEndDate = (v: unknown) => {
    if (v == null || v === '') return '—';
    const endDate = dayjs(String(v));
    const dateStr = endDate.isValid() ? endDate.format('YYYY-MM-DD') : String(v);
    const daysLeft = endDate.isValid() ? endDate.endOf('day').diff(dayjs(), 'day') : null;
    const isExpiringSoon = daysLeft != null && daysLeft >= 0 && daysLeft <= 7;
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        <span style={isExpiringSoon ? { color: 'var(--ant-color-error)' } : undefined}>
          {cellEllipsis(dateStr)}
        </span>
        {isExpiringSoon ? (
          <span style={{ fontSize: 12, color: 'var(--ant-color-error)' }}>即将到期</span>
        ) : null}
      </span>
    );
  };

  const columns: ColumnsType<Record<string, unknown>> = [
    {
      title: '优惠券ID',
      dataIndex: '_id',
      key: '_id',
      width: TABLE_COL_WIDTH,
      render: (_, record) => <TableIdCell value={record._id} />,
    },
    {
      title: '券包名称',
      key: 'spu_name',
      width: 180,
      render: (_, record) =>
        cellEllipsis((record.spu_snapshot as Record<string, unknown> | undefined)?.spu_name ?? '—'),
    },
    {
      title: '发放日期',
      dataIndex: 'start_date',
      key: 'start_date',
      width: 120,
      render: (v: unknown) => {
        if (v == null || v === '') return '—';
        const startDate = dayjs(String(v));
        return cellEllipsis(startDate.isValid() ? startDate.format('YYYY-MM-DD') : String(v));
      },
    },
    {
      title: '到期日期',
      dataIndex: 'end_date',
      key: 'end_date',
      width: 180,
      render: renderEndDate,
    },
    {
      title: '优惠券状态',
      key: 'status',
      width: 110,
      render: (_, record) => renderCouponStatus(record),
    },
    {
      title: '使用规则',
      dataIndex: 'rule_type_desc',
      key: 'rule_type_desc',
      width: 110,
      render: (v: unknown) => cellEllipsis(v ?? '—'),
    },
    {
      title: '所属人',
      key: 'owner_name',
      width: 120,
      render: (_, record) => cellEllipsis(record.owner_name ?? record.owner_nickname ?? '—'),
    },
    {
      title: '手机号',
      key: 'owner_phone',
      width: 140,
      render: (_, record) => cellEllipsis(record.owner_phone ?? record.owner_mobile ?? '—'),
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: TABLE_COL_WIDTH,
      render: (v: unknown) => {
        if (v == null) return '—';
        const ts = typeof v === 'number' ? v : Number(v);
        return cellEllipsis(Number.isNaN(ts) ? String(v) : dayjs(ts).format('YYYY-MM-DD HH:mm'));
      },
    },
  ];

  const renderMobileCard = (record: Record<string, unknown>, actions?: ReactNode) => {
    const spuName = String(
      (record.spu_snapshot as Record<string, unknown> | undefined)?.spu_name ?? '—'
    );
    const start =
      record.start_date != null && record.start_date !== ''
        ? dayjs(String(record.start_date)).format('YYYY-MM-DD')
        : '—';
    const endRaw = record.end_date;
    const endD = endRaw != null && endRaw !== '' ? dayjs(String(endRaw)) : null;
    const endStr = endD?.isValid() ? endD.format('YYYY-MM-DD') : '—';
    const daysLeft = endD?.isValid() ? endD.endOf('day').diff(dayjs(), 'day') : null;
    const expiringSoon = daysLeft != null && daysLeft >= 0 && daysLeft <= 7;
    const created =
      record.created_at != null
        ? dayjs(
            typeof record.created_at === 'number' ? record.created_at : Number(record.created_at)
          ).format('MM-DD HH:mm')
        : '—';

    return (
      <Card size="small" style={{ borderRadius: 8 }} styles={{ body: { padding: '10px 12px' } }}>
        <div style={{ marginBottom: 6, fontWeight: 600, fontSize: 13 }}>{spuName}</div>
        <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.55)', marginBottom: 4 }}>
          发放 {start} · 到期{' '}
          <span style={expiringSoon ? { color: 'var(--ant-color-error)' } : undefined}>{endStr}</span>
          {expiringSoon ? (
            <span style={{ fontSize: 12, color: 'var(--ant-color-error)', marginLeft: 6 }}>即将到期</span>
          ) : null}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          {renderCouponStatus(record)}
        </div>
        <div style={{ fontSize: 11, color: 'rgba(0,0,0,0.35)', marginBottom: actions ? 8 : 0 }}>{created}</div>
        {actions ? (
          <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 6, display: 'flex', gap: 4 }}>
            {actions}
          </div>
        ) : null}
      </Card>
    );
  };

  return (
    <>
    <ListPageShell
      title="优惠券管理"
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
      renderActions={(record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            style={{ padding: 0 }}
            onClick={() => setEditId(String(record._id ?? ''))}
          >
            编辑
          </Button>
          <Link to={`/coupon/${record._id}`}>
            <Button type="link" size="small" style={{ padding: 0 }}>
              查看
            </Button>
          </Link>
        </Space>
      )}
      renderMobileCard={renderMobileCard}
      extraFilters={
        <FilterBar
          initialValues={{ reservation_id: applied.reservation_id ?? '', expiringInDays: applied.expiringInDays }}
          resetValues={{ reservation_id: '', expiringInDays: undefined }}
          loading={isLoading}
          onSearch={(values) => {
            setApplied({
              reservation_id: values.reservation_id as string,
              expiringInDays: values.expiringInDays as number | undefined,
            });
            setPage(1);
            setSearchTrigger((t) => t + 1);
          }}
          onReset={() => {
            setApplied({});
            setPage(1);
            setSearchTrigger((t) => t + 1);
          }}
          extraActions={
            <Button
              type="primary"
              style={{ background: '#fa8c16', borderColor: '#fa8c16' }}
              onClick={() => setIssueOpen(true)}
            >
              后台发放
            </Button>
          }
        >
          <Form.Item name="reservation_id" label="优惠券ID">
            <Input placeholder="可选" allowClear style={{ width: 200 }} />
          </Form.Item>
          <Form.Item name="expiringInDays" label="到期筛选">
            <Select
              allowClear
              placeholder="全部"
              style={{ width: 160 }}
              options={[{ label: '15天内到期', value: 15 }]}
            />
          </Form.Item>
        </FilterBar>
      }
    />
    <EditCouponDrawer
      open={!!editId}
      reservationId={editId}
      onClose={() => setEditId(null)}
      onSuccess={() => setSearchTrigger((t) => t + 1)}
    />
    <IssueDrawer open={issueOpen} onClose={() => setIssueOpen(false)} />
    </>
  );
}
