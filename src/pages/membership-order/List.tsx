import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Form, Input, message, Select, Space } from 'antd';
import dayjs from 'dayjs';
import { membershipOrderApi } from '../../services/adminApi';
import { ListPageShell } from '../../components/ListPageShell';
import { FilterBar } from '../../components/FilterBar';
import { ResponsiveDateRangePicker } from '../../components/ResponsiveDateRangePicker';
import { EditPriceModal } from './EditPriceModal';
import { EditExpiryDrawer } from './EditExpiryDrawer';
import { OrderIdLinkCell, DogInfoCell, TABLE_COL_WIDTH } from '../../components/TableIdCell';
import { cellEllipsis } from '../../components/TableCellEllipsis';
import { OrderStatusTag } from '../../components/OrderStatusTag';
import { PayAmountCell } from '../../components/PayAmountCell';
import { useCampusOptions } from '../../hooks/useCampusOptions';
import type { ListResponse } from '../../types/api';
import type { ColumnsType } from 'antd/es/table';

const defaultStart = dayjs().startOf('month').format('YYYY-MM-DD');
const defaultEnd = dayjs().endOf('month').format('YYYY-MM-DD');

interface AppliedFilters {
  startDate: string;
  endDate: string;
  order_id?: string;
  campus_ids?: string[];
  status?: string;
  payment_status?: string;
}

const defaultApplied: AppliedFilters = {
  startDate: defaultStart,
  endDate: defaultEnd,
};

