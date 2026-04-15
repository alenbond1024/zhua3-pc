import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Form, Input, Space } from 'antd';
import { Avatar } from 'antd';
import { Link } from 'react-router-dom';
import { usersApi } from '../../services/adminApi';
import { ListPageShell } from '../../components/ListPageShell';
import { FilterBar } from '../../components/FilterBar';
import { TableIdCell, TABLE_COL_WIDTH } from '../../components/TableIdCell';
import { cellEllipsis } from '../../components/TableCellEllipsis';
import { EditUserDrawer } from './EditUserDrawer';
import type { ColumnsType } from 'antd/es/table';

interface AppliedFilters {
  nickname?: string;
  phone?: string;
}

export default function UsersList() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [applied, setApplied] = useState<AppliedFilters>({});
  const [searchTrigger, setSearchTrigger] = useState(0);
  const [editUserId, setEditUserId] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['users', 'list', page, pageSize, applied, searchTrigger],
    queryFn: () =>
      usersApi.getList({
        page,
        pageSize,
        nickname: applied.nickname?.trim() || undefined,
        phone: applied.phone?.trim() || undefined,
      }),
  });

  const columns: ColumnsType<Record<string, unknown>> = [
    {
      title: '头像',
      dataIndex: 'avatar',
      key: 'avatar',
      width: 72,
      render: (v: unknown) =>
        v ? (
          <Avatar src={String(v)} alt="" size={40} style={{ flexShrink: 0 }} />
        ) : (
          <Avatar size={40} style={{ backgroundColor: '#bfbfbf' }}>
            —
          </Avatar>
        ),
    },
    {
      title: '用户ID',
      dataIndex: '_id',
      key: '_id',
      width: TABLE_COL_WIDTH,
      render: (_, record) => <TableIdCell value={record._id} />,
    },
    {
      title: '昵称',
      dataIndex: 'nickname',
      key: 'nickname',
      width: TABLE_COL_WIDTH,
      render: (v) => cellEllipsis(v),
    },
    {
      title: '手机号',
      dataIndex: 'phone',
      key: 'phone',
      width: 120,
      render: (v) => cellEllipsis(v),
    },
  ];

  const renderMobileCard = (record: Record<string, unknown>, actions?: ReactNode) => {
    const av = record.avatar ? String(record.avatar) : null;
    return (
      <Card size="small" style={{ borderRadius: 8 }} styles={{ body: { padding: '10px 12px' } }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          {av ? (
            <Avatar src={av} alt="" size={44} style={{ flexShrink: 0 }} />
          ) : (
            <Avatar size={44} style={{ backgroundColor: '#bfbfbf', flexShrink: 0 }}>
              —
            </Avatar>
          )}
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {String(record.nickname ?? '—')}
            </div>
            <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.55)' }}>{cellEllipsis(record.phone)}</div>
          </div>
        </div>
        <div style={{ fontSize: 11, color: 'rgba(0,0,0,0.35)', marginBottom: actions ? 8 : 0, wordBreak: 'break-all' }}>
          ID：{String(record._id ?? '—')}
        </div>
        {actions ? (
          <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 6 }}>
            <Space size="small">{actions}</Space>
          </div>
        ) : null}
      </Card>
    );
  };

  return (
    <>
      <ListPageShell
        title="用户（C 端）"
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
        extraFilters={
          <FilterBar
            initialValues={{ nickname: '', phone: '' }}
            resetValues={{ nickname: '', phone: '' }}
            loading={isLoading}
            onSearch={(values) => {
              setApplied({
                nickname: values.nickname as string,
                phone: values.phone as string,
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
            <Form.Item name="nickname" label="昵称">
              <Input placeholder="可选" allowClear style={{ width: 160 }} />
            </Form.Item>
            <Form.Item name="phone" label="手机号">
              <Input placeholder="可选" allowClear style={{ width: 160 }} />
            </Form.Item>
          </FilterBar>
        }
        renderActions={(r) => (
          <>
            <Button type="link" style={{ padding: 0 }} onClick={() => setEditUserId(String(r._id))}>
              编辑
            </Button>
            <Link to={`/users/${r._id}`} style={{ marginLeft: 12 }}>
              查看
            </Link>
          </>
        )}
        renderMobileCard={renderMobileCard}
      />
      <EditUserDrawer
        open={!!editUserId}
        userId={editUserId}
        onClose={() => setEditUserId(null)}
        onSuccess={() => setSearchTrigger((t) => t + 1)}
      />
    </>
  );
}
