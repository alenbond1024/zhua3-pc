import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { spuApi } from '../../services/adminApi';
import { DetailPageShell } from '../../components/DetailPageShell';
import { DescriptionBlock } from '../../components/DescriptionBlock';
import { spuToDescriptionSections } from './spuDisplayUtils';

export default function SpuDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, error } = useQuery({
    queryKey: ['spu', 'detail', id],
    queryFn: () => spuApi.getDetail({ spu_id: id! }),
    enabled: !!id,
  });

  const spu = data?.spu as Record<string, unknown> | undefined;
  const sections = spu ? spuToDescriptionSections(spu) : null;

  return (
    <DetailPageShell
      title="SPU 详情"
      backPath="/spu"
      backLabel="SPU 列表"
      loading={isLoading}
      error={error instanceof Error ? error : null}
    >
      {sections ? (
        <>
          <DescriptionBlock
            title="基础信息"
            items={sections.base}
            column={1}
            style={{ marginBottom: 12 }}
          />
          {sections.purchaseRule.length > 0 ? (
            <DescriptionBlock
              title="购买规则"
              items={sections.purchaseRule}
              column={1}
              style={{ marginBottom: 12 }}
            />
          ) : null}
          {sections.validity.length > 0 ? (
            <DescriptionBlock
              title="有效期"
              items={sections.validity}
              column={1}
              style={{ marginBottom: 12 }}
            />
          ) : null}
          <DescriptionBlock
            title="SKU 组成"
            items={sections.skus}
            column={1}
            style={{ marginBottom: 12 }}
          />
          <DescriptionBlock title="权益摘要" items={sections.benefitSummary} column={1} />
        </>
      ) : null}
    </DetailPageShell>
  );
}
