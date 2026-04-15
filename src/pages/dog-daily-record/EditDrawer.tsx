import { useEffect } from 'react';
import { Drawer, Form, Button, Space, message, Typography, Table, Tag } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useIsMobile } from '../../hooks/useIsMobile';
import { dogDailyRecordService } from '../../services/dogDailyRecordService';
import { DogCareModuleEditor } from '../../components/DogCareModuleEditor';

/** 不展示「新建模块但尚未勾选」的噪音：由 无 → 未完成 */
function shouldHideFromNoneToPending(from: unknown, to: unknown): boolean {
  const f = String(from ?? '').trim();
  const t = String(to ?? '').trim();
  return f === '无' && t === '未完成';
}

function DailyRecordStateTag({ value }: { value: unknown }) {
  const raw = String(value ?? '—').trim() || '—';
  let display = raw;
  let color: string | undefined;
  if (raw === 'IN_PROGRESS') {
    display = '进行中';
    color = 'gold';
  } else if (raw === 'COMPLETED') {
    display = '已全部完成';
    color = 'success';
  } else if (raw === '已完成') {
    color = 'success';
  } else if (raw === '未完成') {
    color = 'warning';
  } else if (raw === '无') {
    color = 'default';
  } else if (raw === '首次保存') {
    color = 'processing';
  } else if (raw === '已删除') {
    color = 'error';
  } else if (raw === '—') {
    color = undefined;
  } else {
    color = 'default';
  }
  return <Tag color={color}>{display}</Tag>;
}

interface EditDrawerProps {
  open: boolean;
  record?: Record<string, unknown> | null;
  mode?: 'view' | 'edit';
  onClose: () => void;
}

export default function EditDrawer({ open, record, mode = 'edit', onClose }: EditDrawerProps) {
  const [form] = Form.useForm();
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();

  const saveMutation = useMutation({
    mutationFn: dogDailyRecordService.save,
    onSuccess: () => {
      message.success('保存成功');
      queryClient.invalidateQueries({ queryKey: ['dog-daily-record'] });
      onClose();
    },
    onError: (e: Error) => message.error(e.message || '保存失败'),
  });

  const { data: logsData, isLoading: logsLoading } = useQuery({
    queryKey: ['dog-daily-record', 'logs', String(record?._id || '')],
    queryFn: () => dogDailyRecordService.getStatusLogs({ record_id: String(record?._id || '') }),
    enabled: open && !!record?._id,
  });

  const onSubmit = async () => {
    if (mode === 'view') return;
    const values = await form.validateFields();
    const recordDate = String(record?.record_date || '').trim() || dayjs().format('YYYY-MM-DD');
    saveMutation.mutate({
      record_id: (record?._id as string) || undefined,
      record_date: recordDate,
      dog_id: (record?.dog_id as string) || undefined,
      dog_name: (record?.dog_name as string) || undefined,
      manual_dog_name: values.manual_dog_name,
      modules: values.modules || [],
    });
  };

  useEffect(() => {
    if (!open) return;
    form.setFieldsValue({
      modules: record?.modules,
    });
  }, [open, record, form]);

  const displayDate = (() => {
    const raw = String(record?.record_date || '').trim();
    if (!raw) return '—';
    const d = dayjs(raw);
    if (!d.isValid()) return raw;
    return d.format('YYYY年M月D日');
  })();

  const logRows = (() => {
    const list = logsData?.list ?? [];
    const rows: Array<{
      key: string;
      operator: string;
      fieldLabel: string;
      from: string;
      to: string;
      changedAt: number | string | null;
    }> = [];
    list.forEach((log, logIdx) => {
      const operator = String(log.operator_admin_username || log.operator_admin_id || '—');
      const changedAt = (log.changed_at as number | undefined) ?? null;
      const items = Array.isArray(log.change_items) ? log.change_items : [];
      if (items.length === 0) {
        rows.push({
          key: `log-${logIdx}-status`,
          operator,
          fieldLabel: '状态汇总',
          from: String(log.from_status || '—'),
          to: String(log.to_status || '—'),
          changedAt,
        });
        return;
      }
      items.forEach((item, itemIdx) => {
        const from = String(item.from ?? '—');
        const to = String(item.to ?? '—');
        if (shouldHideFromNoneToPending(from, to)) return;
        rows.push({
          key: `log-${logIdx}-item-${itemIdx}`,
          operator,
          fieldLabel: String(item.field_label || item.field || '字段'),
          from,
          to,
          changedAt,
        });
      });
    });
    return rows;
  })();

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width={isMobile ? '100%' : 560}
      destroyOnClose
      footer={
        <div style={{ position: 'sticky', bottom: 12, textAlign: 'center' }}>
          <Space>
            <Button onClick={onClose}>{mode === 'view' ? '关闭' : '取消'}</Button>
            {mode === 'edit' ? (
              <Button type="primary" onClick={onSubmit} loading={saveMutation.isPending}>
                保存
              </Button>
            ) : null}
          </Space>
        </div>
      }
      title={mode === 'view' ? '查看每日记录' : '编辑每日记录'}
    >
      <Form
        form={form}
        layout="vertical"
      >
        <Form.Item label="狗狗信息">
          <Space direction="vertical" size={2}>
            <Typography.Text strong>
              {String(record?.dog_name || record?.manual_dog_name || '—')}
            </Typography.Text>
            <Typography.Text type="secondary">
              犬种：{String(record?.dog_breed || '—')}
            </Typography.Text>
          </Space>
        </Form.Item>
        <Form.Item label="修改日期">
          <Typography.Text>{displayDate}</Typography.Text>
        </Form.Item>
        <Form.Item name="modules" label="照护模块">
          <DogCareModuleEditor disabled={mode === 'view'} />
        </Form.Item>
        <Form.Item label="变更记录">
          <Table
            size="small"
            loading={logsLoading}
            rowKey="key"
            pagination={false}
            tableLayout="fixed"
            dataSource={logRows}
            columns={[
              {
                title: '操作人',
                dataIndex: 'operator',
                key: 'operator',
                width: 110,
                ellipsis: true,
              },
              {
                title: '字段',
                dataIndex: 'fieldLabel',
                key: 'fieldLabel',
                width: 120,
                render: (v) => <Tag>{String(v || '—')}</Tag>,
              },
              {
                title: '由',
                dataIndex: 'from',
                key: 'from',
                width: 120,
                render: (v) => (
                  <div style={{ wordBreak: 'break-all' }}>
                    <DailyRecordStateTag value={v} />
                  </div>
                ),
              },
              {
                title: '变为',
                dataIndex: 'to',
                key: 'to',
                width: 120,
                render: (v) => (
                  <div style={{ wordBreak: 'break-all' }}>
                    <DailyRecordStateTag value={v} />
                  </div>
                ),
              },
              {
                title: '时间',
                dataIndex: 'changedAt',
                key: 'changed_at',
                width: 160,
                render: (v) =>
                  v ? dayjs(Number(v)).format('YYYY-MM-DD HH:mm:ss') : '—',
              },
            ]}
          />
        </Form.Item>
      </Form>
    </Drawer>
  );
}

