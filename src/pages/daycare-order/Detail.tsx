import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { daycareOrderApi } from '../../services/adminApi';
import { dogSnapshotImageUrl, orderSnapshotPetImageUrl } from '../../utils/orderSnapshotImage';
import { DetailPageShell } from '../../components/DetailPageShell';
import { DescriptionBlock } from '../../components/DescriptionBlock';

/** 金额展示（与 PayAmountCell 一致：后端为分则除以 100） */
function AmountYuan({ value }: { value?: unknown }) {
  if (value == null || value === '') return <>—</>;
  const n = Number(value);
  if (Number.isNaN(n)) return <>{String(value)}</>;
  const yuan = (n / 100).toFixed(2);
  return <>{yuan} 元</>;
}

/** 实付金额绿色高亮 */
function PayAmountHighlight({ value }: { value?: unknown }) {
  if (value == null || value === '') return <>—</>;
  const n = Number(value);
  if (Number.isNaN(n)) return <>{String(value)}</>;
  const yuan = (n / 100).toFixed(2);
  return (
    <span style={{ color: 'var(--ant-color-success)', fontWeight: 600 }}>
      {yuan} 元
    </span>
  );
}

type DailyPlanDay = {
  date?: string;
  daycare?: { enabled?: boolean };
  boarding?: { enabled?: boolean };
  pickup_in?: {
    enabled?: boolean;
    time?: string;
    datetime?: string;
    status?: string;
    pickup_in_status_desc?: string;
  };
  pickup_out?: {
    enabled?: boolean;
    time?: string;
    datetime?: string;
    status?: string;
    pickup_out_status_desc?: string;
  };
  attendance_status_desc?: string;
};

function formatDayActivity(day: DailyPlanDay): string {
  const parts: string[] = [];
  if (day.daycare?.enabled) parts.push('日托');
  if (day.boarding?.enabled) parts.push('寄宿');
  if (day.pickup_in?.enabled) {
    const t = day.pickup_in?.time || '—';
    parts.push(`接狗 ${t}`);
  }
  if (day.pickup_out?.enabled) {
    const t = day.pickup_out?.time || '—';
    parts.push(`送狗 ${t}`);
  }
  return parts.length > 0 ? parts.join(' · ') : '—';
}

type BenefitSnapshot = {
  type?: string;
  enum?: string;
  entitlement_ids?: string[];
  entitlement_names?: string[];
  discount_amount?: number;
};

