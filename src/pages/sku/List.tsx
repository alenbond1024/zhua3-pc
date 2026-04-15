import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Form, Input, Select, Space, Tag } from 'antd';
import { skuApi } from '../../services/adminApi';
import { ListPageShell } from '../../components/ListPageShell';
import { FilterBar } from '../../components/FilterBar';
import { DetailIdLinkCell, TABLE_COL_WIDTH } from '../../components/TableIdCell';
import { cellEllipsis } from '../../components/TableCellEllipsis';
import type { ColumnsType } from 'antd/es/table';
import type { EnumOption } from '../../types/api';
import { EditSkuDrawer } from './EditSkuDrawer';
import { listChargingModeText, resolveServiceTypeLabel, serviceTypeTagColor } from './skuListDisplay';

const SERVICE_TYPE_OPTIONS = [
  { value: 'DAYCARE', label: '日托' },
  { value: 'BOARDING', label: '寄养' },
  { value: 'PICKUP', label: '接送' },
  { value: 'BEHAVIORAL_ADJUSTMENT', label: '行为调整' },
  { value: 'MEMBER', label: '会员' },
];

interface AppliedFilters {
  name?: string;
  service_type?: string;
}

export default function SkuList() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [applied, setApplied] = useState<AppliedFilters>({});
  const [searchTrigger, setSearchTrigger] = useState(0);
  const [editSkuId, setEditSkuId] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['sku', 'list', page, pageSize, applied, searchTrigger],
    queryFn: () =>
      skuApi.getList({
        page,
        pageSize,
        name: applied.name?.trim() || undefined,
        service_type: applied.service_type || undefined,
      }),
  });

  const serviceTypeEnum = data?.enums?.skuServiceType as EnumOption[] | undefined;

  const columns: ColumnsType<Record<string, unknown>> = useMemo(
    () => [
      {
        title: 'SKU ID',
        dataIndex: '_id',
        key: '_id',
        width: TABLE_COL_WIDTH,
        render: (_: unknown, record: Record<string, unknown>) => {
          const rid = record._id != null ? String(record._id) : '';
          if (!rid) return '—';
          return <DetailIdLinkCell value={record._id} to={`/sku/${rid}`} />;
        },
      },
      {
        title: '名称',
        dataIndex: 'name',
        key: 'name',
        width: TABLE_COL_WIDTH,
        render: (v) => cellEllipsis(v),
      },
      {
        title: '服务类型',
        dataIndex: 'service_type',
        key: 'service_type',
        width: 120,
        render: (_: unknown, record: Record<string, unknown>) => {
          const st = String(record.service_type ?? '');
          const label = resolveServiceTypeLabel(record, serviceTypeEnum);
          return (
            <Tag color={serviceTypeTagColor(st)} style={{ margin: 0 }}>
              {label}
            </Tag>
          );
        },
      },
      {
        title: '收费模式',
        dataIndex: 'pricing_type_desc',
        key: 'charging',
        width: 110,
        render: (_: unknown, record: Record<string, unknown>) => cellEllipsis(listChargingModeText(record)),
      },
    ],
    [serviceTypeEnum]
  );

  const renderMobileCard = (record: Record<string, unknown>, actions?: ReactNode) => {
    const st = String(record.service_type ?? '');
    const label = resolveServiceTypeLabel(record, serviceTypeEnum);
    return (
      <Card size="small" style={{ borderRadius: 8 }} styles={{ body: { padding: '10px 12px' } }}>
        <div style={{ fontWeight: 600, marginBottom: 6, wordBreak: 'break-all' }}>
          {String(record.name ?? '—')}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <Tag color={serviceTypeTagColor(st)} style={{ margin: 0 }}>
            {label}
          </Tag>
          <span style={{ fontSize: 12, color: 'rgba(0,0,0,0.55)' }}>
            {listChargingModeText(record)}
          </span>
        </div>
        {actions ? (
          <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 6, display: 'flex', gap: 4 }}>
            {actions}
          </div>
        ) : null}
      </Card>
    );
  };

  return (
    <>
      <ListPageShell
        title="SKU"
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
        actionColumnWidth={220}
        renderActions={(record) => {
          const rid = record._id != null ? String(record._id) : '';
          if (!rid) return null;
          return (
            <Space size="small">
              <Button type="link" size="small" style={{ padding: 0 }} onClick={() => setEditSkuId(rid)}>
                编辑
              </Button>
              <Link to={`/sku/${rid}`}>
                <Button type="link" size="small" style={{ padding: 0 }}>
                  查看
                </Button>
              </Link>
            </Space>
          );
        }}
        renderMobileCard={renderMobileCard}
        extraFilters={
          <FilterBar
            initialValues={{ name: '', service_type: undefined }}
            resetValues={{ name: '', service_type: undefined }}
            loading={isLoading}
            onSearch={(values) => {
              setApplied({
                name: values.name as string,
                service_type: values.service_type as string | undefined,
              });
              setPage(1);
              setSearchTrigger((t) => t + 1);
            }}
            onReset={() => {
              setApplied({});
              setPage(1);
              setSearchTrigger((t) => t + 1);
            }}
          >
            <Form.Item name="name" label="名称">
              <Input placeholder="可选" allowClear style={{ width: 160 }} />
            </Form.Item>
            <Form.Item name="service_type" label="服务类型">
              <Select
                allowClear
                placeholder="全部"
                style={{ width: 140 }}
                options={SERVICE_TYPE_OPTIONS}
              />
            </Form.Item>
          </FilterBar>
        }
      />
      <EditSkuDrawer open={!!editSkuId} skuId={editSkuId} onClose={() => setEditSkuId(null)} />
    </>
  );
}
