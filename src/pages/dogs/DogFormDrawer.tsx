import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  Drawer,
  Form,
  Input,
  InputNumber,
  Select,
  Space,
  DatePicker,
  Spin,
  message,
  Upload,
} from 'antd';
import type { UploadFile, UploadProps } from 'antd/es/upload/interface';
import dayjs from 'dayjs';
import { CheckCircleFilled, CloseCircleFilled, PlusOutlined } from '@ant-design/icons';
import { dogApi, couponApi } from '../../services/adminApi';
import { useIsMobile } from '../../hooks/useIsMobile';

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('读取文件失败'));
    reader.readAsDataURL(file);
  });
}

const IMAGE_EXT_RE = /\.(jpe?g|png|gif|webp|bmp|heic|heif)$/i;

function isProbablyImageFile(file: File): boolean {
  const t = String(file.type || '').toLowerCase();
  if (t.startsWith('image/')) return true;
  return IMAGE_EXT_RE.test(file.name || '');
}

/** 与 Form.Item 联动：值为云存储 fileID；禁止在 value 为空时用空列表覆盖 uploading，否则新建页上传会被立刻清空 */
function DogFormSingleImageUpload(props: {
  value?: string;
  onChange?: (v: string) => void;
  /** 编辑时管理端详情里的可预览地址（HTTPS） */
  displayUrl?: string;
}) {
  const { value, onChange, displayUrl } = props;
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const uploadedHttpsByFid = useRef(new Map<string, string>());

  useEffect(() => {
    const v = (value ?? '').trim();
    if (!v) {
      setFileList((prev) => {
        if (prev.some((f) => f.status === 'uploading')) return prev;
        uploadedHttpsByFid.current.clear();
        return [];
      });
      return;
    }
    const thumb =
      (displayUrl ?? '').trim() ||
      uploadedHttpsByFid.current.get(v) ||
      v;
    setFileList([
      {
        uid: `pet-${v.slice(-16)}`,
        name: 'image',
        status: 'done',
        url: thumb,
      },
    ]);
  }, [value, displayUrl]);

  const uploadProps: UploadProps = {
    listType: 'picture-card',
    accept: 'image/*',
    maxCount: 1,
    fileList,
    beforeUpload: (file) => {
      if (!isProbablyImageFile(file)) {
        message.error('只允许上传图片文件');
        return Upload.LIST_IGNORE;
      }
      const maxSize = 2 * 1024 * 1024;
      if (file.size > maxSize) {
        message.error('每张图片不能超过 2MB');
        return Upload.LIST_IGNORE;
      }
      return true;
    },
    onChange: ({ fileList: next }) => setFileList(next),
    onRemove: () => {
      onChange?.('');
      return true;
    },
    customRequest: async (options) => {
      try {
        const file = options.file as File;
        const base64 = await fileToDataUrl(file);
        const res = await dogApi.uploadPetAsset({
          file_name: file.name,
          file_base64: base64,
        });
        const fileUrl = String(res.file_url || '').trim();
        if (!fileUrl) {
          throw new Error('上传成功但未返回 file_url，请检查云函数是否已部署');
        }
        const https = String(res.file_url_https || res.file_url || '').trim();
        if (https) uploadedHttpsByFid.current.set(fileUrl, https);
        onChange?.(fileUrl);
        options.onSuccess?.({ ...res, url: res.file_url_https || res.file_url }, file);
      } catch (e) {
        const err = e instanceof Error ? e : new Error('上传失败');
        message.error(err.message);
        options.onError?.(err);
      }
    },
  };

  /** picture-card 必须在子节点里提供可点区域，否则会没有选图入口 */
  const selectNode =
    fileList.length >= 1 ? null : (
      <div style={{ color: 'rgba(0,0,0,0.45)' }}>
        <PlusOutlined />
        <div style={{ marginTop: 8 }}>选择图片</div>
      </div>
    );

  return <Upload {...uploadProps}>{selectNode}</Upload>;
}

