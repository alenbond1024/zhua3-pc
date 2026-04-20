import { useEffect, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Drawer, Form, Input, InputNumber, Select, Space, message } from 'antd';
import { skuApi, spuApi } from '../../services/adminApi';
import { useIsMobile } from '../../hooks/useIsMobile';
import { SpuPackageItemsFormList } from './SpuPackageItemsFields';
import { buildSkuSelectOptions, type SpuPackageItemRow } from './spuPackageItemsUtils';

const PURCHASE_RULE_OPTIONS = [
  { value: 'PUBLIC', label: '公开' },
  { value: 'MEMBER_ONLY', label: '仅会员' },
  { value: 'NEW_USER_ONLY', label: '仅新用户' },
];

const STATUS_OPTIONS = [
  { value: 1 as const, label: '上架' },
  { value: 0 as const, label: '下架' },
];

// 预约规则类型：CONTINUOUS 连续使用（需连续天数 duration）；COUNT 单次按次（SPU 上不写该字段）
const RULE_TYPE_OPTIONS = [
  { value: 'COUNT' as const, label: '单次' },
  { value: 'CONTINUOUS' as const, label: '连续使用' },
];

interface CreateSpuDrawerProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function CreateSpuDrawer({ open, onClose, onSuccess }: CreateSpuDrawerProps) {
  const [form] = Form.useForm<{
    name: string;
    package_items: SpuPackageItemRow[];
    subtitle?: string;
    description?: string;
    amount_yuan: number;
    validity_days: number;
    purchase_rule_type: 'PUBLIC' | 'MEMBER_ONLY' | 'NEW_USER_ONLY';
    status: 0 | 1;
    weight_range_min?: number | null;
    weight_range_max?: number | null;
    rule_type: 'CONTINUOUS' | 'COUNT';
    duration?: number | null;
  }>();
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();

  const { data: skuListData, isLoading: skuLoading } = useQuery({
    queryKey: ['admin', 'sku', 'list', 'spu-drawer'],
    queryFn: () => skuApi.getList({ page: 1, pageSize: 500 }),
    enabled: open,
    staleTime: 60_000,
  });

  const skuOptions = useMemo(
    () => buildSkuSelectOptions(skuListData?.list as Array<Record<string, unknown>> | undefined, []),
    [skuListData]
  );

  useEffect(() => {
    if (!open) {
      form.resetFields();
      form.setFieldsValue({
        package_items: [{ quantity: 1, role: 'PRIMARY' }],
        validity_days: 30,
        purchase_rule_type: 'PUBLIC',
        status: 1,
        rule_type: 'COUNT',
        duration: null,
      });
    }
  }, [open, form]);

  const mutation = useMutation({
    mutationFn: (values: {
      name: string;
      package_items: SpuPackageItemRow[];
      subtitle?: string;
      description?: string;
      amount_yuan: number;
      validity_days: number;
      purchase_rule_type: 'PUBLIC' | 'MEMBER_ONLY' | 'NEW_USER_ONLY';
      status: 0 | 1;
      weight_range_min?: number | null;
      weight_range_max?: number | null;
      rule_type: 'CONTINUOUS' | 'COUNT';
      duration?: number | null;
    }) => {
      const amountFen = Math.round(Number(values.amount_yuan) * 100);
      const payload: Parameters<typeof spuApi.createSpu>[0] = {
        name: values.name.trim(),
        package_items: (values.package_items || []).map((x) => ({
          sku_id: String(x.sku_id).trim(),
          quantity: Number(x.quantity),
          display_label: x.display_label?.trim() || undefined,
          role: x.role?.trim() || undefined,
        })),
        validity_days: Number(values.validity_days),
        amount: Number.isFinite(amountFen) ? amountFen : 0,
        purchase_rule_type: values.purchase_rule_type,
        status: values.status,
        subtitle: values.subtitle?.trim() || undefined,
        description: values.description?.trim() || undefined,
      };
      const wmin = values.weight_range_min;
      const wmax = values.weight_range_max;
      if (wmin != null && Number.isFinite(Number(wmin))) {
        payload.weight_range_min = Number(wmin);
      }
      if (wmax != null && Number.isFinite(Number(wmax))) {
        payload.weight_range_max = Number(wmax);
      }
      if (values.rule_type === 'CONTINUOUS') {
        payload.rule_type = 'CONTINUOUS';
        payload.duration = Number(values.duration);
      }
      return spuApi.createSpu(payload);
    },
    onSuccess: () => {
      message.success('已创建');
      queryClient.invalidateQueries({ queryKey: ['spu', 'list'] });
      onSuccess?.();
      onClose();
    },
    onError: (e: Error) => {
      message.error(e.message || '创建失败');
    },
  });

  const handleFinish = () => {
    form.validateFields().then((v) => mutation.mutate(v));
  };

