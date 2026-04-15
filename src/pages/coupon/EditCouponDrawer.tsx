import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  DatePicker,
  Drawer,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Spin,
  Table,
  Tag,
  message,
} from 'antd';
import dayjs from 'dayjs';
import { couponApi } from '../../services/adminApi';
import { useIsMobile } from '../../hooks/useIsMobile';

type Entitlement = Record<string, unknown>;
type ServiceType = 'DAYCARE' | 'BOARDING' | 'PICKUP';
type CouponStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'USED';

interface EditCouponDrawerProps {
  open: boolean;
  reservationId: string | null;
  onClose: () => void;
  onSuccess?: () => void;
}

interface AddOp {
  action: 'ADD';
  type: string;
  type_desc?: string;
  service_type: ServiceType;
  count: number;
  display_label?: string;
  remark?: string;
}

interface ExistingOp {
  action: 'REMOVE' | 'CONSUME';
  entitlement_id: string;
  reason?: string;
}

type PendingOp = AddOp | ExistingOp;

const serviceTypeOptions: Array<{ value: ServiceType; label: string }> = [
  { value: 'DAYCARE', label: '日托' },
  { value: 'BOARDING', label: '夜托' },
  { value: 'PICKUP', label: '接送' },
];

const statusOptions: Array<{ value: CouponStatus; label: string }> = [
  { value: 'ACTIVE', label: '有效' },
  { value: 'EXPIRED', label: '已过期' },
  { value: 'CANCELLED', label: '已取消' },
  { value: 'USED', label: '已使用' },
];

const entitlementTypeColorMap: Record<string, string> = {
  DAYCARE_MEMBER: 'gold',
  DAYCARE: 'blue',
  BOARDING: 'purple',
  PICKUP: 'cyan',
  MEMBERSHIP: 'green',
};

const entitlementStatusColorMap: Record<string, string> = {
  ACTIVE: 'green',
  EXPIRED: 'orange',
  CANCELLED: 'default',
  USED: 'blue',
};

