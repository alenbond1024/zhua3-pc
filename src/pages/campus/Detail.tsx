import type { ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { campusApi } from '../../services/adminApi';
import { DetailPageShell } from '../../components/DetailPageShell';
import { DescriptionBlock } from '../../components/DescriptionBlock';
import type { Campus } from '../../types/campus';

function campusToDescriptionItems(c: Campus): { key: string; value: ReactNode }[] {
  const rows: Array<{ key: string; value: unknown }> = [
    { key: '园区ID', value: c._id },
    { key: '名称', value: c.name },
    { key: '地址', value: c.address },
    { key: '电话', value: c.phone },
    { key: '状态', value: c.status_desc ?? c.status },
    { key: '纬度', value: c.latitude },
    { key: '经度', value: c.longitude },
    { key: '创建时间', value: c.created_at },
    { key: '更新时间', value: c.update_time },
  ];
  return rows
    .filter((r) => r.value !== undefined && r.value !== null && String(r.value).length > 0)
    .map((r) => ({ key: r.key, value: String(r.value) }));
}

export default function CampusDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, error } = useQuery({
    queryKey: ['campus', 'detail', id],
    queryFn: () => campusApi.getDetail({ campus_id: id! }),
    enabled: !!id,
  });

  const campus = data?.campus;

  return (
    <DetailPageShell
      title="园区详情"
      backPath="/campus"
      backLabel="园区列表"
      loading={isLoading}
      error={error instanceof Error ? error : null}
    >
      {campus ? (
        <DescriptionBlock title="园区" items={campusToDescriptionItems(campus as Campus)} column={2} />
      ) : null}
    </DetailPageShell>
  );
}
