import { Button, Form, Input, InputNumber, Select, Space } from 'antd';
import type { SpuPackageItemRow } from './spuPackageItemsUtils';

const ROLE_OPTIONS = [
  { value: 'PRIMARY', label: '主权益' },
  { value: 'BONUS', label: '加赠' },
  { value: 'PACKAGE', label: '套餐' },
];

type Props = {
  skuOptions: { value: string; label: string }[];
  skuLoading?: boolean;
};

/**
 * SPU 套餐行：每项绑定 sku 表 _id + 次数（与 admin-spu package_items 一致）
 */
export function SpuPackageItemsFormList({ skuOptions, skuLoading }: Props) {
  return (
    <Form.List
      name="package_items"
      rules={[
        {
          validator: async (_, v) => {
            if (!Array.isArray(v) || v.length === 0) throw new Error('至少添加 1 行 SKU');
            const bad = v.some(
              (row: SpuPackageItemRow | undefined) =>
                !row?.sku_id || String(row.sku_id).trim() === ''
            );
            if (bad) throw new Error('请为每行选择 SKU');
          },
        },
      ]}
    >
      {(fields, { add, remove }) => (
        <div>
          <div style={{ marginBottom: 8, fontWeight: 600 }}>SKU 与次数</div>
          {fields.map((field) => (
            <Space key={field.key} align="start" wrap style={{ display: 'flex', marginBottom: 8 }}>
              <Form.Item
                name={[field.name, 'sku_id']}
                rules={[{ required: true, message: '请选择 SKU' }]}
                style={{ minWidth: 260, flex: 1 }}
              >
                <Select
                  showSearch
                  loading={skuLoading}
                  placeholder="选择 SKU"
                  optionFilterProp="label"
                  options={skuOptions}
                  allowClear={false}
                />
              </Form.Item>
              <Form.Item
                name={[field.name, 'quantity']}
                rules={[
                  { required: true, message: '请输入次数' },
                  {
                    validator: (_, v) =>
                      Number.isInteger(Number(v)) && Number(v) > 0
                        ? Promise.resolve()
                        : Promise.reject(new Error('次数须为正整数')),
                  },
                ]}
                style={{ width: 120 }}
              >
                <InputNumber min={1} precision={0} placeholder="次数" style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item name={[field.name, 'role']} style={{ width: 100 }}>
                <Select options={ROLE_OPTIONS} placeholder="角色" />
              </Form.Item>
              <Form.Item name={[field.name, 'display_label']} style={{ minWidth: 140, flex: 0.8 }}>
                <Input allowClear placeholder="展示文案（可选）" />
              </Form.Item>
              <Button danger type="link" onClick={() => remove(field.name)} disabled={fields.length <= 1}>
                删除
              </Button>
            </Space>
          ))}
          <Button
            type="dashed"
            onClick={() => add({ quantity: 1, role: 'PRIMARY' })}
            block
          >
            + 添加 SKU 行
          </Button>
        </div>
      )}
    </Form.List>
  );
}