const GENDER_OPTIONS = [
  { value: 1, label: '公' },
  { value: 2, label: '母' },
];

export interface DogFormDrawerProps {
  open: boolean;
  dogId: string | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export function DogFormDrawer({ open, dogId, onClose, onSuccess }: DogFormDrawerProps) {
  const isCreate = !dogId;
  const [form] = Form.useForm<{
    phone?: string;
    user_id?: string;
    name: string;
    breed: string;
    birthday: dayjs.Dayjs;
    weight: number;
    gender: 1 | 2;
    is_neutered: boolean;
    main_image: string;
    license_image_front: string;
    license_image_back: string;
    chip_no?: string;
    remark?: string;
    vaccines?: Array<{ vaccine_name?: string; date?: dayjs.Dayjs; next_date?: dayjs.Dayjs | null }>;
  }>();
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  /** 新建：手机号查询结果（勾/叉 + 文案） */
  const [phoneLookupUi, setPhoneLookupUi] = useState<
    { ok: true; displayName: string } | { ok: false; reason: string } | null
  >(null);

  const { data: detailData, isLoading } = useQuery({
    queryKey: ['dogs', 'detail', dogId, 'form'],
    queryFn: () => dogApi.getDetail({ dog_id: dogId! }),
    enabled: open && !!dogId,
  });

  useEffect(() => {
    if (!open || isCreate || !detailData?.dog) return;
    const d = detailData.dog as Record<string, unknown>;
    form.setFieldsValue({
      user_id: d.user_id != null ? String(d.user_id) : undefined,
      name: d.name != null ? String(d.name) : '',
      breed: d.breed != null ? String(d.breed) : '',
      birthday: d.birthday ? dayjs(String(d.birthday)) : undefined,
      weight: d.current_weight != null ? Number(d.current_weight) : undefined,
      gender: d.gender === 2 ? 2 : 1,
      is_neutered: Boolean(d.is_neutered),
      main_image: d.main_image != null ? String(d.main_image) : '',
      license_image_front: d.license_image_front != null ? String(d.license_image_front) : '',
      license_image_back: d.license_image_back != null ? String(d.license_image_back) : '',
      chip_no: d.chip_no != null ? String(d.chip_no) : '',
      remark: d.remark != null ? String(d.remark) : '',
    });
  }, [open, isCreate, detailData, form]);

  useEffect(() => {
    if (!open) {
      form.resetFields();
      setPhoneLookupUi(null);
    }
  }, [open, form]);

  const lookupMutation = useMutation({
    mutationFn: (mobile: string) => couponApi.getIssueTargets({ mobile: mobile.trim() }),
    onMutate: () => setPhoneLookupUi(null),
    onSuccess: (data) => {
      const u = data.user as { _id?: string; nickname?: string; name?: string } | undefined;
      if (u && u._id) {
        form.setFieldsValue({ user_id: String(u._id) });
        const displayName =
          (u.nickname && String(u.nickname).trim()) ||
          (u.name && String(u.name).trim()) ||
          `用户 ${String(u._id).slice(-6)}`;
        setPhoneLookupUi({ ok: true, displayName });
      } else {
        form.setFieldsValue({ user_id: undefined });
        setPhoneLookupUi({ ok: false, reason: '未找到该手机号用户' });
      }
    },
    onError: (e: Error) => {
      form.setFieldsValue({ user_id: undefined });
      setPhoneLookupUi({ ok: false, reason: e.message || '查询失败' });
      message.error(e.message || '查询失败');
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const v = await form.validateFields();
      const vaccines = (v.vaccines || [])
        .filter((x) => x && String(x.vaccine_name || '').trim())
        .map((x) => ({
          name: String(x.vaccine_name).trim(),
          date: x.date ? x.date.format('YYYY-MM-DD') : undefined,
          nextDate: x.next_date ? x.next_date.format('YYYY-MM-DD') : null,
        }));
      if (isCreate) {
        if (!v.user_id) {
          throw new Error('请先通过手机号匹配用户');
        }
        return dogApi.create({
          user_id: v.user_id,
          name: v.name.trim(),
          breed: v.breed.trim(),
          gender: v.gender,
          birthday: v.birthday ? v.birthday.format('YYYY-MM-DD') : undefined,
          weight: Number(v.weight),
          is_neutered: v.is_neutered,
          main_image: v.main_image.trim(),
          license_image_front: v.license_image_front.trim(),
          license_image_back: v.license_image_back.trim(),
          chip_no: v.chip_no?.trim() || '',
          remark: v.remark?.trim() || '',
          vaccines,
        });
      }
      return dogApi.update({
        dog_id: dogId!,
        name: v.name.trim(),
        breed: v.breed.trim(),
        gender: v.gender,
        birthday: v.birthday ? v.birthday.format('YYYY-MM-DD') : undefined,
        weight: Number(v.weight),
        is_neutered: v.is_neutered,
        main_image: v.main_image.trim(),
        license_image_front: v.license_image_front.trim(),
        license_image_back: v.license_image_back.trim(),
        chip_no: v.chip_no?.trim() || '',
        remark: v.remark?.trim() || '',
      });
    },
    onSuccess: () => {
      message.success(isCreate ? '已创建' : '已保存');
      queryClient.invalidateQueries({ queryKey: ['dogs', 'list'] });
      if (dogId) queryClient.invalidateQueries({ queryKey: ['dogs', 'detail', dogId] });
      onSuccess?.();
      onClose();
    },
    onError: (e: Error) => message.error(e.message || '保存失败'),
  });

  const title = isCreate ? '新建狗狗档案' : '编辑狗狗档案';
  const editDog =
    open && !isCreate && detailData?.dog ? (detailData.dog as Record<string, unknown>) : null;
  const imageExtraMain =
    '每项限 1 张图片，单张不超过 2MB；云路径 pets/（与小程序用户上传同一目录）。换图请先删除当前图。';
  const imageExtraOther = '同上：每项 1 张，≤2MB，pets 目录。';

  return (
    <Drawer
      title={title}
      open={open}
      onClose={onClose}
      width={isMobile ? '100%' : 560}
      destroyOnClose
      footer={
        <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
          <Button onClick={onClose}>取消</Button>
          <Button type="primary" loading={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
            保存
          </Button>
        </Space>
      }
    >
      {isLoading && !isCreate ? (
        <Spin style={{ display: 'block', margin: '48px auto' }} />
      ) : (
        <Form form={form} layout="vertical" disabled={saveMutation.isPending}>
          {isCreate ? (
            <>
              <Form.Item label="关联用户（手机号查询）">
                <div>
                  <Space wrap align="center">
                    <Form.Item name="phone" noStyle>
                      <Input placeholder="用户手机号" style={{ width: 200 }} allowClear />
                    </Form.Item>
                    <Button
                      type="primary"
                      loading={lookupMutation.isPending}
                      onClick={() => {
                        const phone = form.getFieldValue('phone');
                        if (!phone || !String(phone).trim()) {
                          message.warning('请输入手机号');
                          return;
                        }
                        lookupMutation.mutate(String(phone));
                      }}
                    >
                      查询
                    </Button>
                    {phoneLookupUi?.ok === true ? (
                      <CheckCircleFilled style={{ color: '#52c41a', fontSize: 18 }} title="已匹配" />
                    ) : null}
                    {phoneLookupUi?.ok === false ? (
                      <CloseCircleFilled style={{ color: '#ff4d4f', fontSize: 18 }} title="未匹配" />
                    ) : null}
                  </Space>
                  {phoneLookupUi?.ok === true ? (
                    <div style={{ marginTop: 8, fontSize: 13, color: 'rgba(0,0,0,0.75)' }}>
                      用户名：{phoneLookupUi.displayName}
                    </div>
                  ) : null}
                  {phoneLookupUi?.ok === false ? (
                    <div style={{ marginTop: 8, fontSize: 13, color: '#ff4d4f' }}>
                      {phoneLookupUi.reason}
                    </div>
                  ) : null}
                </div>
              </Form.Item>
              <Form.Item name="user_id" hidden>
                <Input />
              </Form.Item>
            </>
          ) : (
            <Form.Item name="user_id" hidden>
              <Input />
            </Form.Item>
          )}
          <Form.Item name="name" label="狗狗姓名" rules={[{ required: true, message: '请输入姓名' }]}>
            <Input allowClear />
          </Form.Item>
          <Form.Item name="breed" label="品种" rules={[{ required: true, message: '请输入品种' }]}>
            <Input allowClear />
          </Form.Item>
          <Space wrap style={{ width: '100%' }} align="start">
            <Form.Item name="birthday" label="生日" rules={[{ required: true, message: '请选择生日' }]}>
              <DatePicker style={{ width: 200 }} />
            </Form.Item>
            <Form.Item
              name="weight"
              label="体重（kg）"
              rules={[{ required: true, message: '请输入体重' }]}
            >
              <InputNumber min={0.1} step={0.1} precision={1} style={{ width: 160 }} />
            </Form.Item>
          </Space>
          <Form.Item name="gender" label="性别" rules={[{ required: true }]}>
            <Select options={GENDER_OPTIONS} />
          </Form.Item>
          <Form.Item name="is_neutered" label="是否绝育" rules={[{ required: true }]}>
            <Select
              options={[
                { value: true, label: '已绝育' },
                { value: false, label: '未绝育' },
              ]}
            />
          </Form.Item>
          <Form.Item
            name="main_image"
            label="宠物照片"
            extra={imageExtraMain}
            rules={[{ required: true, message: '请上传宠物照片' }]}
          >
            <DogFormSingleImageUpload
              displayUrl={
                editDog?.main_image_display != null ? String(editDog.main_image_display) : undefined
              }
            />
          </Form.Item>
          <Form.Item
            name="license_image_front"
            label="犬证正面"
            extra={imageExtraOther}
            rules={[{ required: true, message: '请上传犬证正面' }]}
          >
            <DogFormSingleImageUpload
              displayUrl={
                editDog?.license_image_front_display != null
                  ? String(editDog.license_image_front_display)
                  : undefined
              }
            />
          </Form.Item>
          <Form.Item
            name="license_image_back"
            label="犬证反面"
            extra={imageExtraOther}
            rules={[{ required: true, message: '请上传犬证反面' }]}
          >
            <DogFormSingleImageUpload
              displayUrl={
                editDog?.license_image_back_display != null
                  ? String(editDog.license_image_back_display)
                  : undefined
              }
            />
          </Form.Item>
          <Form.Item name="chip_no" label="芯片号">
            <Input allowClear />
          </Form.Item>
          {isCreate ? (
            <Form.List name="vaccines">
              {(fields, { add, remove }) => (
                <div>
                  <div style={{ marginBottom: 8, fontWeight: 600 }}>疫苗记录（选填）</div>
                  {fields.map((field) => (
                    <Space key={field.key} style={{ display: 'flex', marginBottom: 8 }} align="start" wrap>
                      <Form.Item name={[field.name, 'vaccine_name']} label="疫苗名">
                        <Input placeholder="名称" style={{ width: 140 }} />
                      </Form.Item>
                      <Form.Item name={[field.name, 'date']} label="接种日">
                        <DatePicker />
                      </Form.Item>
                      <Form.Item name={[field.name, 'next_date']} label="下次">
                        <DatePicker />
                      </Form.Item>
                      <Button type="link" danger onClick={() => remove(field.name)}>
                        删除
                      </Button>
                    </Space>
                  ))}
                  <Button type="dashed" onClick={() => add()} block>
                    + 添加疫苗
                  </Button>
                </div>
              )}
            </Form.List>
          ) : null}
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={3} allowClear />
          </Form.Item>
        </Form>
      )}
    </Drawer>
  );
}
