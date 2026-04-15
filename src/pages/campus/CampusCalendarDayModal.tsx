import { useEffect, useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Form, Input, Modal, Select, Space, message } from 'antd';
import { campusApi } from '../../services/adminApi';
import { useIsMobile } from '../../hooks/useIsMobile';
import type { CampusCalendar, CampusCalendarDayType } from '../../types/campus';
import type { EnumOption } from '../../types/api';

/** 营业状态仅开放 / 闭园（不含受限营业） */
type CampusStatusForm = 'OPEN' | 'CLOSED';

const STATUS_OPTIONS: { value: CampusStatusForm; label: string }[] = [
  { value: 'OPEN', label: '开放' },
  { value: 'CLOSED', label: '闭园' },
];

const ALLOWED_CALENDAR_STATUS = new Set<string>(['OPEN', 'CLOSED']);

/** 产品暂不提供「特殊」，仅工作日 / 节假日 */
const TYPE_OPTIONS: { value: CampusCalendarDayType; label: string }[] = [
  { value: 'WORKDAY', label: '工作日' },
  { value: 'HOLIDAY', label: '节假日' },
];

const ALLOWED_CALENDAR_TYPES = new Set<string>(['WORKDAY', 'HOLIDAY']);

function normalizeCalendarType(type: string | undefined): CampusCalendarDayType {
  const t = String(type ?? '').toUpperCase();
  return ALLOWED_CALENDAR_TYPES.has(t) ? (t as CampusCalendarDayType) : 'WORKDAY';
}

/** 后端历史 LIMITED 等统一按闭园进表单，保存后为闭园 */
function normalizeCalendarStatusForForm(status: string | undefined): CampusStatusForm {
  const u = String(status ?? '').toUpperCase();
  return u === 'OPEN' ? 'OPEN' : 'CLOSED';
}

/** 营业状态为「开放」时，日期类型只能是「节假日」（禁止开放+工作日） */
function coerceTypeForOpenStatus(status: string | undefined, type: CampusCalendarDayType): CampusCalendarDayType {
  if (String(status ?? '').toUpperCase() === 'OPEN') return 'HOLIDAY';
  return type;
}

interface CampusCalendarDayModalProps {
  open: boolean;
  campusId: string | undefined;
  date: string | null;
  /** null = 新增该日 */
  initialItem: CampusCalendar | null;
  statusOptions?: EnumOption[];
  typeOptions?: EnumOption[];
  onClose: () => void;
  onSuccess?: () => void;
}

