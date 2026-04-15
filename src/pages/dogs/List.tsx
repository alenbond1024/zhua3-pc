import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Form, Input, Space } from 'antd';
import { dogApi } from '../../services/adminApi';
import { ListPageShell } from '../../components/ListPageShell';
import { FilterBar } from '../../components/FilterBar';
import { TableIdCell, TABLE_COL_WIDTH } from '../../components/TableIdCell';
import { cellEllipsis } from '../../components/TableCellEllipsis';
import { PreviewableImage } from '../../components/PreviewableImage';
import type { ColumnsType } from 'antd/es/table';
import { DogFormDrawer } from './DogFormDrawer';

interface AppliedFilters {
  name?: string;
  mobile?: string;
}

export default function DogsList() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [applied, setApplied] = useState<AppliedFilters>({});
  const [searchTrigger, setSearchTrigger] = useState(0);
  const [editId, setEditId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['dogs', 'list', page, pageSize, applied, searchTrigger],
    queryFn: () =>
      dogApi.getList({
        page,
        pageSize,
        name: applied.name?.trim() || undefined,
        mobile: applied.mobile?.trim() || undefined,
      }),
  });

  const columns: ColumnsType<Record<string, unknown>> = [
    {
      title: '主图',
      key: 'main_image',
      width: 72,
      render: (_, record) => (
        <PreviewableImage
          src={(record.main_image_display || record.main_image) as string}
          width={48}
          height={48}
          alt=""
        />
      ),
    },
    {
      title: '狗狗ID',
      dataIndex: '_id',
      key: '_id',
      width: TABLE_COL_WIDTH,
      render: (_, record) => <TableIdCell value={record._id} />,
    },
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      width: 120,
      render: (v) => cellEllipsis(v),
    },
    {
      title: '品种',
      dataIndex: 'breed',
      key: 'breed',
      width: 100,
      render: (v) => cellEllipsis(v),
    },
    {
      title: '体重(kg)',
      dataIndex: 'current_weight',
      key: 'current_weight',
      width: 88,
      render: (v) => (v != null ? String(v) : '—'),
    },
    {
      title: '主人手机',
      dataIndex: 'owner_phone',
      key: 'owner_phone',
      width: 128,
      render: (v) => cellEllipsis(v ?? '—'),
    },
  ];

  const renderMobileCard = (record: Record<string, unknown>, actions?: ReactNode) => (
    <Card size="small" style={{ borderRadius: 8 }} styles={{ body: { padding: '10px 12px' } }}>
      <div style={{ display: 'flex', gap: 10, marginBottom: 8 }}>
        <PreviewableImage
          src={(record.main_image_display || record.main_image) as string}
          width={56}
          height={56}
          alt=""
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>{String(record.name ?? '—')}</div>
          <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.55)' }}>
            {String(record.breed ?? '—')} · {record.current_weight != null ? `${record.current_weight} kg` : '—'}
          </div>
          <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)' }}>
            主人 {String(record.owner_phone ?? '—')}
          </div>
        </div>
      </div>
      {actions ? (
        <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 6, display: 'flex', gap: 4 }}>{actions}</div>
      ) : null}
    </Card>
  );

  return (
    <>
      <ListPageShell
        title="狗狗档案"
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
        actionColumnWidth={200}
        renderActions={(record) => {
          const rid = record._id != null ? String(record._id) : '';
          if (!rid) return null;
          return (
            <Space size="small">
              <Button type="link" size="small" style={{ padding: 0 }} onClick={() => setEditId(rid)}>
                编辑
              </Button>
              <Link to={`/dogs/${rid}`}>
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
            initialValues={{ name: '', mobile: '' }}
            resetValues={{ name: '', mobile: '' }}
            loading={isLoading}
            onSearch={(values) => {
              setApplied({
                name: values.name as string,
                mobile: values.mobile as string,
              });
              setPage(1);
              setSearchTrigger((t) => t + 1);
            }}
            onReset={() => {
              setApplied({});
              setPage(1);
              setSearchTrigger((t) => t + 1);
            }}
            extraActions={(
              <Button type="primary" style={{ background: '#fa8c16', borderColor: '#fa8c16' }} onClick={() => setCreateOpen(true)}>
                新建档案
              </Button>
            )}
          >
            <Form.Item name="name" label="狗狗名">
              <Input placeholder="可选" allowClear style={{ width: 160 }} />
            </Form.Item>
            <Form.Item name="mobile" label="主人手机">
              <Input placeholder="可选" allowClear style={{ width: 160 }} />
            </Form.Item>
          </FilterBar>
        }
      />
      <DogFormDrawer
        open={createOpen}
        dogId={null}
        onClose={() => setCreateOpen(false)}
        onSuccess={() => setSearchTrigger((t) => t + 1)}
      />
      <DogFormDrawer
        open={!!editId}
        dogId={editId}
        onClose={() => setEditId(null)}
        onSuccess={() => setSearchTrigger((t) => t + 1)}
      />
    </>
  );
}
