import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Card, Descriptions, Flex, Typography, theme } from 'antd';
import { skuApi } from '../../services/adminApi';
import { DetailPageShell } from '../../components/DetailPageShell';
import { DescriptionBlock } from '../../components/DescriptionBlock';
import type { DescriptionItem } from './skuDisplayUtils';
import {
  SERVICE_CATEGORY_LABELS,
  recordToLabeledItems,
  pricingTierFieldItems,
  skuRecordToDescriptionItems,
} from './skuDisplayUtils';

function serviceCategoryToItems(group: Record<string, unknown>): DescriptionItem[] {
  const skip = new Set(['rules', 'skus']);
  return recordToLabeledItems(group, SERVICE_CATEGORY_LABELS, { skipKeys: skip });
}

const { Title } = Typography;

export default function SkuDetail() {
  const { token } = theme.useToken();
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, error } = useQuery({
    queryKey: ['sku', 'detail', id],
    queryFn: () => skuApi.getDetail({ sku_id: id! }),
    enabled: !!id,
  });

  const pricingRules = Array.isArray(data?.pricingRules)
    ? (data!.pricingRules as Record<string, unknown>[])
    : [];

  const rawGroup = data?.serviceCategoryGroup;
  const serviceGroups: Record<string, unknown>[] = Array.isArray(rawGroup)
    ? (rawGroup as Record<string, unknown>[])
    : rawGroup && typeof rawGroup === 'object'
      ? [rawGroup as Record<string, unknown>]
      : [];

  return (
    <DetailPageShell
      title="SKU 详情"
      backPath="/sku"
      backLabel="SKU 列表"
      loading={isLoading}
      error={error instanceof Error ? error : null}
    >
      {data ? (
        <>
          <DescriptionBlock
            title="SKU"
            items={skuRecordToDescriptionItems(data.sku as Record<string, unknown>)}
            column={1}
            style={{ marginBottom: 12 }}
          />
          {serviceGroups.length > 0 ? (
            <div style={{ marginTop: 12 }}>
              <h4 style={{ marginBottom: 12 }}>所属服务分类（训犬）</h4>
              {serviceGroups.map((g, i) => (
                <DescriptionBlock
                  key={i}
                  title=""
                  items={serviceCategoryToItems(g)}
                  column={2}
                  size="small"
                  style={{ marginBottom: i < serviceGroups.length - 1 ? 8 : 0 }}
                />
              ))}
            </div>
          ) : null}
          {pricingRules.length > 0 ? (
            <div style={{ marginTop: 20 }}>
              <Title
                level={4}
                style={{
                  marginTop: 0,
                  marginBottom: 16,
                  fontSize: 20,
                  lineHeight: 1.35,
                  fontWeight: 700,
                  color: token.colorPrimary,
                  letterSpacing: '-0.02em',
                }}
              >
                定价规则
              </Title>
              <Flex vertical gap={16}>
                {pricingRules.map((r, i) => {
                  const rulesRaw = r.rules;
                  const tiers = Array.isArray(rulesRaw) ? (rulesRaw as Record<string, unknown>[]) : [];
                  const ptype = String(r.pricing_type ?? '');
                  const tierNodes = tiers
                    .map((tier, ti) => {
                      const tierItems = pricingTierFieldItems(tier, ptype);
                      if (tierItems.length === 0) return null;
                      const n = tierItems.length;
                      return (
                        <Card
                          key={ti}
                          type="inner"
                          size="small"
                          title={
                            <span style={{ fontSize: 14, fontWeight: 600 }}>第 {ti + 1} 条</span>
                          }
                          styles={{
                            header: {
                              padding: '10px 14px',
                              minHeight: 'auto',
                            },
                            body: { padding: '12px 14px' },
                          }}
                          style={{ width: '100%' }}
                        >
                          <div style={{ width: '100%', overflowX: 'auto' }}>
                            <Descriptions
                              layout="horizontal"
                              bordered
                              size="small"
                              colon={false}
                              column={n}
                              labelStyle={{
                                color: token.colorTextSecondary,
                                fontWeight: 500,
                                maxWidth: 200,
                              }}
                              contentStyle={{ fontWeight: 500 }}
                              items={tierItems.map((item, idx) => ({
                                key: `tier-${i}-${ti}-${idx}`,
                                label: item.key,
                                children: item.value,
                              }))}
                            />
                          </div>
                        </Card>
                      );
                    })
                    .filter(Boolean);
                  if (tierNodes.length === 0) return null;
                  return (
                    <Card
                      key={i}
                      title={
                        <span style={{ fontSize: 16, fontWeight: 700 }}>规则 {i + 1}</span>
                      }
                      styles={{
                        header: {
                          padding: '14px 18px',
                          minHeight: 'auto',
                          borderBottom: `1px solid ${token.colorBorderSecondary}`,
                        },
                        body: { padding: '16px 18px' },
                      }}
                      style={{
                        borderRadius: token.borderRadiusLG,
                        borderColor: token.colorBorderSecondary,
                        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                      }}
                    >
                      <Flex vertical gap={12} style={{ width: '100%' }}>
                        {tierNodes}
                      </Flex>
                    </Card>
                  );
                })}
              </Flex>
            </div>
          ) : null}
        </>
      ) : null}
    </DetailPageShell>
  );
}
