import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Drawer, Form, Input, InputNumber, Select, Space, Spin, Switch, TimePicker, Typography, message } from 'antd';
import dayjs from 'dayjs';
import { campusApi } from '../../services/adminApi';
import { useIsMobile } from '../../hooks/useIsMobile';
import type { Campus } from '../../types/campus';

interface EditCampusDrawerProps {
  open: boolean;
  campusId: string | null;
  onClose: () => void;
  onSuccess?: () => void;
}

type RuleFormValue = {
  enabled?: boolean;
  week_days?: number[];
  start_time?: dayjs.Dayjs;
  end_time?: dayjs.Dayjs;
  interval_minutes?: number;
  capacity_per_slot?: number;
};

const WEEK_DAY_OPTIONS = [
  { value: 1, label: '周一' },
  { value: 2, label: '周二' },
  { value: 3, label: '周三' },
  { value: 4, label: '周四' },
  { value: 5, label: '周五' },
  { value: 6, label: '周六' },
  { value: 0, label: '周日' },
];

/** 新建园区、无星期数据时的默认：周一～周日（0=周日，1–6=周一～周六） */
const DEFAULT_WEEK_DAYS = [1, 2, 3, 4, 5, 6, 0];

function normalizeRule(source: Record<string, unknown> | undefined): RuleFormValue {
  const weekDaysRaw = source?.week_days ?? source?.weekdays;
  const week_days = Array.isArray(weekDaysRaw)
    ? weekDaysRaw
        .map((x) => Number(x))
        .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6)
    : DEFAULT_WEEK_DAYS;
  const startRaw = String(source?.start_time ?? source?.start ?? '08:00');
  const endRaw = String(source?.end_time ?? source?.end ?? '20:00');
  const intervalRaw = Number(source?.interval_minutes ?? source?.interval ?? 30);
  const capRaw = Number(source?.capacity_per_slot ?? source?.capacity ?? 10);
  return {
    enabled: source?.enable !== false,
    week_days: week_days.length > 0 ? week_days : DEFAULT_WEEK_DAYS,
    start_time: dayjs(startRaw, 'HH:mm'),
    end_time: dayjs(endRaw, 'HH:mm'),
    interval_minutes: Number.isFinite(intervalRaw) && intervalRaw > 0 ? intervalRaw : 30,
    capacity_per_slot: Number.isFinite(capRaw) && capRaw > 0 ? capRaw : 10,
  };
}

function rulesFromCampus(c: Campus | undefined) {
  const list = Array.isArray(c?.pick_time_rules) ? c?.pick_time_rules : [];
  const pickup = normalizeRule((list.find((x) => x && (x as Record<string, unknown>).type === 'pickup') as Record<string, unknown> | undefined));
  const pickout = normalizeRule((list.find((x) => x && (x as Record<string, unknown>).type === 'pickout') as Record<string, unknown> | undefined));
  return { pickup_rule: pickup, pickout_rule: pickout };
}

function toSubmitRule(type: 'pickup' | 'pickout', rule: RuleFormValue): Record<string, unknown> {
  return {
    type,
    enable: rule.enabled !== false,
    week_days: Array.isArray(rule.week_days) ? rule.week_days : DEFAULT_WEEK_DAYS,
    start_time: rule.start_time ? dayjs(rule.start_time).format('HH:mm') : '08:00',
    end_time: rule.end_time ? dayjs(rule.end_time).format('HH:mm') : '20:00',
    interval_minutes: Number(rule.interval_minutes) > 0 ? Number(rule.interval_minutes) : 30,
    capacity_per_slot: Number(rule.capacity_per_slot) > 0 ? Number(rule.capacity_per_slot) : 10,
  };
}

