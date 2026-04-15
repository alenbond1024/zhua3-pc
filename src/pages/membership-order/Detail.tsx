import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Button, Space } from 'antd';
import { membershipOrderApi } from '../../services/adminApi';
import { DetailPageShell } from '../../components/DetailPageShell';
import { DescriptionBlock } from '../../components/DescriptionBlock';
import { EditExpiryDrawer } from './EditExpiryDrawer';

/** 金额展示（后端为分则除以 100） */
function AmountYuan({ value }: { value?: unknown }) {
  if (value == null || value === '') return <>—</>;
  const n = Number(value);
  if (Number.isNaN(n)) return <>{String(value)}</>;
  const yuan = (n / 100).toFixed(2);
  return <>{yuan} 元</>;
}

/** 实际支付金额绿色高亮 */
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

function formatTime(v: unknown): string {
  if (v == null) return '—';
  const ts = typeof v === 'number' ? v : Number(v);
  if (Number.isNaN(ts)) return String(v);
  return dayjs(ts).format('YYYY-MM-DD HH:mm');
}

/** 与列表一致：剩余 ≤7 天且未过期时标红并显示「即将到期」 */
function MemberLimitAtValue({ value }: { value: unknown }) {
  if (value == null) return <>—</>;
  const ts = typeof value === 'number' ? value : Number(value);
  if (Number.isNaN(ts)) return <>{String(value)}</>;
  const dateStr = dayjs(ts).format('YYYY-MM-DD HH:mm');
  const daysLeft = dayjs(ts).endOf('day').diff(dayjs(), 'day');
  const isExpiringSoon = daysLeft >= 0 && daysLeft <= 7;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <span style={isExpiringSoon ? { color: 'var(--ant-color-error)' } : undefined}>{dateStr}</span>
      {isExpiringSoon ? (
        <span style={{ fontSize: 12, color: 'var(--ant-color-error)' }}>即将到期</span>
      ) : null}
    </span>
  );
}

export default function MembershipOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [editExpiryOpen, setEditExpiryOpen] = useState(false);
  const { data, isLoading, error } = useQuery({
    queryKey: ['membership-order', 'detail', id],
    queryFn: () => membershipOrderApi.getDetail({ order_id: id! }),
    enabled: !!id,
  });

  const order = data?.order as Record<string, unknown> | undefined;
  const snapshot = order?.snapshot as Record<string, unknown> | undefined;
  const dogInfo = snapshot?.dog_info as Record<string, unknown> | undefined;
  const dogName = String(dogInfo?.name ?? snapshot?.title ?? '—');
  const dogBreed = dogInfo?.breed != null ? String(dogInfo.breed) : null;
  const dogIcon = String(dogInfo?.main_image ?? snapshot?.icon ?? '');

  const dogBlockItems: { key: string; value: React.ReactNode }[] = [];
  if (dogName || dogIcon) {
    dogBlockItems.push({
      key: '狗狗信息',
      value: (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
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
          <div>
            <div style={{ fontWeight: 500 }}>{dogName}</div>
            {dogBreed != null && (
              <div style={{ color: 'var(--ant-color-text-secondary)', fontSize: 12 }}>
                品种：{dogBreed}
              </div>
            )}
          </div>
        </div>
      ),
    });
  }

  const orderItems: { key: string; value: React.ReactNode }[] = order
    ? [
        { key: '订单ID', value: String(order._id ?? '—') },
        { key: '订单类型', value: String(order.order_type_desc ?? '—') },
        { key: '订单状态', value: String(order.status_desc ?? '—') },
        { key: '支付状态', value: String(order.payment_status_desc ?? '—') },
        { key: '原价', value: <AmountYuan value={order.amount} /> },
        { key: '折扣', value: <AmountYuan value={order.discount_amount} /> },
        {
          key: '实际支付金额',
          value: <PayAmountHighlight value={order.pay_amount} />,
        },
        { key: '创建时间', value: formatTime(order.created_at) },
        { key: '更新时间', value: formatTime(order.updated_at) },
        { key: '会员创建时间', value: formatTime(order.member_createAt) },
        { key: '会员到期时间', value: <MemberLimitAtValue value={order.member_LimitAt} /> },
      ]
    : [];

  const hasMemberLimitAt = order?.member_LimitAt != null && order.member_LimitAt !== '';

  return (
    <DetailPageShell
      title="会员订单详情"
      backPath="/membership-order"
      backLabel="会员订单列表"
      loading={isLoading}
      error={error instanceof Error ? error : null}
      extra={
        order && hasMemberLimitAt ? (
          <Space>
            <Button type="primary" onClick={() => setEditExpiryOpen(true)}>
              编辑
            </Button>
          </Space>
        ) : null
      }
    >
      {order ? (
        <>
          {dogBlockItems.length > 0 && (
            <DescriptionBlock
              title="狗狗信息"
              items={dogBlockItems}
              column={1}
              style={{ marginBottom: 12 }}
            />
          )}
          <DescriptionBlock
            title="订单信息"
            items={orderItems}
            column={2}
            style={{ marginBottom: 12 }}
          />
        </>
      ) : null}
      <EditExpiryDrawer
        open={editExpiryOpen}
        orderId={id ?? null}
        currentValidTo={
          order?.member_LimitAt != null && typeof order.member_LimitAt === 'number'
            ? order.member_LimitAt
            : undefined
        }
        onClose={() => setEditExpiryOpen(false)}
        onSuccess={() => void queryClient.invalidateQueries({ queryKey: ['membership-order', 'detail', id] })}
      />
    </DetailPageShell>
  );
}
