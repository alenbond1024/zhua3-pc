import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Button,
  Card,
  Form,
  Input,
  Modal,
  Pagination,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined } from '@ant-design/icons';
import { adminAccountApi, campusApi } from '../../services/adminApi';
import { FilterBar } from '../../components/FilterBar';
import type { AdminListItem, AdminRole, AdminRouteItem, CreateAdminParams, UpdateAdminParams } from '../../types/admin';
import {
  ADMIN_MENU_REGISTRY,
  ADMIN_MENU_SELECT_OPTIONS,
  adminMenuSelectFilterOption,
  pathsToRouteItems,
} from '../../config/adminMenuRegistry';
import { adminAuthStore, subscribeAdminAuth } from '../../stores/adminAuth';
import { useIsMobile } from '../../hooks/useIsMobile';
import { MobileCardList } from '../../components/MobileCardList';

const { Title, Text } = Typography;

const ROLE_OPTIONS: { value: AdminRole; label: string }[] = [
  { value: 'super_admin', label: '超级管理员' },
  { value: 'trainer', label: '训犬师' },
  { value: 'staff', label: '员工' },
];

function roleLabel(role: string) {
  return ROLE_OPTIONS.find((o) => o.value === role)?.label ?? role;
}

function adminId(row: AdminListItem & { id?: string }) {
  return String(row._id || row.id || '');
}

/** 按注册表顺序排列已有 routes 的 path */
function sortedPathsFromRoutes(routes: AdminRouteItem[] | undefined): string[] {
  if (!routes?.length) return [];
  const order = new Map(ADMIN_MENU_REGISTRY.map((r, i) => [r.path, i]));
  const paths = routes.map((r) => r.path).filter(Boolean);
  return [...new Set(paths)].sort((a, b) => (order.get(a) ?? 99) - (order.get(b) ?? 99));
}

type EditFormValues = {
  id: string;
  name?: string;
  password?: string;
  role?: AdminRole;
  campus_ids?: string[];
  /** 表单：禁用开关 → 提交时转 status */
  account_disabled?: boolean;
  route_paths?: string[];
};