export default function DaycareOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, error } = useQuery({
    queryKey: ['daycare-order', 'detail', id],
    queryFn: () => daycareOrderApi.getDetail({ order_id: id! }),
    enabled: !!id,
  });

  const order = data?.order as Record<string, unknown> | undefined;
  const appointment = data?.appointment as Record<string, unknown> | undefined;
  const dailyPlan = (appointment?.daily_plan as DailyPlanDay[] | undefined) ?? [];

  const snapshot = order?.snapshot as Record<string, unknown> | undefined;
  const dogSnapshot = appointment?.dog_snapshot as Record<string, unknown> | undefined;
  const dogName = String(dogSnapshot?.name ?? snapshot?.title ?? '—');
  const dogIcon =
    dogSnapshotImageUrl(dogSnapshot as Record<string, unknown>) ||
    orderSnapshotPetImageUrl(snapshot as Record<string, unknown>);

  const priceSnapshot = order?.price_snapshot as Record<string, unknown> | undefined;
  const benefitSnapshot = priceSnapshot?.benefit_snapshot as BenefitSnapshot | undefined;

  const dailyPlanItems: { key: string; value: React.ReactNode }[] = [];

  if (dogName || dogIcon) {
    dailyPlanItems.push({
      key: '狗狗信息',
      value: (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {dogIcon ? (
            <img
              src={dogIcon}
              alt=""
              style={{
                width: 48,
                height: 48,
                borderRadius: 8,
                objectFit: 'cover',
              }}
            />
          ) : null}
          <span>{dogName}</span>
        </div>
      ),
    });
  }

  const orderRemark = order?.remark != null && String(order.remark).trim() !== '' ? String(order.remark) : null;
  const orderBoardingRemark = order?.boarding_remark != null && String(order.boarding_remark).trim() !== '' ? String(order.boarding_remark) : null;
  dailyPlanItems.push({
    key: '订单备注',
    value: orderRemark ? (
      <span style={{ color: 'var(--ant-color-primary)', fontWeight: 500 }}>
        {orderRemark}
      </span>
    ) : (
      '无'
    ),
  });
  dailyPlanItems.push({
    key: '夜托备注',
    value: orderBoardingRemark ? (
      <span style={{ color: 'var(--ant-color-warning)', fontWeight: 500 }}>
        {orderBoardingRemark}
      </span>
    ) : (
      '无'
    ),
  });

  if (Array.isArray(dailyPlan) && dailyPlan.length > 0) {
    dailyPlan.forEach((day, index) => {
      const date = day?.date ?? `第 ${index + 1} 天`;
      dailyPlanItems.push({
        key: date,
        value: formatDayActivity(day as DailyPlanDay),
      });
    });
  }

  const priceModifiedByAdmin =
    order?.price_modified_by_admin === true ||
    order?.price_modified_by_admin === 'true' ||
    order?.price_modified_by_admin === 1 ||
    order?.price_modified_by_admin === '1';
  const priceModifiedByAdminUsername =
    order?.price_modified_by_admin_username != null
      ? String(order.price_modified_by_admin_username)
      : null;
  const priceModifiedAtMs =
    order?.price_modified_at != null ? Number(order.price_modified_at) : null;
  const priceModifiedAtTime =
    priceModifiedAtMs != null && !Number.isNaN(priceModifiedAtMs)
      ? dayjs(priceModifiedAtMs).format('YYYY-MM-DD HH:mm:ss')
      : null;

  const orderItems = order
    ? [
        { key: '订单ID', value: String(order._id ?? '—') },
        { key: '订单类型', value: String(order.order_type_desc ?? '—') },
        { key: '订单状态', value: String(order.status_desc ?? '—') },
        { key: '支付状态', value: String(order.payment_status_desc ?? '—') },
        { key: '原价', value: <AmountYuan value={order.amount} /> },
        { key: '折扣', value: <AmountYuan value={order.discount_amount} /> },
        {
          key: '实付',
          value: <PayAmountHighlight value={order.pay_amount} />,
        },
        {
          key: '创建时间',
          value:
            order.created_at != null
              ? dayjs(Number(order.created_at)).format('YYYY-MM-DD HH:mm')
              : '—',
        },
        {
          key: '更新时间',
          value:
            order.updated_at != null
              ? dayjs(Number(order.updated_at)).format('YYYY-MM-DD HH:mm')
              : '—',
        },
        ...(priceModifiedByAdmin
          ? [
              {
                key: '价格修改记录',
                value: (
                  <span style={{ color: 'var(--ant-color-warning)', fontWeight: 500 }}>
                    {priceModifiedByAdminUsername ?? '—'}：{priceModifiedAtTime ?? '—'}
                  </span>
                ),
              },
            ]
          : []),
      ]
    : [];

  if (benefitSnapshot) {
    const benefitParts: React.ReactNode[] = [];
    if (benefitSnapshot.type != null)
      benefitParts.push(
        <span key="type">类型: {String(benefitSnapshot.type)}</span>
      );
    if (benefitSnapshot.enum != null)
      benefitParts.push(
        <span key="enum"> ({String(benefitSnapshot.enum)})</span>
      );
    if (benefitSnapshot.discount_amount != null)
      benefitParts.push(
        <span key="discount">
          ，抵扣 <AmountYuan value={benefitSnapshot.discount_amount} />
        </span>
      );
    const ids = benefitSnapshot.entitlement_ids ?? [];
    const names = benefitSnapshot.entitlement_names ?? [];
    orderItems.push({
      key: '优惠原因',
      value: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {benefitParts.length > 0 && <div>{benefitParts}</div>}
          {ids.length > 0 && (
            <div>
              <div style={{ marginBottom: 4 }}>使用券/权益 ID：</div>
              <ul style={{ margin: 0, paddingLeft: 20 }}>
                {ids.map((entId, i) => (
                  <li key={entId}>
                    {entId}
                    {names[i] != null ? ` — ${names[i]}` : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ),
    });
  }

  const appointmentItems = appointment
    ? [
        { key: '预约ID', value: String(appointment._id ?? '—') },
        {
          key: '预约状态',
          value: String(
            appointment.appointment_status_desc ??
              appointment.appointment_status ??
              '—'
          ),
        },
        {
          key: '创建时间',
          value:
            appointment.created_at != null
              ? dayjs(Number(appointment.created_at)).format('YYYY-MM-DD HH:mm')
              : '—',
        },
      ]
    : [];

  return (
    <DetailPageShell
      title="日托订单详情"
      backPath="/daycare-order"
      backLabel="日托订单列表"
      loading={isLoading}
      error={error instanceof Error ? error : null}
    >
      {data ? (
        <>
          {dailyPlanItems.length > 0 && (
            <DescriptionBlock
              title="每日计划"
              items={dailyPlanItems}
              column={1}
              style={{ marginBottom: 12 }}
            />
          )}
          <DescriptionBlock
            title="订单详细信息"
            items={orderItems}
            column={2}
            style={{
              marginTop: 12,
              marginBottom: appointmentItems.length > 0 ? 12 : 0,
            }}
          />
          {appointmentItems.length > 0 && (
            <DescriptionBlock
              title="关联预约"
              items={appointmentItems}
              column={2}
              style={{ marginTop: 12 }}
            />
          )}
        </>
      ) : null}
    </DetailPageShell>
  );
}