export function EditCampusDrawer({ open, campusId, onClose, onSuccess }: EditCampusDrawerProps) {
  const [form] = Form.useForm();
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();

  const isCreate = !campusId;
  const { data, isLoading } = useQuery({
    queryKey: ['campus', 'detail', campusId, 'edit'],
    queryFn: () => campusApi.getDetail({ campus_id: campusId! }),
    enabled: open && !!campusId,
  });

  const campus = data?.campus;

  useEffect(() => {
    if (!open) return;
    if (isCreate) {
      form.setFieldsValue({
        name: '',
        address: '',
        phone: '',
        status: 1,
        latitude: '',
        longitude: '',
        ...rulesFromCampus(undefined),
      });
      return;
    }
    if (!campus) return;
    const c = campus as Campus;
    form.setFieldsValue({
      name: c.name ?? '',
      address: c.address ?? '',
      phone: c.phone ?? '',
      status: c.status === 0 || c.status === 1 ? c.status : 1,
      latitude: c.latitude ?? '',
      longitude: c.longitude ?? '',
      ...rulesFromCampus(c),
    });
  }, [open, campus, form, isCreate]);

  useEffect(() => {
    if (!open) form.resetFields();
  }, [open, form]);

  const statusOptions =
    data?.enums?.commonStatus?.map((o) => ({ value: Number(o.value) as 0 | 1, label: o.label })) ?? [
      { value: 1 as const, label: '启用' },
      { value: 0 as const, label: '禁用' },
    ];

  const mutation = useMutation({
    mutationFn: (values: {
      name: string;
      address: string;
      phone: string;
      status: 0 | 1;
      latitude?: string;
      longitude?: string;
      pickup_rule: RuleFormValue;
      pickout_rule: RuleFormValue;
    }) =>
      isCreate
        ? campusApi.createCampus({
            name: values.name,
            address: values.address,
            phone: values.phone,
            status: values.status,
            latitude: values.latitude?.trim() || undefined,
            longitude: values.longitude?.trim() || undefined,
            pick_time_rules: [
              toSubmitRule('pickup', values.pickup_rule),
              toSubmitRule('pickout', values.pickout_rule),
            ],
          })
        : campusApi.updateCampus({
            campus_id: campusId!,
            name: values.name,
            address: values.address,
            phone: values.phone,
            status: values.status,
            latitude: values.latitude?.trim() || undefined,
            longitude: values.longitude?.trim() || undefined,
          }),
    onSuccess: () => {
      message.success(isCreate ? '已创建' : '已保存');
      queryClient.invalidateQueries({ queryKey: ['campus', 'list'] });
      if (campusId) queryClient.invalidateQueries({ queryKey: ['campus', 'detail', campusId] });
      queryClient.invalidateQueries({ queryKey: ['campus', 'options'] });
      queryClient.invalidateQueries({ queryKey: ['campus', 'calendar'] });
      onSuccess?.();
      onClose();
    },
    onError: (e: Error) => {
      message.error(e.message || '保存失败');
    },
  });

  const handleFinish = () => {
    form.validateFields().then((v) => {
      const pickupStart = v.pickup_rule?.start_time;
      const pickupEnd = v.pickup_rule?.end_time;
      if (pickupStart && pickupEnd && dayjs(pickupEnd).valueOf() <= dayjs(pickupStart).valueOf()) {
        message.warning('接狗规则结束时间需晚于开始时间');
        return;
      }
      const pickoutStart = v.pickout_rule?.start_time;
      const pickoutEnd = v.pickout_rule?.end_time;
      if (pickoutStart && pickoutEnd && dayjs(pickoutEnd).valueOf() <= dayjs(pickoutStart).valueOf()) {
        message.warning('送狗规则结束时间需晚于开始时间');
        return;
      }
      mutation.mutate(v);
    });
  };

  return (
    <Drawer
      title={isCreate ? '新建园区' : '编辑园区'}
      open={open}
      onClose={onClose}
      width={isMobile ? '100%' : 480}
      destroyOnClose
      footer={
        <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
          <Button onClick={onClose}>取消</Button>
          <Button type="primary" loading={mutation.isPending} onClick={handleFinish}>
            保存
          </Button>
        </Space>
      }
    >
      {isLoading ? (
        <Spin style={{ display: 'block', margin: '48px auto' }} />
      ) : (
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input allowClear />
          </Form.Item>
          <Form.Item name="address" label="地址" rules={[{ required: true, message: '请输入地址' }]}>
            <Input allowClear />
          </Form.Item>
          <Form.Item name="phone" label="电话" rules={[{ required: true, message: '请输入电话' }]}>
            <Input allowClear />
          </Form.Item>
          <Form.Item name="status" label="状态" rules={[{ required: true }]}>
            <Select options={statusOptions} />
          </Form.Item>
          <Form.Item name="latitude" label="纬度（可选）">
            <Input allowClear placeholder="字符串，与后台一致" />
          </Form.Item>
          <Form.Item name="longitude" label="经度（可选）">
            <Input allowClear placeholder="字符串，与后台一致" />
          </Form.Item>
          <Typography.Text type="secondary" style={{ marginBottom: 8, display: 'block' }}>
            接送时间规则
          </Typography.Text>
          <Card size="small" title="接狗规则（pickup）" style={{ marginBottom: 12 }}>
            <Form.Item name={['pickup_rule', 'enabled']} label="启用" valuePropName="checked" initialValue>
              <Switch />
            </Form.Item>
            <Form.Item name={['pickup_rule', 'week_days']} label="适用星期" rules={[{ required: true, message: '请选择适用星期' }]}>
              <Select mode="multiple" options={WEEK_DAY_OPTIONS} placeholder="请选择" />
            </Form.Item>
            <Space style={{ width: '100%' }} size={12} wrap>
              <Form.Item
                name={['pickup_rule', 'start_time']}
                label="开始时间"
                rules={[{ required: true, message: '请选择开始时间' }]}
                style={{ marginBottom: 0 }}
              >
                <TimePicker format="HH:mm" minuteStep={5} />
              </Form.Item>
              <Form.Item
                name={['pickup_rule', 'end_time']}
                label="结束时间"
                rules={[{ required: true, message: '请选择结束时间' }]}
                style={{ marginBottom: 0 }}
              >
                <TimePicker format="HH:mm" minuteStep={5} />
              </Form.Item>
            </Space>
            <Space style={{ width: '100%', marginTop: 12 }} size={12} wrap>
              <Form.Item
                name={['pickup_rule', 'interval_minutes']}
                label="间隔（分钟）"
                rules={[{ required: true, message: '请输入时间间隔' }]}
                style={{ marginBottom: 0 }}
              >
                <InputNumber min={5} step={5} addonAfter="分钟" />
              </Form.Item>
              <Form.Item
                name={['pickup_rule', 'capacity_per_slot']}
                label="每时段容量"
                rules={[{ required: true, message: '请输入容量' }]}
                style={{ marginBottom: 0 }}
              >
                <InputNumber min={1} addonAfter="单" />
              </Form.Item>
            </Space>
          </Card>

          <Card size="small" title="送狗规则（pickout）">
            <Form.Item name={['pickout_rule', 'enabled']} label="启用" valuePropName="checked" initialValue>
              <Switch />
            </Form.Item>
            <Form.Item name={['pickout_rule', 'week_days']} label="适用星期" rules={[{ required: true, message: '请选择适用星期' }]}>
              <Select mode="multiple" options={WEEK_DAY_OPTIONS} placeholder="请选择" />
            </Form.Item>
            <Space style={{ width: '100%' }} size={12} wrap>
              <Form.Item
                name={['pickout_rule', 'start_time']}
                label="开始时间"
                rules={[{ required: true, message: '请选择开始时间' }]}
                style={{ marginBottom: 0 }}
              >
                <TimePicker format="HH:mm" minuteStep={5} />
              </Form.Item>
              <Form.Item
                name={['pickout_rule', 'end_time']}
                label="结束时间"
                rules={[{ required: true, message: '请选择结束时间' }]}
                style={{ marginBottom: 0 }}
              >
                <TimePicker format="HH:mm" minuteStep={5} />
              </Form.Item>
            </Space>
            <Space style={{ width: '100%', marginTop: 12 }} size={12} wrap>
              <Form.Item
                name={['pickout_rule', 'interval_minutes']}
                label="间隔（分钟）"
                rules={[{ required: true, message: '请输入时间间隔' }]}
                style={{ marginBottom: 0 }}
              >
                <InputNumber min={5} step={5} addonAfter="分钟" />
              </Form.Item>
              <Form.Item
                name={['pickout_rule', 'capacity_per_slot']}
                label="每时段容量"
                rules={[{ required: true, message: '请输入容量' }]}
                style={{ marginBottom: 0 }}
              >
                <InputNumber min={1} addonAfter="单" />
              </Form.Item>
            </Space>
          </Card>
        </Form>
      )}
    </Drawer>
  );
}
