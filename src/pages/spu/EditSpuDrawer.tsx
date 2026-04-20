import { useEffect, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Drawer, Form, Input, InputNumber, Select, Space, Spin, message } from 'antd';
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

// 预约规则类型：CONTINUOUS 连续使用（需连续天数 duration）；COUNT 单次按次（SPU 不写 rule_type）
const RULE_TYPE_OPTIONS = [
  { value: 'COUNT' as const, label: '单次' },
  { value: 'CONTINUOUS' as const, label: '连续使用' },
];

interface EditSpuDrawerProps {
  open: boolean;
  spuId: string | null;
  onClose: () => void;
  onSuccess?: () => void;
}

function resolvePurchaseRuleType(spu: Record<string, unknown>): string {
  const top = spu.purchase_rule_type;
  if (typeof top === 'string' && top.trim()) return top.trim();
  const pr = spu.purchase_rule as Record<string, unknown> | undefined;
  const t = pr?.type;
  if (t != null && String(t).trim()) return String(t).trim();
  return 'PUBLIC';
}

/** 从 SPU 文档 skus 回填表单（以 sku_id + quantity 为准） */
function packageItemsFromSpu(spu: Record<string, unknown>): SpuPackageItemRow[] {
  const skus = Array.isArray(spu.skus) ? (spu.skus as Array<Record<string, unknown>>) : [];
  const out = skus
    .map((row) => {
      const skuId = String(row.sku_id ?? '').trim();
      const qty = Number(row.quantity ?? 0);
      const role = String(row.role ?? 'PRIMARY').trim() || 'PRIMARY';
      const display_label =
        row.display_label != null && String(row.display_label).trim()
          ? String(row.display_label).trim()
          : undefined;
      return { sku_id: skuId, quantity: qty, role, display_label };
    })
    .filter((x) => x.sku_id && Number.isFinite(x.quantity) && x.quantity > 0);
  return out;
}

/** 当前 SPU 里出现、但可能不在全局 SKU 列表中的 id（用于 Select 展示） */
function extraSkuOptionsFromSpu(spu: Record<string, unknown>): { value: string; label: string }[] {
  const skus = Array.isArray(spu.skus) ? (spu.skus as Array<Record<string, unknown>>) : [];
  return skus
    .map((row) => {
      const id = String(row.sku_id ?? '').trim();
      if (!id) return null;
      const hint = String(row.display_label ?? row.name ?? '').trim() || id;
      return { value: id, label: `${hint}（当前 SPU）` };
    })
    .filter((x): x is { value: string; label: string } => x != null);
}