  return (
    <Drawer
      title="新建 SPU"
      open={open}
      onClose={onClose}
      width={isMobile ? '100%' : 560}
      destroyOnClose
      footer={
        <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
          <Button onClick={onClose}>取消</Button>
          <Button type="primary" loading={mutation.isPending} onClick={handleFinish}>
            提交
          </Button>
        </Space>
      }
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          package_items: [{ quantity: 1, role: 'PRIMARY' }],
          validity_days: 30,
          purchase_rule_type: 'PUBLIC',
          status: 1,
          rule_type: 'COUNT',
          duration: null,
        }}
      >
        <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
          <Input allowClear placeholder="SPU 名称" />
        </Form.Item>
        <SpuPackageItemsFormList skuOptions={skuOptions} skuLoading={skuLoading} />
        <Form.Item name="subtitle" label="副标题">
          <Input allowClear />
        </Form.Item>
        <Form.Item name="description" label="描述">
          <Input.TextArea rows={3} allowClear placeholder="可选" />
        </Form.Item>
        <Form.Item
          name="amount_yuan"
          label="金额（元）"
          rules={[
            { required: true, message: '请输入金额' },
            {
              validator: (_, v) => {
                if (v == null || v === '') return Promise.reject(new Error('请输入金额'));
                const n = Number(v);
                if (!Number.isFinite(n) || n < 0) return Promise.reject(new Error('金额需为非负数'));
                return Promise.resolve();
              },
            },
          ]}
        >
          <InputNumber min={0} precision={2} style={{ width: '100%' }} placeholder="0.00" />
        </Form.Item>
        <Form.Item
          name="validity_days"
          label="相对有效期（天）"
          rules={[
            { required: true, message: '请输入有效期天数' },
            {
              validator: (_, v) =>
                Number.isInteger(Number(v)) && Number(v) > 0
                  ? Promise.resolve()
                  : Promise.reject(new Error('有效期须为正整数天')),
            },
          ]}
        >
          <InputNumber min={1} precision={0} style={{ width: '100%' }} placeholder="例如 30" />
        </Form.Item>
        <Form.Item name="purchase_rule_type" label="购买规则类型" rules={[{ required: true }]}>
          <Select options={PURCHASE_RULE_OPTIONS} />
        </Form.Item>
        <Form.Item name="rule_type" label="预约规则" rules={[{ required: true }]}>
          <Select options={RULE_TYPE_OPTIONS} />
        </Form.Item>
        <Form.Item noStyle shouldUpdate={(p, c) => p.rule_type !== c.rule_type}>
          {({ getFieldValue }) =>
            getFieldValue('rule_type') === 'CONTINUOUS' ? (
              <Form.Item
                name="duration"
                label="连续天数"
                rules={[
                  { required: true, message: '请输入连续天数' },
                  {
                    validator: (_, v) =>
                      Number.isInteger(Number(v)) && Number(v) > 0
                        ? Promise.resolve()
                        : Promise.reject(new Error('连续天数须为正整数')),
                  },
                ]}
              >
                <InputNumber min={1} precision={0} style={{ width: '100%' }} placeholder="例如 3" />
              </Form.Item>
            ) : null
          }
        </Form.Item>
        <Form.Item name="status" label="上下架" rules={[{ required: true }]}>
          <Select options={STATUS_OPTIONS} />
        </Form.Item>
        <Form.Item label="体重范围（kg）">
          <Space align="start" wrap>
            <Form.Item
              name="weight_range_min"
              noStyle
              rules={[
                { required: true, message: '请输入最小体重' },
                ({ getFieldValue }) => ({
                  validator: async (_, value) => {
                    if (value == null || value === '') return;
                    const max = getFieldValue('weight_range_max');
                    if (max == null || max === '') return;
                    if (Number(value) > Number(max)) {
                      throw new Error('最小体重不能大于最大体重');
                    }
                  },
                }),
              ]}
            >
              <InputNumber min={0} precision={1} placeholder="最小" style={{ width: 120 }} />
            </Form.Item>
            <span style={{ lineHeight: '32px' }}>~</span>
            <Form.Item
              name="weight_range_max"
              noStyle
              rules={[
                { required: true, message: '请输入最大体重' },
                ({ getFieldValue }) => ({
                  validator: async (_, value) => {
                    if (value == null || value === '') return;
                    const min = getFieldValue('weight_range_min');
                    if (min == null || min === '') return;
                    if (Number(value) < Number(min)) {
                      throw new Error('最大体重不能小于最小体重');
                    }
                  },
                }),
              ]}
            >
              <InputNumber min={0} precision={1} placeholder="最大" style={{ width: 120 }} />
            </Form.Item>
          </Space>
        </Form.Item>
      </Form>
    </Drawer>
  );
}
