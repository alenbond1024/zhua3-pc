import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  DatePicker,
  Drawer,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Space,
  Table,
  Upload,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { UploadFile, UploadProps } from 'antd/es/upload/interface';
import dayjs from 'dayjs';
import { ListPageShell } from '../../components/ListPageShell';
import { goodVoteAdminApi } from '../../services/adminApi';
import { PreviewableImage } from '../../components/PreviewableImage';

const STATUS_OPTIONS = [
  { value: 0, label: '未开始' },
  { value: 1, label: '投票中' },
  { value: 2, label: '已结束' },
];

function statusLabel(s: unknown): string {
  const n = typeof s === 'number' ? s : parseInt(String(s), 10);
  const f = STATUS_OPTIONS.find((o) => o.value === n);
  return f ? f.label : '—';
}

function firstPreviewUrl(row: Record<string, unknown>): string | undefined {
  const p = row.image_preview;
  if (Array.isArray(p) && p.length > 0) return String(p[0]);
  if (typeof p === 'string' && p) return p;
  const im = row.image_url;
  if (typeof im === 'string' && im) return im;
  return undefined;
}

export default function GoodVoteIssueList() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [statusFilter, setStatusFilter] = useState<number | undefined>(undefined);

  const [issueDrawerOpen, setIssueDrawerOpen] = useState(false);
  const [editingIssue, setEditingIssue] = useState<Record<string, unknown> | null>(null);

  const [itemsModalOpen, setItemsModalOpen] = useState(false);
  const [itemsIssueId, setItemsIssueId] = useState<string | null>(null);
  const [itemsIssueTitle, setItemsIssueTitle] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['good-vote-issues', page, pageSize, statusFilter],
    queryFn: () =>
      goodVoteAdminApi.getList({
        page,
        pageSize,
        status: statusFilter,
      }),
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => goodVoteAdminApi.removeIssue({ _id: id }),
    onSuccess: () => {
      message.success('已删除');
      queryClient.invalidateQueries({ queryKey: ['good-vote-issues'] });
    },
    onError: (e: Error) => message.error(e.message || '删除失败'),
  });

  const columns: ColumnsType<Record<string, unknown>> = [
    { title: '期号', dataIndex: 'issue_no', key: 'issue_no', width: 88 },
    { title: '标题', dataIndex: 'title', key: 'title', width: 220, ellipsis: true },
    {
      title: '封面',
      key: 'cover',
      width: 72,
      render: (_, row) => {
        const u = firstPreviewUrl(row);
        return u ? <PreviewableImage src={u} width={48} height={48} alt="" /> : '—';
      },
    },
    { title: '状态', dataIndex: 'status', key: 'status', width: 96, render: (v) => statusLabel(v) },
    {
      title: '开始',
      dataIndex: 'start_time',
      key: 'start_time',
      width: 168,
      render: (v) => (v != null ? dayjs(Number(v)).format('YYYY-MM-DD HH:mm') : '—'),
    },
    {
      title: '结束',
      dataIndex: 'end_time',
      key: 'end_time',
      width: 168,
      render: (v) => (v != null ? dayjs(Number(v)).format('YYYY-MM-DD HH:mm') : '—'),
    },
  ];

  return (
    <>
      <ListPageShell
        title="好物精选投票"
        loading={isLoading}
        error={error instanceof Error ? error : null}
        data={data}
        page={page}
        pageSize={pageSize}
        onPageChange={(p, ps) => {
          setPage(p);
          setPageSize(ps ?? 20);
        }}
        columns={columns}
        actionColumnWidth={260}
        extraFilters={
          <Select
            allowClear
            placeholder="状态"
            style={{ width: 120 }}
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v === undefined ? undefined : Number(v));
              setPage(1);
            }}
          />
        }
        headerActions={
          <Button
            type="primary"
            onClick={() => {
              setEditingIssue(null);
              setIssueDrawerOpen(true);
            }}
          >
            新建期
          </Button>
        }
        renderActions={(record) => {
          const id = record._id != null ? String(record._id) : '';
          if (!id) return null;
          return (
            <Space size="small">
              <Button
                type="link"
                size="small"
                style={{ padding: 0 }}
                onClick={() => {
                  setEditingIssue(record);
                  setIssueDrawerOpen(true);
                }}
              >
                编辑
              </Button>
              <Button
                type="link"
                size="small"
                style={{ padding: 0 }}
                onClick={() => {
                  setItemsIssueId(id);
                  setItemsIssueTitle(String(record.title ?? ''));
                  setItemsModalOpen(true);
                }}
              >
                候选商品
              </Button>
              <Button
                type="link"
                size="small"
                danger
                style={{ padding: 0 }}
                onClick={() => {
                  Modal.confirm({
                    title: '确认删除该期？',
                    content: '仅软删除期记录；已产生的投票记录仍保留在库中。',
                    onOk: () => removeMutation.mutateAsync(id),
                  });
                }}
              >
                删除
              </Button>
            </Space>
          );
        }}
      />
      <IssueDrawer
        open={issueDrawerOpen}
        editing={editingIssue}
        onClose={() => {
          setIssueDrawerOpen(false);
          setEditingIssue(null);
        }}
        onSaved={() => {
          queryClient.invalidateQueries({ queryKey: ['good-vote-issues'] });
        }}
      />
      <ItemsModal
        open={itemsModalOpen}
        issueId={itemsIssueId}
        issueTitle={itemsIssueTitle}
        onClose={() => {
          setItemsModalOpen(false);
          setItemsIssueId(null);
          setItemsIssueTitle('');
        }}
      />
    </>
  );
}

