import type { FormInstance } from 'antd/es/form';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { Form, TimePicker, Input } from 'antd';
import { pickupCalendarApi } from '../../services/adminApi';

export type PickupBookingEditFormValues = {
  time: Dayjs;
  address_detail: string;
  contact_phone: string;
  remark: string;
};

/** 打开编辑时填充表单（备注走接口顶层 remark，初始化优先 record.remark，否则 address_snapshot.remark） */
export function setPickupBookingEditFormValues(
  form: FormInstance<PickupBookingEditFormValues>,
  record: Record<string, unknown>
) {
  const addr = record.address_snapshot as
    | { detail?: string; remark?: string; contact_phone?: string }
    | undefined;
  const owner = record.owner_snapshot as { contact_phone?: string } | undefined;
  const timeStr = (record.time ?? record.slot_time ?? record.time_slot ?? '08:00') as string;
  const timeForPicker = dayjs(`2000-01-01 ${timeStr}`, 'YYYY-MM-DD HH:mm', true);
  const topRemark = record.remark != null && String(record.remark).trim() !== '' ? String(record.remark) : '';
  const ownerContactPhone = String(owner?.contact_phone ?? '').trim();
  const addrContactPhone = String(addr?.contact_phone ?? '').trim();
  form.setFieldsValue({
    time: timeForPicker.isValid() ? timeForPicker : dayjs('2000-01-01 08:00'),
    address_detail: addr?.detail ?? '',
    contact_phone: ownerContactPhone || addrContactPhone,
    remark: topRemark || (addr?.remark ?? ''),
  });
}

export function PickupBookingEditFormFields() {
  return (
    <>
      <Form.Item name="time" label="时间" rules={[{ required: true, message: '请选择时间' }]}>
        <TimePicker format="HH:mm" style={{ width: '100%' }} />
      </Form.Item>
      <Form.Item name="address_detail" label="地址（详细）">
        <Input.TextArea rows={2} placeholder="对应 address_snapshot.detail" />
      </Form.Item>
      <Form.Item
        name="contact_phone"
        label="联系电话"
        rules={[
          {
            validator: async (_, value: string | undefined) => {
              const v = String(value ?? '').trim();
              if (!v) return;
              if (!/^1\d{10}$/.test(v)) {
                throw new Error('请输入正确的11位手机号');
              }
            },
          },
        ]}
      >
        <Input placeholder="写入 address_snapshot.contact_phone" allowClear />
      </Form.Item>
      <Form.Item name="remark" label="备注">
        <Input.TextArea rows={2} placeholder="接口顶层 remark，如门口接" />
      </Form.Item>
    </>
  );
}

export async function submitPickupBookingUpdate(
  record: Record<string, unknown>,
  values: PickupBookingEditFormValues
): Promise<void> {
  const _id = record._id != null ? String(record._id) : '';
  if (!_id) throw new Error('缺少记录 ID');

  const detail = values.address_detail?.trim() ?? '';
  const contact_phone = values.contact_phone?.trim() ?? '';
  const remark = values.remark?.trim() ?? '';

  await pickupCalendarApi.updateBooking({
    _id,
    time: dayjs(values.time).format('HH:mm'),
    address_snapshot: { detail, contact_phone },
    remark,
  });
}