export default function AdminsList() {
  const qc = useQueryClient();
  const [me, setMe] = useState({
    role: adminAuthStore.role,
    id: String(adminAuthStore.adminInfo?.id ?? ''),
  });
  useEffect(() => {
    setMe({ role: adminAuthStore.role, id: String(adminAuthStore.adminInfo?.id ?? '') });
    return subscribeAdminAuth(() =>
      setMe({ role: adminAuthStore.role, id: String(adminAuthStore.adminInfo?.id ?? '') })
    );
  }, []);

  const isSuper = me.role === 'super_admin';
  const isMobile = useIsMobile();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [usernameQ, setUsernameQ] = useState('');
  const [searchTrigger, setSearchTrigger] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [editRow, setEditRow] = useState<AdminListItem | null>(null);
  const [createForm] = Form.useForm<CreateAdminParams & { route_paths?: string[] }>();
  const [editForm] = Form.useForm<EditFormValues>();

  const { data, isLoading, error } = useQuery({
    queryKey: ['admins', 'listAdmins', page, pageSize, usernameQ, searchTrigger],
    queryFn: () =>
      adminAccountApi.listAdmins({
        page,
        pageSize,
        username: usernameQ || undefined,
      }),
  });

  const { data: campusRes } = useQuery({
    queryKey: ['campus', 'options'],
    queryFn: () => campusApi.getList({ page: 1, pageSize: 200 }),
  });

  const campusOptions = useMemo(
    () =>
      (campusRes?.list ?? []).map((c) => ({
        value: String((c as { _id?: string })._id ?? ''),
        label: String((c as { name?: string }).name ?? (c as { _id?: string })._id ?? ''),
      })),
    [campusRes]
  );

  const createMut = useMutation({
    mutationFn: (p: CreateAdminParams) => adminAccountApi.createAdmin(p),
    onSuccess: () => {
      message.success('创建成功');
      setCreateOpen(false);
      createForm.resetFields();
      void qc.invalidateQueries({ queryKey: ['admins', 'listAdmins'] });
    },
    onError: (e: Error) => message.error(e.message),
  });

  const updateMut = useMutation({
    mutationFn: (p: UpdateAdminParams) => adminAccountApi.updateAdmin(p),
    onSuccess: () => {
      message.success('已保存');
      setEditRow(null);
      editForm.resetFields();
      void qc.invalidateQueries({ queryKey: ['admins', 'listAdmins'] });
    },
    onError: (e: Error) => message.error(e.message),
  });

  const list = data?.list ?? [];
  const total = data?.total ?? 0;

  const isSelf = (row: AdminListItem) => adminId(row) === me.id;

  const openEdit = (row: AdminListItem) => {
    setEditRow(row);
    const paths = sortedPathsFromRoutes(row.routes);
    const isDisabled = row.status === 1 || row.disabled === true;
    editForm.setFieldsValue({
      id: adminId(row),
      name: row.name,
      role: row.role,
      campus_ids: row.campus_ids ?? [],
      account_disabled: isDisabled,
      password: undefined,
      route_paths: paths,
    });
  };

  const columns: ColumnsType<AdminListItem & { id?: string }> = [
    { title: '用户名', dataIndex: 'username', key: 'username', width: 140, ellipsis: true },
    { title: '姓名', dataIndex: 'name', key: 'name', width: 120, ellipsis: true },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 120,
      render: (r: string) => <Tag color={r === 'super_admin' ? 'magenta' : r === 'trainer' ? 'blue' : 'green'}>{roleLabel(r)}</Tag>,
    },
    {
      title: '可访问页面',
      key: 'routes',
      width: 220,
      ellipsis: true,
      render: (_, row) => {
        const routes = row.routes;
        if (!routes?.length) return <Text type="secondary">无</Text>;
        const titles = sortedPathsFromRoutes(routes).map(
          (p) => ADMIN_MENU_REGISTRY.find((r) => r.path === p)?.title ?? p
        );
        return (
          <span title={titles.join('、')}>
            {titles.slice(0, 3).join('、')}
            {titles.length > 3 ? `…共${titles.length}项` : ''}
          </span>
        );
      },
    },
    {
      title: '园区',
      key: 'campus',
      ellipsis: true,
      render: (_, row) => {
        const ids = row.campus_ids ?? [];
        if (!ids.length) return '—';
        const names = ids.map((id) => campusOptions.find((o) => o.value === id)?.label ?? id);
        return names.join('、');
      },
    },
    {
      title: '状态',
      key: 'status',
      width: 88,
      render: (_, row) =>
        row.status === 1 || row.disabled ? <Tag color="red">已禁用</Tag> : <Tag color="success">正常</Tag>,
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 180,
      ellipsis: true,
      render: (v: string | undefined) => v ?? '—',
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      fixed: 'right',
      render: (_, row) => {
        if (!isSuper && !isSelf(row)) return <Text type="secondary">—</Text>;
        return (
          <Button type="link" size="small" style={{ padding: 0 }} onClick={() => openEdit(row)}>
            {isSuper || isSelf(row) ? '编辑' : ''}
          </Button>
        );
      },
    },
  ];

  const editingSelf = editRow ? isSelf(editRow) : false;
  const canEditRoutes = isSuper;

  const renderAdminMobileCard = (row: AdminListItem & { id?: string }, actions?: ReactNode) => {
    const routeTitles = sortedPathsFromRoutes(row.routes).map(
      (p) => ADMIN_MENU_REGISTRY.find((r) => r.path === p)?.title ?? p
    );
    const campusNames = (row.campus_ids ?? []).map(
      (id) => campusOptions.find((o) => o.value === id)?.label ?? id
    );
    return (
      <Card size="small" style={{ borderRadius: 8 }} styles={{ body: { padding: '10px 12px' } }}>
        <div style={{ fontWeight: 600, marginBottom: 4 }}>{row.username}</div>
        <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.55)', marginBottom: 4 }}>{row.name ?? '—'}</div>
        <div style={{ marginBottom: 4 }}>
          <Tag color={row.role === 'super_admin' ? 'magenta' : row.role === 'trainer' ? 'blue' : 'green'}>
            {roleLabel(row.role)}
          </Tag>
          {row.status === 1 || row.disabled ? <Tag color="red">已禁用</Tag> : <Tag color="success">正常</Tag>}
        </div>
        <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.55)', marginBottom: 4 }}>
          园区：{campusNames.length ? campusNames.join('、') : '—'}
        </div>
        <div style={{ fontSize: 11, color: 'rgba(0,0,0,0.35)', marginBottom: actions ? 8 : 0 }}>
          页面：
          {routeTitles.length ? `${routeTitles.slice(0, 2).join('、')}${routeTitles.length > 2 ? '…' : ''}` : '无'}
        </div>
        {actions ? (
          <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 6 }}>{actions}</div>
        ) : null}
      </Card>
    );
  };

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      <Space style={{ justifyContent: 'space-between', width: '100%' }}>
        <Title level={4} style={{ margin: 0 }}>
          管理员
        </Title>
        {isSuper ? (
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
            新建管理员
          </Button>
        ) : null}
      </Space>

      {!isSuper ? (
        <Alert
          type="info"
          showIcon
          message="您可查看列表并编辑自己的资料；仅超级管理员可为他人配置角色、园区、禁用状态与可访问页面。"
        />
      ) : null}

      <FilterBar
        initialValues={{ username: '' }}
        resetValues={{ username: '' }}
        loading={isLoading}
        onSearch={(v) => {
          setUsernameQ(String(v.username ?? '').trim());
          setPage(1);
          setSearchTrigger((t) => t + 1);
        }}
        onReset={() => {
          setUsernameQ('');
          setPage(1);
          setSearchTrigger((t) => t + 1);
        }}
      >
        <Form.Item name="username" label="用户名">
          <Input placeholder="可选" allowClear style={{ width: 180 }} />
        </Form.Item>
      </FilterBar>

      {error ? <Alert type="error" message={(error as Error).message} showIcon /> : null}

      {isMobile ? (
        <MobileCardList<AdminListItem & Record<string, unknown>>
          data={list as (AdminListItem & Record<string, unknown>)[]}
          loading={isLoading}
          error={error instanceof Error ? error : null}
          rowKey={(r) => adminId(r as AdminListItem & { id?: string })}
          renderCard={(rec, actions) =>
            renderAdminMobileCard(rec as AdminListItem & { id?: string }, actions)
          }
          renderActions={(rec) => {
            const row = rec as AdminListItem & { id?: string };
            if (!isSuper && !isSelf(row)) return null;
            return (
              <Button type="link" size="small" style={{ padding: 0 }} onClick={() => openEdit(row)}>
                编辑
              </Button>
            );
          }}
          page={page}
          pageSize={pageSize}
          total={total}
          onPageChange={(p, ps) => {
            setPage(p);
            if (ps != null) setPageSize(ps);
          }}
        />
      ) : (
        <>
          <Table<AdminListItem & { id?: string }>
            rowKey={(r) => adminId(r)}
            loading={isLoading}
            columns={columns}
            dataSource={list}
            pagination={false}
            scroll={{ x: 1100 }}
          />
          <Pagination
            current={page}
            pageSize={pageSize}
            total={total}
            showSizeChanger
            showTotal={(t) => `共 ${t} 条`}
            onChange={(p, ps) => {
              setPage(p);
              setPageSize(ps);
            }}
          />
        </>
      )}

      <Modal
        title="新建管理员"
        open={createOpen}
        onCancel={() => {
          setCreateOpen(false);
          createForm.resetFields();
        }}
        confirmLoading={createMut.isPending}
        onOk={() => createForm.submit()}
        destroyOnClose
        width={isMobile ? '90%' : 560}
      >
        <Form<CreateAdminParams & { route_paths?: string[] }>
          form={createForm}
          layout="vertical"
          onFinish={(v) => {
            const routes =
              v.route_paths && v.route_paths.length > 0 ? pathsToRouteItems(v.route_paths) : undefined;
            createMut.mutate({
              username: v.username.trim(),
              password: v.password,
              name: v.name.trim(),
              role: v.role,
              campus_ids: v.campus_ids?.length ? v.campus_ids : undefined,
              routes,
            });
          }}
        >
          <Form.Item name="username" label="登录用户名" rules={[{ required: true }]}>
            <Input autoComplete="off" placeholder="用于登录后台" />
          </Form.Item>
          <Form.Item name="password" label="密码" rules={[{ required: true, min: 6, message: '至少 6 位' }]}>
            <Input.Password autoComplete="new-password" />
          </Form.Item>
          <Form.Item name="name" label="姓名" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="role" label="角色" rules={[{ required: true }]}>
            <Select options={ROLE_OPTIONS} placeholder="请选择" />
          </Form.Item>
          <Form.Item name="campus_ids" label="园区（可多选）">
            <Select mode="multiple" allowClear options={campusOptions} placeholder="可选" optionFilterProp="label" />
          </Form.Item>
          <Form.Item
            name="route_paths"
            label="可访问页面（多选）"
            extra="与登录接口下发的侧栏菜单名称一致；不选则由后端按角色分配默认页面；侧栏顺序按系统预设排序"
          >
            <Select
              mode="multiple"
              allowClear
              showSearch
              placeholder="不选为角色默认，可搜索名称或路径"
              options={ADMIN_MENU_SELECT_OPTIONS}
              filterOption={adminMenuSelectFilterOption}
              style={{ width: '100%' }}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={`编辑：${editRow?.username ?? ''}${editingSelf ? '（本人）' : ''}`}
        open={!!editRow}
        onCancel={() => {
          setEditRow(null);
          editForm.resetFields();
        }}
        confirmLoading={updateMut.isPending}
        onOk={() => editForm.submit()}
        destroyOnClose
        width={isMobile ? '90%' : 580}
      >
        <Form<EditFormValues>
          form={editForm}
          layout="vertical"
          onFinish={(v) => {
            const id = v.id;
            if (!id) return;
            if (canEditRoutes) {
              const payload: UpdateAdminParams = {
                id,
                name: v.name?.trim(),
                role: v.role,
                campus_ids: v.campus_ids,
                status: v.account_disabled ? 1 : 0,
                routes: pathsToRouteItems(v.route_paths ?? []),
              };
              if (v.password?.trim()) payload.password = v.password.trim();
              updateMut.mutate(payload);
            } else {
              updateMut.mutate({
                id,
                name: v.name?.trim(),
                ...(v.password?.trim() ? { password: v.password.trim() } : {}),
              });
            }
          }}
        >
          <Form.Item name="id" hidden>
            <Input />
          </Form.Item>
          <Form.Item name="name" label="姓名" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="password" label="新密码" extra="留空则不修改">
            <Input.Password autoComplete="new-password" />
          </Form.Item>

          {canEditRoutes ? (
            <>
              <Form.Item name="role" label="角色" rules={[{ required: true }]}>
                <Select options={ROLE_OPTIONS} />
              </Form.Item>
              <Form.Item name="campus_ids" label="园区">
                <Select mode="multiple" allowClear options={campusOptions} optionFilterProp="label" />
              </Form.Item>
              <Form.Item name="account_disabled" label="禁用账号" valuePropName="checked">
                <Switch />
              </Form.Item>
              <Form.Item
                name="route_paths"
                label="可访问页面（多选）"
                extra="与侧栏菜单一致；可不选任何项表示无任何业务页面（与空 routes 一致）"
              >
                <Select
                  mode="multiple"
                  allowClear
                  showSearch
                  placeholder="请选择页面，可搜索名称或路径"
                  options={ADMIN_MENU_SELECT_OPTIONS}
                  filterOption={adminMenuSelectFilterOption}
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </>
          ) : (
            <>
              <Form.Item label="角色">
                <Input value={roleLabel(editRow?.role ?? 'staff')} disabled />
              </Form.Item>
              <Form.Item label="园区">
                <Input
                  disabled
                  value={
                    (editRow?.campus_ids ?? [])
                      .map((id) => campusOptions.find((o) => o.value === id)?.label ?? id)
                      .join('、') || '—'
                  }
                />
              </Form.Item>
              <Form.Item label="状态">
                <Input
                  disabled
                  value={editRow?.status === 1 || editRow?.disabled ? '已禁用' : '正常'}
                />
              </Form.Item>
              <Form.Item label="可访问页面（仅查看）">
                <Space wrap size={[4, 8]}>
                  {sortedPathsFromRoutes(editRow?.routes).length ? (
                    sortedPathsFromRoutes(editRow?.routes).map((p) => (
                      <Tag key={p}>{ADMIN_MENU_REGISTRY.find((r) => r.path === p)?.title ?? p}</Tag>
                    ))
                  ) : (
                    <Text type="secondary">无（请联系超级管理员配置）</Text>
                  )}
                </Space>
              </Form.Item>
            </>
          )}
        </Form>
      </Modal>
    </Space>
  );
}
