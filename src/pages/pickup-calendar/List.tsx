import { useState, useMemo, useCallback, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Form, Segmented, Space, Typography, Tag, Button, Card, Drawer, Input } from 'antd';
import dayjs from 'dayjs';
import { pickupCalendarApi } from '../../services/adminApi';
import { ListPageShell } from '../../components/ListPageShell';
import { FilterBar } from '../../components/FilterBar';
import { ResponsiveDateRangePicker } from '../../components/ResponsiveDateRangePicker';
import { HorizontalCalendar } from '../../components/HorizontalCalendar';
import { TableIdCell, TABLE_COL_WIDTH, DogSnapshotCell } from '../../components/TableIdCell';
import { cellEllipsis } from '../../components/TableCellEllipsis';
import { PickupSlotModal, PickupSlotEditModal } from './PickupSlotModal';
import { PickupSlotDetailPanel, formatPickupAddressLine } from './pickupSlotDetail';
import { useIsMobile } from '../../hooks/useIsMobile';
import type { ColumnsType } from 'antd/es/table';

const { Title } = Typography;

const today = dayjs().format('YYYY-MM-DD');
const defaultMonthStart = dayjs().startOf('month').format('YYYY-MM-DD');
const defaultMonthEnd = dayjs().endOf('month').format('YYYY-MM-DD');

const LIST_STALE_TIME_MS = 5 * 60 * 1000; // 5 分钟，返回列表页用缓存不重新请求