export function EditSpuDrawer({ open, spuId, onClose, onSuccess }: EditSpuDrawerProps) {
  const [form] = Form.useForm<{
    name: string;
    package_items: SpuPackageItemRow[];
    subtitle?: string;
    description?: string;
    amount_yuan: number;
    validity_days: number;
    purchase_rule_type: string;
    status: 0 | 1;
    weight_range_min?: number | null;
    weight_range_max?: number | null;
    rule_type: 'CONTINUOUS' | 'COUNT';
    duration?: number | null;
  }>();
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['spu', 'detail', spuId, 'edit'],
    queryFn: () => spuApi.getDetail({ spu_id: spuId! }),
    enabled: open && !!spuId,
  });

  const spu = data?.spu as Record<string, unknown> | undefined;

  const { data: skuListData, isLoading: skuLoading } = useQuery({
    queryKey: ['admin', 'sku', 'list', 'spu-drawer-edit', spuId],
    queryFn: () => skuApi.getList({ page: 1, pageSize: 500 }),
    enabled: open && !!spuId,
    staleTime: 60_000,
  });

  const skuOptions = useMemo(
    () =>
      buildSkuSelectOptions(
        skuListData?.list as Array<Record<string, unknown>> | undefined,
        spu ? extraSkuOptionsFromSpu(spu) : []
      ),
    [skuListData, spu]
  );

  useEffect(() => {
    if (!open || !spu) return;
    const amountRaw = spu.amount;
    let amountYuan = 0;
    if (amountRaw != null && amountRaw !== '') {
      const n = Number(amountRaw);
      if (Number.isFinite(n)) amountYuan = Math.round(n) / 100;
    }
    const st = spu.status;
    const status: 0 | 1 = st === 0 || st === 1 ? st : 1;

    const packageItems = packageItemsFromSpu(spu);
    const validity = (spu.validity || {}) as Record<string, unknown>;
    const validityDays = Number(validity.days || 30);

    const wr = (spu.weightRange || spu.weight_range) as Record<string, unknown> | undefined;
    let weightMin: number | null | undefined;
    let weightMax: number | null | undefined;
    if (wr && typeof wr === 'object') {
      if (wr.min != null && wr.min !== '') {
        const n = Number(wr.min);
        weightMin = Number.isFinite(n) ? n : undefined;
      }
      if (wr.max != null && wr.max !== '') {
        const n = Number(wr.max);
        weightMax = Number.isFinite(n) ? n : undefined;
      }
    }

    const rawRuleType = typeof spu.rule_type === 'string' ? spu.rule_type.trim().toUpperCase() : '';
    const ruleType: 'CONTINUOUS' | 'COUNT' =
      rawRuleType === 'CONTINUOUS' || rawRuleType === 'CONSECUTIVE' ? 'CONTINUOUS' : 'COUNT';
    const durationRaw = spu.duration;
    const durationNum = durationRaw != null && durationRaw !== '' ? Number(durationRaw) : NaN;
    const duration = Number.isFinite(durationNum) && durationNum > 0 ? Math.floor(durationNum) : null;

    form.setFieldsValue({
      name: (spu.name != null ? String(spu.name) : '') || '',
      subtitle: spu.subtitle != null ? String(spu.subtitle) : '',
      description: spu.description != null ? String(spu.description) : '',
      package_items:
        packageItems.length > 0 ? packageItems : [{ quantity: 1, role: 'PRIMARY' }],
      amount_yuan: amountYuan,
      validity_days: Number.isFinite(validityDays) && validityDays > 0 ? Math.floor(validityDays) : 30,
      purchase_rule_type: resolvePurchaseRuleType(spu),
      status,
      weight_range_min: weightMin ?? null,
      weight_range_max: weightMax ?? null,
      rule_type: ruleType,
      duration: ruleType === 'CONTINUOUS' ? duration : null,
    });
  }, [open, spu, form]);

  useEffect(() => {
    if (!open) form.resetFields();
  }, [open, form]);

  const mutation = useMutation({
    mutationFn: (values: {
      name: string;
      package_items: SpuPackageItemRow[];
      subtitle?: string;
      description?: string;
      amount_yuan: number;
      validity_days: number;
      purchase_rule_type: string;
      status: 0 | 1;
      weight_range_min?: number | null;
      weight_range_max?: number | null;
      rule_type: 'CONTINUOUS' | 'COUNT';
      duration?: number | null;
    }) => {
      const amountFen = Math.round(Number(values.amount_yuan) * 100);
      return spuApi.editSpu({
        spu_id: spuId!,
        name: values.name.trim(),
        subtitle: values.subtitle?.trim() || undefined,
        description: values.description?.trim() || undefined,
        amount: Number.isFinite(amountFen) ? amountFen : undefined,
        package_items: (values.package_items || []).map((x) => ({
          sku_id: String(x.sku_id).trim(),
          quantity: Number(x.quantity),
          display_label: x.display_label?.trim() || undefined,
          role: x.role?.trim() || undefined,
        })),
        validity_days: Number(values.validity_days),
        purchase_rule_type: values.purchase_rule_type as
          | 'PUBLIC'
          | 'MEMBER_ONLY'
          | 'NEW_USER_ONLY',
        status: values.status,
        weight_range_min:
          values.weight_range_min == null
            ? null
            : Number(values.weight_range_min),
        weight_range_max:
          values.weight_range_max == null
            ? null
            : Number(values.weight_range_max),
        rule_type: values.rule_type,
        duration:
          values.rule_type === 'CONTINUOUS' && values.duration != null
            ? Number(values.duration)
            : null,
      });
    },
    onSuccess: () => {
      message.success('已保存');
      queryClient.invalidateQueries({ queryKey: ['spu', 'list'] });
      if (spuId) queryClient.invalidateQueries({ queryKey: ['spu', 'detail', spuId] });
      onSuccess?.();
      onClose();
    },
    onError: (e: Error) => {
      message.error(e.message || '保存失败');
    },
  });

  const handleFinish = () => {
    form.validateFields().then((v) => mutation.mutate(v));
  };

  return (
    <Drawer
      title="编辑 SPU"
      open={open}
      onClose={onClose}
      width={isMobile ? '100%' : 560}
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
        <Form key={spuId || 'edit-spu'} form={form} layout="vertical" disabled={!spuId}>
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input allowClear />
          </Form.Item>
          <SpuPackageItemsFormList skuOptions={skuOptions} skuLoading={skuLoading} />
          <Form.Item name="subtitle" label="副标题">
            <Input allowClear />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={4} allowClear placeholder="可选" />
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
      )}
    </Drawer>
  );
}
