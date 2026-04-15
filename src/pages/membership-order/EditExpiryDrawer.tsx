import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Drawer, Form, DatePicker, Button, Space, Spin, message } from 'antd';
import dayjs from 'dayjs';
import { membershipOrderApi } from '../../services/adminApi';
import { useIsMobile } from '../../hooks/useIsMobile';

interface EditExpiryDrawerProps {
  open: boolean;
  orderId: string | null;
  /** 当前到期时间（毫秒），若传入则无需请求详情即可设最小日期 */
  currentValidTo?: number | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export function EditExpiryDrawer({
  open,
  orderId,
  currentValidTo,
  onClose,
  onSuccess,
}: EditExpiryDrawerProps) {
  const [form] = Form.useForm();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();

  const { data, isLoading } = useQuery({
    queryKey: ['membership-order', 'detail', orderId],
    queryFn: () => membershipOrderApi.getDetail({ order_id: orderId! }),
    enabled: open && !!orderId && (currentValidTo == null || currentValidTo === undefined),
  });

  const order = data?.order as Record<string, unknown> | undefined;
  const detailValidTo = order?.member_LimitAt;
  const currentMs =
    currentValidTo != null && currentValidTo !== undefined
      ? currentValidTo
      : typeof detailValidTo === 'number' && !Number.isNaN(detailValidTo)
        ? detailValidTo
        : null;

  const loadingDetail = open && !!orderId && (currentValidTo == null || currentValidTo === undefined) && isLoading;
  const minDate = currentMs != null ? dayjs(currentMs).add(1, 'day').startOf('day') : undefined;

  useEffect(() => {
    if (!open) return;
    form.resetFields();
  }, [open, orderId, form]);

  const editMutation = useMutation({
    mutationFn: membershipOrderApi.editExpiry,
    onSuccess: () => {
      message.success('到期时间已更新');
      queryClient.invalidateQueries({ queryKey: ['membership-order'] });
      onSuccess?.();
      onClose();
      form.resetFields();
    },
    onError: (e: Error) => {
      message.error(e.message || '更新失败');
    },
  });

  const handleSubmit = () => {
    form.validateFields().then((values) => {
      if (!orderId) return;
      const validToDay = values.valid_to as dayjs.Dayjs;
      if (!validToDay || !validToDay.isValid()) {
        message.error('请选择到期日期');
        return;
      }
      const validToStr = validToDay.format('YYYY-MM-DD');
      if (currentMs != null && validToDay.valueOf() <= currentMs) {
        message.error('会员到期时间只能往后改');
        return;
      }
      editMutation.mutate({ order_id: orderId, valid_to: validToStr });
    });
  };

  const handleClose = () => {
    form.resetFields();
    onClose();
  };

  return (
    <Drawer
      title="编辑到期时间"
      open={open}
      onClose={handleClose}
      width={isMobile ? '100%' : 480}
      destroyOnClose
      footer={
        <Space>
          <Button onClick={handleClose}>取消</Button>
          <Button
            type="primary"
            loading={editMutation.isPending}
            onClick={handleSubmit}
            disabled={loadingDetail || currentMs == null}
          >
            保存
          </Button>
        </Space>
      }
    >
      {loadingDetail ? (
        <div style={{ textAlign: 'center', padding: 24 }}>
          <Spin />
        </div>
      ) : currentMs == null ? (
        <div style={{ color: 'var(--ant-color-text-secondary)' }}>该订单暂无会员到期时间，无法编辑。</div>
      ) : (
        <Form form={form} layout="vertical" key={orderId ?? 'none'}>
          <div style={{ marginBottom: 16, color: 'var(--ant-color-text-secondary)', fontSize: 13 }}>
            当前到期：{dayjs(currentMs).format('YYYY-MM-DD')}
          </div>
          <Form.Item
            name="valid_to"
            label="新的到期时间"
            rules={[{ required: true, message: '请选择到期日期' }]}
            extra="只能往后改，请选择晚于当前到期日的日期"
          >
            <DatePicker
              style={{ width: '100%' }}
              format="YYYY-MM-DD"
              disabledDate={(d) => (minDate ? d.isBefore(minDate, 'day') : false)}
              placeholder="选择新的到期日期"
            />
          </Form.Item>
        </Form>
      )}
    </Drawer>
  );
}
