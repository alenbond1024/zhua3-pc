import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Form, Input, message, Select, Segmented, Space, Tag, Typography } from 'antd';
import { ResponsiveDateRangePicker } from '../../components/ResponsiveDateRangePicker';
import dayjs from 'dayjs';
import { daycareOrderApi, appointmentApi } from '../../services/adminApi';
import { useEnums } from '../../hooks/useEnums';
import { ListPageShell } from '../../components/ListPageShell';
import { FilterBar } from '../../components/FilterBar';
import { HorizontalCalendar } from '../../components/HorizontalCalendar';
import { EditAppointmentDrawer } from './EditAppointmentDrawer';
import { EditPriceModal } from './EditPriceModal';
import { OrderIdLinkCell, DogInfoCell, TABLE_COL_WIDTH } from '../../components/TableIdCell';
import { cellEllipsis } from '../../components/TableCellEllipsis';
import { OrderStatusTag } from '../../components/OrderStatusTag';
import { PayAmountCell } from '../../components/PayAmountCell';
import { CheckinFromQrModal } from '../../components/CheckinFromQrModal';
import { useCampusOptions } from '../../hooks/useCampusOptions';
import type { ListResponse } from '../../types/api';
import type { ColumnsType } from 'antd/es/table';
import { dogSnapshotImageUrl, orderSnapshotPetImageUrl } from '../../utils/orderSnapshotImage';

const { Title } = Typography;

const defaultStart = dayjs().startOf('month').format('YYYY-MM-DD');
const defaultEnd = dayjs().endOf('month').format('YYYY-MM-DD');

interface AppliedFilters {
  startDate: string;
  endDate: string;
  order_id?: string;
  status?: string;
  payment_status?: string;
  breedKeyword?: string;
  campus_ids?: string[];
  /** 日历模式：预约状态；空字符串表示不传参（全部） */
  appointment_status?: string;
}

/** 与后端 ENUM_OPTIONS.appointmentStatus 中「已确认」项 value 一致 */
const DEFAULT_CALENDAR_APPOINTMENT_STATUS = 'CONFIRMED';

const defaultApplied: AppliedFilters = {
  startDate: defaultStart,
  endDate: defaultEnd,
  appointment_status: DEFAULT_CALENDAR_APPOINTMENT_STATUS,
};

function getDateKey(createdAt: unknown): string {
  if (createdAt == null) return '';
  const ts = typeof createdAt === 'number' ? createdAt : Number(createdAt);
  if (Number.isNaN(ts)) return '';
  return dayjs(ts).format('YYYY-MM-DD');
}

function getDatesInRange(start: string, end: string): string[] {
  const startD = dayjs(start);
  const endD = dayjs(end);
  const out: string[] = [];
  let d = startD;
  while (!d.isAfter(endD)) {
    out.push(d.format('YYYY-MM-DD'));
    d = d.add(1, 'day');
  }
  return out;
}

const LIST_STALE_TIME_MS = 5 * 60 * 1000; // 5 分钟，返回列表页用缓存不重新请求

type SnapshotDailyPlanDay = {
  date?: string;
  daycare?: { enabled?: boolean };
  boarding?: { enabled?: boolean };
};

function getSnapshotDailyPlan(record: Record<string, unknown>): SnapshotDailyPlanDay[] {
  const snapshot = record.snapshot as { daily_plan?: SnapshotDailyPlanDay[] } | undefined;
  return Array.isArray(snapshot?.daily_plan) ? snapshot.daily_plan : [];
}

function getDailyPlanPreview(record: Record<string, unknown>, max = 3): string[] {
  const plan = getSnapshotDailyPlan(record);
  return plan
    .filter((x) => x && x.date)
    .slice(0, max)
    .map((x) => {
      const tags: string[] = [];
      if (x.daycare?.enabled) tags.push('日托');
      if (x.boarding?.enabled) tags.push('夜托');
      return tags.length > 0 ? `${x.date}(${tags.join('+')})` : String(x.date);
    });
}

/** 用预约首日（日号）+ _id 生成稳定亮色，多天连续同色 */
function getBlockColor(item: Record<string, unknown>): string {
  const first = (item.dates_in_range as string[] | undefined)?.[0];
  const day = first ? parseInt(first.slice(-2), 10) || 1 : 1;
  const idStr = String(item._id ?? '');
  const idHash = idStr.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
  const hue = (day * 37 + idHash) % 360;
  return `hsl(${hue}, 42%, 88%)`;
}

