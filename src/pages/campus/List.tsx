import { useState, useMemo, useCallback, useRef, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { CloseOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Form, Popconfirm, Segmented, Select, Space, Tag, Typography, message } from 'antd';
import dayjs from 'dayjs';
import { campusApi } from '../../services/adminApi';
import { ListPageShell } from '../../components/ListPageShell';
import { FilterBar } from '../../components/FilterBar';
import { ResponsiveDateRangePicker } from '../../components/ResponsiveDateRangePicker';
import { HorizontalCalendar } from '../../components/HorizontalCalendar';
import { TableIdCell, TABLE_COL_WIDTH } from '../../components/TableIdCell';
import { cellEllipsis } from '../../components/TableCellEllipsis';
import { EditCampusDrawer } from './EditCampusDrawer';
import { CampusCalendarDayModal } from './CampusCalendarDayModal';
import type { Campus, CampusCalendar } from '../../types/campus';
import type { ColumnsType } from 'antd/es/table';

const { Title } = Typography;

const defaultMonthStart = dayjs().startOf('month').format('YYYY-MM-DD');
const defaultMonthEnd = dayjs().endOf('month').format('YYYY-MM-DD');

const LIST_STALE_MS = 5 * 60 * 1000;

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

const OPEN_COLOR = 'hsl(145, 45%, 88%)';
const CLOSED_COLOR = 'hsl(0, 55%, 90%)';

function getCampusDayBlockColor(item: CampusCalendar): string {
  const s = item.status;
  if (s === 'CLOSED' || s === 'LIMITED') return CLOSED_COLOR;
  return OPEN_COLOR;
}

function CampusCalDayCell({
  item,
  showDelete,
  blockBg,
  onDelete,
  isDeletePending,
  onBeforePopconfirmClose,
}: {
  item: CampusCalendar;
  showDelete: boolean;
  blockBg: string;
  onDelete: () => void;
  isDeletePending: boolean;
  /** Popconfirm 关闭/确定后短时间内屏蔽卡片 click，避免穿透触发编辑 */
  onBeforePopconfirmClose?: () => void;
}) {
  const [hover, setHover] = useState(false);
  const [popOpen, setPopOpen] = useState(false);
  const showClose = showDelete && (hover || popOpen || isDeletePending);

  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => {
        if (!popOpen && !isDeletePending) setHover(false);
      }}
      style={{
        position: 'relative',
        padding: '6px 8px',
        background: blockBg,
        borderRadius: 4,
        minHeight: 44,
      }}
    >
      {showDelete ? (
        <Popconfirm
          title="确定删除该日的园区日历？"
          description="删除后不可恢复"
          okText="删除"
          cancelText="取消"
          okButtonProps={{ danger: true }}
          open={popOpen}
          onOpenChange={(open) => {
            setPopOpen(open);
            if (!open) onBeforePopconfirmClose?.();
          }}
          onConfirm={() => {
            onBeforePopconfirmClose?.();
            onDelete();
            setPopOpen(false);
          }}
        >
          <Button
            type="text"
            danger
            size="small"
            icon={<CloseOutlined style={{ fontSize: 10, lineHeight: 1 }} />}
            aria-label="删除该日日历"
            loading={isDeletePending}
            style={{
              position: 'absolute',
              top: 2,
              right: 2,
              zIndex: 2,
              width: 18,
              height: 18,
              minWidth: 18,
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: showClose ? 1 : 0,
              pointerEvents: showClose ? 'auto' : 'none',
              transition: 'opacity 0.15s ease',
            }}
            onClick={(e) => {
              e.stopPropagation();
            }}
            onMouseDown={(e) => {
              e.stopPropagation();
            }}
          />
        </Popconfirm>
      ) : null}
      <div style={{ fontWeight: 600, fontSize: 12 }}>
        <Tag color={item.status === 'CLOSED' || item.status === 'LIMITED' ? 'red' : 'green'}>
          {item.status_desc ?? item.status ?? '—'}
        </Tag>
      </div>
      {(item.type_desc ?? item.type) ? (
        <div style={{ fontSize: 11, marginTop: 4, color: 'rgba(0,0,0,0.65)' }}>
          {String(item.type_desc ?? item.type)}
        </div>
      ) : null}
      {String(item.reason ?? '').trim() ? (
        <div style={{ fontSize: 11, marginTop: 4, color: 'rgba(0,0,0,0.55)' }}>{String(item.reason).trim()}</div>
      ) : null}
    </div>
  );
}

