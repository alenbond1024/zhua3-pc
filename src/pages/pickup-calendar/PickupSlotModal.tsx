import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Modal, Button, Form, Space, message } from 'antd';
import { useIsMobile } from '../../hooks/useIsMobile';
import { PickupSlotDetailPanel } from './pickupSlotDetail';
import {
  PickupBookingEditFormFields,
  setPickupBookingEditFormValues,
  submitPickupBookingUpdate,
  type PickupBookingEditFormValues,
} from './pickupBookingEditShared';

const MODAL_BODY_MAX_HEIGHT = 'min(80vh, 720px)';

export interface PickupSlotModalProps {
  open: boolean;
  onClose: () => void;
  record: Record<string, unknown> | null;
}

/** 日历专用：详情与编辑同一弹窗内切换 */
export function PickupSlotModal({ open, onClose, record }: PickupSlotModalProps) {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<'view' | 'edit'>('view');
  const [form] = Form.useForm<PickupBookingEditFormValues>();

  const saveMutation = useMutation({
    mutationFn: (payload: { rec: Record<string, unknown>; values: PickupBookingEditFormValues }) =>
      submitPickupBookingUpdate(payload.rec, payload.values),
    onSuccess: () => {
      message.success('已保存');
      queryClient.invalidateQueries({ queryKey: ['pickup-calendar'] });
      onClose();
    },
    onError: (e: Error) => message.error(e.message || '保存失败'),
  });

  useEffect(() => {
    if (open && record) {
      setMode('view');
    }
  }, [open, record]);

  useEffect(() => {
    if (!open || !record || mode !== 'edit') return;
    setPickupBookingEditFormValues(form, record);
  }, [open, record, mode, form]);

  const handleSave = async () => {
    if (!record) return;
    try {
      const values = await form.validateFields();
      await saveMutation.mutateAsync({ rec: record, values });
    } catch {
      /* 校验失败由 Form 提示；提交失败由 onError */
    }
  };

  return (
    <Modal
      title="接送时段"
      open={open}
      onCancel={onClose}
      width={isMobile ? '90%' : 640}
      destroyOnClose
      styles={{
        body: {
          maxHeight: MODAL_BODY_MAX_HEIGHT,
          overflowY: 'auto',
          paddingTop: 12,
        },
      }}
      footer={
        mode === 'view' ? (
          <Space>
            <Button onClick={() => setMode('edit')}>编辑</Button>
            <Button type="primary" onClick={onClose}>
              关闭
            </Button>
          </Space>
        ) : (
          <Space>
            <Button onClick={() => setMode('view')}>查看详情</Button>
            <Button onClick={onClose}>取消</Button>
            <Button type="primary" loading={saveMutation.isPending} onClick={handleSave}>
              保存
            </Button>
          </Space>
        )
      }
    >
      {!record ? null : mode === 'view' ? (
        <PickupSlotDetailPanel record={record} />
      ) : (
        <Form form={form} layout="vertical" style={{ marginTop: 0 }}>
          <PickupBookingEditFormFields />
        </Form>
      )}
    </Modal>
  );
}

export interface PickupSlotEditModalProps {
  open: boolean;
  onClose: () => void;
  record: Record<string, unknown> | null;
}

/** 列表「编辑」专用：仅改时间/地址/备注，与查看详情（Drawer）分离 */
export function PickupSlotEditModal({ open, onClose, record }: PickupSlotEditModalProps) {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const [form] = Form.useForm<PickupBookingEditFormValues>();

  const saveMutation = useMutation({
    mutationFn: (payload: { rec: Record<string, unknown>; values: PickupBookingEditFormValues }) =>
      submitPickupBookingUpdate(payload.rec, payload.values),
    onSuccess: () => {
      message.success('已保存');
      queryClient.invalidateQueries({ queryKey: ['pickup-calendar'] });
      onClose();
    },
    onError: (e: Error) => message.error(e.message || '保存失败'),
  });

  useEffect(() => {
    if (!open || !record) return;
    setPickupBookingEditFormValues(form, record);
  }, [open, record, form]);

  const handleSave = async () => {
    if (!record) return;
    try {
      const values = await form.validateFields();
      await saveMutation.mutateAsync({ rec: record, values });
    } catch {
      /* 同上 */
    }
  };

  return (
    <Modal
      title="编辑接送时段"
      open={open}
      onCancel={onClose}
      width={isMobile ? '90%' : 520}
      destroyOnClose
      footer={
        <Space>
          <Button onClick={onClose}>取消</Button>
          <Button type="primary" loading={saveMutation.isPending} onClick={handleSave}>
            保存
          </Button>
        </Space>
      }
    >
      {record ? (
        <Form form={form} layout="vertical" style={{ marginTop: 8 }}>
          <PickupBookingEditFormFields />
        </Form>
      ) : null}
    </Modal>
  );
}
