import { useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Modal, Form, InputNumber, message } from 'antd';
import { membershipOrderApi } from '../../services/adminApi';
import { useIsMobile } from '../../hooks/useIsMobile';

interface EditPriceModalProps {
  open: boolean;
  orderId: string | null;
  currentPayAmountFen: number | undefined; // 当前实付金额（分）
  onClose: () => void;
  onSuccess?: () => void;
}

export function EditPriceModal({
  open,
  orderId,
  currentPayAmountFen,
  onClose,
  onSuccess,
}: EditPriceModalProps) {
  const [form] = Form.useForm();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();

  const currentYuan = currentPayAmountFen != null ? currentPayAmountFen / 100 : undefined;

  useEffect(() => {
    if (open) {
      form.setFieldsValue({ pay_amount: currentYuan });
    }
  }, [open, currentYuan, form]);

  const editMutation = useMutation({
    mutationFn: membershipOrderApi.editOrder,
    onSuccess: () => {
      message.success('改价成功');
      queryClient.invalidateQueries({ queryKey: ['membership-order'] });
      onSuccess?.();
      onClose();
      form.resetFields();
    },
    onError: (e: Error) => {
      message.error(e.message || '改价失败');
    },
  });

  const handleOk = () => {
    form.validateFields().then((values) => {
      if (!orderId) return;
      const payAmountYuan = Number(values.pay_amount);
      if (Number.isNaN(payAmountYuan) || payAmountYuan < 0) {
        message.error('请输入有效的金额');
        return;
      }
      editMutation.mutate({ order_id: orderId, pay_amount: payAmountYuan });
    });
  };

  const handleClose = () => {
    form.resetFields();
    onClose();
  };

  return (
    <Modal
      title="改价"
      open={open}
      onOk={handleOk}
      onCancel={handleClose}
      destroyOnClose
      confirmLoading={editMutation.isPending}
      okText="保存"
      width={isMobile ? '90%' : 520}
    >
      <Form form={form} layout="vertical">
        <Form.Item
          name="pay_amount"
          label="实际支付金额（元）"
          rules={[{ required: true, message: '请输入金额' }]}
        >
          <InputNumber
            min={0}
            step={0.01}
            precision={2}
            style={{ width: '100%' }}
            placeholder="请输入金额，单位：元"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