/** 日历卡片：与列表改价逻辑一致，用于「已支付」绿色 Tag */
function calendarItemIsPaid(item: Record<string, unknown>): boolean {
  const paymentStatus = String(item.payment_status ?? '').toUpperCase();
  const paymentStatusDesc = String(item.payment_status_desc ?? '');
  return (
    paymentStatus === 'PAID' ||
    paymentStatus === 'COMPLETED' ||
    paymentStatus === 'SUCCESS' ||
    paymentStatusDesc.includes('已支付')
  );
}

const CALENDAR_TEXT = 'rgba(0,0,0,0.88)';

export default function DaycareOrderList() {
  const { enums: globalEnums } = useEnums();
  const { options: campusOptions, isLoading: campusLoading } = useCampusOptions();
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [applied, setApplied] = useState<AppliedFilters>(defaultApplied);
  const [searchTrigger, setSearchTrigger] = useState(0);
  const [editOrderId, setEditOrderId] = useState<string | null>(null);
  const [editPriceOrderId, setEditPriceOrderId] = useState<string | null>(null);
  const [editPricePayAmount, setEditPricePayAmount] = useState<number | undefined>(undefined);
  const [checkinOpen, setCheckinOpen] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['daycare-order', 'list', page, pageSize, applied, searchTrigger],
    queryFn: () =>
      daycareOrderApi.getList({
        page,
        pageSize,
        startDate: applied.startDate,
        endDate: applied.endDate,
        order_id: applied.order_id?.trim() || undefined,
        status: applied.status || undefined,
        payment_status: applied.payment_status || undefined,
        breedKeyword: applied.breedKeyword || undefined,
        campus_ids: applied.campus_ids && applied.campus_ids.length > 0 ? applied.campus_ids : undefined,
      }),
    enabled: viewMode === 'list',
    staleTime: LIST_STALE_TIME_MS,
  });

  const [calendarSearchTrigger, setCalendarSearchTrigger] = useState(0);

  const calendarQuery = useQuery({
    queryKey: [
      'admin-appointment',
      'getCalendar',
      applied.startDate,
      applied.endDate,
      applied.appointment_status,
      calendarSearchTrigger,
    ],
    queryFn: () =>
      appointmentApi.getCalendar({
        startDate: applied.startDate,
        endDate: applied.endDate,
        ...(applied.appointment_status && applied.appointment_status !== ''
          ? { appointment_status: applied.appointment_status }
          : {}),
      }),
    enabled: viewMode === 'calendar' && calendarSearchTrigger > 0,
    staleTime: LIST_STALE_TIME_MS,
  });

  const res = data as ListResponse<Record<string, unknown>> | undefined;
  const list = useMemo(() => (res?.list ?? []) as Record<string, unknown>[], [res?.list]);
  const total = res?.total ?? 0;

  const calendarRes = calendarQuery.data;
  const calendarList = useMemo(
    () => (calendarRes?.list ?? []) as Record<string, unknown>[],
    [calendarRes?.list]
  );
  const calendarByDateRaw = useMemo(() => calendarRes?.byDate ?? {}, [calendarRes?.byDate]);
  const serverDates = calendarRes?.dates ?? [];
  const calendarDates = serverDates.length > 0 ? serverDates : getDatesInRange(applied.startDate, applied.endDate);

  const { dates, byDate } = useMemo(() => {
    if (viewMode === 'calendar') {
      const byDateRecord: Record<string, Record<string, unknown>[]> = {};
      const dateSet = new Set(calendarDates);
      calendarDates.forEach((d) => { byDateRecord[d] = []; });

      if (Object.keys(calendarByDateRaw).length > 0) {
        const listById = new Map(calendarList.map((apt) => [String(apt._id), apt]));
        for (const dateStr of calendarDates) {
          const ids = calendarByDateRaw[dateStr] ?? [];
          for (const id of ids) {
            const apt = listById.get(String(id));
            if (apt) byDateRecord[dateStr].push(apt);
          }
        }
      } else {
        for (const apt of calendarList) {
          const range = (apt.dates_in_range ?? []) as string[];
          for (const dateStr of range) {
            if (dateSet.has(dateStr) && byDateRecord[dateStr]) byDateRecord[dateStr].push(apt);
          }
        }
      }
      return { dates: calendarDates, byDate: byDateRecord };
    }
    const datesArr = getDatesInRange(applied.startDate, applied.endDate);
    const byDateRecord: Record<string, Record<string, unknown>[]> = {};
    for (const d of datesArr) byDateRecord[d] = [];
    for (const item of list) {
      const key = getDateKey(item.created_at);
      if (key && byDateRecord[key]) byDateRecord[key].push(item);
    }
    return { dates: datesArr, byDate: byDateRecord };
  }, [viewMode, list, applied.startDate, applied.endDate, calendarDates, calendarList, calendarByDateRaw]);

  const isCalendarLoading = viewMode === 'calendar' ? calendarQuery.isLoading : false;
  const calendarError = viewMode === 'calendar' ? calendarQuery.error : null;

  const columns: ColumnsType<Record<string, unknown>> = [
    {
      title: '订单ID',
      dataIndex: '_id',
      key: '_id',
      width: TABLE_COL_WIDTH,
      render: (_, record) => (
        <OrderIdLinkCell value={record._id} detailPath={`/daycare-order/${record._id}`} />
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
      title: '犬种',
      key: 'dog_breed',
      width: 120,
      render: (_, record) => {
        const orderType = String(record.order_type ?? '').toUpperCase();
        if (orderType === 'PACKAGE') return cellEllipsis('-');
        const snapshot = record.snapshot as Record<string, unknown> | undefined;
        const dogInfo = snapshot?.dog_info as Record<string, unknown> | undefined;
        const breed =
          (dogInfo?.breed as string | undefined) ??
          (snapshot?.sub_title as string | undefined) ??
          (snapshot?.breed as string | undefined);
        return cellEllipsis(breed && String(breed).trim() !== '' ? breed : '—');
      },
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
      title: '预约信息',
      key: 'daily_plan_preview',
      width: 220,
      render: (_, record) => {
        const preview = getDailyPlanPreview(record, 3);
        const total = getSnapshotDailyPlan(record).length;
        if (preview.length === 0) return cellEllipsis('无');
        return cellEllipsis(total > preview.length ? `${preview.join('，')} 等${total}天` : preview.join('，'));
      },
    },
    {
      title: '订单备注',
      dataIndex: 'remark',
      key: 'remark',
      width: 140,
      render: (v) => cellEllipsis(v != null && String(v).trim() !== '' ? v : '无'),
    },
    {
      title: '夜托备注',
      dataIndex: 'boarding_remark',
      key: 'boarding_remark',
      width: 140,
      render: (v) => cellEllipsis(v != null && String(v).trim() !== '' ? v : '无'),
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
    {
      title: '更新时间',
      dataIndex: 'updated_at',
      key: 'updated_at',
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

  const renderMobileCard = (record: Record<string, unknown>, actions?: React.ReactNode) => {
    const snapshot = record.snapshot as Record<string, unknown> | undefined;
    const dogImage = orderSnapshotPetImageUrl(snapshot);
    const dogName = (snapshot?.title as string | undefined) ?? '—';
    const createdAt = record.created_at != null
      ? dayjs(Number(record.created_at)).format('MM-DD HH:mm')
      : '—';
    const planPreview = getDailyPlanPreview(record, 2);

    return (
      <Card
        size="small"
        style={{ borderRadius: 8 }}
        styles={{ body: { padding: '10px 12px' } }}
      >
        {/* 顶部：狗狗信息 + 状态标签 */}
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
            {dogImage ? (
              <img src={dogImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : '狗'}
          </span>
          <span style={{ fontWeight: 600, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {dogName}
          </span>
          <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
            <OrderStatusTag text={record.status_desc as string} />
            <OrderStatusTag text={record.payment_status_desc as string} />
          </div>
        </div>

        {/* 中部：订单类型 + 金额 + 时间 */}
        <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.55)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <span>{String(record.order_type_desc ?? '—')}</span>
          <PayAmountCell value={record.pay_amount} />
        </div>
        <div style={{ fontSize: 11, color: 'rgba(0,0,0,0.35)', marginBottom: actions ? 8 : 0 }}>
          {createdAt}
          {planPreview.length > 0 && (
            <span style={{ marginLeft: 8 }}>
              {planPreview.join('，')}
            </span>
          )}
          {!!record.remark && String(record.remark).trim() !== '' && (
            <span style={{ marginLeft: 8, color: 'var(--ant-color-primary)' }}>
              备注: {String(record.remark)}
            </span>
          )}
        </div>

        {/* 操作按钮 */}
        {actions && (
          <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 6, display: 'flex', gap: 4 }}>
            {actions}
          </div>
        )}
      </Card>
    );
  };

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <Title level={4} style={{ margin: 0 }}>
          日托订单
        </Title>
        <Segmented
          value={viewMode}
          onChange={(v) => setViewMode(v as 'list' | 'calendar')}
          options={[
            { label: '列表', value: 'list' },
            { label: '日历', value: 'calendar' },
          ]}
        />
      </div>
      {viewMode === 'list' ? (
        <>
        <ListPageShell
          title=""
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
          extraFilters={
        <FilterBar
          initialValues={{
            dateRange: [dayjs(applied.startDate), dayjs(applied.endDate)],
            order_id: applied.order_id ?? '',
            status: applied.status,
            payment_status: applied.payment_status,
            breedKeyword: applied.breedKeyword ?? '',
            campus_ids: applied.campus_ids,
          }}
          resetValues={{
            dateRange: [dayjs(defaultApplied.startDate), dayjs(defaultApplied.endDate)],
            order_id: '',
            status: undefined,
            payment_status: undefined,
            breedKeyword: '',
            campus_ids: undefined,
          }}
          loading={isLoading}
          onSearch={(values) => {
            const range = values.dateRange as [dayjs.Dayjs, dayjs.Dayjs] | undefined;
            setApplied((prev) => ({
              ...prev,
              startDate: range?.[0]?.format('YYYY-MM-DD') ?? defaultStart,
              endDate: range?.[1]?.format('YYYY-MM-DD') ?? defaultEnd,
              order_id: values.order_id as string | undefined,
              status: values.status as string | undefined,
              payment_status: values.payment_status as string | undefined,
              breedKeyword: values.breedKeyword as string | undefined,
              campus_ids: values.campus_ids as string[] | undefined,
            }));
            setPage(1);
            setSearchTrigger((t) => t + 1);
          }}
          onReset={() => {
            setApplied(defaultApplied);
            setPage(1);
            setSearchTrigger((t) => t + 1);
          }}
          extraActions={(
            <Button
              type="primary"
              style={{ background: '#fa8c16', borderColor: '#fa8c16' }}
              onClick={() => setCheckinOpen(true)}
            >
              入园打卡
            </Button>
          )}
          mobileInlineActions={(
            <Button
              type="primary"
              style={{ background: '#fa8c16', borderColor: '#fa8c16' }}
              onClick={() => setCheckinOpen(true)}
            >
              入园打卡
            </Button>
          )}
        >
          <Form.Item name="order_id" label="订单ID">
            <Input placeholder="可选" allowClear style={{ width: 200 }} />
          </Form.Item>
          <Form.Item name="dateRange" label="预约日期">
            <ResponsiveDateRangePicker allowClear={false} style={{ width: 240 }} />
          </Form.Item>
          <Form.Item name="status" label="订单状态">
            <Select
              allowClear
              placeholder="全部"
              style={{ width: 120 }}
              options={(globalEnums.orderStatus ?? []).map((o) => ({ value: o.value, label: o.label }))}
            />
          </Form.Item>
          <Form.Item name="payment_status" label="支付状态">
            <Select
              allowClear
              placeholder="全部"
              style={{ width: 120 }}
              options={(globalEnums.paymentStatus ?? []).map((o) => ({ value: o.value, label: o.label }))}
            />
          </Form.Item>
          <Form.Item name="breedKeyword" label="犬种">
            <Input placeholder="请输入犬种" allowClear style={{ width: 180 }} />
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
          renderActions={(record) => {
            const st = String(record.status ?? '').toUpperCase();
            const cancelled = st === 'CANCELLED' || st === 'CANCELED' || st === 'CLOSED';
            return (
              <Space size="small">
                {!cancelled && (
                  <Button
                    type="link"
                    size="small"
                    style={{ padding: 0 }}
                    onClick={() => setEditOrderId(String(record._id))}
                  >
                    编辑
                  </Button>
                )}
                <Link to={`/daycare-order/${record._id}`}>
                  <Button type="link" size="small" style={{ padding: 0 }}>
                    查看
                  </Button>
                </Link>
                {!cancelled && (
                  <Button
                    type="link"
                    size="small"
                    style={{ padding: 0 }}
                    onClick={() => handleEditPrice(record)}
                  >
                    改价
                  </Button>
                )}
              </Space>
            );
          }}
          renderMobileCard={renderMobileCard}
        />
        <EditAppointmentDrawer
          open={!!editOrderId}
          orderId={editOrderId}
          highlightDateRange={{ startDate: applied.startDate, endDate: applied.endDate }}
          onClose={() => setEditOrderId(null)}
          onSuccess={() => setSearchTrigger((t) => t + 1)}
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
        <CheckinFromQrModal open={checkinOpen} onClose={() => setCheckinOpen(false)} />
        </>
      ) : (
        <>
          <FilterBar
            initialValues={{
              dateRange: [dayjs(applied.startDate), dayjs(applied.endDate)],
              appointment_status:
                applied.appointment_status === ''
                  ? undefined
                  : (applied.appointment_status ?? DEFAULT_CALENDAR_APPOINTMENT_STATUS),
            }}
            resetValues={{
              dateRange: [dayjs(defaultApplied.startDate), dayjs(defaultApplied.endDate)],
              appointment_status: DEFAULT_CALENDAR_APPOINTMENT_STATUS,
            }}
            loading={isCalendarLoading}
            onSearch={(values) => {
              const range = values.dateRange as [dayjs.Dayjs, dayjs.Dayjs] | undefined;
              const raw = values.appointment_status as string | null | undefined;
              const appointmentStatus =
                raw != null && String(raw).trim() !== '' ? String(raw).trim() : '';
              setApplied((prev) => ({
                ...prev,
                startDate: range?.[0]?.format('YYYY-MM-DD') ?? defaultStart,
                endDate: range?.[1]?.format('YYYY-MM-DD') ?? defaultEnd,
                appointment_status: appointmentStatus,
              }));
              setPage(1);
              setSearchTrigger((t) => t + 1);
              setCalendarSearchTrigger((t) => t + 1);
            }}
            onReset={() => {
              setApplied((prev) => ({
                ...defaultApplied,
                order_id: prev.order_id,
                status: prev.status,
                payment_status: prev.payment_status,
              }));
              setPage(1);
              setSearchTrigger((t) => t + 1);
              setCalendarSearchTrigger((t) => t + 1);
            }}
          >
            <Form.Item name="dateRange" label="预约日期">
              <ResponsiveDateRangePicker allowClear={false} style={{ width: 240 }} />
            </Form.Item>
            <Form.Item name="appointment_status" label="预约状态">
              <Select
                allowClear
                placeholder="全部"
                style={{ minWidth: 140 }}
                options={(globalEnums.appointmentStatus ?? []).map((o) => ({ value: o.value, label: o.label }))}
              />
            </Form.Item>
          </FilterBar>
          <HorizontalCalendar
            dates={dates}
            byDate={byDate}
            loading={isCalendarLoading}
            error={calendarError instanceof Error ? calendarError : null}
            emptyText={calendarSearchTrigger === 0 ? '请选择预约日期范围并点击「查询」加载日历' : '暂无预约'}
            getBlockColor={getBlockColor}
            cardBodyStyle={{ padding: 0 }}
            renderItem={(item, context) => {
              const dogSnapshot = item.dog_snapshot as Record<string, unknown> | undefined;
              const imageUrl = dogSnapshotImageUrl(dogSnapshot);
              const name = String(dogSnapshot?.name ?? '—');
              const statusLabel =
                (item.appointment_status_desc as string | undefined) ??
                (item.appointment_status != null ? String(item.appointment_status) : '');
              const paid = calendarItemIsPaid(item);
              const payTagText =
                paid && String(item.payment_status_desc ?? '').trim() !== ''
                  ? String(item.payment_status_desc).trim()
                  : '已支付';
              const bg = context.blockColor ?? '#f5f5f5';
              return (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    minHeight: 36,
                    padding: '4px 6px',
                    fontSize: 12,
                    background: bg,
                    color: CALENDAR_TEXT,
                  }}
                >
                  <span
                    style={{
                      width: 28,
                      height: 28,
                      flexShrink: 0,
                      borderRadius: '50%',
                      overflow: 'hidden',
                      background: 'rgba(255,255,255,0.8)',
                      color: CALENDAR_TEXT,
                    }}
                  >
                    {imageUrl ? (
                      <img src={imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <span style={{ display: 'block', width: '100%', height: '100%', lineHeight: '28px', textAlign: 'center', fontSize: 10, color: CALENDAR_TEXT }}>
                        狗
                      </span>
                    )}
                  </span>
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: CALENDAR_TEXT }}>
                      {name}
                    </span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
                      {statusLabel ? (
                        <Tag
                          style={{
                            margin: 0,
                            maxWidth: '100%',
                            fontSize: 11,
                            lineHeight: '18px',
                            color: CALENDAR_TEXT,
                            background: '#fff',
                            borderColor: '#d9d9d9',
                          }}
                        >
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
                            {statusLabel}
                          </span>
                        </Tag>
                      ) : null}
                      {paid ? (
                        <Tag color="success" style={{ margin: 0, fontSize: 11, lineHeight: '18px' }}>
                          {payTagText}
                        </Tag>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            }}
            getDetailPath={(r) => (r.order_id ? `/daycare-order/${r.order_id}` : undefined)}
          />
        </>
      )}
    </Space>
  );
}
