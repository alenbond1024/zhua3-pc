import { Drawer, Form, Input, Select, Button, Space, InputNumber, DatePicker, message } from 'antd';
import { useMutation } from '@tanstack/react-query';
import { useIsMobile } from '../../hooks/useIsMobile';
import { adminIssueService } from '../../services/adminIssueService';
import { useEffect, useState } from 'react';
import dayjs from 'dayjs';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function IssueDrawer({ open, onClose }: Props) {
  const [form] = Form.useForm();
  const isMobile = useIsMobile();
  const userId = Form.useWatch('user_id', form);
  const membershipIssueCount = Form.useWatch('membership_issue_count', form);
  const [issueTargets, setIssueTargets] = useState<{ user: unknown; dogs: unknown[] } | null>(null);

  useEffect(() => {
    if (!open) return;
    const count = Number(membershipIssueCount || 4);
    if (!Number.isInteger(count) || count <= 0) return;
    if (count === 4) {
      form.setFieldValue('membership_effective_dates', []);
      return;
    }
    // 每个元素是 [validFrom, validTo] RangePicker 值
    const current = (form.getFieldValue('membership_effective_dates') || []) as Array<[dayjs.Dayjs, dayjs.Dayjs] | undefined>;
    const next = current.slice(0, count);
    while (next.length < count) next.push(undefined);
    form.setFieldValue('membership_effective_dates', next);
  }, [form, membershipIssueCount, open]);

  const issueMembership = useMutation({
    mutationFn: adminIssueService.issueMembership,
    onSuccess: () => {
      message.success('发放成功');
      onClose();
      form.resetFields();
      setIssueTargets(null);
    },
    onError: (e: Error) => message.error(e.message || '发放失败'),
  });
  const issueReservation = useMutation({
    mutationFn: adminIssueService.issueCoupon,
    onSuccess: () => {
      message.success('发放成功');
      onClose();
      form.resetFields();
      setIssueTargets(null);
    },
    onError: (e: Error) => message.error(e.message || '发放失败'),
  });

  const lookupTargets = useMutation({
    mutationFn: (mobile: string) => adminIssueService.getIssueTargets({ mobile: mobile.trim() }),
    onSuccess: (data) => {
      const u = data.user as { _id?: string } | undefined;
      if (u && u._id) {
        form.setFieldsValue({ user_id: String(u._id) });
      }
      setIssueTargets(data);
      message.success('已匹配用户');
    },
    onError: (e: Error) => {
      setIssueTargets(null);
      form.setFieldsValue({ user_id: undefined });
      message.error(e.message || '查询失败');
    },
  });

  const onSubmit = async () => {
    const v = await form.validateFields();
    if (v.issue_type === 'GOLDEN_CLAW_MEMBERSHIP') {
      const period = v.membership_period as [dayjs.Dayjs, dayjs.Dayjs] | undefined;
      issueMembership.mutate({
        user_id: v.user_id,
        dog_id: v.dog_id,
        start_date: period?.[0]?.format('YYYY-MM-DD'),
        end_date: period?.[1]?.format('YYYY-MM-DD'),
        issue_count: Number(v.membership_issue_count || 4),
        issue_effective_dates: Number(v.membership_issue_count || 4) !== 4
          ? (Array.isArray(v.membership_effective_dates) ? v.membership_effective_dates : [])
              .map((range: [dayjs.Dayjs, dayjs.Dayjs] | null | undefined) =>
                range && range[0] && range[1]
                  ? { valid_from: range[0].format('YYYY-MM-DD'), valid_to: range[1].format('YYYY-MM-DD') }
                  : null
              )
              .filter(
                (x: { valid_from: string; valid_to: string } | null): x is { valid_from: string; valid_to: string } =>
                  x !== null
              )
          : undefined,
      });
      return;
    }

    const quotaItems = (Array.isArray(v.quota_items) ? v.quota_items : [])
      .map((item: { service_type?: string; count?: number }) => ({
        service_type: String(item.service_type || '') as 'DAYCARE' | 'BOARDING' | 'PICKUP',
        count: Number(item.count || 0),
      }))
      .filter((item: { service_type: string; count: number }) => !!item.service_type && item.count > 0);

    issueReservation.mutate({
      user_id: v.user_id,
      title: v.title,
      quota_items: quotaItems,
      sku_quantities: {},
      grant_mode: v.grant_mode,
    });
  };

  const onLookup = async () => {
    const phone = form.getFieldValue('phone');
    if (!phone || !String(phone).trim()) {
      message.warning('请输入手机号');
      return;
    }
    await lookupTargets.mutateAsync(String(phone));
  };

  return (
    <Drawer
      open={open}
      onClose={() => {
        setIssueTargets(null);
        onClose();
      }}
      title="后台发放"
      width={isMobile ? '100%' : 520}
      destroyOnClose
      afterOpenChange={(vis) => {
        if (!vis) {
          setIssueTargets(null);
        }
      }}
      footer={
        <Space>
          <Button onClick={onClose}>取消</Button>
          <Button type="primary" onClick={onSubmit} loading={issueMembership.isPending || issueReservation.isPending}>
            发放
          </Button>
        </Space>
      }
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          issue_type: 'GOLDEN_CLAW_MEMBERSHIP',
          grant_mode: 'COUNT',
          quota_items: [{ service_type: 'DAYCARE', count: 1 }],
          membership_period: [dayjs().startOf('day'), dayjs().startOf('day').add(1, 'year')],
          membership_issue_count: 4,
        }}
      >
        <Form.Item name="issue_type" label="发放类型" rules={[{ required: true }]}>
          <Select options={[{ value: 'GOLDEN_CLAW_MEMBERSHIP', label: '金爪会员（发狗狗）' }, { value: 'COUPON', label: '优惠券' }]} />
        </Form.Item>
        <Form.Item name="phone" label="手机号" rules={[{ required: true, message: '请输入手机号' }]}>
          <Space.Compact style={{ width: '100%' }}>
            <Input placeholder="用户注册手机号" allowClear />
            <Button type="primary" loading={lookupTargets.isPending} onClick={onLookup}>
              查询
            </Button>
          </Space.Compact>
        </Form.Item>
        <Form.Item name="user_id" hidden rules={[{ required: true, message: '请先点击查询匹配用户' }]}>
          <Input />
        </Form.Item>
        {issueTargets?.user ? (
          <div style={{ marginBottom: 12, color: 'rgba(0,0,0,0.65)', fontSize: 12 }}>
            已匹配用户：
            {(issueTargets.user as { nickname?: string; _id?: string }).nickname || (issueTargets.user as { _id?: string })._id}
          </div>
        ) : null}
        <Form.Item noStyle shouldUpdate>
          {() =>
            form.getFieldValue('issue_type') === 'GOLDEN_CLAW_MEMBERSHIP' ? (
              <>
                <Form.Item
                  name="dog_id"
                  label="狗狗"
                  rules={[{ required: true, message: '请选择狗狗' }]}
                >
                  <Select
                    loading={lookupTargets.isPending}
                    placeholder={userId ? '请选择狗狗' : '请先输入手机号并查询'}
                    disabled={!userId}
                    options={((issueTargets?.dogs ?? []) as Record<string, unknown>[]).map((dog) => ({
                      value: String(dog._id || ''),
                      label: `${String(dog.name || '未命名')}${dog.breed ? `（${String(dog.breed)}）` : ''}`,
                    }))}
                  />
                </Form.Item>
                <Form.Item
                  name="membership_period"
                  label="会员有效期"
                  rules={[
                    {
                      validator: (_, value) => {
                        if (!value || !Array.isArray(value) || !value[0] || !value[1]) return Promise.resolve();
                        if (value[1].isBefore(value[0], 'day')) {
                          return Promise.reject(new Error('截止日期不能早于起始日期'));
                        }
                        return Promise.resolve();
                      },
                    },
                  ]}
                  extra="不选时默认从今天开始一年"
                >
                  <DatePicker.RangePicker allowClear format="YYYY-MM-DD" style={{ width: '100%' }} />
                </Form.Item>
                <Form.Item
                  name="membership_issue_count"
                  label="发券张数"
                  rules={[
                    { required: true, message: '请输入发券张数' },
                    {
                      validator: (_, value) => {
                        const n = Number(value);
                        if (!Number.isInteger(n) || n <= 0 || n > 4) {
                          return Promise.reject(new Error('发券张数需为 1-4 的整数'));
                        }
                        return Promise.resolve();
                      },
                    },
                  ]}
                  extra="默认 4 张，可配置 1-4 张"
                >
                  <InputNumber min={1} max={4} precision={0} style={{ width: '100%' }} />
                </Form.Item>
                {Number(membershipIssueCount || 4) !== 4 ? (
                  <Form.List
                    name="membership_effective_dates"
                    rules={[
                      {
                        validator: async (_, value) => {
                          const issueCount = Number(form.getFieldValue('membership_issue_count') || 4);
                          if (issueCount === 4) return;
                          const ranges = (Array.isArray(value) ? value : []) as Array<[dayjs.Dayjs, dayjs.Dayjs] | undefined>;
                          if (ranges.length !== issueCount || ranges.some((r) => !r || !r[0] || !r[1])) {
                            throw new Error('请为每张券设置生效日与截止日');
                          }
                          for (const r of ranges) {
                            if (r![1].isBefore(r![0], 'day')) {
                              throw new Error('每张券的截止日不能早于生效日');
                            }
                          }
                          for (let i = 1; i < ranges.length; i++) {
                            if (!ranges[i]![0].isAfter(ranges[i - 1]![1], 'day')) {
                              throw new Error(`第 ${i + 1} 张券生效日须在第 ${i} 张券截止日之后`);
                            }
                          }
                          const periodValue = form.getFieldValue('membership_period') as [dayjs.Dayjs, dayjs.Dayjs] | undefined;
                          if (periodValue?.[0] && periodValue?.[1]) {
                            const memberStart = periodValue[0].startOf('day');
                            const memberEnd = periodValue[1].startOf('day');
                            for (let i = 0; i < ranges.length; i++) {
                              const from = ranges[i]![0].startOf('day');
                              const to = ranges[i]![1].startOf('day');
                              if (from.isBefore(memberStart, 'day') || to.isAfter(memberEnd, 'day')) {
                                throw new Error(`第 ${i + 1} 张券有效期需落在会员有效期内`);
                              }
                            }
                          }
                        },
                      },
                    ]}
                  >
                    {(fields, _, { errors }) => (
                      <Space direction="vertical" style={{ width: '100%' }} size="small">
                        {fields.map((field, idx) => (
                          <Form.Item
                            key={field.key}
                            name={field.name}
                            label={`第 ${idx + 1} 张券有效期`}
                            rules={[{ required: true, message: '请选择生效日与截止日' }]}
                          >
                            <DatePicker.RangePicker
                              format="YYYY-MM-DD"
                              style={{ width: '100%' }}
                              placeholder={['生效日', '截止日']}
                            />
                          </Form.Item>
                        ))}
                        <Form.ErrorList errors={errors} />
                      </Space>
                    )}
                  </Form.List>
                ) : null}
              </>
            ) : null
          }
        </Form.Item>
        <Form.Item noStyle shouldUpdate>
          {() =>
            form.getFieldValue('issue_type') === 'COUPON' ? (
              <>
                <Form.Item name="title" label="标题" rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
                <Form.Item name="grant_mode" label="发放模式">
                  <Select options={[{ value: 'CONTINUOUS', label: '连续' }, { value: 'COUNT', label: '按次' }]} />
                </Form.Item>
                <Form.List name="quota_items">
                  {(fields, { add, remove }) => (
                    <Space direction="vertical" style={{ width: '100%' }} size="small">
                      {fields.map((field) => (
                        <Space key={field.key} align="start" style={{ display: 'flex' }}>
                          <Form.Item
                            {...field}
                            name={[field.name, 'service_type']}
                            rules={[{ required: true, message: '请选择服务类型' }]}
                            style={{ width: 180 }}
                          >
                            <Select
                              placeholder="服务类型"
                              options={[
                                { value: 'DAYCARE', label: '日托' },
                                { value: 'BOARDING', label: '寄养' },
                                { value: 'PICKUP', label: '接送' },
                              ]}
                            />
                          </Form.Item>
                          <Form.Item
                            {...field}
                            name={[field.name, 'count']}
                            rules={[{ required: true, message: '请输入次数' }]}
                            style={{ width: 140 }}
                          >
                            <InputNumber min={1} precision={0} style={{ width: '100%' }} placeholder="次数" />
                          </Form.Item>
                          <Button danger onClick={() => remove(field.name)}>删除</Button>
                        </Space>
                      ))}
                      <Button onClick={() => add({ service_type: 'DAYCARE', count: 1 })}>新增服务类型</Button>
                    </Space>
                  )}
                </Form.List>
              </>
            ) : null
          }
        </Form.Item>
      </Form>
    </Drawer>
  );
}