export default function MembershipOrderList() {
  const { options: campusOptions, isLoading: campusLoading } = useCampusOptions();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [applied, setApplied] = useState<AppliedFilters>(defaultApplied);
  const [searchTrigger, setSearchTrigger] = useState(0);
  const [editPriceOrderId, setEditPriceOrderId] = useState<string | null>(null);
  const [editPricePayAmount, setEditPricePayAmount] = useState<number | undefined>(undefined);
  const [editExpiryOrderId, setEditExpiryOrderId] = useState<string | null>(null);
  const [editExpiryCurrentValidTo, setEditExpiryCurrentValidTo] = useState<number | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['membership-order', 'list', page, pageSize, applied, searchTrigger],
    queryFn: () =>
      membershipOrderApi.getList({
        page,
        pageSize,
        startDate: applied.startDate,
        endDate: applied.endDate,
        order_id: applied.order_id?.trim() || undefined,
        campus_ids: applied.campus_ids && applied.campus_ids.length > 0 ? applied.campus_ids : undefined,
        status: applied.status || undefined,
        payment_status: applied.payment_status || undefined,
      }),
  });

  const res = data as ListResponse<Record<string, unknown>> | undefined;
  const enums = res?.enums;
  const list = res?.list ?? [];
  const total = res?.total ?? 0;

  const columns: ColumnsType<Record<string, unknown>> = [
    {
      title: '订单ID',
      dataIndex: '_id',
      key: '_id',
      width: TABLE_COL_WIDTH,
      render: (_, record) => (
        <OrderIdLinkCell value={record._id} detailPath={`/membership-order/${record._id}`} />
      ),
    },
    {
      title: '狗狗信息',
      key: 'dog_info',
      width: 140,
      render: (_, record) => (
        <DogInfoCell snapshot={record.snapshot as Record<string, unknown> | undefined} />
      ),
    },
    {
      title: '订单类型',
      dataIndex: 'order_type_desc',
      key: 'order_type_desc',
      width: 100,
      render: (v) => cellEllipsis(v ?? '-'),
    },
    {
      title: '订单状态',
      dataIndex: 'status_desc',
      key: 'status_desc',
      width: 90,
      render: (v) => <OrderStatusTag text={v as string} />,
    },
    {
      title: '支付状态',
      dataIndex: 'payment_status_desc',
      key: 'payment_status_desc',
      width: 90,
      render: (v) => <OrderStatusTag text={v as string} />,
    },
    {
      title: '实付金额',
      key: 'pay_amount',
      width: 100,
      render: (_, record) => <PayAmountCell value={record.pay_amount} />,
    },
    {
      title: '会员创建时间',
      dataIndex: 'member_createAt',
      key: 'member_createAt',
      width: TABLE_COL_WIDTH,
      render: (v: unknown) => {
        if (v == null) return '-';
        const ts = typeof v === 'number' ? v : Number(v);
        return cellEllipsis(Number.isNaN(ts) ? String(v) : dayjs(ts).format('YYYY-MM-DD HH:mm'));
      },
    },
    {
      title: '会员到期时间',
      dataIndex: 'member_LimitAt',
      key: 'member_LimitAt',
      width: TABLE_COL_WIDTH,
      render: (v: unknown) => {
        if (v == null) return '-';
        const ts = typeof v === 'number' ? v : Number(v);
        const dateStr = Number.isNaN(ts) ? String(v) : dayjs(ts).format('YYYY-MM-DD HH:mm');
        const expireAt = Number.isNaN(ts) ? null : ts;
        const daysLeft = expireAt != null ? dayjs(expireAt).endOf('day').diff(dayjs(), 'day') : null;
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
      },
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: TABLE_COL_WIDTH,
      render: (v: unknown) => {
        if (v == null) return '-';
        const ts = typeof v === 'number' ? v : Number(v);
        return cellEllipsis(Number.isNaN(ts) ? String(v) : dayjs(ts).format('YYYY-MM-DD HH:mm'));
      },
    },
  ];

  const handleEditPrice = (record: Record<string, unknown>) => {
    const paymentStatus = String(record.payment_status ?? '').toUpperCase();
    const paymentStatusDesc = String(record.payment_status_desc ?? '');
    const isPaid =
      paymentStatus === 'PAID' ||
      paymentStatus === 'COMPLETED' ||
      paymentStatus === 'SUCCESS' ||
      paymentStatusDesc.includes('已支付');
    if (isPaid) {
      message.warning('已支付状态无法修改订单金额');
      return;
    }
    setEditPriceOrderId(String(record._id));
    const pa = record.pay_amount;
    setEditPricePayAmount(typeof pa === 'number' ? pa : pa != null ? Number(pa) : undefined);
  };

  const handleEditExpiry = (record: Record<string, unknown>) => {
    const v = record.member_LimitAt;
    if (v == null || v === '') {
      message.warning('该订单暂无会员到期时间');
      return;
    }
    const ts = typeof v === 'number' ? v : Number(v);
    if (Number.isNaN(ts)) {
      message.warning('该订单暂无有效到期时间');
      return;
    }
    setEditExpiryOrderId(String(record._id));
    setEditExpiryCurrentValidTo(ts);
  };

  const renderMobileCard = (record: Record<string, unknown>, actions?: React.ReactNode) => {
    const snapshot = record.snapshot as Record<string, unknown> | undefined;
    const dogInfo = snapshot?.dog_info as Record<string, unknown> | undefined;
    const dogName = String(dogInfo?.name ?? snapshot?.title ?? '—');
    const dogIcon = String(dogInfo?.main_image ?? snapshot?.icon ?? '');
    const createdAt =
      record.created_at != null ? dayjs(Number(record.created_at)).format('MM-DD HH:mm') : '—';
    const limitAt =
      record.member_LimitAt != null
        ? dayjs(Number(record.member_LimitAt)).format('YYYY-MM-DD')
        : '—';

    return (
      <Card size="small" style={{ borderRadius: 8 }} styles={{ body: { padding: '10px 12px' } }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <span
            style={{
              width: 36,
              height: 36,
              flexShrink: 0,
              borderRadius: '50%',
              overflow: 'hidden',
              background: '#f5f5f5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 12,
              color: '#999',
            }}
          >
            {dogIcon ? (
              <img src={dogIcon} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              '狗'
            )}
          </span>
          <span
            style={{
              fontWeight: 600,
              flex: 1,
              minWidth: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {dogName}
          </span>
          <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
            <OrderStatusTag text={record.status_desc as string} />
            <OrderStatusTag text={record.payment_status_desc as string} />
          </div>
        </div>
        <div
          style={{
            fontSize: 12,
            color: 'rgba(0,0,0,0.55)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 4,
          }}
        >
          <span>{String(record.order_type_desc ?? '—')}</span>
          <PayAmountCell value={record.pay_amount} />
        </div>
        <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.55)', marginBottom: 4 }}>
          到期：{limitAt}
        </div>
        <div style={{ fontSize: 11, color: 'rgba(0,0,0,0.35)', marginBottom: actions ? 8 : 0 }}>
          {createdAt}
        </div>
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
      title="会员订单"
      loading={isLoading}
      error={error instanceof Error ? error : null}
      data={{ list, total }}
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
            onClick={() => handleEditExpiry(record)}
          >
            编辑
          </Button>
          <Link to={`/membership-order/${record._id}`}>
            <Button type="link" size="small" style={{ padding: 0 }}>
              查看
            </Button>
          </Link>
          <Button
            type="link"
            size="small"
            style={{ padding: 0 }}
            onClick={() => handleEditPrice(record)}
          >
            改价
          </Button>
        </Space>
      )}
      renderMobileCard={renderMobileCard}
      extraFilters={
        <FilterBar
          initialValues={{
            dateRange: [dayjs(defaultApplied.startDate), dayjs(defaultApplied.endDate)],
            order_id: '',
            status: undefined,
            payment_status: undefined,
            campus_ids: applied.campus_ids,
          }}
          resetValues={{
            dateRange: [dayjs(defaultApplied.startDate), dayjs(defaultApplied.endDate)],
            order_id: '',
            status: undefined,
            payment_status: undefined,
            campus_ids: undefined,
          }}
          loading={isLoading}
          onSearch={(values) => {
            const range = values.dateRange as [dayjs.Dayjs, dayjs.Dayjs] | undefined;
            setApplied({
              startDate: range?.[0]?.format('YYYY-MM-DD') ?? defaultStart,
              endDate: range?.[1]?.format('YYYY-MM-DD') ?? defaultEnd,
              order_id: values.order_id as string | undefined,
              campus_ids: values.campus_ids as string[] | undefined,
              status: values.status as string | undefined,
              payment_status: values.payment_status as string | undefined,
            });
            setPage(1);
            setSearchTrigger((t) => t + 1);
          }}
          onReset={() => {
            setApplied(defaultApplied);
            setPage(1);
            setSearchTrigger((t) => t + 1);
          }}
        >
          <Form.Item name="order_id" label="订单ID">
            <Input placeholder="可选" allowClear style={{ width: 200 }} />
          </Form.Item>
          <Form.Item name="dateRange" label="创建时间">
            <ResponsiveDateRangePicker allowClear={false} style={{ width: 240 }} format="YYYY-MM-DD" />
          </Form.Item>
          <Form.Item name="status" label="订单状态">
            <Select
              allowClear
              placeholder="全部"
              style={{ width: 120 }}
              options={enums?.orderStatus?.map((o) => ({ value: o.value, label: o.label })) ?? []}
            />
          </Form.Item>
          <Form.Item name="payment_status" label="支付状态">
            <Select
              allowClear
              placeholder="全部"
              style={{ width: 120 }}
              options={enums?.paymentStatus?.map((o) => ({ value: o.value, label: o.label })) ?? []}
            />
          </Form.Item>
          <Form.Item name="campus_ids" label="园区">
            <Select
              mode="multiple"
              allowClear
              placeholder="全部"
              style={{ minWidth: 220 }}
              loading={campusLoading}
              options={campusOptions}
            />
          </Form.Item>
        </FilterBar>
      }
      getDetailPath={(r) => `/membership-order/${r._id}`}
    />
    <EditPriceModal
      open={!!editPriceOrderId}
      orderId={editPriceOrderId}
      currentPayAmountFen={editPricePayAmount}
      onClose={() => {
        setEditPriceOrderId(null);
        setEditPricePayAmount(undefined);
      }}
      onSuccess={() => setSearchTrigger((t) => t + 1)}
    />
    <EditExpiryDrawer
      open={!!editExpiryOrderId}
      orderId={editExpiryOrderId}
      currentValidTo={editExpiryCurrentValidTo ?? undefined}
      onClose={() => {
        setEditExpiryOrderId(null);
        setEditExpiryCurrentValidTo(null);
      }}
      onSuccess={() => setSearchTrigger((t) => t + 1)}
    />
    </>
  );
}
