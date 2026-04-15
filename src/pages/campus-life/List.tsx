import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Space } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { ListPageShell } from '../../components/ListPageShell';
import { campusLifeService } from '../../services/campusLifeService';
import PublishDrawer from './PublishDrawer';

export default function CampusLifeList() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [openPublish, setOpenPublish] = useState(false);
  const [editingPost, setEditingPost] = useState<Record<string, unknown> | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['campus-life', page, pageSize],
    queryFn: () => campusLifeService.getList({ page, pageSize }),
  });

  const columns: ColumnsType<Record<string, unknown>> = [
    { title: '园区', dataIndex: 'campus_name', key: 'campus_name', width: 180, render: (v: unknown) => String(v || '—') },
    { title: '标题', dataIndex: 'title', key: 'title', width: 200 },
    { title: '内容', dataIndex: 'content', key: 'content' },
    {
      title: '发布时间',
      dataIndex: 'createTime',
      key: 'createTime',
      width: 180,
      render: (v: unknown) => (v ? dayjs(v as string | number).format('YYYY-MM-DD HH:mm') : '—'),
    },
  ];

  return (
    <>
      <ListPageShell
        title="园区动态"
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
        renderActions={(record) => (
          <Button
            type="link"
            size="small"
            style={{ padding: 0 }}
            onClick={() => {
              setEditingPost(record);
              setOpenPublish(true);
            }}
          >
            编辑
          </Button>
        )}
        headerActions={
          <Space>
            <Button
              type="primary"
              onClick={() => {
                setEditingPost(null);
                setOpenPublish(true);
              }}
            >
              发布动态
            </Button>
          </Space>
        }
      />
      <PublishDrawer
        open={openPublish}
        editPost={editingPost}
        onClose={() => {
          setOpenPublish(false);
          setEditingPost(null);
        }}
      />
    </>
  );
}