export function CampusCalendarDayModal({
  open,
  campusId,
  date,
  initialItem,
  statusOptions: statusOptionsFromEnums,
  typeOptions: typeOptionsFromEnums,
  onClose,
  onSuccess,
}: CampusCalendarDayModalProps) {
  const [form] = Form.useForm();
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();

  const statusFieldOptions = useMemo(() => {
    if (statusOptionsFromEnums?.length) {
      const filtered = statusOptionsFromEnums
        .filter((o) => ALLOWED_CALENDAR_STATUS.has(String(o.value).toUpperCase()))
        .map((o) => ({ value: String(o.value).toUpperCase() as CampusStatusForm, label: o.label }));
      return filtered.length > 0 ? filtered : STATUS_OPTIONS;
    }
    return STATUS_OPTIONS;
  }, [statusOptionsFromEnums]);

  const typeFieldOptions = useMemo(() => {
    if (typeOptionsFromEnums?.length) {
      const filtered = typeOptionsFromEnums
        .filter((o) => ALLOWED_CALENDAR_TYPES.has(String(o.value).toUpperCase()))
        .map((o) => ({ value: String(o.value).toUpperCase() as CampusCalendarDayType, label: o.label }));
      return filtered.length > 0 ? filtered : TYPE_OPTIONS;
    }
    return TYPE_OPTIONS;
  }, [typeOptionsFromEnums]);

  const statusWatch = Form.useWatch('status', form);

  const typeOptionsForStatus = useMemo(() => {
    if (String(statusWatch ?? '').toUpperCase() === 'OPEN') {
      const onlyHoliday = typeFieldOptions.filter((o) => o.value === 'HOLIDAY');
      return onlyHoliday.length > 0 ? onlyHoliday : [{ value: 'HOLIDAY' as const, label: '节假日' }];
    }
    return typeFieldOptions;
  }, [statusWatch, typeFieldOptions]);

  useEffect(() => {
    if (!open || !date) return;
    if (initialItem) {
      const st = normalizeCalendarStatusForForm(initialItem.status as string | undefined);
      const normalizedType = normalizeCalendarType(initialItem.type as string | undefined);
      form.setFieldsValue({
        status: st,
        type: coerceTypeForOpenStatus(st, normalizedType),
        reason: initialItem.reason ?? '',
      });
    } else {
      form.setFieldsValue({
        status: 'OPEN',
        type: 'HOLIDAY',
        reason: '',
      });
    }
  }, [open, date, initialItem, form]);

  useEffect(() => {
    if (!open) form.resetFields();
  }, [open, form]);

  useEffect(() => {
    if (!open) return;
    if (String(statusWatch ?? '').toUpperCase() !== 'OPEN') return;
    const current = form.getFieldValue('type') as string | undefined;
    if (current !== 'HOLIDAY') {
      form.setFieldsValue({ type: 'HOLIDAY' });
    }
  }, [statusWatch, open, form]);

  const mutation = useMutation({
    mutationFn: (values: { status: string; type: string; reason?: string }) => {
      const cid = campusId;
      if (!cid) {
        return Promise.reject(new Error('请先选择园区'));
      }
      const statusUp = String(values.status).toUpperCase();
      const typeUp =
        statusUp === 'OPEN' ? 'HOLIDAY' : String(values.type).toUpperCase();
      return campusApi.upsertCalendarDay({
        campus_id: cid,
        date: date!,
        status: values.status,
        type: typeUp,
        reason: values.reason?.trim() ? values.reason.trim() : null,
        allow_types: null,
      });
    },
    onSuccess: () => {
      message.success('已保存');
      queryClient.invalidateQueries({ queryKey: ['campus', 'calendar'] });
      onSuccess?.();
      onClose();
    },
    onError: (e: Error) => {
      message.error(e.message || '保存失败');
    },
  });

  const handleOk = () => {
    form.validateFields().then((v) => {
      const reason = v.reason as string | undefined;
      if (reason && reason.length > 255) {
        message.error('说明最长 255 字');
        return;
      }
      if (String(v.status).toUpperCase() === 'OPEN' && String(v.type).toUpperCase() !== 'HOLIDAY') {
        message.warning('「开放」状态只能选择「节假日」');
        return;
      }
      mutation.mutate(v);
    });
  };

  return (
    <Modal
      title={initialItem ? '编辑园区日历' : '新增园区日历'}
      open={open}
      onCancel={onClose}
      width={isMobile ? '90%' : 520}
      destroyOnClose
      footer={
        <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
          <Button onClick={onClose}>取消</Button>
          <Button type="primary" loading={mutation.isPending} onClick={handleOk}>
            保存
          </Button>
        </Space>
      }
    >
      <Form form={form} layout="vertical">
        <Form.Item label="日期">
          <Input value={date ?? ''} disabled />
        </Form.Item>
        <Form.Item name="status" label="营业状态" rules={[{ required: true, message: '请选择' }]}>
          <Select options={statusFieldOptions} />
        </Form.Item>
        <Form.Item name="type" label="日期类型" rules={[{ required: true, message: '请选择' }]}>
          <Select
            options={typeOptionsForStatus}
            disabled={String(statusWatch ?? '').toUpperCase() === 'OPEN'}
          />
        </Form.Item>
        {String(statusWatch ?? '').toUpperCase() === 'OPEN' ? (
          <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)', marginTop: -12, marginBottom: 8 }}>
            开放营业仅用于节假日仍开放的情形，日期类型固定为「节假日」
          </div>
        ) : null}
        <Form.Item
          name="reason"
          label="说明"
          rules={[{ max: 255, message: '最长 255 字' }]}
        >
          <Input.TextArea rows={3} allowClear placeholder="可选" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