export function EditCouponDrawer({ open, reservationId, onClose, onSuccess }: EditCouponDrawerProps) {
  const [form] = Form.useForm();
  const [addForm] = Form.useForm();
  const [pendingOps, setPendingOps] = useState<PendingOp[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['coupon', 'detail', reservationId, 'edit'],
    queryFn: () => couponApi.getDetail({ reservation_id: reservationId! }),
    enabled: open && !!reservationId,
  });

  const reservation = (data?.reservation ?? null) as Record<string, unknown> | null;
  const entitlements = useMemo(
    () => (Array.isArray(data?.entitlements) ? (data.entitlements as Entitlement[]) : []),
    [data?.entitlements]
  );

  const initialStatus = useMemo(
    () => (String(reservation?.status ?? '').toUpperCase() || undefined),
    [reservation?.status]
  );
  const initialEndDateStr = useMemo(
    () => (reservation?.end_date ? String(reservation.end_date) : ''),
    [reservation?.end_date]
  );
  const initialEndDate = useMemo(
    () => (initialEndDateStr ? dayjs(initialEndDateStr) : null),
    [initialEndDateStr]
  );
  const quotaLabelByType = useMemo(() => {
    const m = new Map<string, string>();
    const quotas = Array.isArray(reservation?.quotas) ? (reservation?.quotas as Record<string, unknown>[]) : [];
    quotas.forEach((q) => {
      const key = String(q.service_type ?? '').toUpperCase();
      const label = String(q.display_label ?? '').trim();
      if (key && label) m.set(key, label);
    });
    return m;
  }, [reservation?.quotas]);

  useEffect(() => {
    if (!open) return;
    form.setFieldsValue({
      status: initialStatus,
      end_date: initialEndDate,
    });
    setPendingOps([]);
  }, [open, reservationId, form, initialStatus, initialEndDate, initialEndDateStr]);

  const simulatedRows = useMemo(() => {
    const base = entitlements.map((e) => ({ ...e }));
    const rows: Array<Record<string, unknown>> = base.map((e) => ({ ...e, _pending: null }));
    const byId = new Map<string, Record<string, unknown>>();
    rows.forEach((r) => {
      const id = String(r._id ?? '');
      if (id) byId.set(id, r);
    });

    pendingOps.forEach((op, idx) => {
      if (op.action === 'ADD') {
        const count = Math.max(1, Number(op.count || 1));
        for (let i = 0; i < count; i += 1) {
          rows.push({
            _id: `NEW_${idx}_${i}`,
            type: op.type,
            type_desc: op.type_desc,
            service_type: op.service_type,
            display_label:
              op.display_label || op.type_desc || serviceTypeOptions.find((s) => s.value === op.service_type)?.label,
            status: 'ACTIVE',
            status_desc: '有效',
            remark: op.remark,
            _pending: 'ADD',
          });
        }
        return;
      }
      const target = byId.get(op.entitlement_id);
      if (!target) return;
      if (op.action === 'CONSUME') {
        target.status = 'USED';
        target.status_desc = '已用完';
      } else if (op.action === 'REMOVE') {
        target.status = 'CANCELLED';
        target.status_desc = '已取消';
      }
      target._pending = op.action;
    });

    return rows;
  }, [entitlements, pendingOps]);

  const quotaPreview = useMemo(() => {
    const m = new Map<string, { label: string; total: number; used: number }>();
    simulatedRows.forEach((r) => {
      const status = String(r.status ?? '').toUpperCase();
      if (status === 'CANCELLED') return;
      const key = String(r.type ?? r.service_type ?? 'UNKNOWN');
      const label = String(r.type_desc ?? r.display_label ?? key);
      const prev = m.get(key) ?? { label, total: 0, used: 0 };
      prev.total += 1;
      if (status === 'USED') prev.used += 1;
      m.set(key, prev);
    });
    return Array.from(m.values());
  }, [simulatedRows]);

  const addExistingOp = (op: ExistingOp) => {
    setPendingOps((prev) => {
      const hasSame = prev.some(
        (p) => p.action !== 'ADD' && p.entitlement_id === op.entitlement_id && p.action === op.action
      );
      if (hasSame) return prev;
      return [...prev, op];
    });
  };

  const removeOnePendingAddByRowId = (rowId: string) => {
    const m = /^NEW_(\d+)_\d+$/.exec(rowId);
    if (!m) return;
    const opIndex = Number(m[1]);
    if (Number.isNaN(opIndex)) return;
    setPendingOps((prev) => {
      if (opIndex < 0 || opIndex >= prev.length) return prev;
      const target = prev[opIndex];
      if (!target || target.action !== 'ADD') return prev;
      const next = [...prev];
      if (target.count <= 1) {
        next.splice(opIndex, 1);
      } else {
        next[opIndex] = { ...target, count: target.count - 1 };
      }
      return next;
    });
  };

  const mutation = useMutation({
    mutationFn: couponApi.editCoupon,
    onSuccess: () => {
      message.success('优惠券已更新');
      queryClient.invalidateQueries({ queryKey: ['coupon'] });
      onSuccess?.();
      onClose();
      form.resetFields();
      setPendingOps([]);
    },
    onError: (e: Error) => message.error(e.message || '保存失败'),
  });

  const handleSave = async () => {
    if (!reservationId || !reservation) return;
    const values = await form.validateFields();
    const nextStatus = values.status as CouponStatus | undefined;
    const nextEndDateObj = values.end_date as dayjs.Dayjs | undefined;
    const nextEndDate = nextEndDateObj?.format('YYYY-MM-DD');
    const changedStatus = nextStatus && nextStatus !== initialStatus ? nextStatus : undefined;
    const initialEndDateYmd = initialEndDate?.format('YYYY-MM-DD');
    const changedEndDate = nextEndDate && nextEndDate !== initialEndDateYmd ? nextEndDate : undefined;

    if (!changedStatus && !changedEndDate && pendingOps.length === 0) {
      message.info('没有可保存的变更');
      return;
    }

    mutation.mutate({
      reservation_id: reservationId,
      ...(changedStatus ? { status: changedStatus } : {}),
      ...(changedEndDate ? { end_date: changedEndDate } : {}),
      ...(pendingOps.length
        ? {
            entitlement_ops: pendingOps.map((op) =>
              op.action === 'ADD'
                ? {
                    action: 'ADD' as const,
                    // 后端不同实现可能取 type 或 service_type，这里都传，确保按表单类型落库
                    type: op.type,
                    service_type: op.service_type,
                    count: op.count,
                    display_label: op.display_label ?? op.type_desc,
                    remark: op.remark,
                  }
                : op
            ),
          }
        : {}),
    });
  };

  const handleCreateAddOp = async () => {
    const values = await addForm.validateFields();
    const serviceType = values.service_type as ServiceType;
    const selectedTypeLabel =
      serviceTypeOptions.find((opt) => opt.value === serviceType)?.label ?? serviceType;
    const count = Number(values.count ?? 1);
    setPendingOps((prev) => [
      ...prev,
      {
        action: 'ADD',
        type: serviceType,
        type_desc: selectedTypeLabel,
        service_type: serviceType,
        count,
        remark: ((values.remark as string | undefined)?.trim() || undefined) ?? selectedTypeLabel,
        display_label:
          ((values.display_label as string | undefined)?.trim() || undefined) ?? selectedTypeLabel,
      },
    ]);
    setAddOpen(false);
    addForm.resetFields();
  };

  return (
    <>
      <Drawer
        title="编辑优惠券"
        open={open}
        onClose={onClose}
        width={isMobile ? '100%' : 860}
        destroyOnClose
        footer={
          <Space>
            <Button onClick={onClose}>取消</Button>
            <Button type="primary" loading={mutation.isPending} onClick={handleSave} disabled={isLoading || !reservation}>
              保存
            </Button>
          </Space>
        }
      >
        {isLoading ? (
          <div style={{ textAlign: 'center', padding: 24 }}>
            <Spin />
          </div>
        ) : !reservation ? (
          <div style={{ color: 'var(--ant-color-text-secondary)' }}>未找到优惠券详情，无法编辑。</div>
        ) : (
          <>
            <div style={{ marginBottom: 12, color: 'var(--ant-color-text-secondary)' }}>
              券ID：{reservationId ?? '—'}；来源订单：{String(reservation.order_id ?? '—')}
            </div>

            <Form form={form} layout="vertical">
              <Space align="start" size={12} wrap style={{ width: '100%' }}>
                <Form.Item label="状态" name="status" style={{ minWidth: 180 }}>
                  <Select options={statusOptions} />
                </Form.Item>
                <Form.Item
                  label="结束日期"
                  name="end_date"
                  rules={[{ required: true, message: '请选择结束日期' }]}
                  style={{ minWidth: 220 }}
                >
                  <DatePicker
                    style={{ width: '100%' }}
                    format="YYYY-MM-DD"
                    disabledDate={(d) => d.isBefore(dayjs().startOf('day'), 'day')}
                  />
                </Form.Item>
              </Space>
            </Form>

            <div
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}
            >
              <h4 style={{ margin: 0 }}>权益列表</h4>
              <Button onClick={() => setAddOpen(true)}>+ 新增权益</Button>
            </div>

            <Table<Record<string, unknown>>
              size="small"
              rowKey={(r) => String(r._id)}
              pagination={false}
              dataSource={simulatedRows}
              columns={[
                { title: '#', key: 'idx', width: 60, render: (_, __, idx) => idx + 1 },
                {
                  title: '类型',
                  key: 'type_label',
                  render: (_, r) => (
                    <Space size={6}>
                      <Tag
                        color={
                          entitlementTypeColorMap[String(r.type ?? r.service_type ?? '').toUpperCase()] ??
                          'default'
                        }
                        style={{ marginInlineEnd: 0 }}
                      >
                        {String(r.type_desc ?? r.display_label ?? r.type ?? r.service_type ?? '—')}
                      </Tag>
                      {r._pending === 'ADD' ? <Tag color="green">NEW</Tag> : null}
                    </Space>
                  ),
                },
                {
                  title: '用户侧显示名称',
                  key: 'user_display_name',
                  render: (_, r) => {
                    const key = String(r.type ?? r.service_type ?? '').toUpperCase();
                    return String(r.display_label ?? quotaLabelByType.get(key) ?? '—');
                  },
                },
                {
                  title: '后台显示名称',
                  key: 'admin_display_name',
                  render: (_, r) => String(r.remark ?? '—'),
                },
                {
                  title: '状态',
                  dataIndex: 'status_desc',
                  key: 'status_desc',
                  render: (v, r) => (
                    <Space size={6}>
                      {r._pending === 'ADD' ? <Tag color="error">待保存</Tag> : null}
                      <Tag
                        color={
                          entitlementStatusColorMap[String(r.status ?? '').toUpperCase()] ?? 'default'
                        }
                        style={{ marginInlineEnd: 0 }}
                      >
                        {String(v ?? r.status_desc ?? r.status ?? '—')}
                      </Tag>
                      {r._pending === 'CONSUME' ? <Tag color="orange">待核销</Tag> : null}
                      {r._pending === 'REMOVE' ? <Tag color="default">待删除</Tag> : null}
                    </Space>
                  ),
                },
                {
                  title: '有效期至',
                  key: 'valid_to',
                  render: () =>
                    String(form.getFieldValue('end_date')?.format?.('YYYY-MM-DD') ?? reservation.end_date ?? '—'),
                },
                {
                  title: '操作',
                  key: 'action',
                  width: 180,
                  render: (_, r) => {
                    const id = String(r._id ?? '');
                    if (!id) return '—';
                    if (id.startsWith('NEW_')) {
                      return (
                        <Popconfirm
                          title="确认移除这条待新增权益？"
                          onConfirm={() => removeOnePendingAddByRowId(id)}
                        >
                          <Button type="link" size="small" danger style={{ padding: 0 }}>
                            删除
                          </Button>
                        </Popconfirm>
                      );
                    }
                    const status = String(r.status ?? '').toUpperCase();
                    return (
                      <Space size={4}>
                        {status === 'ACTIVE' ? (
                          <Popconfirm
                            title="确认核销此权益？核销后不可恢复"
                            onConfirm={() =>
                              addExistingOp({
                                action: 'CONSUME',
                                entitlement_id: id,
                                reason: '管理员手动核销',
                              })
                            }
                          >
                            <Button type="link" size="small" style={{ padding: 0 }}>
                              核销
                            </Button>
                          </Popconfirm>
                        ) : null}
                        {status === 'ACTIVE' || status === 'EXPIRED' ? (
                          <Popconfirm
                            title="确认删除此权益？"
                            onConfirm={() =>
                              addExistingOp({
                                action: 'REMOVE',
                                entitlement_id: id,
                                reason: '管理员删除',
                              })
                            }
                          >
                            <Button type="link" size="small" style={{ padding: 0 }}>
                              删除
                            </Button>
                          </Popconfirm>
                        ) : null}
                        {status !== 'ACTIVE' && status !== 'EXPIRED' ? '—' : null}
                      </Space>
                    );
                  },
                },
              ]}
              locale={{ emptyText: '暂无权益' }}
            />

            <div style={{ marginTop: 12, color: 'var(--ant-color-text-secondary)' }}>
              配额汇总（预览）：
              {quotaPreview.length
                ? quotaPreview.map((q) => `${q.label}: 已用 ${q.used} / 共 ${q.total}`).join('    ')
                : '—'}
            </div>
          </>
        )}
      </Drawer>

      <Modal
        title="新增权益"
        open={addOpen}
        zIndex={1200}
        getContainer={false}
        width={isMobile ? '90%' : 520}
        onCancel={() => {
          setAddOpen(false);
          addForm.resetFields();
        }}
        onOk={handleCreateAddOp}
      >
        <Form form={addForm} layout="vertical" initialValues={{ service_type: 'DAYCARE', count: 1 }}>
          <Form.Item
            name="service_type"
            label="权益类型"
            rules={[{ required: true, message: '请选择权益类型' }]}
          >
            <Select options={serviceTypeOptions} />
          </Form.Item>
          <Form.Item name="count" label="数量" rules={[{ required: true, message: '请输入数量' }]}>
            <InputNumber min={1} max={50} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="display_label" label="用户侧显示名称（可选）">
            <Input placeholder="例如：日托服务" />
          </Form.Item>
          <Form.Item name="remark" label="后台显示名称（可选）">
            <Input placeholder="例如：系统后台赠送1" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