const SUPPRESS_ITEM_CLICK_MS = 400;

export default function CampusList() {
  const queryClient = useQueryClient();
  const suppressItemClickUntilRef = useRef(0);
  const armSuppressCalendarItemClick = useCallback(() => {
    suppressItemClickUntilRef.current = Date.now() + SUPPRESS_ITEM_CLICK_MS;
  }, []);
  const shouldSuppressCalendarItemClick = useCallback(
    () => Date.now() < suppressItemClickUntilRef.current,
    []
  );

  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [applied, setApplied] = useState({ startDate: defaultMonthStart, endDate: defaultMonthEnd });
  const [campusId, setCampusId] = useState<string | undefined>();
  const [calendarSearchTrigger, setCalendarSearchTrigger] = useState(0);

  const [editDrawerId, setEditDrawerId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [dayModalOpen, setDayModalOpen] = useState(false);
  const [dayModalDate, setDayModalDate] = useState<string | null>(null);
  const [dayModalItem, setDayModalItem] = useState<CampusCalendar | null>(null);

  const { data: optionsRes } = useQuery({
    queryKey: ['campus', 'options'],
    queryFn: () => campusApi.getList({ page: 1, pageSize: 200 }),
    staleTime: LIST_STALE_MS,
  });

  const campusOptions = useMemo(
    () =>
      (optionsRes?.list ?? []).map((c) => ({
        value: c._id,
        label: c.name ?? c._id,
      })),
    [optionsRes?.list]
  );

  const { data, isLoading, error } = useQuery({
    queryKey: ['campus', 'list', page, pageSize],
    queryFn: () => campusApi.getList({ page, pageSize }),
    enabled: viewMode === 'list',
    staleTime: LIST_STALE_MS,
  });

  const {
    data: calData,
    isLoading: calLoading,
    error: calError,
  } = useQuery({
    queryKey: ['campus', 'calendar', campusId ?? 'default', applied.startDate, applied.endDate, calendarSearchTrigger],
    queryFn: () =>
      campusApi.getCalendar({
        campus_id: campusId,
        startDate: applied.startDate,
        endDate: applied.endDate,
      }),
    enabled: viewMode === 'calendar',
    staleTime: LIST_STALE_MS,
  });

  const list = useMemo(() => (data?.list ?? []) as Campus[], [data?.list]);
  const total = data?.total ?? 0;

  const calList = useMemo(() => (calData?.list ?? []) as CampusCalendar[], [calData?.list]);
  const calCampus = calData?.campus;
  const campusDisabled = calCampus != null && Number(calCampus.status) === 0;

  const effectiveCampusId = campusId ?? calCampus?._id;

  const { dates, byDate } = useMemo(() => {
    const datesArr = getDatesInRange(applied.startDate, applied.endDate);
    const byDateRecord: Record<string, CampusCalendar[]> = {};
    for (const d of datesArr) byDateRecord[d] = [];
    for (const item of calList) {
      const key = (item.date ?? '') as string;
      if (key && byDateRecord[key]) byDateRecord[key].push(item);
    }
    return { dates: datesArr, byDate: byDateRecord };
  }, [calList, applied.startDate, applied.endDate]);

  /** 日历维护仅允许今天及未来（含今天） */
  const isCalendarDateEditable = useCallback((dateStr: string) => {
    return !dayjs(dateStr).startOf('day').isBefore(dayjs().startOf('day'));
  }, []);

  const openDayModal = useCallback(
    (item: CampusCalendar | null, dateStr: string) => {
      if (!isCalendarDateEditable(dateStr)) {
        message.warning('仅可维护今天及以后的日期');
        return;
      }
      if (campusDisabled) {
        message.warning('当前园区已停用，无法编辑日历');
        return;
      }
      if (!effectiveCampusId) {
        message.warning('无法解析园区 ID，请先在上方选择园区或等待日历加载完成');
        return;
      }
      setDayModalItem(item);
      setDayModalDate(dateStr);
      setDayModalOpen(true);
    },
    [campusDisabled, effectiveCampusId, isCalendarDateEditable]
  );

  const closeDayModal = useCallback(() => {
    setDayModalOpen(false);
    setDayModalDate(null);
    setDayModalItem(null);
  }, []);

  const deleteCalendarMutation = useMutation({
    mutationFn: async (p: { item: CampusCalendar; dateStr: string }) => {
      const { item, dateStr } = p;
      const id = item._id != null && String(item._id).trim() !== '' ? String(item._id).trim() : '';
      if (id) {
        return campusApi.deleteCalendarDay({ _id: id });
      }
      const cid = effectiveCampusId;
      if (!cid) {
        throw new Error('无法解析园区，无法删除');
      }
      const d = (item.date as string | undefined) || dateStr;
      if (!d) {
        throw new Error('缺少日期');
      }
      return campusApi.deleteCalendarDay({ campus_id: cid, date: d });
    },
    onSuccess: () => {
      message.success('已删除');
      queryClient.invalidateQueries({ queryKey: ['campus', 'calendar'] });
    },
    onError: (e: Error) => {
      message.error(e.message || '删除失败');
    },
  });

  const columns: ColumnsType<Campus> = [
    {
      title: '园区ID',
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
      title: '状态',
      dataIndex: 'status_desc',
      key: 'status_desc',
      width: 100,
      render: (v, record) => cellEllipsis(v ?? record.status),
    },
  ];

  const renderCampusMobileCard = (record: Campus, actions?: ReactNode) => (
    <Card size="small" style={{ borderRadius: 8 }} styles={{ body: { padding: '10px 12px' } }}>
      <div style={{ fontWeight: 600, marginBottom: 6 }}>{record.name ?? '—'}</div>
      <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.55)', marginBottom: 4 }}>
        ID：<TableIdCell value={record._id} />
      </div>
      <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.55)' }}>状态：{record.status_desc ?? record.status ?? '—'}</div>
      {actions ? (
        <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 8, marginTop: 8 }}>{actions}</div>
      ) : null}
    </Card>
  );

  const calendarEnums = calData?.enums;
  const statusEnumOpts =
    calendarEnums?.calendarStatus ?? calendarEnums?.campusCalendarStatus ?? calendarEnums?.status;
  const typeEnumOpts = calendarEnums?.calendarType ?? calendarEnums?.campusCalendarType ?? calendarEnums?.type;
  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <Title level={4} style={{ margin: 0 }}>
          园区管理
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
        <ListPageShell<Campus>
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
          actionColumnWidth={160}
          renderActions={(record) => (
            <Space size="small">
              <Button type="link" size="small" style={{ padding: 0 }} onClick={() => setEditDrawerId(record._id)}>
                编辑
              </Button>
              <Link to={`/campus/${record._id}`}>
                <Button type="link" size="small" style={{ padding: 0 }}>
                  查看
                </Button>
              </Link>
            </Space>
          )}
          headerActions={
            <Button type="primary" onClick={() => setCreateOpen(true)}>
              新建园区
            </Button>
          }
          renderMobileCard={renderCampusMobileCard}
        />
      ) : (
        <>
          <FilterBar
            initialValues={{
              dateRange: [dayjs(applied.startDate), dayjs(applied.endDate)],
              campusId: campusId,
            }}
            resetValues={{
              dateRange: [dayjs(defaultMonthStart), dayjs(defaultMonthEnd)],
              campusId: undefined,
            }}
            loading={calLoading}
            onSearch={(values) => {
              const range = values.dateRange as [dayjs.Dayjs, dayjs.Dayjs] | undefined;
              setApplied({
                startDate: range?.[0]?.format('YYYY-MM-DD') ?? defaultMonthStart,
                endDate: range?.[1]?.format('YYYY-MM-DD') ?? defaultMonthEnd,
              });
              setCampusId(values.campusId as string | undefined);
              setCalendarSearchTrigger((t) => t + 1);
            }}
            onReset={() => {
              setApplied({ startDate: defaultMonthStart, endDate: defaultMonthEnd });
              setCampusId(undefined);
              setCalendarSearchTrigger((t) => t + 1);
            }}
          >
            <Form.Item name="campusId" label="园区">
              <Select
                allowClear
                placeholder="不选则使用默认园区"
                options={campusOptions}
                style={{ minWidth: 200 }}
                showSearch
                optionFilterProp="label"
              />
            </Form.Item>
            <Form.Item name="dateRange" label="日期范围">
              <ResponsiveDateRangePicker allowClear={false} style={{ width: 240 }} />
            </Form.Item>
          </FilterBar>

          {calCampus ? (
            <Space wrap>
              <Typography.Text type="secondary">
                当前：{calCampus.name ?? calCampus._id}
                {calCampus.status_desc ? `（${calCampus.status_desc}）` : null}
              </Typography.Text>
            </Space>
          ) : null}

          {campusDisabled ? (
            <Alert type="warning" showIcon message="当前园区已停用，日历不可编辑" />
          ) : null}

          <HorizontalCalendar<CampusCalendar>
            dates={dates}
            byDate={byDate}
            loading={calLoading}
            error={calError instanceof Error ? calError : null}
            canInteractEmptyCell={(d) => isCalendarDateEditable(d)}
            canInteractItem={(_, ctx) => isCalendarDateEditable(ctx.date)}
            shouldSuppressItemClick={shouldSuppressCalendarItemClick}
            getBlockColor={getCampusDayBlockColor}
            onItemClick={(item, ctx) => openDayModal(item, ctx.date)}
            onDateHeaderEdit={(d) => {
              const items = byDate[d] ?? [];
              openDayModal(items[0] ?? null, d);
            }}
            isDateHeaderEditEnabled={(d) => !campusDisabled && isCalendarDateEditable(d)}
            cardBodyStyle={{ padding: 0 }}
            renderItem={(item, context) => {
              if (context.isContinuation) {
                return (
                  <div
                    style={{
                      minHeight: 48,
                      background: context.blockColor ?? getCampusDayBlockColor(item),
                      borderRadius: 4,
                    }}
                  />
                );
              }
              const showDelete = !campusDisabled && isCalendarDateEditable(context.date);
              const blockBg = context.blockColor ?? getCampusDayBlockColor(item);
              return (
                <CampusCalDayCell
                  item={item}
                  showDelete={showDelete}
                  blockBg={blockBg}
                  isDeletePending={deleteCalendarMutation.isPending}
                  onBeforePopconfirmClose={armSuppressCalendarItemClick}
                  onDelete={() => deleteCalendarMutation.mutate({ item, dateStr: context.date })}
                />
              );
            }}
          />
        </>
      )}

      <EditCampusDrawer
        open={!!editDrawerId}
        campusId={editDrawerId}
        onClose={() => setEditDrawerId(null)}
        onSuccess={() => setEditDrawerId(null)}
      />
      <EditCampusDrawer
        open={createOpen}
        campusId={null}
        onClose={() => setCreateOpen(false)}
        onSuccess={() => setCreateOpen(false)}
      />

      <CampusCalendarDayModal
        open={dayModalOpen}
        campusId={effectiveCampusId}
        date={dayModalDate}
        initialItem={dayModalItem}
        statusOptions={statusEnumOpts}
        typeOptions={typeEnumOpts}
        onClose={closeDayModal}
        onSuccess={() => setCalendarSearchTrigger((t) => t + 1)}
      />
    </Space>
  );
}
