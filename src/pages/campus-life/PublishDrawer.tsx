import { useEffect, useMemo, useState } from 'react';
import { Drawer, Form, Input, Button, Space, Upload, message, Select } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UploadFile, UploadProps } from 'antd/es/upload/interface';
import { useIsMobile } from '../../hooks/useIsMobile';
import { campusLifeService } from '../../services/campusLifeService';
import { campusApi } from '../../services/adminApi';

interface PublishDrawerProps {
  open: boolean;
  onClose: () => void;
  editPost?: Record<string, unknown> | null;
}

export default function PublishDrawer({ open, onClose, editPost }: PublishDrawerProps) {
  const [form] = Form.useForm();
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const { data: campusData } = useQuery({
    queryKey: ['campus-life-campuses'],
    queryFn: () => campusApi.getList({ page: 1, pageSize: 200 }),
    enabled: open,
  });
  const campusOptions = useMemo(
    () =>
      ((campusData?.list || []) as Array<{ _id?: string; name?: string; status?: number }>)
        .filter((c) => !!c?._id)
        .map((c) => ({
          value: String(c._id),
          label: c.status === 1 ? String(c.name || c._id) : `${String(c.name || c._id)}（禁用）`,
        })),
    [campusData]
  );

  const editAssets = useMemo(
    () =>
      Array.isArray(editPost?.assets)
        ? (editPost.assets as Array<{ file_url?: string; file_name?: string }>).filter((a) => !!a?.file_url)
        : [],
    [editPost]
  );

  useEffect(() => {
    if (!open) return;
    setFileList(
      editAssets.map((a, idx) => ({
        uid: `existing-${idx}`,
        name: a.file_name || `asset-${idx + 1}`,
        status: 'done',
        url: String(a.file_url),
      }))
    );
  }, [open, editAssets]);

  useEffect(() => {
    if (!open) return;
    form.setFieldsValue({
      campus_id: (editPost?.kindergarten_id || editPost?.campus_id)
        ? String(editPost.kindergarten_id || editPost?.campus_id)
        : undefined,
      title: editPost?.title,
      content: editPost?.content,
    });
  }, [open, editPost, form]);

  const publishMutation = useMutation({
    mutationFn: async (params: {
      campus_id: string;
      title: string;
      content: string;
      assets?: Array<{ file_url: string; file_name?: string; folder_tag: 'campuslife' }>;
    }) => {
      if (editPost?._id) {
        return campusLifeService.update({
          post_id: String(editPost._id),
          ...params,
        });
      }
      return campusLifeService.publish(params);
    },
    onSuccess: () => {
      message.success(editPost?._id ? '更新成功' : '发布成功');
      queryClient.invalidateQueries({ queryKey: ['campus-life'] });
      onClose();
      form.resetFields();
    },
    onError: (e: Error) => message.error(e.message || '发布失败'),
  });

  const onSubmit = async () => {
    const values = await form.validateFields();
    const assets = fileList
      .filter((f) => f.status === 'done' && (f.url || (f.response as { file_url?: string } | undefined)?.file_url))
      .map((f) => ({
        file_url: String(f.url || (f.response as { file_url?: string } | undefined)?.file_url || ''),
        file_name: f.name,
        folder_tag: 'campuslife' as const,
      }))
      .filter((a) => !!a.file_url);
    publishMutation.mutate({
      campus_id: String(values.campus_id),
      title: values.title,
      content: values.content,
      assets,
    });
  };

  const uploadProps: UploadProps = {
    listType: 'picture',
    accept: 'image/*',
    fileList,
    multiple: true,
    beforeUpload: (file) => {
      const isImage = String(file.type || '').startsWith('image/');
      if (!isImage) {
        message.error('只允许上传图片类型文件');
        return Upload.LIST_IGNORE;
      }
      const maxSize = 2 * 1024 * 1024;
      if (file.size > maxSize) {
        message.error('每张图片大小不能超过 2MB');
        return Upload.LIST_IGNORE;
      }
      return true;
    },
    onChange: ({ fileList: next }) => setFileList(next),
    customRequest: async (options) => {
      try {
        const file = options.file as File;
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('读取文件失败'));
          reader.readAsDataURL(file);
        });
        const res = await campusLifeService.uploadAsset({
          file_name: file.name,
          file_base64: base64,
        });
        const r = res as { file_url?: string; file_url_https?: string };
        options.onSuccess?.({ ...r, url: r.file_url_https || r.file_url });
      } catch (e) {
        const err = e instanceof Error ? e : new Error('上传失败');
        options.onError?.(err);
      }
    },
  };

  return (
    <Drawer
      open={open}
      title={editPost?._id ? '编辑园区动态' : '发布园区动态'}
      onClose={onClose}
      width={isMobile ? '100%' : 620}
      destroyOnClose
      footer={
        <Space>
          <Button onClick={onClose}>取消</Button>
          <Button type="primary" onClick={onSubmit} loading={publishMutation.isPending}>
            {editPost?._id ? '保存' : '发布'}
          </Button>
        </Space>
      }
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{}}
      >
        <Form.Item name="campus_id" label="所属园区" rules={[{ required: true, message: '请选择园区' }]}>
          <Select options={campusOptions} placeholder="请选择发布园区" />
        </Form.Item>
        <Form.Item name="title" label="标题" rules={[{ required: true, message: '请输入标题' }]}>
          <Input maxLength={50} />
        </Form.Item>
        <Form.Item name="content" label="正文" rules={[{ required: true, message: '请输入正文' }]}>
          <Input.TextArea rows={5} maxLength={2000} />
        </Form.Item>
        <Form.Item label="上传文件（将保存到 UniCloud 的 campuslife 目录）">
          <Upload {...uploadProps}>
            <Button>选择文件并上传</Button>
          </Upload>
        </Form.Item>
      </Form>
    </Drawer>
  );
}