function IssueDrawer({
  open,
  editing,
  onClose,
  onSaved,
}: {
  open: boolean;
  editing: Record<string, unknown> | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form] = Form.useForm();
  const [coverFileList, setCoverFileList] = useState<UploadFile[]>([]);

  useEffect(() => {
    if (!open) return;
    if (!editing) {
      form.resetFields();
      form.setFieldsValue({
        status: 0,
      });
      setCoverFileList([]);
      return;
    }
    const img = editing.image != null ? String(editing.image) : '';
    const preview = editing.image_url != null ? String(editing.image_url) : '';
    form.setFieldsValue({
      issue_no: editing.issue_no,
      title: editing.title,
      sub_title: editing.sub_title,
      status: editing.status,
      start_time: editing.start_time != null ? dayjs(Number(editing.start_time)) : undefined,
      end_time: editing.end_time != null ? dayjs(Number(editing.end_time)) : undefined,
      image: img,
    });
    if (img) {
      setCoverFileList([
        { uid: '-cover', name: 'cover', status: 'done', url: preview || img },
      ]);
    } else {
      setCoverFileList([]);
    }
  }, [open, editing, form]);

  const saveMutation = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      if (editing?._id) {
        return goodVoteAdminApi.updateIssue({ _id: String(editing._id), ...payload });
      }
      return goodVoteAdminApi.createIssue(payload);
    },
    onSuccess: () => {
      message.success(editing?._id ? '更新成功' : '创建成功');
      onSaved();
      onClose();
    },
    onError: (e: Error) => message.error(e.message || '保存失败'),
  });

  const uploadProps: UploadProps = {
    listType: 'picture-card',
    accept: 'image/*',
    maxCount: 1,
    fileList: coverFileList,
    onChange: ({ fileList: fl }) => {
      setCoverFileList(fl);
      const done = fl.filter((f) => f.status === 'done').pop();
      const res = done?.response as { file_url?: string } | undefined;
      form.setFieldValue('image', res?.file_url || '');
    },
    customRequest: async (options) => {
      try {
        const file = options.file as File;
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('读取文件失败'));
          reader.readAsDataURL(file);
        });
        const res = await goodVoteAdminApi.uploadGoodVoteAsset({
          file_name: file.name,
          file_base64: base64,
        });
        const r = res as { file_url?: string; file_url_https?: string };
        options.onSuccess?.({ ...r, url: r.file_url_https || r.file_url });
      } catch (e) {
        options.onError?.(e instanceof Error ? e : new Error('上传失败'));
      }
    },
  };

  const onSubmit = async () => {
    const v = await form.validateFields();
    const payload: Record<string, unknown> = {
      issue_no: v.issue_no,
      title: v.title,
      sub_title: v.sub_title || '',
      image: v.image || '',
      status: v.status,
      start_time: v.start_time ? (v.start_time as dayjs.Dayjs).valueOf() : null,
      end_time: v.end_time ? (v.end_time as dayjs.Dayjs).valueOf() : null,
    };
    saveMutation.mutate(payload);
  };

  return (
    <Drawer
      title={editing?._id ? '编辑期' : '新建期'}
      width={480}
      open={open}
      onClose={onClose}
      destroyOnClose
      extra={
        <Space>
          <Button onClick={onClose}>取消</Button>
          <Button type="primary" loading={saveMutation.isPending} onClick={() => void onSubmit()}>
            保存
          </Button>
        </Space>
      }
    >
      <Form form={form} layout="vertical">
        <Form.Item name="issue_no" label="期号" rules={[{ required: true, message: '填写期号' }]}>
          <InputNumber min={1} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="title" label="标题" rules={[{ required: true, message: '填写标题' }]}>
          <Input placeholder="如：第24期 好物精选" />
        </Form.Item>
        <Form.Item name="sub_title" label="副标题">
          <Input placeholder="可选" />
        </Form.Item>
        <Form.Item name="status" label="状态" rules={[{ required: true }]}>
          <Select options={STATUS_OPTIONS} />
        </Form.Item>
        <Form.Item name="start_time" label="开始时间">
          <DatePicker showTime style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="end_time" label="结束时间">
          <DatePicker showTime style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item label="封面图">
          <Upload {...uploadProps}>+</Upload>
          <Form.Item name="image" hidden noStyle>
            <Input />
          </Form.Item>
        </Form.Item>
      </Form>
    </Drawer>
  );
}

