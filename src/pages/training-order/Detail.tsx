import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Button } from 'antd';
import { trainingOrderApi } from '../../services/adminApi';
import { DetailPageShell } from '../../components/DetailPageShell';
import { DescriptionBlock } from '../../components/DescriptionBlock';
import { EditTrainingModal } from './EditTrainingModal';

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

type OrderItem = { label?: string; quantity?: number; unit_price?: number; amount?: number };
type TrainingSku = {
  sku_id: string;
  service_name?: string;
  total_sessions?: number;
  status?: string;
  records?: Array<{ note?: string; session_index?: number; created_at?: number; [k: string]: unknown }>;
};
type Training = {
  status?: string;
  started_at?: number | null;
  completed_at?: number | null;
  skus?: TrainingSku[];
};

export default function TrainingOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const [editTrainingOpen, setEditTrainingOpen] = useState(false);
  const { data, isLoading, error } = useQuery({
    queryKey: ['training-order', 'detail', id],
    queryFn: () => trainingOrderApi.getDetail({ order_id: id! }),
    enabled: !!id,
  });

  const order = data?.order as Record<string, unknown> | undefined;
  const snapshot = order?.snapshot as Record<string, unknown> | undefined;
  const dogInfo = snapshot?.dog_info as Record<string, unknown> | undefined;
  const dogName = String(dogInfo?.name ?? snapshot?.title ?? '—');
  const dogBreed = dogInfo?.breed != null ? String(dogInfo.breed) : null;
  const dogWeight = dogInfo?.current_weight != null ? Number(dogInfo.current_weight) : null;
  const dogIcon = String(dogInfo?.main_image ?? snapshot?.icon ?? '');

  const items = (order?.items as OrderItem[] | undefined) ?? [];
  const training = order?.training as Training | undefined;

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
            {dogWeight != null && !Number.isNaN(dogWeight) && (
              <div style={{ color: 'var(--ant-color-text-secondary)', fontSize: 12 }}>
                体重：{dogWeight} kg
              </div>
            )}
          </div>
        </div>
      ),
    });
  }

  const trainingItemsBlock: { key: string; value: React.ReactNode }[] = [];
  items.forEach((item, idx) => {
    trainingItemsBlock.push({
      key: item.label ?? `训练项目 ${idx + 1}`,
      value: (
        <span style={{ color: 'var(--ant-color-text-secondary)' }}>
          数量 {item.quantity ?? 1} × <AmountYuan value={item.unit_price} /> ={' '}
          <AmountYuan value={item.amount} />
        </span>
      ),
    });
  });

  const trainingProgressItems: { key: string; value: React.ReactNode }[] = [];
  if (training) {
    trainingProgressItems.push(
      { key: '整体状态', value: String(order?.training_status_desc ?? training.status ?? '—') },
      {
        key: '开始时间',
        value:
          training.started_at != null && !Number.isNaN(Number(training.started_at))
            ? dayjs(Number(training.started_at)).format('YYYY-MM-DD HH:mm')
            : '—',
      },
      {
        key: '完成时间',
        value:
          training.completed_at != null && !Number.isNaN(Number(training.completed_at))
            ? dayjs(Number(training.completed_at)).format('YYYY-MM-DD HH:mm')
            : '—',
      }
    );
    const skus = training.skus ?? [];
    skus.forEach((sku) => {
      const statusDesc =
        sku.status === 'NOT_STARTED'
          ? '未开始'
          : sku.status === 'TRAINING'
            ? '训练中'
            : sku.status === 'COMPLETED'
              ? '已完成'
              : sku.status ?? '—';
      const records = sku.records ?? [];
      trainingProgressItems.push({
        key: `项目：${sku.service_name ?? sku.sku_id}`,
        value: (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span>
              状态：{statusDesc} · 共 {sku.total_sessions ?? 0} 次
            </span>
            {records.length > 0 && (
              <div style={{ fontSize: 12, color: 'var(--ant-color-text-secondary)' }}>
                记录：
                <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
                  {records.map((r, i) => (
                    <li key={i}>
                      {r.train_date != null && !Number.isNaN(Number(r.train_date))
                        ? dayjs(Number(r.train_date)).format('YYYY-MM-DD HH:mm') + ' '
                        : ''}
                      {r.content != null && String(r.content).trim() !== '' ? String(r.content) : '—'}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ),
      });
    });
  }

  const orderItems = order
    ? [
        { key: '订单ID', value: String(order._id ?? '—') },
        { key: '订单类型', value: String(order.order_type_desc ?? '—') },
        { key: '订单状态', value: String(order.status_desc ?? '—') },
        { key: '支付状态', value: String(order.payment_status_desc ?? '—') },
        { key: '训犬状态', value: String(order.training_status_desc ?? '—') },
        { key: '原价', value: <AmountYuan value={order.amount} /> },
        { key: '折扣', value: <AmountYuan value={order.discount_amount} /> },
        {
          key: '实际支付金额',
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
                  <span style={{ color: 'var(--ant-color-warning)', fontWeight: 600 }}>
                    {priceModifiedByAdminUsername ?? '—'}：{priceModifiedAtTime ?? '—'}
                  </span>
                ),
              },
            ]
          : []),
      ]
    : [];

  return (
    <DetailPageShell
      title="训犬订单详情"
      backPath="/training-order"
      backLabel="训犬订单列表"
      loading={isLoading}
      error={error instanceof Error ? error : null}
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
          {trainingItemsBlock.length > 0 && (
            <DescriptionBlock
              title="训练项目及金额"
              items={trainingItemsBlock}
              column={2}
              style={{ marginBottom: 12 }}
            />
          )}
          <DescriptionBlock
            title="订单信息"
            items={orderItems}
            column={2}
            style={{ marginBottom: 12 }}
          />
          {training && (
            <div style={{ marginTop: 12 }}>
              <DescriptionBlock
                title="训犬进度"
                items={trainingProgressItems}
                column={1}
                style={{ marginBottom: 12 }}
              />
              <Button type="primary" onClick={() => setEditTrainingOpen(true)}>
                编辑进度
              </Button>
            </div>
          )}
        </>
      ) : null}
      <EditTrainingModal
        open={editTrainingOpen}
        orderId={id ?? null}
        training={training}
        onClose={() => setEditTrainingOpen(false)}
        onSuccess={() => setEditTrainingOpen(false)}
      />
    </DetailPageShell>
  );
}