/** 接送类型：接园蓝 / 送回青，与详情 Modal 一致 */
function PickupTypeCell({ record }: { record: Record<string, unknown> }) {
  const t = record.type as string | undefined;
  const typeDesc = record.type_desc as string | undefined;
  const label =
    typeDesc ?? (t === 'pickup' ? '接园' : t === 'pickout' ? '送回' : t != null ? String(t) : '—');
  if (t === 'pickout') return <Tag color="cyan">{label}</Tag>;
  if (t === 'pickup') return <Tag color="blue">{label}</Tag>;
  return <Tag>{label}</Tag>;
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

/** 按接送类型两种颜色：接园 / 送回 */
const PICKUP_COLOR = 'hsl(210, 70%, 90%)';   // 接园-蓝
const PICKOUT_COLOR = 'hsl(145, 45%, 88%)';  // 送回-绿

const DETAIL_BODY_SCROLL = { maxHeight: 'min(80vh, 720px)', overflowY: 'auto' as const };

function getBlockColor(item: Record<string, unknown>): string {
  const t = (item.type ?? '') as string;
  return t === 'pickout' ? PICKOUT_COLOR : PICKUP_COLOR;
}

export default function PickupCalendarList() {
  const isMobile = useIsMobile();
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('calendar');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [applied, setApplied] = useState({
    startDate: defaultMonthStart,
    endDate: defaultMonthEnd,
    dogNameKeyword: '',
  });
  const [searchTrigger, setSearchTrigger] = useState(0);
  /** 日历：详情+编辑同一 Modal */
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);
  const [calendarModalRecord, setCalendarModalRecord] = useState<Record<string, unknown> | null>(null);
  /** 列表：详情侧拉 */
  const [listDrawerOpen, setListDrawerOpen] = useState(false);
  const [listDrawerRecord, setListDrawerRecord] = useState<Record<string, unknown> | null>(null);
  /** 列表：仅编辑弹窗 */
  const [listEditOpen, setListEditOpen] = useState(false);
  const [listEditRecord, setListEditRecord] = useState<Record<string, unknown> | null>(null);

  const openCalendarSlotModal = useCallback((record: Record<string, unknown>) => {
    setCalendarModalRecord(record);
    setCalendarModalOpen(true);
  }, []);

  const closeCalendarModal = useCallback(() => {
    setCalendarModalOpen(false);
    setCalendarModalRecord(null);
  }, []);

  const openListDetailDrawer = useCallback((record: Record<string, unknown>) => {
    setListDrawerRecord(record);
    setListDrawerOpen(true);
  }, []);

  const closeListDrawer = useCallback(() => {
    setListDrawerOpen(false);
    setListDrawerRecord(null);
  }, []);

  const openListEditModal = useCallback((record: Record<string, unknown>) => {
    setListEditRecord(record);
    setListEditOpen(true);
  }, []);

  const closeListEditModal = useCallback(() => {
    setListEditOpen(false);
    setListEditRecord(null);
  }, []);

  const calendarPageSize = 500;
  const { data, isLoading, error } = useQuery({
    queryKey: [
      'pickup-calendar',
      'list',
      viewMode === 'calendar' ? 1 : page,
      viewMode === 'calendar' ? calendarPageSize : pageSize,
      applied.startDate,
      applied.endDate,
      searchTrigger,
    ],
    queryFn: () =>
      pickupCalendarApi.getList({
        page: viewMode === 'calendar' ? 1 : page,
        pageSize: viewMode === 'calendar' ? calendarPageSize : pageSize,
        startDate: applied.startDate,
        endDate: applied.endDate,
        dogNameKeyword: applied.dogNameKeyword || undefined,
      }),
    staleTime: LIST_STALE_TIME_MS,
  });

  const rawList = (data as { list?: Record<string, unknown>[]; total?: number } | undefined)?.list;
  const list = useMemo(() => rawList ?? [], [rawList]);
  const total = (data as { total?: number } | undefined)?.total ?? 0;

  const { dates, byDate } = useMemo(() => {
    const datesArr = getDatesInRange(applied.startDate, applied.endDate);
    const byDateRecord: Record<string, Record<string, unknown>[]> = {};
    for (const d of datesArr) byDateRecord[d] = [];
    for (const item of list) {
      const key = (item.date ?? '') as string;
      if (key && byDateRecord[key]) byDateRecord[key].push(item);
    }
    return { dates: datesArr, byDate: byDateRecord };
  }, [list, applied.startDate, applied.endDate]);

  const columns: ColumnsType<Record<string, unknown>> = [
    {
      title: 'ID',
      dataIndex: '_id',
      key: '_id',
      width: TABLE_COL_WIDTH,
      render: (_, record) => <TableIdCell value={record._id} />,
    },
    {
      title: '狗狗信息',
      key: 'dog_snapshot',
      width: 220,
      render: (_, record) => <DogSnapshotCell snapshot={record.dog_snapshot as Record<string, unknown> | null} />,
    },
    {
      title: '日期',
      dataIndex: 'date',
      key: 'date',
      width: 120,
      render: (v) => cellEllipsis(v ?? '—'),
    },
    {
      title: '时间',
      dataIndex: 'time',
      key: 'time',
      width: 100,
      render: (v, record) => {
        const t = v ?? record.slot_time ?? record.time_slot;
        return cellEllipsis(t ?? '—');
      },
    },
    {
      title: '类型',
      key: 'pickup_type',
      width: 100,
      render: (_, record) => <PickupTypeCell record={record} />,
    },
    {
      title: '地址',
      key: 'address',
      width: 240,
      render: (_, record) => {
        const addr = record.address_snapshot as Parameters<typeof formatPickupAddressLine>[0];
        return cellEllipsis(formatPickupAddressLine(addr));
      },
    },
    {
      title: '地址备注',
      key: 'address_remark',
      width: TABLE_COL_WIDTH,
      render: (_, record) => {
        const addr = record.address_snapshot as { remark?: string } | undefined;
        const addressRemark = addr?.remark != null ? String(addr.remark).trim() : '';
        return cellEllipsis(addressRemark || '—');
      },
    },
    {
      title: '后台备注',
      key: 'backend_remark',
      width: TABLE_COL_WIDTH,
      render: (_, record) => {
        const backendRemark = record.remark != null ? String(record.remark).trim() : '';
        return cellEllipsis(backendRemark || '—');
      },
    },
    {
      title: '账号电话',
      key: 'owner_phone',
      width: 130,
      render: (_, record) => {
        const owner = record.owner_snapshot as { phone?: string } | undefined;
        return cellEllipsis(owner?.phone ?? '—');
      },
    },
    {
      title: '联系电话',
      key: 'owner_contact_phone',
      width: 130,
      render: (_, record) => {
        const owner = record.owner_snapshot as { contact_phone?: string } | undefined;
        return cellEllipsis(owner?.contact_phone ?? '—');
      },
    },
  ];

  const renderPickupMobileCard = (record: Record<string, unknown>, actions?: ReactNode) => {
    const dog = record.dog_snapshot as { name?: string; main_image?: string; current_weight?: number } | undefined;
    const owner = record.owner_snapshot as { phone?: string; contact_phone?: string } | undefined;
    const addr = record.address_snapshot as { detail?: string; remark?: string; building?: string; unit?: string; door?: string; address_display?: string };
    const t = record.type as string | undefined;
    const typeDesc = record.type_desc as string | undefined;
    const label =
      typeDesc ?? (t === 'pickup' ? '接园' : t === 'pickout' ? '送回' : String(t ?? '—'));
    const time = (record.time ?? record.slot_time ?? record.time_slot ?? '') as string;

    return (
      <Card size="small" style={{ borderRadius: 8 }} styles={{ body: { padding: '10px 12px' } }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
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
            {dog?.main_image ? (
              <img src={dog.main_image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              '狗'
            )}
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {dog?.name ?? '—'}
            </div>
            {dog?.current_weight != null ? (
              <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>体重 {dog.current_weight} kg</div>
            ) : null}
          </div>
          {t === 'pickout' ? (
            <Tag color="cyan">{label}</Tag>
          ) : t === 'pickup' ? (
            <Tag color="blue">{label}</Tag>
          ) : (
            <Tag>{label}</Tag>
          )}
        </div>
        <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.55)', marginBottom: 4 }}>
          {String(record.date ?? '—')} {time}
        </div>
        <div style={{ fontSize: 12, marginBottom: 4 }}>账号电话：{owner?.phone ?? '—'}</div>
        <div style={{ fontSize: 12, marginBottom: 4 }}>联系电话：{owner?.contact_phone ?? '—'}</div>
        <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.65)' }}>{formatPickupAddressLine(addr)}</div>
        {String(record.remark ?? '').trim() || String(addr?.remark ?? '').trim() ? (
          <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)', marginTop: 4 }}>
            备注：{String(record.remark ?? '').trim() || String(addr?.remark ?? '').trim()}
          </div>
        ) : null}
        {actions ? (
          <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 8, marginTop: 8 }}>{actions}</div>
        ) : null}
      </Card>
    );
  };

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <Title level={4} style={{ margin: 0 }}>
          接送订单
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
          actionColumnWidth={200}
          renderActions={(record) => (
            <Space size="small">
              <Button type="link" size="small" style={{ padding: 0 }} onClick={() => openListEditModal(record)}>
                编辑
              </Button>
              <Button type="link" size="small" style={{ padding: 0 }} onClick={() => openListDetailDrawer(record)}>
                查看
              </Button>
            </Space>
          )}
          renderMobileCard={renderPickupMobileCard}
          extraFilters={
            <FilterBar
              initialValues={{
                dateRange: [dayjs(applied.startDate), dayjs(applied.endDate)],
                dogNameKeyword: applied.dogNameKeyword,
              }}
              resetValues={{
                dateRange: [dayjs(defaultMonthStart), dayjs(defaultMonthEnd)],
                dogNameKeyword: '',
              }}
              loading={isLoading}
              onSearch={(values) => {
                const range = values.dateRange as [dayjs.Dayjs, dayjs.Dayjs] | undefined;
                setApplied({
                  startDate: range?.[0]?.format('YYYY-MM-DD') ?? today,
                  endDate: range?.[1]?.format('YYYY-MM-DD') ?? today,
                  dogNameKeyword: String(values.dogNameKeyword ?? ''),
                });
                setPage(1);
                setSearchTrigger((t) => t + 1);
              }}
              onReset={() => {
                setApplied({ startDate: defaultMonthStart, endDate: defaultMonthEnd, dogNameKeyword: '' });
                setPage(1);
                setSearchTrigger((t) => t + 1);
              }}
            >
              <Form.Item name="dateRange" label="日期">
                <ResponsiveDateRangePicker allowClear={false} style={{ width: 240 }} />
              </Form.Item>
              <Form.Item name="dogNameKeyword" label="狗名">
                <Input placeholder="请输入狗名" allowClear style={{ width: 180 }} />
              </Form.Item>
            </FilterBar>
          }
        />
      ) : (
        <>
          <FilterBar
            initialValues={{
              dateRange: [dayjs(applied.startDate), dayjs(applied.endDate)],
              dogNameKeyword: applied.dogNameKeyword,
            }}
            resetValues={{
              dateRange: [dayjs(defaultMonthStart), dayjs(defaultMonthEnd)],
              dogNameKeyword: '',
            }}
            loading={isLoading}
            onSearch={(values) => {
              const range = values.dateRange as [dayjs.Dayjs, dayjs.Dayjs] | undefined;
              setApplied({
                startDate: range?.[0]?.format('YYYY-MM-DD') ?? defaultMonthStart,
                endDate: range?.[1]?.format('YYYY-MM-DD') ?? defaultMonthEnd,
                dogNameKeyword: String(values.dogNameKeyword ?? ''),
              });
              setPage(1);
              setSearchTrigger((t) => t + 1);
            }}
            onReset={() => {
              setApplied({ startDate: defaultMonthStart, endDate: defaultMonthEnd, dogNameKeyword: '' });
              setPage(1);
              setSearchTrigger((t) => t + 1);
            }}
          >
            <Form.Item name="dateRange" label="日期">
              <ResponsiveDateRangePicker allowClear={false} style={{ width: 240 }} />
            </Form.Item>
            <Form.Item name="dogNameKeyword" label="狗名">
              <Input placeholder="请输入狗名" allowClear style={{ width: 180 }} />
            </Form.Item>
          </FilterBar>
          <HorizontalCalendar
            dates={dates}
            byDate={byDate}
            loading={isLoading}
            error={error instanceof Error ? error : null}
            emptyText="暂无订单"
            getBlockColor={getBlockColor}
            onItemClick={(item) => openCalendarSlotModal(item)}
            cardBodyStyle={{ padding: 0 }}
            renderItem={(item, context) => {
              const dogSnapshot = item.dog_snapshot as {
                name?: string;
                main_image?: string;
                current_weight?: number;
                breed?: string;
              } | undefined;
              const imageUrl = (dogSnapshot?.main_image ?? '') as string;
              const name = (dogSnapshot?.name ?? '—') as string;
              const weight = dogSnapshot?.current_weight;
              const breed = dogSnapshot?.breed;
              const typeRaw = item.type as string | undefined;
              const typeDesc = (item.type_desc ?? (typeRaw === 'pickout' ? '送回' : '接园')) as string;
              const time = (item.time ?? item.slot_time ?? item.time_slot ?? '') as string;
              const addr = item.address_snapshot as Parameters<typeof formatPickupAddressLine>[0];
              const address = formatPickupAddressLine(addr);
              const bg = context.blockColor ?? '#f5f5f5';
              const typeTag =
                typeRaw === 'pickout' ? (
                  <Tag color="cyan" style={{ marginInlineEnd: 4, marginBottom: 0 }}>
                    {typeDesc}
                  </Tag>
                ) : typeRaw === 'pickup' ? (
                  <Tag color="blue" style={{ marginInlineEnd: 4, marginBottom: 0 }}>
                    {typeDesc}
                  </Tag>
                ) : (
                  <Tag style={{ marginInlineEnd: 4, marginBottom: 0 }}>{typeDesc}</Tag>
                );
              return (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    minHeight: 36,
                    fontSize: 12,
                    background: bg,
                    padding: '4px 6px',
                    overflow: 'hidden',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        flexShrink: 0,
                        borderRadius: '50%',
                        overflow: 'hidden',
                        background: 'rgba(255,255,255,0.8)',
                      }}
                    >
                      {imageUrl ? (
                        <img src={imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <span style={{ display: 'block', width: '100%', height: '100%', lineHeight: '28px', textAlign: 'center', fontSize: 10 }}>狗</span>
                      )}
                    </span>
                    <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</div>
                      {breed != null && String(breed).trim() !== '' ? (
                        <div style={{ fontSize: 10, color: 'rgba(0,0,0,0.5)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{breed}</div>
                      ) : null}
                      {weight != null && !Number.isNaN(Number(weight)) ? (
                        <div style={{ fontSize: 10, color: 'rgba(0,0,0,0.5)' }}>体重 {weight} kg</div>
                      ) : null}
                    </div>
                  </div>
                  <div style={{ fontWeight: 500, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                    {typeTag}
                    {time ? <span>{time}</span> : null}
                  </div>
                  {address !== '—' ? (
                    <div
                      style={{
                        minWidth: 0,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        fontSize: 11,
                        color: 'rgba(0,0,0,0.65)',
                      }}
                      title={address}
                    >
                      {address}
                    </div>
                  ) : null}
                </div>
              );
            }}
          />
        </>
      )}
      <Drawer
        title="接送时段详情"
        open={listDrawerOpen}
        onClose={closeListDrawer}
        width={isMobile ? '100%' : 520}
        destroyOnClose
        styles={{ body: { ...DETAIL_BODY_SCROLL, paddingTop: 12 } }}
      >
        {listDrawerRecord ? <PickupSlotDetailPanel record={listDrawerRecord} /> : null}
      </Drawer>
      <PickupSlotEditModal
        key={listEditOpen && listEditRecord ? `${String(listEditRecord._id)}-edit` : 'pickup-edit-closed'}
        open={listEditOpen}
        onClose={closeListEditModal}
        record={listEditRecord}
      />
      <PickupSlotModal
        key={calendarModalOpen && calendarModalRecord ? String(calendarModalRecord._id) : 'pickup-calendar-modal-closed'}
        open={calendarModalOpen}
        onClose={closeCalendarModal}
        record={calendarModalRecord}
      />
    </Space>
  );
}