function ItemsModal({
  open,
  issueId,
  issueTitle,
  onClose,
}: {
  open: boolean;
  issueId: string | null;
  issueTitle: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Record<string, unknown> | null>(null);
  const [form] = Form.useForm();
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  const { data, isLoading } = useQuery({
    queryKey: ['good-vote-items', issueId],
    queryFn: () => goodVoteAdminApi.listItems({ issue_id: issueId! }),
    enabled: open && !!issueId,
  });

  useEffect(() => {
    if (!open) setItemModalOpen(false);
  }, [open]);

  useEffect(() => {
    if (!open || !itemModalOpen) return;
    if (!editingItem) {
      form.resetFields();
      form.setFieldsValue({ vote_count: 0 });
      setFileList([]);
      return;
    }
    const rawImg = editingItem.image;
    const prev = editingItem.image_preview;
    const ids = Array.isArray(rawImg) ? rawImg.map(String) : rawImg ? [String(rawImg)] : [];
    const urls = Array.isArray(prev) ? prev.map(String) : prev ? [String(prev)] : [];
    form.setFieldsValue({
      name: editingItem.name,
      description: editingItem.description,
      vote_count: editingItem.vote_count ?? 0,
    });
    setFileList(
      ids.map((id, i) => ({
        uid: `img-${i}`,
        name: `图${i + 1}`,
        status: 'done' as const,
        url: urls[i] || id,
        response: { file_url: id },
      }))
    );
  }, [open, itemModalOpen, editingItem, form]);

  const saveItemMutation = useMutation({
    mutationFn: async (params: Record<string, unknown>) => {
      if (editingItem?._id) {
        return goodVoteAdminApi.updateItem({ _id: String(editingItem._id), ...params });
      }
      return goodVoteAdminApi.createItem({ issue_id: issueId!, ...params });
    },
    onSuccess: () => {
      message.success(editingItem?._id ? '商品已更新' : '商品已添加');
      queryClient.invalidateQueries({ queryKey: ['good-vote-items', issueId] });
      setItemModalOpen(false);
      setEditingItem(null);
    },
    onError: (e: Error) => message.error(e.message || '保存失败'),
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => goodVoteAdminApi.removeItem({ _id: id }),
    onSuccess: () => {
      message.success('已删除');
      queryClient.invalidateQueries({ queryKey: ['good-vote-items', issueId] });
    },
    onError: (e: Error) => message.error(e.message || '删除失败'),
  });

  const uploadProps: UploadProps = {
    listType: 'picture-card',
    accept: 'image/*',
    multiple: true,
    fileList,
    onChange: ({ fileList: fl }) => {
      setFileList(fl);
    },
    customRequest: async (options) => {
      try {
        const file = options.file as File;
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('读取文件失败'));
          reader.readAsDataURL(file);
        });
        const res = await goodVoteAdminApi.uploadGoodVoteAsset({
          file_name: file.name,
          file_base64: base64,
        });
        const r = res as { file_url?: string; file_url_https?: string };
        options.onSuccess?.({ ...r, url: r.file_url_https || r.file_url });
      } catch (e) {
        options.onError?.(e instanceof Error ? e : new Error('上传失败'));
      }
    },
  };

  const submitItem = async () => {
    const v = await form.validateFields();
    const image = fileList
      .filter((f) => f.status === 'done')
      .map((f) => {
        const r = f.response as { file_url?: string } | undefined;
        return String(r?.file_url || '').trim();
      })
      .filter(Boolean);
    if (image.length === 0) {
      message.error('请上传至少一张商品图');
      return;
    }
    if (editingItem?._id) {
      saveItemMutation.mutate({
        name: v.name as string,
        description: (v.description as string) || '',
        image,
        vote_count: v.vote_count as number,
      });
    } else {
      saveItemMutation.mutate({
        name: v.name as string,
        description: (v.description as string) || '',
        image,
      });
    }
  };

  const list = data?.list ?? [];

  const columns: ColumnsType<Record<string, unknown>> = [
    {
      title: '图',
      key: 'pic',
      width: 64,
      render: (_, row) => {
        const u = firstPreviewUrl(row);
        return u ? <PreviewableImage src={u} width={40} height={40} alt="" /> : '—';
      },
    },
    { title: '名称', dataIndex: 'name', key: 'name', ellipsis: true },
    { title: '票数', dataIndex: 'vote_count', key: 'vote_count', width: 80 },
    {
      title: '操作',
      key: 'act',
      width: 140,
      render: (_, row) => {
        const id = row._id != null ? String(row._id) : '';
        return (
          <Space size="small">
            <Button
              type="link"
              size="small"
              style={{ padding: 0 }}
              onClick={() => {
                setEditingItem(row);
                setItemModalOpen(true);
              }}
            >
              编辑
            </Button>
            <Button
              type="link"
              size="small"
              danger
              style={{ padding: 0 }}
              onClick={() => {
                Modal.confirm({
                  title: '删除该候选商品？',
                  onOk: () => removeMutation.mutateAsync(id),
                });
              }}
            >
              删除
            </Button>
          </Space>
        );
      },
    },
  ];

  return (
    <>
      <Modal
        title={issueTitle ? `候选商品 — ${issueTitle}` : '候选商品'}
        open={open}
        onCancel={onClose}
        footer={null}
        width={800}
        destroyOnClose
      >
        <Space style={{ marginBottom: 12 }}>
          <Button
            type="primary"
            onClick={() => {
              setEditingItem(null);
              setItemModalOpen(true);
            }}
          >
            添加商品
          </Button>
        </Space>
        <Table
          rowKey="_id"
          loading={isLoading}
          size="small"
          pagination={false}
          columns={columns}
          dataSource={list}
        />
      </Modal>
      <Modal
        title={editingItem?._id ? '编辑商品' : '添加商品'}
        open={itemModalOpen}
        onCancel={() => {
          setItemModalOpen(false);
          setEditingItem(null);
        }}
        onOk={() => void submitItem()}
        confirmLoading={saveItemMutation.isPending}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="vote_count" label="票数（一般无需手改）">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="商品图（可多图）">
            <Upload {...uploadProps}>+</Upload>
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
