import { useState } from 'react';
import { Card, Form, Button, Space, Drawer } from 'antd';
import { FilterOutlined } from '@ant-design/icons';
import { useIsMobile } from '../hooks/useIsMobile';

export interface FilterBarProps {
  /** 表单项，需带 name，用于收集查询参数 */
  children: React.ReactNode;
  /** 初始值，用于表单首次展示 */
  initialValues?: Record<string, unknown>;
  /** 点击「重置」时要把表单设成的值，需与表单项 name 对应，不传则使用 resetFields() */
  resetValues?: Record<string, unknown>;
  /** 点击「查询」时回调，参数为当前表单值 */
  onSearch: (values: Record<string, unknown>) => void;
  /** 点击「重置」时回调，可在此把已应用筛选置空并刷新 */
  onReset: () => void;
  /** 查询按钮 loading（如请求中） */
  loading?: boolean;
  /** 是否自动 trim 字符串输入（默认开启） */
  normalizeStringValues?: boolean;
  /** 放在重置按钮右侧的扩展操作（桌面端在筛选卡片内；移动端在「筛选」抽屉 footer 内） */
  extraActions?: React.ReactNode;
  /**
   * 仅在移动端生效：渲染在「筛选」按钮同一行（外层、不在抽屉内）的操作。
   * 用于需要老师/用户一眼就能看到并点击的按钮（如「入园打卡」）。
   * 桌面端会被忽略（桌面端请使用 extraActions）。
   */
  mobileInlineActions?: React.ReactNode;
}

function normalizeValues(values: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(values)) {
    out[key] = typeof val === 'string' ? val.trim() : val;
  }
  return out;
}

/**
 * 通用筛选区。
 * - 桌面端（≥ 768px）：Card + 内联表单 + 查询/重置。
 * - 移动端（< 768px）：「筛选」按钮 + 底部 Drawer（垂直表单布局）。
 * 仅在被点击「查询」时触发 onSearch，不会在输入/选择时自动请求。
 */
export function FilterBar({
  children,
  initialValues,
  resetValues,
  onSearch,
  onReset,
  loading = false,
  normalizeStringValues = true,
  extraActions,
  mobileInlineActions,
}: FilterBarProps) {
  const [form] = Form.useForm();
  const isMobile = useIsMobile();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleSearch = () => {
    form.validateFields().then((values) => {
      const next = values as Record<string, unknown>;
      onSearch(normalizeStringValues ? normalizeValues(next) : next);
    });
  };

  const handleReset = () => {
    if (resetValues != null) {
      form.setFieldsValue(resetValues as Parameters<typeof form.setFieldsValue>[0]);
    } else {
      form.resetFields();
    }
    onReset();
  };

  const handleMobileSearch = () => {
    form.validateFields().then((values) => {
      const next = values as Record<string, unknown>;
      onSearch(normalizeStringValues ? normalizeValues(next) : next);
      setDrawerOpen(false);
    });
  };

  const handleMobileReset = () => {
    handleReset();
    setDrawerOpen(false);
  };

  if (isMobile) {
    return (
      <>
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: 8,
            marginBottom: 4,
            flexWrap: 'wrap',
          }}
        >
          {mobileInlineActions}
          <Button
            icon={<FilterOutlined />}
            onClick={() => setDrawerOpen(true)}
            size="small"
          >
            筛选
          </Button>
        </div>
        <Drawer
          title="筛选条件"
          placement="bottom"
          height="auto"
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          styles={{
            body: { padding: '16px 16px 0', maxHeight: '65vh', overflowY: 'auto' },
          }}
          footer={
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={handleMobileReset}>重置</Button>
              {/* 若已提供 mobileInlineActions，移动端外层已展示操作，抽屉内不再重复 */}
              {mobileInlineActions == null && extraActions}
              <Button type="primary" loading={loading} onClick={handleMobileSearch}>
                查询
              </Button>
            </Space>
          }
        >
          <Form
            form={form}
            layout="vertical"
            initialValues={initialValues}
            colon={false}
            className="mobile-filter-form"
          >
            {children}
          </Form>
        </Drawer>
      </>
    );
  }

  return (
    <Card
      size="small"
      style={{
        marginBottom: 16,
        background: 'var(--filter-bar-bg, #fafafa)',
        borderRadius: 8,
        border: '1px solid var(--filter-bar-border, #f0f0f0)',
      }}
      styles={{ body: { padding: '12px 16px' } }}
    >
      <Form
        form={form}
        layout="inline"
        initialValues={initialValues}
        style={{ flexWrap: 'wrap', gap: '8px 0' }}
        colon={false}
      >
        {children}
        <Form.Item style={{ marginLeft: 8 }}>
          <Space>
            <Button type="primary" onClick={handleSearch} loading={loading}>
              查询
            </Button>
            <Button onClick={handleReset}>重置</Button>
            {extraActions}
          </Space>
        </Form.Item>
      </Form>
    </Card>
  );
}
