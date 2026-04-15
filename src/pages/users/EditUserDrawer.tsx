import { useEffect, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Collapse, Drawer, Form, Input, InputNumber, Space, Spin, message } from 'antd';
import { usersApi } from '../../services/adminApi';
import { useIsMobile } from '../../hooks/useIsMobile';

interface EditUserDrawerProps {
  open: boolean;
  userId: string | null;
  onClose: () => void;
  onSuccess?: () => void;
}

interface AddressFormItem {
  id: string;
  contact_name?: string;
  contact_phone?: string;
  province?: string;
  city?: string;
  district?: string;
  street?: string;
  detail_address?: string;
  latitude?: number | null;
  longitude?: number | null;
  is_default?: boolean;
  name?: string;
  remark?: string;
  distance?: Array<{
    kindergarten_id?: string;
    kindergarten_name?: string;
    distance_km?: number | null;
    calculated_at?: string;
  }>;
}

interface AddressDistancePayloadItem {
  kindergarten_id: string;
  kindergarten_name: string;
  calculated_at: string;
  distance_km: number;
}

export function EditUserDrawer({ open, userId, onClose, onSuccess }: EditUserDrawerProps) {
  const [form] = Form.useForm();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();

  const { data, isLoading } = useQuery({
    queryKey: ['users', 'detail', userId, 'edit'],
    queryFn: () => usersApi.getDetail({ user_id: userId! }),
    enabled: open && !!userId,
  });

  const user = (data?.user ?? null) as Record<string, unknown> | null;
  const addresses = useMemo(
    () =>
      Array.isArray(user?.addresses)
        ? (user.addresses as Record<string, unknown>[]).filter((item) => item && typeof item === 'object')
        : [],
    [user?.addresses]
  );

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (!user) return;
    form.setFieldsValue({
      avatar: String(user.avatar ?? ''),
      nickname: String(user.nickname ?? ''),
      phone: String(user.phone ?? ''),
      addresses: addresses.map((addr) => ({
        id: String(addr.id ?? ''),
        contact_name: String(addr.contact_name ?? ''),
        contact_phone: String(addr.contact_phone ?? ''),
        province: String(addr.province ?? ''),
        city: String(addr.city ?? ''),
        district: String(addr.district ?? ''),
        street: String(addr.street ?? ''),
        detail_address: String(addr.detail_address ?? ''),
        latitude: addr.latitude != null && !Number.isNaN(Number(addr.latitude)) ? Number(addr.latitude) : null,
        longitude: addr.longitude != null && !Number.isNaN(Number(addr.longitude)) ? Number(addr.longitude) : null,
        is_default: Boolean(addr.is_default),
        name: addr.name != null ? String(addr.name) : '',
        remark: addr.remark != null ? String(addr.remark) : '',
        distance: Array.isArray(addr.distance)
          ? (addr.distance as Record<string, unknown>[]).map((d) => ({
              kindergarten_id: String(d.kindergarten_id ?? ''),
              kindergarten_name: String(d.kindergarten_name ?? ''),
              distance_km:
                d.distance_km != null && !Number.isNaN(Number(d.distance_km)) ? Number(d.distance_km) : null,
              calculated_at: String(d.calculated_at ?? ''),
            }))
          : [],
      })),
    });
  }, [open, userId, user, addresses, form]);

  const mutation = useMutation({
    mutationFn: usersApi.editUser,
    onSuccess: () => {
      message.success('用户信息已更新');
      queryClient.invalidateQueries({ queryKey: ['users'] });
      onSuccess?.();
      onClose();
      form.resetFields();
    },
    onError: (e: Error) => {
      message.error(e.message || '保存失败');
    },
  });

  const handleSave = async () => {
    if (!userId || !user) return;
    const values = await form.validateFields();
    const payload: {
      user_id: string;
      avatar?: string;
      nickname?: string;
      phone?: string;
      address_updates?: Array<{
        id: string;
        name?: string;
        remark?: string;
        distance?: Array<{
          kindergarten_id: string;
          kindergarten_name?: string;
          calculated_at?: string | Date;
          distance_km: number;
        }>;
      }>;
    } = { user_id: userId };

    const nextAvatar = String(values.avatar ?? '').trim();
    const nextNickname = String(values.nickname ?? '').trim();
    const nextPhone = String(values.phone ?? '').trim();

    if (nextAvatar !== String(user.avatar ?? '')) payload.avatar = nextAvatar;
    if (nextNickname !== String(user.nickname ?? '')) payload.nickname = nextNickname;
    if (nextPhone !== String(user.phone ?? '')) payload.phone = nextPhone;

    const addressValues = Array.isArray(values.addresses) ? (values.addresses as AddressFormItem[]) : [];
    const updates: NonNullable<typeof payload.address_updates> = [];

    addressValues.forEach((nextItem, idx) => {
      const prev = addresses[idx] ?? {};
      const id = String(nextItem.id ?? prev.id ?? '').trim();
      if (!id) return;
      const update: NonNullable<typeof payload.address_updates>[number] = { id };

      const nextName = String(nextItem.name ?? '').trim();
      const prevName = String(prev.name ?? '').trim();
      if (nextName !== prevName) update.name = nextName;

      const nextRemark = String(nextItem.remark ?? '').trim();
      const prevRemark = String(prev.remark ?? '').trim();
      if (nextRemark !== prevRemark) update.remark = nextRemark;

      const prevDistanceList = Array.isArray(prev.distance) ? (prev.distance as Record<string, unknown>[]) : [];
      const nextDistanceList = Array.isArray(nextItem.distance) ? nextItem.distance : [];

      const prevDistanceSig = prevDistanceList
        .map((d) => {
          const km = d.distance_km != null && !Number.isNaN(Number(d.distance_km)) ? Number(d.distance_km) : null;
          return `${String(d.kindergarten_id ?? '')}|${String(d.kindergarten_name ?? '')}|${km == null ? '' : km.toFixed(3)}`;
        })
        .join('||');

      const nextDistancePayload: AddressDistancePayloadItem[] = nextDistanceList
        .map((d: NonNullable<AddressFormItem['distance']>[number]) => {
          const km = d.distance_km != null && !Number.isNaN(Number(d.distance_km)) ? Number(d.distance_km) : null;
          const kindergartenId = String(d.kindergarten_id ?? '').trim();
          if (km == null) return null;
          if (!kindergartenId) return null;
          return {
            kindergarten_id: kindergartenId,
            kindergarten_name: String(d.kindergarten_name ?? ''),
            calculated_at: String(d.calculated_at ?? ''),
            distance_km: Number(km.toFixed(3)),
          };
        })
        .filter((d): d is AddressDistancePayloadItem => d != null);

      const nextDistanceSig = nextDistancePayload
        .map((d) => `${d.kindergarten_id}|${d.kindergarten_name}|${d.distance_km.toFixed(3)}`)
        .join('||');

      if (nextDistanceSig !== prevDistanceSig && nextDistancePayload.length > 0) {
        update.distance = nextDistancePayload;
      }

      if (Object.keys(update).length > 1) updates.push(update);
    });

    if (updates.length > 0) payload.address_updates = updates;

    if (Object.keys(payload).length === 1) {
      message.info('没有可保存的变更');
      return;
    }

    mutation.mutate(payload);
  };

  return (
    <Drawer
      title="编辑用户"
      open={open}
      onClose={onClose}
      width={isMobile ? '100%' : 560}
      destroyOnClose
      footer={
        <Space>
          <Button onClick={onClose}>取消</Button>
          <Button type="primary" loading={mutation.isPending} onClick={handleSave} disabled={isLoading || !user}>
            保存
          </Button>
        </Space>
      }
    >
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: 24 }}>
          <Spin />
        </div>
      ) : !user ? (
        <div style={{ color: 'var(--ant-color-text-secondary)' }}>未找到用户详情，无法编辑。</div>
      ) : (
        <Form form={form} layout="vertical">
          <div style={{ marginBottom: 8, color: 'var(--ant-color-text-secondary)', fontSize: 13 }}>
            用户ID：{String(user._id ?? '—')}
          </div>
          <Form.Item name="avatar" label="头像 URL">
            <Input disabled placeholder="可选，留空表示清空" />
          </Form.Item>
          <Form.Item name="nickname" label="昵称" rules={[{ required: true, message: '请输入昵称' }]}>
            <Input disabled placeholder="必填" />
          </Form.Item>
          <Form.Item
            name="phone"
            label="手机号"
            rules={[{ pattern: /^$|^1\d{10}$/, message: '请输入 11 位手机号' }]}
          >
            <Input disabled placeholder="可选，11位手机号" maxLength={11} />
          </Form.Item>

          <div style={{ fontWeight: 600, marginBottom: 8 }}>地址（可编辑）</div>
          <Form.List name="addresses">
            {(fields) => (
              <Space direction="vertical" style={{ width: '100%' }} size={12}>
                <Collapse
                  size="small"
                  ghost
                  defaultActiveKey={[]}
                  items={fields.map((field, index) => ({
                    key: String(field.key),
                    label: `地址 ${index + 1}（默认收起，点击展开编辑）`,
                    children: (
                      <div
                        style={{
                          border: '1px solid var(--ant-color-border-secondary)',
                          borderRadius: 8,
                          padding: 12,
                        }}
                      >
                        <Form.Item name={[field.name, 'id']} hidden>
                          <Input />
                        </Form.Item>
                        <div style={{ marginBottom: 8, color: 'var(--ant-color-text-secondary)', fontSize: 12 }}>
                          地址 ID：{form.getFieldValue(['addresses', field.name, 'id']) || '—'}
                        </div>
                        <Form.Item name={[field.name, 'contact_name']} label="联系人">
                          <Input disabled />
                        </Form.Item>
                        <Form.Item name={[field.name, 'contact_phone']} label="联系电话">
                          <Input disabled />
                        </Form.Item>
                        <Form.Item name={[field.name, 'province']} label="省">
                          <Input disabled />
                        </Form.Item>
                        <Form.Item name={[field.name, 'city']} label="市">
                          <Input disabled />
                        </Form.Item>
                        <Form.Item name={[field.name, 'district']} label="区">
                          <Input disabled />
                        </Form.Item>
                        <Form.Item name={[field.name, 'street']} label="街道">
                          <Input disabled />
                        </Form.Item>
                        <Form.Item name={[field.name, 'detail_address']} label="详细地址">
                          <Input disabled />
                        </Form.Item>
                        <Form.Item name={[field.name, 'latitude']} label="纬度">
                          <InputNumber disabled style={{ width: '100%' }} />
                        </Form.Item>
                        <Form.Item name={[field.name, 'longitude']} label="经度">
                          <InputNumber disabled style={{ width: '100%' }} />
                        </Form.Item>
                        <Form.Item name={[field.name, 'name']} label="地址名称">
                          <Input placeholder="可选" />
                        </Form.Item>
                        <Form.Item name={[field.name, 'remark']} label="备注">
                          <Input placeholder="可选" />
                        </Form.Item>
                        <div style={{ fontWeight: 600, marginBottom: 8 }}>到幼儿园距离（km）</div>
                        <Form.List name={[field.name, 'distance']}>
                          {(distanceFields) => (
                            <Space direction="vertical" style={{ width: '100%' }} size={8}>
                              {distanceFields.map((distanceField) => (
                                <div
                                  key={distanceField.key}
                                  style={{
                                    border: '1px dashed var(--ant-color-border-secondary)',
                                    borderRadius: 8,
                                    padding: 10,
                                  }}
                                >
                                  <Form.Item name={[distanceField.name, 'kindergarten_id']} hidden>
                                    <Input />
                                  </Form.Item>
                                  <Form.Item name={[distanceField.name, 'calculated_at']} hidden>
                                    <Input />
                                  </Form.Item>
                                  <Form.Item name={[distanceField.name, 'kindergarten_name']} label="幼儿园">
                                    <Input disabled />
                                  </Form.Item>
                                  <Form.Item
                                    name={[distanceField.name, 'distance_km']}
                                    label="距离（km）"
                                    rules={[{ required: true, message: '请输入距离' }]}
                                  >
                                    <InputNumber min={0} step={0.001} precision={3} style={{ width: '100%' }} />
                                  </Form.Item>
                                </div>
                              ))}
                              {distanceFields.length === 0 ? (
                                <div style={{ color: 'var(--ant-color-text-secondary)', fontSize: 12 }}>暂无距离数据</div>
                              ) : null}
                            </Space>
                          )}
                        </Form.List>
                      </div>
                    ),
                  }))}
                />
                {fields.length === 0 ? (
                  <div style={{ color: 'var(--ant-color-text-secondary)' }}>该用户暂无可编辑地址。</div>
                ) : null}
              </Space>
            )}
          </Form.List>
        </Form>
      )}
    </Drawer>
  );
}
