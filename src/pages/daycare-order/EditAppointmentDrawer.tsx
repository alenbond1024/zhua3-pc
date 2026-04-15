import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Drawer, Form, Input, DatePicker, TimePicker, Select, Button, Space, Spin, message, Divider } from 'antd';
import dayjs from 'dayjs';
import { daycareOrderApi } from '../../services/adminApi';
import { dogSnapshotImageUrl, orderSnapshotPetImageUrl } from '../../utils/orderSnapshotImage';
import { useIsMobile } from '../../hooks/useIsMobile';

type DailyPlanDay = {
  date?: string;
  pickup_in?: { enabled?: boolean; time?: string };
  pickup_out?: { enabled?: boolean; time?: string };
  attendance?: { status?: string };
  attendance_status?: string;
  attendance_status_desc?: string;
};

interface EditAppointmentDrawerProps {
  open: boolean;
  orderId: string | null;
  onClose: () => void;
  onSuccess?: () => void;
  highlightDateRange?: { startDate: string; endDate: string };
}

function isYmdInClosedRange(ymd: string | undefined, start: string, end: string): boolean {
  if (!ymd || !start || !end) return false;
  return ymd >= start && ymd <= end;
}

export function EditAppointmentDrawer({
  open,
  orderId,
  onClose,
  onSuccess,
  highlightDateRange,
}: EditAppointmentDrawerProps) {
  const [form] = Form.useForm();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();

  const { data, isLoading } = useQuery({
    queryKey: ['daycare-order', 'detail', orderId],
    queryFn: () => daycareOrderApi.getDetail({ order_id: orderId! }),
    enabled: open && !!orderId,
  });

  const editMutation = useMutation({
    mutationFn: daycareOrderApi.editAppointment,
    onSuccess: () => {
      message.success('更新成功');
      queryClient.invalidateQueries({ queryKey: ['daycare-order'] });
      onSuccess?.();
      onClose();
      form.resetFields();
    },
    onError: (e: Error) => {
      message.error(e.message || '更新失败');
    },
  });

  const order = data?.order as Record<string, unknown> | undefined;
  const appointment = data?.appointment as Record<string, unknown> | undefined;
  const enums = data?.enums as { attendanceStatus?: { value: string; label: string }[] } | undefined;
  const snapshot = order?.snapshot as Record<string, unknown> | undefined;
  const dailyPlan =
    (appointment?.daily_plan as DailyPlanDay[] | undefined) ??
    ((snapshot?.daily_plan as DailyPlanDay[] | undefined) ?? []);
  const contactPhone = (order?.contact_phone ?? appointment?.contact_phone ?? '') as string;

  const dogSnapshot = appointment?.dog_snapshot as Record<string, unknown> | undefined;
  const dogName = String(dogSnapshot?.name ?? snapshot?.title ?? '');
  const dogBreed = dogSnapshot?.breed != null ? String(dogSnapshot.breed) : '';
  const dogIcon =
    dogSnapshotImageUrl(dogSnapshot) ||
    orderSnapshotPetImageUrl(snapshot);
  const orderRemark = order?.remark != null && String(order.remark).trim() !== '' ? String(order.remark) : null;

  const buildDaysValue = (plan: DailyPlanDay[]) =>
    plan.map((day) => ({
      date_new: day.date ? dayjs(day.date) : undefined,
      pickup_in: day.pickup_in?.time ? dayjs(day.pickup_in.time, 'HH:mm') : undefined,
      pickup_out: day.pickup_out?.time ? dayjs(day.pickup_out.time, 'HH:mm') : undefined,
      attendance: day.attendance?.status ?? day.attendance_status ?? undefined,
    }));

  /**
   * initialValues 只在 Form 挂载时生效；若 data 后续因 refetch 更新，
   * 需 setFieldsValue 补同步。Form.List 要求先有 initialValues 建立 fields，
   * setFieldsValue 才能更新值——不能凭空创建列表项。
   */
  useEffect(() => {
    if (!open || !orderId || isLoading || !data) return;
    form.setFieldsValue({
      contact_phone: contactPhone,
      days: buildDaysValue(dailyPlan),
    });
  }, [open, orderId, isLoading, data, form]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = () => {
    form.validateFields().then((values) => {
      if (!orderId) return;
      const daily_plan_updates = (dailyPlan as DailyPlanDay[]).map((day, idx) => {
        const dayValues = values.days?.[idx];
        const update: {
          date: string;
          date_new?: string;
          pickup_in?: { time?: string };
          pickup_out?: { time?: string };
          attendance?: { status?: string };
        } = { date: day.date ?? '' };
        if (dayValues?.date_new) {
          update.date_new = dayjs(dayValues.date_new).format('YYYY-MM-DD');
        }
        if (day?.pickup_in?.enabled && dayValues?.pickup_in != null) {
          update.pickup_in = { time: dayjs(dayValues.pickup_in).format('HH:mm') };
        }
        if (day?.pickup_out?.enabled && dayValues?.pickup_out != null) {
          update.pickup_out = { time: dayjs(dayValues.pickup_out).format('HH:mm') };
        }
        if (dayValues?.attendance != null && dayValues.attendance !== '') {
          update.attendance = { status: dayValues.attendance };
        }
        return update;
      });

      editMutation.mutate({
        order_id: orderId,
        contact_phone: values.contact_phone?.trim() || undefined,
        daily_plan_updates: daily_plan_updates.length > 0 ? daily_plan_updates : undefined,
      });
    });
  };

  const handleClose = () => {
    form.resetFields();
    onClose();
  };

  return (
    <Drawer
      title="编辑预约"
      open={open}
      onClose={handleClose}
      width={isMobile ? '100%' : 480}
      destroyOnClose
      footer={
        <Space>
          <Button onClick={handleClose}>取消</Button>
          <Button type="primary" loading={editMutation.isPending} onClick={handleSubmit}>
            保存
          </Button>
        </Space>
      }
    >
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: 24 }}>
          <Spin />
        </div>
      ) : (
        <Form
          key={orderId ?? 'none'}
          form={form}
          layout="vertical"
          initialValues={{
            contact_phone: contactPhone,
            days: buildDaysValue(dailyPlan),
          }}
        >
          {(dogName || dogIcon) && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
                {dogIcon && (
                  <img
                    src={dogIcon}
                    alt=""
                    style={{ width: 48, height: 48, borderRadius: 8, objectFit: 'cover' }}
                  />
                )}
                <div>
                  <div style={{ fontWeight: 500, fontSize: 15 }}>{dogName || '—'}</div>
                  {dogBreed && (
                    <div style={{ color: 'var(--ant-color-text-secondary)', fontSize: 13 }}>{dogBreed}</div>
                  )}
                </div>
              </div>
              {orderRemark && (
                <div style={{ color: 'var(--ant-color-primary)', fontSize: 13, marginBottom: 4 }}>
                  备注：{orderRemark}
                </div>
              )}
              <Divider style={{ margin: '12px 0' }} />
            </>
          )}

          <Form.Item name="contact_phone" label="联系电话">
            <Input placeholder="请输入联系电话" allowClear />
          </Form.Item>

          {dailyPlan.length > 0 && (
            <Form.Item label="每日计划">
              <Form.List name="days">
                {(fields) => (
                  <Space direction="vertical" style={{ width: '100%' }} size="middle">
                    {fields.map((field, idx) => {
                      const day = dailyPlan[idx];
                      const date = day?.date ?? `第 ${idx + 1} 天`;
                      const highlighted =
                        !!highlightDateRange &&
                        isYmdInClosedRange(day?.date, highlightDateRange.startDate, highlightDateRange.endDate);
                      return (
                        <div
                          key={field.key}
                          style={{
                            padding: 12,
                            background: highlighted ? '#e6f4ff' : 'var(--ant-color-fill-quaternary)',
                            borderRadius: 8,
                            border: highlighted ? '1px solid #91caff' : undefined,
                          }}
                        >
                          <div
                            style={{
                              marginBottom: 8,
                              fontWeight: 600,
                              color: highlighted ? '#1677ff' : undefined,
                            }}
                          >
                            {date}
                          </div>
                          <Space direction="vertical" style={{ width: '100%' }} size="small">
                            {/* 勿对多个 Form.Item 使用 {...field}，field.key 会重复导致 React key 警告 */}
                            <Form.Item
                              name={[field.name, 'date_new']}
                              label="新日期"
                              style={{ marginBottom: 8 }}
                            >
                              <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" allowClear />
                            </Form.Item>
                            <Form.Item name={[field.name, 'pickup_in']} label="接狗时间">
                              <TimePicker
                                style={{ width: '100%' }}
                                format="HH:mm"
                                allowClear
                                disabled={!day?.pickup_in?.enabled}
                                placeholder={day?.pickup_in?.enabled ? undefined : '用户未选择接送服务'}
                              />
                            </Form.Item>
                            <Form.Item name={[field.name, 'pickup_out']} label="送狗时间">
                              <TimePicker
                                style={{ width: '100%' }}
                                format="HH:mm"
                                allowClear
                                disabled={!day?.pickup_out?.enabled}
                                placeholder={day?.pickup_out?.enabled ? undefined : '用户未选择接送服务'}
                              />
                            </Form.Item>
                            <Form.Item name={[field.name, 'attendance']} label="签到状态">
                              <Select
                                allowClear
                                placeholder="请选择"
                                options={enums?.attendanceStatus ?? [
                                  { value: 'PENDING', label: '未签到' },
                                  { value: 'CHECKED_IN', label: '已签到' },
                                ]}
                              />
                            </Form.Item>
                          </Space>
                        </div>
                      );
                    })}
                  </Space>
                )}
              </Form.List>
            </Form.Item>
          )}
        </Form>
      )}
    </Drawer>
  );
}
