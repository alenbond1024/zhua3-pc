import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Modal, Space, Table, message } from 'antd';
import { dogApi } from '../../services/adminApi';
import { DetailPageShell } from '../../components/DetailPageShell';
import { DescriptionBlock } from '../../components/DescriptionBlock';
import { PreviewableImage } from '../../components/PreviewableImage';
import dayjs from 'dayjs';

const GENDER_LABEL: Record<number, string> = { 1: '公', 2: '母' };

export default function DogDetail() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['dogs', 'detail', id],
    queryFn: () => dogApi.getDetail({ dog_id: id! }),
    enabled: !!id,
  });

  const removeMutation = useMutation({
    mutationFn: () => dogApi.remove({ dog_id: id! }),
    onSuccess: () => {
      message.success('已删除');
      queryClient.invalidateQueries({ queryKey: ['dogs', 'list'] });
      window.location.hash = '#/dogs';
    },
    onError: (e: Error) => message.error(e.message || '删除失败'),
  });

  const dog = data?.dog as Record<string, unknown> | undefined;

  const baseItems = dog
    ? [
        {
          key: '主图',
          value: (
            <PreviewableImage
              src={(dog.main_image_display || dog.main_image) as string}
              width={80}
              height={80}
              alt=""
            />
          ),
        },
        { key: '姓名', value: String(dog.name ?? '—') },
        { key: '品种', value: String(dog.breed ?? '—') },
        { key: '性别', value: GENDER_LABEL[Number(dog.gender)] ?? '—' },
        { key: '生日', value: dog.birthday ? String(dog.birthday) : '—' },
        { key: '体重(kg)', value: dog.current_weight != null ? String(dog.current_weight) : '—' },
        { key: '绝育', value: dog.is_neutered ? '已绝育' : '未绝育' },
        {
          key: '犬证正面',
          value: (
            <PreviewableImage
              src={(dog.license_image_front_display || dog.license_image_front) as string}
              width={80}
              height={80}
              alt=""
            />
          ),
        },
        {
          key: '犬证反面',
          value: (
            <PreviewableImage
              src={(dog.license_image_back_display || dog.license_image_back) as string}
              width={80}
              height={80}
              alt=""
            />
          ),
        },
        { key: '芯片号', value: String(dog.chip_no ?? '—') },
        { key: '用户ID', value: String(dog.user_id ?? '—') },
        { key: '备注', value: String(dog.remark ?? '—') },
      ]
    : [];

  const vaccines = (dog && Array.isArray(dog.vaccines) ? dog.vaccines : []) as Record<string, unknown>[];

  return (
    <DetailPageShell
      title="狗狗档案详情"
      backPath="/dogs"
      backLabel="狗狗档案"
      loading={isLoading}
      error={error instanceof Error ? error : null}
      extra={
        id ? (
          <Space>
            <Button
              danger
              loading={removeMutation.isPending}
              onClick={() => {
                Modal.confirm({
                  title: '确认删除该档案？',
                  okText: '删除',
                  okButtonProps: { danger: true },
                  onOk: () => removeMutation.mutate(),
                });
              }}
            >
              删除
            </Button>
          </Space>
        ) : null
      }
    >
      {dog ? (
        <>
          <DescriptionBlock title="基本信息" items={baseItems} column={1} style={{ marginBottom: 12 }} />
          {vaccines.length > 0 ? (
            <>
              <h4 style={{ marginBottom: 8 }}>疫苗记录</h4>
              <Table
                size="small"
                rowKey="_id"
                pagination={false}
                dataSource={vaccines}
                columns={[
                  { title: '疫苗名称', dataIndex: 'vaccine_name', render: (v) => String(v ?? '—') },
                  {
                    title: '接种日',
                    dataIndex: 'vaccinate_date',
                    render: (v) => (v ? dayjs(v as string | number | Date).format('YYYY-MM-DD') : '—'),
                  },
                  {
                    title: '下次',
                    dataIndex: 'next_date',
                    render: (v) => (v ? dayjs(v as string | number | Date).format('YYYY-MM-DD') : '—'),
                  },
                ]}
              />
            </>
          ) : null}
        </>
      ) : null}
    </DetailPageShell>
  );
}
