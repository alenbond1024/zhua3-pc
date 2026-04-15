import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Modal, Form, Select, DatePicker, Input, Button, message, Space, Divider } from 'antd';
import dayjs from 'dayjs';
import { trainingOrderApi } from '../../services/adminApi';
import { useIsMobile } from '../../hooks/useIsMobile';

type TrainingSku = {
  sku_id: string;
  service_name?: string;
  total_sessions?: number;
  status?: string;
  records?: Array<{ note?: string; session_index?: number; [k: string]: unknown }>;
};

type Training = {
  status?: string;
  started_at?: number | null;
  completed_at?: number | null;
  skus?: TrainingSku[];
};

interface EditTrainingModalProps {
  open: boolean;
  orderId: string | null;
  training: Training | null | undefined;
  onClose: () => void;
  onSuccess?: () => void;
}

const TRAINING_STATUS_OPTIONS = [
  { value: 'NOT_STARTED', label: '未开始' },
  { value: 'TRAINING', label: '训练中' },
  { value: 'COMPLETED', label: '已完成' },
];

export function EditTrainingModal({
  open,
  orderId,
  training,
  onClose,
  onSuccess,
}: EditTrainingModalProps) {
  const [form] = Form.useForm<{
    status: string;
    started_at: dayjs.Dayjs | null;
    completed_at: dayjs.Dayjs | null;
    sku_status: Record<string, string>;
  }>();
  const [recordsToAppend, setRecordsToAppend] = useState<Array<{ sku_id: string; content: string }>>([]);
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();

  const skus = training?.skus ?? [];

  useEffect(() => {
    if (open && training) {
      const sku_status: Record<string, string> = {};
      skus.forEach((s) => {
        sku_status[s.sku_id] = s.status ?? 'NOT_STARTED';
      });
      form.setFieldsValue({
        status: training.status ?? 'NOT_STARTED',
        started_at:
          training.started_at != null && !Number.isNaN(Number(training.started_at))
            ? dayjs(Number(training.started_at))
            : null,
        completed_at:
          training.completed_at != null && !Number.isNaN(Number(training.completed_at))
            ? dayjs(Number(training.completed_at))
            : null,
        sku_status,
      });
      setRecordsToAppend([]);
    }
  }, [open, training, form, skus]);

  const editMutation = useMutation({
    mutationFn: trainingOrderApi.editTraining,
    onSuccess: () => {
      message.success('训犬进度已更新');
      queryClient.invalidateQueries({ queryKey: ['training-order'] });
      onSuccess?.();
      onClose();
      form.resetFields();
      setRecordsToAppend([]);
    },
    onError: (e: Error) => {
      message.error(e.message || '更新失败');
    },
  });

  const handleOk = () => {
    form.validateFields().then((values) => {
      if (!orderId) return;
      const started_at =
        values.started_at && dayjs.isDayjs(values.started_at)
          ? values.started_at.valueOf()
          : undefined;
      const completed_at =
        values.completed_at && dayjs.isDayjs(values.completed_at)
          ? values.completed_at.valueOf()
          : undefined;

      const now = Date.now();
      const sku_updates: Array<{
        sku_id: string;
        status?: string;
        records_append?: Array<{ session_index: number; train_date: number; content?: string }>;
      }> = [];

      try {
        skus.forEach((sku) => {
          const newStatus = values.sku_status?.[sku.sku_id] ?? sku.status;
          const statusChanged = newStatus !== sku.status;
          const newRecords = recordsToAppend.filter(
            (r) => r.sku_id === sku.sku_id && r.content.trim() !== ''
          );
          if (!statusChanged && newRecords.length === 0) return;

          const existingIndices = new Set(
            (sku.records ?? []).map((r) => r.session_index).filter((n) => Number.isInteger(n))
          );
          const nextSessionIndex = () => {
            let idx = 1;
            while (existingIndices.has(idx)) idx++;
            existingIndices.add(idx);
            return idx;
          };

          const records_append =
            newRecords.length > 0
              ? newRecords.map((r) => ({
                  session_index: nextSessionIndex(),
                  train_date: now,
                  content: r.content.trim() || undefined,
                }))
              : undefined;

          sku_updates.push({
            sku_id: sku.sku_id,
            ...(statusChanged ? { status: newStatus } : {}),
            ...(records_append && records_append.length > 0 ? { records_append } : {}),
          });
        });
      } catch (e) {
        message.error(e instanceof Error ? e.message : '参数错误');
        return;
      }

      const hasTop =
        values.status != null ||
        started_at !== undefined ||
        completed_at !== undefined;
      if (!hasTop && sku_updates.length === 0) {
        message.warning('请至少修改一项');
        return;
      }

      editMutation.mutate({
        order_id: orderId,
        training_status: values.status,
        started_at: started_at ?? null,
        completed_at: completed_at ?? null,
        sku_updates: sku_updates.length > 0 ? sku_updates : undefined,
      });
    });
  };

  const handleClose = () => {
    form.resetFields();
    setRecordsToAppend([]);
    onClose();
  };

  const addRecordRow = (skuId: string) => {
    setRecordsToAppend((prev) => [...prev, { sku_id: skuId, content: '' }]);
  };

  const updateRecordContent = (index: number, content: string) => {
    setRecordsToAppend((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], content };
      return next;
    });
  };

  const removeRecordRow = (index: number) => {
    setRecordsToAppend((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <Modal
      title="编辑训犬进度"
      open={open}
      onOk={handleOk}
      onCancel={handleClose}
      destroyOnClose
      confirmLoading={editMutation.isPending}
      okText="保存"
      width={isMobile ? '90%' : 560}
    >
      <Form form={form} layout="vertical" initialValues={{ status: 'NOT_STARTED', sku_status: {} }}>
        <Form.Item name="status" label="整体状态" rules={[{ required: true }]}>
          <Select options={TRAINING_STATUS_OPTIONS} placeholder="请选择" />
        </Form.Item>
        <Form.Item name="started_at" label="开始时间">
          <DatePicker showTime style={{ width: '100%' }} placeholder="选填" />
        </Form.Item>
        <Form.Item name="completed_at" label="完成时间">
          <DatePicker showTime style={{ width: '100%' }} placeholder="选填" />
        </Form.Item>

        {skus.length > 0 && (
          <>
            <Divider titlePlacement="start">各项目状态</Divider>
            {skus.map((sku) => (
              <Form.Item
                key={sku.sku_id}
                name={['sku_status', sku.sku_id]}
                label={sku.service_name ?? sku.sku_id}
              >
                <Select options={TRAINING_STATUS_OPTIONS} placeholder="请选择" />
              </Form.Item>
            ))}

            <Divider titlePlacement="start">追加训练记录</Divider>
            <p style={{ color: 'var(--ant-color-text-secondary)', fontSize: 12, marginBottom: 8 }}>
              可为每个项目添加一条本次要追加的记录（备注）。
            </p>
            {skus.map((sku) => (
              <div key={sku.sku_id} style={{ marginBottom: 12 }}>
                <Space style={{ marginBottom: 4 }}>
                  <span style={{ fontWeight: 500 }}>{sku.service_name ?? sku.sku_id}</span>
                  <Button type="link" size="small" onClick={() => addRecordRow(sku.sku_id)}>
                    添加记录
                  </Button>
                </Space>
                {recordsToAppend
                  .map((r, i) => (r.sku_id === sku.sku_id ? i : -1))
                  .filter((i) => i >= 0)
                  .map((idx) => (
                    <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginTop: 4 }}>
                      <Input.TextArea
                        placeholder="记录内容（选填）"
                        value={recordsToAppend[idx].content}
                        onChange={(e) => updateRecordContent(idx, e.target.value)}
                        rows={2}
                        style={{ flex: 1 }}
                      />
                      <Button
                        type="text"
                        danger
                        size="small"
                        onClick={() => removeRecordRow(idx)}
                      >
                        删除
                      </Button>
                    </div>
                  ))}
              </div>
            ))}
          </>
        )}
      </Form>
    </Modal>
  );
}
